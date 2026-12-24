/* Stage 2 · the rule fails. The car changes speed, so the graph of its position against t is a
   curve. At the moment NOW the speedometer gives a speed, and the rule of three a straight line
   from there. The reader predicts with that line an hour ahead, then a minute, then a second:
   each time the graph is enlarged around the present, the car drives, and the miss is what is
   left between the line and the curve. The shorter the time, the smaller the miss.

   Inside this file times are in hours from NOW and positions in km from where the car is at
   NOW, so that enlarging the graph is dividing the numbers of its range. */
import { clamp, mix, smoothStep } from '../math.js';
import { byId, createLead, say, setVisible } from '../dom.js';
import { GUESS, REAL, big, clear, openCanvas, stroke } from '../draw.js';
import { NOW, SPEED_NOW, drawSpeedometer, positionAt, speedAt } from '../car.js';
import { drawCarAt, drawRoad, drawTimeAxis, placePlot } from '../plot.js';
import { t } from '../i18n.js';

const placeAt = (hours) => positionAt(NOW + hours) - positionAt(NOW);

/* The three predictions: how far ahead in hours, the name of the button, the mark on the axis. */
const HORIZONS = [
  { ahead: 1, key: 'hour', tick: '1 h' },
  { ahead: 1 / 60, key: 'minute', tick: '1 min' },
  { ahead: 1 / 3600, key: 'second', tick: '1 s' },
];
/* What the graph shows for each: the whole trip for the hour; for the others the prediction and
   a little of the past, which is the same picture divided by 60 and by 3600. */
const BEHIND = 0.35, BEYOND = 1.1;     // in times the time ahead
const RANGES = HORIZONS.map(({ ahead }, index) => ({
  t: [index === 0 ? -NOW : -BEHIND * ahead, BEYOND * ahead],
  x: [index === 0 ? placeAt(-NOW) : -BEHIND * SPEED_NOW * ahead, BEYOND * SPEED_NOW * ahead],
}));

const ARRIVE_SECONDS = 3;       // the drive up to NOW
const AIM_SECONDS = 1.2;        // enlarging the graph and drawing the line
const DRIVE_SECONDS = 3;        // the drive to the end of a prediction
const CURVE_POINTS = 80;

/* The range that is `u` of the way from one to another, each edge by equal ratios: that is how
   something enlarged looks on its way. */
function rangeBetween(from, to, u) {
  const edge = (a, b) => Math.sign(b) * Math.exp(mix(Math.log(Math.abs(a)), Math.log(Math.abs(b)), u));
  return {
    t: [edge(from.t[0], to.t[0]), edge(from.t[1], to.t[1])],
    x: [edge(from.x[0], to.x[0]), edge(from.x[1], to.x[1])],
  };
}

/* The marks of a road that shows this range of km: round distances from the car, named ahead of it. */
function roadMarks([from, to]) {
  const rough = (to - from) / 3.5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = power * [1, 2, 5, 10].find((digit) => digit * power >= rough);
  const marks = [];
  for (let count = Math.ceil(from / step); count * step <= to; count++) {
    marks.push({ km: count * step, text: count > 0 ? t('distance')(count * step) : '' });
  }
  return marks;
}

