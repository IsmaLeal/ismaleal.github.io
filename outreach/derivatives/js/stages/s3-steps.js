/* Stage 3 · from rule of three to rule of three. The same car as in stage 2, over its whole trip.
     parked     the car has not set off
     driving    the real car drives its trip, and its curve is drawn
     driven     the trip is whole; a button offers to predict it with one rule of three
     comparing  the trip is predicted as a chain of straight links: each link is one rule of three,
                which starts where the link before it ended and goes as fast as the speedometer says
                at its start. The reader chooses with the slider how many links the chain has, and
                the chain closes on the curve */
import { byId, createLead, createParts, say, setVisible, tell } from '../dom.js';
import { GUESS, REAL, big, clear, dot, openCanvas, penStroke, stroke } from '../draw.js';
import { drawSpeedometer, positionAt, speedAt } from '../car.js';
import { drawCarAt, drawRoad, drawTimeAxis, placePlot } from '../plot.js';

const TRIP = 2;                 // hours
const RANGE = { t: [0, 2.1], x: [0, 140] };      // two rules of three end at about 130 km
const MARKS = [50, 100].map((km) => ({ km, text: `${km} km` }));
const TICKS = [1, 2].map((hour) => ({ t: hour, text: `${hour} h` }));

/* How many links the chain has at each place of the slider. Each chain has the joints of the one
   before it, and the last one cannot be told from the curve. */
const LINK_COUNTS = [1, 2, 4, 8, 16, 32, 64, 128, 256];

const DRIVE_SECONDS = 3.5;      // the real trip
const RUN_SECONDS = 1.8;        // the ghost running along a chain that has just been made
const SAMPLES = 256;            // points of the curve; every joint of a chain of up to 256 links is one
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
  const goButton = byId('s3go');
  const oneButton = byId('s3one');
  const ask = byId('s3ask');
  const askWords = byId('s3askwords');
  const slider = byId('s3count');
  const lead = createLead('s3');
  slider.max = LINK_COUNTS.length - 1;

  let phase = 'parked';
  let chain = createChain(LINK_COUNTS[0]);
  let carHours = 0;             // the time of the real car
  let runner = 0;               // the time of the ghost on the chain, while comparing
  let firstRun = true;          // is the first chain still being drawn, behind its ghost?
  let smoothSeen = false;       // has the reader reached the largest number of links?

  function update() {
    setVisible(goButton, phase === 'parked');
    setVisible(oneButton, phase === 'driven');
    setVisible(ask, phase === 'comparing');
    lead(phase === 'parked' ? goButton : phase === 'driven' ? oneButton : undefined);
    slider.classList.toggle('hint', phase === 'comparing' && !smoothSeen);
    const count = LINK_COUNTS[Number(slider.value)];
    say(askWords, 's3ask', count);
    if (phase !== 'comparing') tell(line, 's3' + phase);
    else if (count === 1) tell(line, 's3first', Math.round(speedAt(0)));
    else tell(line, Number(slider.value) === LINK_COUNTS.length - 1 ? 's3smooth' : 's3more', count);
    parts();
  }
  /* The slider goes to this number of links. */
  function setLinks(index) {
    slider.value = index;
    chain = createChain(LINK_COUNTS[index]);
    runner = 0;
    if (index === LINK_COUNTS.length - 1) smoothSeen = true;
  }
  /* The parts: the car parked, its trip driven, and one for each number of links. */
  const parts = createParts('s3', {
    canBack: () => phase !== 'parked',
    canOn: () => !(phase === 'comparing' && Number(slider.value) === LINK_COUNTS.length - 1),
    back() {
      if (phase === 'comparing' && Number(slider.value) > 0) setLinks(Number(slider.value) - 1);
      else if (phase === 'comparing') {
        phase = 'driven';
        firstRun = true;
      } else {
        phase = 'parked';
        carHours = 0;
      }
      update();
    },
    on() {
      if (phase === 'parked' || phase === 'driving') {
        phase = 'driven';
        carHours = TRIP;
      } else if (phase === 'driven') {
        phase = 'comparing';
        runner = 0;
      } else {
        setLinks(Number(slider.value) + 1);
        firstRun = false;
      }
      update();
    },
  });

  goButton.addEventListener('click', () => {
    phase = 'driving';
    update();
  });
  oneButton.addEventListener('click', () => {
    phase = 'comparing';
    runner = 0;
    update();
  });
  slider.addEventListener('input', () => {
    chain = createChain(LINK_COUNTS[Number(slider.value)]);
    runner = 0;
    firstRun = false;
    if (Number(slider.value) === LINK_COUNTS.length - 1) smoothSeen = true;
    update();
  });

  /* ---------- drawing ---------- */

  function advance(dt) {
    if (phase === 'driving') {
      carHours = Math.min(TRIP, carHours + TRIP * dt / DRIVE_SECONDS);
      if (carHours === TRIP) {
        phase = 'driven';
        update();
      }
    }
    if (phase === 'comparing') {
      runner = Math.min(TRIP, runner + TRIP * dt / RUN_SECONDS);
      if (runner === TRIP) firstRun = false;
    }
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
    const comparing = phase === 'comparing';
    // how much of the chain there is: the first chain is drawn behind its ghost, the others at once
    const chainHours = firstRun ? runner : TRIP;
    // the link the speedometer is being read for, if any
    const readLink = comparing && runner < TRIP ? chain.linkAt(runner) : -1;

    drawRoad(ctx, plot, MARKS);
    drawTimeAxis(ctx, plot, TICKS);
    if (comparing) {
      drawGap(plot, chainHours);
      drawChain(plot, chainHours);
    }
    if (readLink >= 0 && runner > chain.startOf(readLink)) {
      const from = chain.startOf(readLink);
      stroke(ctx, { color: GUESS, width: 6, cap: 'round' }, () => {
        ctx.moveTo(plot.px(from), plot.py(chain.kmAt(from)));
        ctx.lineTo(plot.px(runner), plot.py(chain.kmAt(runner)));
      });
    }
    drawCurve(plot, carHours);
    drawCarAt(ctx, plot, positionAt(carHours), carHours, REAL);
    if (comparing) drawCarAt(ctx, plot, chain.kmAt(runner), runner, GUESS, true);

    const radius = Math.max(22, Math.min(44, 0.13 * Math.min(plot.right - plot.left, plot.bottom - plot.top)));
    // under the curve, at the right: neither the chain nor the curve ever goes there
    const dialX = plot.right - radius - 6;
    const dialY = plot.bottom - radius - big(3) - 16;
    drawSpeedometer(ctx, dialX, dialY, radius, comparing ? chain.readingAt(runner) : speedAt(carHours));
  }

  update();
  return { draw, translate: update, done: () => smoothSeen, guided: () => phase !== 'comparing' };
}
