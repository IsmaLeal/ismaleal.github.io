/* Stage 3 · from rule to rule. The same car as in stage 2, over its whole trip.
     parked     the car has not set off
     driving    the real car drives its trip, and its curve is drawn
     driven     the trip is whole; a button offers to predict it with one rule of three
     comparing  the trip is predicted as a chain of straight links: each link is one rule of three,
                which starts where the link before it ended and goes as fast as the speedometer says
                at its start. The reader chooses with the slider how many links the chain has, and
                the chain closes on the curve

   A chain of few links is made before the reader's eyes, link by link: a ghost of the car waits at
   the start of each link while the speedometer is read (a ring beats round it), then drives the
   link, and the speed of the link stays written beside it. A longer chain is there at once, and
   the ghost runs along it. At the end of every chain the miss is drawn, as in stages 1 and 2, from
   where the chain says to where the car is, and said in km beside it. */
import { TAU, clamp } from '../math.js';
import { byId, createLead, createParts, say, setVisible, tell } from '../dom.js';
import { GUESS, REAL, big, clear, dot, openCanvas, penStroke, pulseAt, stroke, tag } from '../draw.js';
import { drawSpeedometer, positionAt, speedAt } from '../car.js';
import { drawCarAt, drawRoad, drawTimeAxis, placePlot } from '../plot.js';
import { t } from '../i18n.js';

const TRIP = 2;                 // hours
const RANGE = { t: [0, 2.1], x: [0, 140] };      // two rules of three end at about 130 km
const MARKS = [50, 100].map((km) => ({ km, text: `${km} km` }));
const TICKS = [1, 2].map((hour) => ({ t: hour, text: `${hour} h` }));

/* How many links the chain has at each place of the slider. Each chain has the joints of the one
   before it, and the last one cannot be told from the curve. */
const LINK_COUNTS = [1, 2, 4, 8, 16, 32, 64, 128, 256];

const DRIVE_SECONDS = 3.5;      // the real trip
const RUN_SECONDS = 1.8;        // the ghost driving along a chain that has just been made
const FEW = 4;                  // links: a chain of up to this many is made link by link
const READ_SECONDS = 0.7;       // in such a chain, the wait of the ghost at the start of each link
const SAMPLES = 256;            // points of the curve; every joint of a chain of up to 256 links is one
const JOINT_ROOM = 12;          // px: links shorter than this show no dots at their joints

/* A chain of this many links: where it says the car is at a time, and what the speedometer
   reads at the start of the link of that time. */
