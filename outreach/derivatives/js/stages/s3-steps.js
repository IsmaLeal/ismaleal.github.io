/* Stage 3 · small steps. The same car as in stage 2, over its whole trip. The reader predicts
   the trip as a chain of straight links: each link is one rule of three, which starts where the
   link before it ended and goes as fast as the speedometer says at its start.
     building   the reader lays the links of a coarse chain, one by one
     ready      the chain is whole; the real trip has not been seen
     driving    the car drives, and its curve is drawn over the chain
     comparing  the reader makes the steps smaller with the slider, and the chain closes on the curve */
import { TAU, mix, smoothStep } from '../math.js';
import { byId, createLead, say, setVisible } from '../dom.js';
import { GUESS, REAL, big, clear, dot, openCanvas, penStroke, stroke } from '../draw.js';
import { drawSpeedometer, positionAt, speedAt } from '../car.js';
import { drawCarAt, drawRoad, drawTimeAxis, placePlot } from '../plot.js';
import { t } from '../i18n.js';

const TRIP = 2;                 // hours
const RANGE = { t: [0, 2.1], x: [0, 105] };
const MARKS = [50, 100].map((km) => ({ km, text: `${km} km` }));
const TICKS = [1, 2].map((hour) => ({ t: hour, text: `${hour} h` }));

/* How many links the chain has at each place of the slider. Each chain has the joints of the one
   before it, and the last one cannot be told from the curve. */
const LINK_COUNTS = [3, 6, 12, 24, 48, 96, 192, 384];

const SWING_SECONDS = 0.35;     // the needle going to the reading of a new link
const LINK_SECONDS = 0.7;       // laying one link
const DRIVE_SECONDS = 3.5;      // the real trip
const RUN_SECONDS = 1.8;        // the ghost running along a chain the slider has just made
const SAMPLES = 192;            // points of the curve; every joint of a chain of up to 192 links is one
const JOINT_ROOM = 12;          // px: links shorter than this show no dots at their joints

/* A chain of this many links: where it says the car is at a time, and what the speedometer
   reads at the start of the link of that time. */
function createChain(linkCount) {
  const step = TRIP / linkCount;
  const jointKm = [0];
  for (let i = 0; i < linkCount; i++) jointKm.push(jointKm[i] + speedAt(i * step) * step);
  const linkAt = (hours) => Math.min(linkCount - 1, Math.floor(hours / step + 1e-9));
  return {
    step,
    linkAt,
    startOf: (link) => link * step,
    readingAt: (hours) => speedAt(linkAt(hours) * step),
    kmAt(hours) {
      const link = linkAt(hours);
      return jointKm[link] + speedAt(link * step) * (hours - link * step);
    },
  };
}