export default function setup() {
  const view = openCanvas('c2');
  const { ctx } = view;
  const line = byId('s2line');
  const goButton = byId('s2go');
  const horizonButtons = HORIZONS.map(({ key }) => byId('s2' + key));
  const lead = createLead('s2');

  let arrival = 0;              // the drive up to NOW, from 0 to 1
  let arriving = false;
  let selected = -1;            // the prediction on screen: an index of HORIZONS, or none yet
  const driven = [0, 0, 0];     // the drive of each prediction, from 0 to 1
  let driving = false;
  let aim = 1;                  // the graph going from `rangeFrom` to that of the selected prediction, from 0 to 1
  let rangeFrom = RANGES[0];

  const rangeNow = () => (selected < 0 ? RANGES[0] : rangeBetween(rangeFrom, RANGES[selected], smoothStep(aim)));
  const missOf = (index) => SPEED_NOW * HORIZONS[index].ahead - placeAt(HORIZONS[index].ahead);

  function update() {
    const moving = arriving || driving;
    const canGo = !moving && (arrival === 0 || (selected >= 0 && driven[selected] === 0));
    setVisible(goButton, canGo);
    let next;                   // the first prediction not seen yet, once the one before it has been
    horizonButtons.forEach((button, index) => {
      const open = arrival === 1 && (index === 0 || driven[index - 1] === 1);
      setVisible(button, open);
      button.disabled = moving;
      button.setAttribute('aria-pressed', index === selected ? 'true' : 'false');
      if (open && driven[index] === 0 && index !== selected) next = button;
    });
    lead(canGo ? goButton : moving ? undefined : next);

    if (arrival < 1) say(line, 's2start');
    else if (selected < 0) say(line, 's2now', SPEED_NOW);
    else if (driven[selected] < 1) say(line, 's2rule', SPEED_NOW, t(HORIZONS[selected].key), SPEED_NOW * HORIZONS[selected].ahead);
    else say(line, 's2miss', missOf(selected));
  }

  goButton.addEventListener('click', () => {
    if (arrival === 0) arriving = true;
    else driving = true;
    update();
  });
  horizonButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (index === selected) return;
      rangeFrom = rangeNow();
      selected = index;
      aim = 0;
      update();
    });
  });

  /* ---------- drawing ---------- */

  function advance(dt) {
    if (arriving) {
      arrival = Math.min(1, arrival + dt / ARRIVE_SECONDS);
      arriving = arrival < 1;
      if (!arriving) update();
    }
    aim = Math.min(1, aim + dt / AIM_SECONDS);
    if (driving) {
      driven[selected] = Math.min(1, driven[selected] + dt / DRIVE_SECONDS);
      driving = driven[selected] < 1;
      if (!driving) update();
    }
  }

  function drawCurve(plot, from, to) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(plot.left, 0, view.width, plot.bottom);    // what the graph leaves behind as it grows is not drawn
    ctx.clip();
    stroke(ctx, { color: REAL, width: 3, cap: 'round', join: 'round' }, () => {
      for (let i = 0; i <= CURVE_POINTS; i++) {
        const hours = mix(from, to, i / CURVE_POINTS);
        ctx.lineTo(plot.px(hours), plot.py(placeAt(hours)));
      }
    });
    ctx.restore();
  }

  function draw(dt) {
    advance(dt);
    clear(view);
    const range = rangeNow();
    const plot = placePlot(view, range);
    const horizon = HORIZONS[selected];
    // the time of the car, and how far the line of the prediction has been drawn, in hours from NOW
    const carHours = selected < 0 ? (arrival - 1) * NOW : horizon.ahead * driven[selected];
    const lineHours = selected < 0 ? 0 : horizon.ahead * (driven[selected] > 0 ? 1 : smoothStep(aim));

    drawRoad(ctx, plot, roadMarks(range.x));
    const ticks = [];
    if (arrival === 1) ticks.push({ t: 0, text: t('now') });
    if (horizon) ticks.push({ t: horizon.ahead, text: horizon.tick, color: GUESS });
    drawTimeAxis(ctx, plot, ticks);

    if (horizon) {
      stroke(ctx, { color: GUESS, width: 2, dash: [6, 5], cap: 'round' }, () => {
        ctx.moveTo(plot.px(0), plot.py(0));
        ctx.lineTo(plot.px(lineHours), plot.py(SPEED_NOW * lineHours));
      });
    }
    drawCurve(plot, Math.max(-NOW, range.t[0]), carHours);
    if (horizon && driven[selected] === 1) {
      // the miss: from where the car is to where the line said
      stroke(ctx, { color: GUESS, width: 5 }, () => {
        ctx.moveTo(plot.px(carHours), plot.py(placeAt(carHours)));
        ctx.lineTo(plot.px(carHours), plot.py(SPEED_NOW * carHours));
      });
    }
    drawCarAt(ctx, plot, placeAt(carHours), carHours, REAL);
    if (horizon) drawCarAt(ctx, plot, SPEED_NOW * lineHours, lineHours, GUESS, true);

    const radius = clamp(0.13 * Math.min(plot.right - plot.left, plot.bottom - plot.top), 22, 44);
    // under the curve, at the right, where nothing else is ever drawn
    drawSpeedometer(ctx, plot.right - radius - 6, plot.bottom - radius - big(14) - 16, radius, speedAt(NOW + carHours));
  }

  update();
  return { draw, translate: update, done: () => driven[2] === 1 };
}
