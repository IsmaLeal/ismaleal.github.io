/* Stage 2 · the rule fails. The car changes speed, so the graph of its position against t is a
   curve. At the moment NOW the speedometer gives a speed, and the rule of three a straight line
   from there. The reader predicts with that line an hour ahead, then a minute, then a second:
   each time the graph is enlarged around the present, the car drives, and the miss is what is
   left between the line and the curve. The shorter the time, the smaller the miss.

   Enlarging is seen as such: a frame marks the piece of the graph that is going to fill it, and
   grows; the line and the curve already drawn stay on screen and are enlarged with it.

   Inside this file times are in hours from NOW and positions in km from where the car is at
   NOW, so that enlarging the graph is dividing the numbers of its range. */
import { clamp, mix, smoothStep } from '../math.js';
import { byId, createLead, createParts, say, setVisible } from '../dom.js';
import { COLOR, GUESS, REAL, big, clear, openCanvas, stroke } from '../draw.js';
import { NOW, SPEED_NOW, drawSpeedometer, positionAt, speedAt } from '../car.js';
import { drawCarAt, drawRoad, drawTimeAxis, placePlot, rangeBetween, roadMarks } from '../plot.js';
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
const AIM_SECONDS = 1.2;        // drawing the line of the first prediction
const ZOOM_SECONDS = 3.2;       // enlarging the graph, the wait before it included
const WAIT = 0.25;              // the part of it in which the frame shows up and the graph is still
const DRIVE_SECONDS = 3;        // the drive to the end of a prediction
const CURVE_POINTS = 80;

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
  let lastReached = false;      // has the reader ever selected the last prediction?
  const driven = [0, 0, 0];     // the drive of each prediction, from 0 to 1
  let driving = false;
  let aim = 1;                  // the graph going from `rangeFrom` to that of the selected prediction, from 0 to 1
  let rangeFrom = RANGES[0];
  let carFrom = 0;              // where the car was when the prediction was selected, in hours from NOW
  let lineReach = 0;            // how far the line of the rule of three has been drawn, in hours from NOW
  let curveReach = 0;           // how far the car has ever driven, in hours from NOW

  const isZoom = () => selected >= 0 && rangeFrom.t[1] !== RANGES[selected].t[1];
  const wait = () => (isZoom() ? WAIT : 0);
  /* How much of the way to the selected prediction is done, from 0 to 1, once the wait is over. */
  const progress = () => smoothStep((aim - wait()) / (1 - wait()));
  const rangeNow = () => (selected < 0 ? RANGES[0] : rangeBetween(rangeFrom, RANGES[selected], progress()));
  /* The time of the car, in hours from NOW. During the wait it goes back to where the selected
     prediction left it. */
  function carHoursNow() {
    if (selected < 0) return (arrival - 1) * NOW;
    const target = HORIZONS[selected].ahead * driven[selected];
    return aim < wait() ? mix(carFrom, target, smoothStep(aim / wait())) : target;
  }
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
    else if (selected === 0) {
      // the hour: one sentence, from the button to the end of the drive; then, in a paragraph of
      // its own, what the button that comes with it is for
      say(line, 's2brake', missOf(0));
      if (driven[0] === 1) {
        const more = document.createElement('span');
        more.className = 'more';
        say(more, 's2shorter');
        line.append(more);
      }
    }
    else if (driven[selected] < 1) say(line, 's2rule', SPEED_NOW, t(HORIZONS[selected].key), SPEED_NOW * HORIZONS[selected].ahead);
    // once the reader has been at the shortest time, a longer one does not miss by "only" so much
    else if (lastReached && selected < HORIZONS.length - 1) say(line, 's2missed', t(HORIZONS[selected].key), missOf(selected));
    else say(line, 's2miss', missOf(selected));
    parts();
  }

  /* The prediction with this index comes on screen; -1: none. */
  function select(index) {
    carFrom = carHoursNow();
    rangeFrom = rangeNow();
    selected = index;
    if (index === HORIZONS.length - 1) lastReached = true;
    aim = index < 0 ? 1 : 0;
  }
  /* The parts: before the drive up to now; now; and for each prediction, asked and then driven. */
  const parts = createParts('s2', {
    canBack: () => arrival > 0,
    canOn: () => !(selected === HORIZONS.length - 1 && driven[selected] === 1),
    back() {
      if (selected >= 0 && driven[selected] > 0) driven[selected] = 0;
      else if (selected >= 0) select(selected - 1);
      else arrival = 0;
      arriving = false;
      driving = false;
      update();
    },
    on() {
      if (arrival < 1) arrival = 1;
      else if (selected < 0) select(0);
      else if (driven[selected] < 1) driven[selected] = 1;
      else select(selected + 1);
      arriving = false;
      driving = false;
      update();
    },
  });
  goButton.addEventListener('click', () => {
    if (arrival === 0) arriving = true;
    else driving = true;
    update();
  });
  horizonButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (index === selected) return;
      select(index);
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
    aim = Math.min(1, aim + dt / (isZoom() ? ZOOM_SECONDS : AIM_SECONDS));
    if (driving) {
      driven[selected] = Math.min(1, driven[selected] + dt / DRIVE_SECONDS);
      driving = driven[selected] < 1;
      if (!driving) update();
    }
  }

  function drawCurve(plot, from, to, alpha = 1) {
    if (to <= from) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(plot.left, 0, view.width, plot.bottom);    // what the graph leaves behind as it grows is not drawn
    ctx.clip();
    stroke(ctx, { color: REAL, width: 3, cap: 'round', join: 'round', alpha }, () => {
      for (let i = 0; i <= CURVE_POINTS; i++) {
        const hours = mix(from, to, i / CURVE_POINTS);
        ctx.lineTo(plot.px(hours), plot.py(placeAt(hours)));
      }
    });
    ctx.restore();
  }

  /* The piece of the graph that fills it after being enlarged (or filled it before being
     reduced), as a frame that grows with the graph and fades as it reaches its edges. */
  function drawZoomFrame(plot) {
    if (!isZoom() || aim === 1) return;
    const target = RANGES[selected];
    const piece = target.t[1] < rangeFrom.t[1] ? target : rangeFrom;
    const shown = Math.min(1, aim / (0.5 * WAIT)) * Math.min(1, (1 - aim) / 0.12);
    const left = Math.max(plot.px(piece.t[0]), plot.left);
    const bottom = Math.min(plot.py(piece.x[0]), plot.bottom);
    const right = plot.px(piece.t[1]);
    const top = plot.py(piece.x[1]);
    stroke(ctx, { color: COLOR.ink, width: 1.5, alpha: 0.9 * shown }, () => {
      ctx.rect(left, top, right - left, bottom - top);
    });
    if (aim < WAIT) {
      // a ring that closes on the frame while the graph is still: this is where to look
      const closing = smoothStep(aim / WAIT);
      const radius = mix(70, Math.hypot(right - left, bottom - top) / 2 + 4, closing);
      stroke(ctx, { color: COLOR.ink, width: 1.5, alpha: 0.7 * closing }, () => {
        ctx.arc((left + right) / 2, (top + bottom) / 2, radius, 0, 2 * Math.PI);
      });
    }
  }

  function draw(dt) {
    advance(dt);
    clear(view);
    const range = rangeNow();
    const plot = placePlot(view, range);
    const horizon = HORIZONS[selected];
    const carHours = carHoursNow();
    // where the ghost car of the selected prediction is, in hours from NOW
    const ghostHours = selected < 0 ? 0 : horizon.ahead * (driven[selected] > 0 ? 1 : progress());
    lineReach = Math.max(lineReach, ghostHours);
    curveReach = Math.max(curveReach, carHours);

    drawRoad(ctx, plot, roadMarks(range.x));
    const ticks = [];
    if (arrival === 1) ticks.push({ t: 0, text: t('now') });
    // the marks of the longer predictions already seen leave by the right as the graph is enlarged
    HORIZONS.forEach(({ ahead, tick }, index) => {
      const seen = index === selected || (index < selected && driven[index] === 1);
      const clearOfNow = plot.px(ahead) - plot.px(0) > big(48);      // or its words would lie on those of "now"
      if (seen && ahead <= range.t[1] && clearOfNow) ticks.push({ t: ahead, text: tick, color: GUESS });
    });
    drawTimeAxis(ctx, plot, ticks);

    // the line of the rule of three is one and the same for every prediction
    const lineEnd = Math.min(lineReach, range.t[1]);
    if (lineEnd > 0) {
      stroke(ctx, { color: GUESS, width: 2, dash: [6, 5], cap: 'round' }, () => {
        ctx.moveTo(plot.px(0), plot.py(0));
        ctx.lineTo(plot.px(lineEnd), plot.py(SPEED_NOW * lineEnd));
      });
    }
    // what the car drove in an earlier prediction stays, fainter, ahead of the car
    drawCurve(plot, Math.max(0, carHours), Math.min(curveReach, range.t[1]), 0.3);
    drawCurve(plot, Math.max(-NOW, range.t[0]), carHours);
    HORIZONS.forEach(({ ahead }, index) => {
      if (driven[index] < 1 || ahead > range.t[1] || (index !== selected && aim === 1)) return;
      // the miss: from where the car got to, to where the line said
      stroke(ctx, { color: GUESS, width: 5, alpha: index === selected ? 1 : 0.5 }, () => {
        ctx.moveTo(plot.px(ahead), plot.py(placeAt(ahead)));
        ctx.lineTo(plot.px(ahead), plot.py(SPEED_NOW * ahead));
      });
    });
    drawZoomFrame(plot);
    drawCarAt(ctx, plot, placeAt(carHours), carHours, REAL);
    if (horizon) drawCarAt(ctx, plot, SPEED_NOW * ghostHours, ghostHours, GUESS, true);

    const radius = clamp(0.2 * Math.min(plot.right - plot.left, plot.bottom - plot.top), 36, 92);
    // under the curve, at the right, where nothing else is ever drawn
    drawSpeedometer(ctx, plot.right - radius - 6, plot.bottom - 0.55 * radius - 2 * big(Math.max(14, radius / (3.4 * big(1)))) - 6, radius, speedAt(NOW + carHours));
  }

  update();
  return { draw, translate: update, done: () => driven[2] === 1, guided: () => !lastReached };
}