export default function setup() {
  const view = openCanvas('c3');
  const { ctx } = view;
  const line = byId('s3line');
  const stepButton = byId('s3step');
  const goButton = byId('s3go');
  const slider = byId('s3size');
  const lead = createLead('s3');
  slider.max = LINK_COUNTS.length - 1;

  let phase = 'building';
  let chain = createChain(LINK_COUNTS[0]);
  let built = 0;                // hours of the chain laid so far, while building
  let laying = false;           // is a link being laid?
  let needleFrom = speedAt(0);  // while building, the needle goes from one reading to the reading
  let needleTo = speedAt(0);    // of the link being laid,
  let swing = 1;                // from 0 to 1
  let carHours = 0;             // the time of the real car
  let runner = TRIP;            // the time of the ghost on the chain, while comparing
  let smoothSeen = false;       // has the reader reached the smallest step?

  function update() {
    setVisible(stepButton, phase === 'building');
    setVisible(goButton, phase === 'ready');
    setVisible(slider, phase === 'comparing');
    stepButton.disabled = laying;
    lead(phase === 'building' && !laying ? stepButton : phase === 'ready' ? goButton : undefined);
    slider.classList.toggle('hint', phase === 'comparing' && !smoothSeen);
    slider.setAttribute('aria-label', t('s3size'));

    if (phase === 'building') say(line, 's3build');
    else if (phase !== 'comparing') say(line, 's3ready');
    else say(line, smoothSeen && Number(slider.value) === LINK_COUNTS.length - 1 ? 's3smooth' : 's3gap');
  }

  stepButton.addEventListener('click', () => {
    needleFrom = needleTo;
    needleTo = chain.readingAt(built);
    swing = 0;
    laying = true;
    update();
  });
  goButton.addEventListener('click', () => {
    phase = 'driving';
    update();
  });
  slider.addEventListener('input', () => {
    chain = createChain(LINK_COUNTS[Number(slider.value)]);
    runner = 0;
    if (Number(slider.value) === LINK_COUNTS.length - 1) smoothSeen = true;
    update();
  });

  /* ---------- drawing ---------- */

  function advance(dt) {
    if (laying) {
      if (swing < 1) swing = Math.min(1, swing + dt / SWING_SECONDS);
      else {
        const end = chain.startOf(chain.linkAt(built) + 1);
        built = Math.min(end, built + chain.step * dt / LINK_SECONDS);
        if (built === end) {
          laying = false;
          if (TRIP - built < 1e-9) phase = 'ready';
          update();
        }
      }
    }
    if (phase === 'driving') {
      carHours = Math.min(TRIP, carHours + TRIP * dt / DRIVE_SECONDS);
      if (carHours === TRIP) {
        phase = 'comparing';
        update();
      }
    }
    if (phase === 'comparing') runner = Math.min(TRIP, runner + TRIP * dt / RUN_SECONDS);
  }

  /* The chain up to this time, with a dot at each joint while the links are long enough to tell apart. */
  function drawChain(plot, until) {
    const joints = [];
    for (let link = 0; chain.startOf(link) < until; link++) joints.push(chain.startOf(link));
    joints.push(until);
    stroke(ctx, { color: GUESS, width: 3, join: 'round', cap: 'round' }, () => {
      for (const hours of joints) ctx.lineTo(plot.px(hours), plot.py(chain.kmAt(hours)));
    });
    if (plot.px(chain.step) - plot.px(0) < JOINT_ROOM) return;
    for (const hours of joints) dot(ctx, plot.px(hours), plot.py(chain.kmAt(hours)), 3.2, GUESS);
  }

  /* What is between the chain and the curve, up to this time: how wrong the chain is. */
  function drawGap(plot, until) {
    const count = Math.round(SAMPLES * until / TRIP);
    if (count < 1) return;
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = GUESS;
    ctx.beginPath();
    for (let i = 0; i <= count; i++) ctx.lineTo(plot.px(TRIP * i / SAMPLES), plot.py(positionAt(TRIP * i / SAMPLES)));
    for (let i = count; i >= 0; i--) ctx.lineTo(plot.px(TRIP * i / SAMPLES), plot.py(chain.kmAt(TRIP * i / SAMPLES)));
    ctx.fill('evenodd');
    ctx.restore();
  }

  function drawCurve(plot, until) {
    const xs = [], ys = [];
    for (let i = 0; i <= SAMPLES * until / TRIP; i++) {
      xs.push(plot.px(TRIP * i / SAMPLES));
      ys.push(plot.py(positionAt(TRIP * i / SAMPLES)));
    }
    penStroke(ctx, xs, ys, REAL);
  }

  function draw(dt) {
    advance(dt);
    clear(view);
    const plot = placePlot(view, RANGE);
    // the time of the ghost on the chain, and how much of the chain there is
    const ghostHours = phase === 'comparing' ? runner : phase === 'driving' ? carHours : built;
    const chainHours = phase === 'building' ? built : TRIP;
    // the link the speedometer is being read for, if any: it and the dial stand out together
    const readLink = laying || (phase === 'comparing' && runner < TRIP) ? chain.linkAt(ghostHours) : -1;

    drawRoad(ctx, plot, MARKS);
    drawTimeAxis(ctx, plot, TICKS);
    drawGap(plot, carHours);
    drawChain(plot, chainHours);
    if (readLink >= 0 && ghostHours > chain.startOf(readLink)) {
      const from = chain.startOf(readLink);
      stroke(ctx, { color: GUESS, width: 6, cap: 'round' }, () => {
        ctx.moveTo(plot.px(from), plot.py(chain.kmAt(from)));
        ctx.lineTo(plot.px(ghostHours), plot.py(chain.kmAt(ghostHours)));
      });
    }
    drawCurve(plot, carHours);
    drawCarAt(ctx, plot, positionAt(carHours), carHours, REAL);
    drawCarAt(ctx, plot, chain.kmAt(ghostHours), ghostHours, GUESS, true);

    const radius = Math.max(22, Math.min(44, 0.13 * Math.min(plot.right - plot.left, plot.bottom - plot.top)));
    // under the curve, at the right: neither the chain nor the curve ever goes there
    const dialX = plot.right - radius - 6;
    const dialY = plot.bottom - radius - big(3) - 16;
    const speed = phase === 'driving' ? speedAt(carHours)
      : phase === 'comparing' ? chain.readingAt(runner)
        : mix(needleFrom, needleTo, smoothStep(swing));
    drawSpeedometer(ctx, dialX, dialY, radius, speed);
    if (laying) {
      // a ring around the dial, open at the bottom, where the reading is written
      stroke(ctx, { color: GUESS, width: 3, cap: 'round' }, () => {
        ctx.arc(dialX, dialY, radius + 6, TAU * 5 / 12, TAU * 13 / 12);
      });
    }
  }

  update();
  return { draw, translate: update, done: () => smoothSeen };
}