function createChain(count) {
  const step = TRIP / count;
  const jointKm = [0];
  for (let i = 0; i < count; i++) jointKm.push(jointKm[i] + speedAt(i * step) * step);
  const linkAt = (hours) => Math.min(count - 1, Math.floor(hours / step + 1e-9));
  return {
    count,
    step,
    linkAt,
    startOf: (link) => link * step,
    speedOf: (link) => speedAt(link * step),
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
  let clock = 0;                // seconds since the chain on screen was made
  let smoothSeen = false;       // has the reader reached the largest number of links?
  let time = 0;

  const few = () => chain.count <= FEW;
  /* How long the ghost takes over the whole chain, its waits included. */
  const runSeconds = () => RUN_SECONDS + (few() ? chain.count * READ_SECONDS : 0);
  /* The ghost this long after its chain was made: its time, in hours; and on a chain of few
     links, the link it is on and whether it is still waiting at its start. */
  function ghostAt(seconds) {
    if (!few()) return { hours: Math.min(TRIP, TRIP * seconds / RUN_SECONDS), link: -1, reading: false };
    const drive = RUN_SECONDS / chain.count;
    const link = Math.min(chain.count - 1, Math.floor(seconds / (READ_SECONDS + drive)));
    const within = seconds - link * (READ_SECONDS + drive);
    return {
      hours: chain.startOf(link) + chain.step * clamp((within - READ_SECONDS) / drive, 0, 1),
      link,
      reading: within < READ_SECONDS,
    };
  }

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
  /* The chain on screen has as many links as this place of the slider says, and is made anew. */
  function setLinks(index) {
    slider.value = index;
    chain = createChain(LINK_COUNTS[index]);
    clock = 0;
    if (index === LINK_COUNTS.length - 1) smoothSeen = true;
  }
  /* The parts: the car parked, its trip driven, and one for each number of links. */
  const parts = createParts('s3', {
    canBack: () => phase !== 'parked',
    canOn: () => !(phase === 'comparing' && Number(slider.value) === LINK_COUNTS.length - 1),
    back() {
      if (phase === 'comparing' && Number(slider.value) > 0) setLinks(Number(slider.value) - 1);
      else if (phase === 'comparing') phase = 'driven';
      else {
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
        setLinks(0);
      } else setLinks(Number(slider.value) + 1);
      update();
    },
    undo: {
      sign: () => `${phase === 'driving' ? 'driven' : phase} ${chain.count}`,
      keep: () => ({ phase, count: chain.count, carHours, clock, smoothSeen }),
      restore(kept) {
        setLinks(LINK_COUNTS.indexOf(kept.count));      // not the slider's own place: it has moved before the page is told
        ({ phase, carHours, clock, smoothSeen } = kept);
        update();
      },
    },
  });

  goButton.addEventListener('click', () => {
    phase = 'driving';
    update();
  });
  oneButton.addEventListener('click', () => {
    phase = 'comparing';
    setLinks(0);
    update();
  });
  slider.addEventListener('input', () => {
    setLinks(Number(slider.value));
    update();
  });

  /* ---------- drawing ---------- */

  function advance(dt) {
    time += dt;
    if (phase === 'driving') {
      carHours = Math.min(TRIP, carHours + TRIP * dt / DRIVE_SECONDS);
      if (carHours === TRIP) {
        phase = 'driven';
        update();
      }
    }
    if (phase === 'comparing') clock += dt;
  }

  /* The chain up to this time, with a dot at each joint while the links are long enough to tell apart. */
  function drawChain(plot, until) {
    const joints = [];
    for (let link = 0; link < chain.count && chain.startOf(link) < until; link++) joints.push(chain.startOf(link));
    joints.push(until);
    stroke(ctx, { color: GUESS, width: 3, join: 'round', cap: 'round' }, () => {
      for (const hours of joints) ctx.lineTo(plot.px(hours), plot.py(chain.kmAt(hours)));
    });
    if (plot.px(chain.step) - plot.px(0) < JOINT_ROOM) return;
    for (const hours of joints) dot(ctx, plot.px(hours), plot.py(chain.kmAt(hours)), 3.2, GUESS);
  }

  /* Beside each link that the ghost has set off on, the speed it was given: what the speedometer
     read. The words go at the side of the link where the curve is not. */
  function drawSpeeds(plot, ghost) {
    for (let link = 0; link <= ghost.link; link++) {
      if (link === ghost.link && ghost.reading) continue;
      const middle = chain.startOf(link) + chain.step / 2;
      const over = chain.kmAt(middle) > positionAt(middle);
      tag(ctx, `${Math.round(chain.speedOf(link))} km/h`, plot.px(middle) + (over ? -7 : 7), plot.py(chain.kmAt(middle)) + (over ? -7 : 7), {
        color: GUESS, align: over ? 'right' : 'left', base: over ? 'bottom' : 'top',
      });
    }
  }

  /* What is between the chain and the curve, up to this time: how wrong the chain is. */
  function drawGap(plot, until) {
    const count = Math.round(SAMPLES * until / TRIP);
    if (count < 1) return;
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = GUESS;
    ctx.beginPath();
    for (let i = 0; i <= count; i++) ctx.lineTo(plot.px(TRIP * i / SAMPLES), plot.py(positionAt(TRIP * i / SAMPLES)));
    for (let i = count; i >= 0; i--) ctx.lineTo(plot.px(TRIP * i / SAMPLES), plot.py(chain.kmAt(TRIP * i / SAMPLES)));
    ctx.fill('evenodd');
    ctx.restore();
  }

  /* The miss at the end of the trip: on the graph, from where the chain says to where the car
     is; and beside the road, over the ghost and the car, how far one is from the other. */
  function drawMiss(plot) {
    const said = chain.kmAt(TRIP), real = positionAt(TRIP);
    const x = plot.px(TRIP);
    stroke(ctx, { color: GUESS, width: 5 }, () => {
      ctx.moveTo(x, plot.py(said));
      ctx.lineTo(x, plot.py(real));
    });
    tag(ctx, t('s3miss')(Math.abs(said - real)), plot.left + 6, plot.py(Math.max(said, real)) - 9, {
      color: GUESS, base: 'bottom', size: 14,
    });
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
    const ghost = comparing ? ghostAt(clock) : null;
    const running = comparing && clock < runSeconds();
    // a chain of few links is made behind its ghost; a longer one is there at once
    const chainHours = comparing ? (few() ? ghost.hours : TRIP) : 0;

    drawRoad(ctx, plot, MARKS);
    drawTimeAxis(ctx, plot, TICKS);
    if (comparing) {
      drawGap(plot, chainHours);
      drawChain(plot, chainHours);
    }
    if (running && !ghost.reading) {
      // the link the ghost is driving, thicker
      const from = chain.startOf(chain.linkAt(ghost.hours - 1e-6));
      stroke(ctx, { color: GUESS, width: 6, cap: 'round' }, () => {
        ctx.moveTo(plot.px(from), plot.py(chain.kmAt(from)));
        ctx.lineTo(plot.px(ghost.hours), plot.py(chain.kmAt(ghost.hours)));
      });
    }
    drawCurve(plot, carHours);
    if (comparing && few()) drawSpeeds(plot, ghost);
    if (comparing && !running) drawMiss(plot);
    drawCarAt(ctx, plot, positionAt(carHours), carHours, REAL);
    if (comparing) drawCarAt(ctx, plot, chain.kmAt(ghost.hours), ghost.hours, GUESS, true);

    const radius = Math.max(22, Math.min(44, 0.13 * Math.min(plot.right - plot.left, plot.bottom - plot.top)));
    // under the curve, at the right: neither the chain nor the curve ever goes there
    const dialX = plot.right - radius - 6;
    const dialY = plot.bottom - radius - big(3) - 16;
    drawSpeedometer(ctx, dialX, dialY, radius, comparing ? chain.readingAt(ghost.hours) : speedAt(carHours));
    if (running && ghost.reading) {
      // the speedometer is being read: a ring beats round it
      const beat = pulseAt(4 * time);
      stroke(ctx, { color: GUESS, width: 2.5, alpha: 0.95 - 0.4 * beat }, () => {
        ctx.arc(dialX, dialY, radius + 5 + 4 * beat, 0, TAU);
      });
    }
  }

  update();
  return { draw, translate: update, done: () => smoothSeen, guided: () => phase !== 'comparing' };
}
