/* Stage 6 · two things change my temperature. The mountain road of stage 5, and on it the car with
   a thermometer. The temperature depends on two things: the hour (the sun, which the reader drags
   along its line in the sky) and the place (a car, which the reader drags along the road). Under
   the scene, two graphs: the temperature against the hour, and against the place. Each drag draws
   its curve.

   The parts, one after another with the button "go on"; nothing changes without a press:
     hour    the car is held still (a padlock) and the reader drags the sun: the drag draws the
             curve of the temperature against the hour
     place   the sun is held still and the reader drags a ghost of the car, with its own small
             thermometer, along the road; the car does not move: same hour, another place. The
             drag draws the curve of the temperature against the place
     names   on each curve, the small straight piece at the point, and the name of its slope:
             ∂T/∂t and ∂T/∂x. The reader drags the sun or the car; the name of what moves is
             lit, the other is dim, with the padlock of what is held still
     task    both are free, and the thermometer has a mark at the level it had: the reader moves
             the hour and the place so that the thermometer stays on the mark

   The temperature is one piece that depends on the hour plus one that depends on the place, and
   neither is a straight line: it warms fast in the morning and slowly later, and the cold comes
   faster the higher the road is. So a slope is of one moment and one place, as in stages 4 and 5.

   What is of the hour is drawn in the colour ALONG_T, what is of the place in the colour REAL:
   the colours of the cuts along y and along x of stage 8. */
import { TAU, clamp, mix } from '../math.js';
import { byId, createLead, createParts, pointerPosition, say, setVisible } from '../dom.js';
import { COLOR, REAL, big, clear, dot, drawLock, label, openCanvas, pulseAt, stroke } from '../draw.js';
import { positionAt, speedAt } from '../car.js';
import { placePlot } from '../plot.js';
import { drawSideCar } from './s5-slope.js';
import { t } from '../i18n.js';

const ALONG_T = '#E1AFED';      // --a3 of ../../outreach.css
const RANGE = { t: [0, 2.1], x: [0, 105] };     // along the ground, km; the height, m
const ROAD_END = 2;             // km
const DAWN = 8, NOON = 14;      // hours of the day: the two ends of the line of the sun
const AT_DAWN = 10;             // °C at the foot of the road at DAWN
const WARMED = 12;              // °C warmer at NOON than at DAWN, anywhere
const EARLY = 0.45;             // how much of the warming comes early: larger, earlier
const COOLED = 12;              // °C colder at the end of the road than at its foot, at any hour
const HIGHER = 1.8;             // how much faster the cold comes higher up: 1 would be a straight line
const warming = (hour) => WARMED * (1 - Math.exp(-EARLY * (hour - DAWN))) / (1 - Math.exp(-EARLY * (NOON - DAWN)));
const cooling = (place) => -COOLED * (place / ROAD_END) ** HIGHER;
const temperature = (hour, place) => AT_DAWN + warming(hour) + cooling(place);
const COLDEST = AT_DAWN - COOLED, WARMEST = AT_DAWN + WARMED;

const SAMPLES = 120;
const SUN = 11;                 // px: the radius of the sun
const GRAB_REACH = 50;          // px
const ENOUGH_HOURS = 2;         // how much of each curve the reader must draw before going on
const ENOUGH_KM = 0.8;
const CAR_AT = 0.5;             // km: where the car stands while it is held still
const TASK = { hour: DAWN + 0.6, place: 0.25, near: 0.5, hours: 1.5, km: 0.4 };   // the task: where it starts, how near the mark counts (°C), and how far both must have gone
const PIECE = 26;               // px: half the length of the straight piece on a curve
const MOMENTS = ['hour', 'place', 'names', 'task'];
const COLD = [150, 190, 235], WARM = [254, 172, 158];      // the colours of the coldest and of the warmest

const shade = (degrees, alpha = 1) => {
  const u = clamp((degrees - COLDEST) / (WARMEST - COLDEST), 0, 1);
  return `rgba(${COLD.map((cold, i) => Math.round(mix(cold, WARM[i], u))).join(', ')}, ${alpha})`;
};

export default function setup() {
  const view = openCanvas('c6');
  const { ctx, element } = view;
  const line = byId('s6line');
  const nextButton = byId('s6next');
  const lead = createLead('s6');

  let moment = 0;               // index in MOMENTS
  let hour = DAWN;              // where the sun is
  let carAt = CAR_AT;           // km: where the car is
  let ghostAt = CAR_AT;         // km: where the ghost of the car is, in the part of the place
  let drawnHours = null;        // [from, to]: the hours the sun has been through
  let drawnPlaces = null;       // [from, to]: the places the ghost has been through
  let moved = { sun: false, car: false };      // what the reader has dragged in this part
  let lastMoved = null;         // 'sun' or 'car': what the reader dragged last
  let mark = null;              // °C: the mark on the thermometer, in the task
  let kept = false;             // has the reader done the task?
  let grabbed = null;           // { what: 'sun' | 'car', offset } while dragging
  let time = 0;

  const name = () => MOMENTS[moment];
  const last = () => moment === MOMENTS.length - 1;
  const from = (other) => moment >= MOMENTS.indexOf(other);
  const span = (drawn) => (drawn ? drawn[1] - drawn[0] : 0);
  const canGoOn = () => (name() === 'hour' ? span(drawnHours) >= ENOUGH_HOURS
    : name() === 'place' ? span(drawnPlaces) >= ENOUGH_KM
      : name() === 'names' ? moved.sun && moved.car : false);
  /* Where the thing the reader drags along the road is: the ghost, or the car. */
  const roadAt = () => (name() === 'place' ? ghostAt : carAt);
  const free = (what) => (what === 'sun' ? name() !== 'place' : name() !== 'hour');

  /* Where everything goes: the line of the sun at the top, under it the mountain, and under the
     mountain the two graphs side by side. */
  function layout() {
    const plot = placePlot(view, RANGE);
    const all = plot.bottom - plot.top;
    const graphHigh = clamp(0.32 * all, 70, 190);
    const floor = plot.bottom - graphHigh - 34;        // the ground of the mountain
    const sunY = plot.top + SUN + 6;
    const peak = sunY + SUN + 2.2 * big(14) + 6;       // the height on the canvas of 100 m
    const gap = 30, wide = (plot.right - plot.left - gap) / 2;
    const graph = (left, range) => ({
      left, right: left + wide, top: plot.bottom - graphHigh, bottom: plot.bottom - 4,
      px: (value) => left + wide * (value - range[0]) / (range[1] - range[0]),
      py: (degrees) => mix(plot.bottom - 4, plot.bottom - graphHigh + 8, (degrees - COLDEST) / (WARMEST - COLDEST)),
    });
    return {
      plot, sunY, floor,
      px: plot.px,
      py: (metres) => floor - (floor - peak) * metres / 100,
      sunX: (h) => mix(plot.left + SUN, plot.right - SUN, (h - DAWN) / (NOON - DAWN)),
      hours: graph(plot.left, [DAWN, NOON]),
      places: graph(plot.left + wide + gap, [0, ROAD_END]),
    };
  }

  function update() {
    setVisible(nextButton, canGoOn());
    lead(canGoOn() ? nextButton : undefined);
    say(line, 's6' + name());
    parts();
  }

  const parts = createParts('s6', {
    canBack: () => moment > 0,
    canOn: () => !last(),
    back: () => goTo(moment - 1),
    on: () => goTo(moment + 1),
  });
  nextButton.addEventListener('click', () => goTo(moment + 1));
  /* A part begins, as it is the first time it is reached. */
  function goTo(index) {
    moment = Math.max(0, Math.min(MOMENTS.length - 1, index));
    moved = { sun: false, car: false };
    lastMoved = null;
    grabbed = null;
    kept = false;
    mark = null;
    if (name() === 'hour') {
      hour = DAWN;
      carAt = CAR_AT;
      drawnHours = null;
      drawnPlaces = null;
    } else if (name() === 'place') {
      carAt = CAR_AT;
      ghostAt = CAR_AT;
      drawnPlaces = null;
    } else if (name() === 'task') {
      hour = TASK.hour;
      carAt = TASK.place;
      mark = temperature(hour, carAt);
    }
    update();
  }

  /* ---------- dragging the sun and the car ---------- */

  const widen = (drawn, value) => (drawn ? [Math.min(drawn[0], value), Math.max(drawn[1], value)] : [value, value]);

  function move(what, x) {
    const { plot } = layout();
    const before = canGoOn(), keptBefore = kept;
    if (what === 'sun') {
      hour = clamp(mix(DAWN, NOON, (x - plot.left - SUN) / (plot.right - plot.left - 2 * SUN)), DAWN, NOON);
      if (name() === 'hour') drawnHours = widen(drawnHours, hour);
    } else {
      const at = clamp(mix(RANGE.t[0], RANGE.t[1], (x - plot.left) / (plot.right - plot.left)), 0, ROAD_END);
      if (name() === 'place') {
        ghostAt = at;
        drawnPlaces = widen(drawnPlaces, at);
      } else carAt = at;
    }
    moved[what] = true;
    lastMoved = what;
    // the task is done once both have gone far and the thermometer is on its mark
    if (name() === 'task' && Math.abs(hour - TASK.hour) >= TASK.hours && Math.abs(carAt - TASK.place) >= TASK.km
      && Math.abs(temperature(hour, carAt) - mark) <= TASK.near) kept = true;
    if (before !== canGoOn() || keptBefore !== kept) update();
  }
  element.addEventListener('pointerdown', (event) => {
    const [x, y] = pointerPosition(element, event);
    const { sunY, sunX, px } = layout();
    // in the sky the finger takes the sun, lower the car; if only one is free, that one
    let what = y < sunY + SUN + 14 ? 'sun' : 'car';
    if (!free(what)) what = what === 'sun' ? 'car' : 'sun';
    const at = what === 'sun' ? sunX(hour) : px(roadAt());
    // near it the drag is relative; anywhere else it comes under the finger
    const offset = Math.abs(x - at) < GRAB_REACH ? at - x : 0;
    grabbed = { what, offset };
    element.setPointerCapture?.(event.pointerId);
    if (offset === 0) move(what, x);
  });
  element.addEventListener('pointermove', (event) => {
    if (grabbed === null) return;
    move(grabbed.what, pointerPosition(element, event)[0] + grabbed.offset);
  });
  for (const end of ['pointerup', 'pointercancel']) {
    element.addEventListener(end, () => {
      grabbed = null;
    });
  }

  /* ---------- drawing ---------- */

  /* The mountain, coloured by its temperature at this hour, the road on it, the ground with its
     letter x and the line of the sun with its letter t. */
  function drawMountain({ plot, px, py, floor, sunY }) {
    const paint = ctx.createLinearGradient(px(0), 0, px(ROAD_END), 0);
    for (let i = 0; i <= 8; i++) paint.addColorStop(i / 8, shade(temperature(hour, ROAD_END * i / 8), 0.55));
    ctx.save();
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.moveTo(px(0), floor);
    for (let i = 0; i <= SAMPLES; i++) ctx.lineTo(px(ROAD_END * i / SAMPLES), py(positionAt(ROAD_END * i / SAMPLES)));
    ctx.lineTo(px(ROAD_END), floor);
    ctx.fill();
    ctx.restore();
    stroke(ctx, { color: REAL, width: 3, cap: 'round', join: 'round' }, () => {
      for (let i = 0; i <= SAMPLES; i++) ctx.lineTo(px(ROAD_END * i / SAMPLES), py(positionAt(ROAD_END * i / SAMPLES)));
    });
    stroke(ctx, { color: REAL, width: 1.6, alpha: 0.8 }, () => {
      ctx.moveTo(plot.left, floor);
      ctx.lineTo(plot.right, floor);
    });
    stroke(ctx, { color: ALONG_T, width: 1.6, alpha: 0.8 }, () => {
      ctx.moveTo(plot.left, sunY);
      ctx.lineTo(plot.right, sunY);
    });
    const letter = { size: 15, base: 'middle', italic: true, alpha: 1 };
    label(ctx, 'x', plot.right + 3, floor, { ...letter, color: REAL });
    label(ctx, 't', plot.right + 3, sunY, { ...letter, color: ALONG_T });
  }

  /* The sun on its line, with the hour under it; a ring pulses around it while it is the thing
     to move, and a padlock is beside it while it is held still. */
  function drawSun({ plot, sunY, sunX }) {
    const x = sunX(hour);
    stroke(ctx, { color: ALONG_T, width: 2, cap: 'round' }, () => {
      for (let ray = 0; ray < 8; ray++) {
        const angle = TAU * ray / 8;
        ctx.moveTo(x + (SUN + 3) * Math.cos(angle), sunY + (SUN + 3) * Math.sin(angle));
        ctx.lineTo(x + (SUN + 7) * Math.cos(angle), sunY + (SUN + 7) * Math.sin(angle));
      }
    });
    dot(ctx, x, sunY, SUN, ALONG_T);
    const atLeft = x + SUN + 70 > plot.right;
    label(ctx, t('clock')(hour), x + (atLeft ? -1 : 1) * (SUN + 12), sunY + SUN + 0.9 * big(14), {
      size: 14, color: ALONG_T, align: atLeft ? 'right' : 'left', alpha: 1,
    });
    if (!free('sun')) drawLock(ctx, x + (atLeft ? 1 : -1) * (SUN + 20), sunY, 15, ALONG_T);
    if (!free('sun') || moved.sun) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: ALONG_T, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(x, sunY, SUN + 10 + 6 * beat, 0, TAU);
    });
  }

  /* The car on the road; held still, it has a padlock. In the part of the place, also its ghost,
     which the reader drags, with a small thermometer of its own over it. */
  function drawCars({ px, py }) {
    const draw = (at, alpha) => {
      const slope = speedAt(at) * (py(0) - py(1)) / (px(1) - px(0));
      drawSideCar(ctx, px(at), py(positionAt(at)), -Math.atan(slope), alpha);
    };
    const carX = px(carAt), carY = py(positionAt(carAt));
    if (name() === 'place') {
      draw(carAt, 1);
      draw(ghostAt, 0.55);
      // the thermometer of the ghost
      const x = px(ghostAt), foot = py(positionAt(ghostAt)) - 30, high = 30;
      const degrees = temperature(hour, ghostAt);
      const level = mix(foot, foot - high, clamp((degrees - COLDEST) / (WARMEST - COLDEST), 0, 1));
      stroke(ctx, { color: COLOR.ink, width: 7, alpha: 0.3, cap: 'round' }, () => {
        ctx.moveTo(x, foot - high);
        ctx.lineTo(x, foot);
      });
      stroke(ctx, { color: shade(degrees), width: 4, cap: 'round' }, () => {
        ctx.moveTo(x, level);
        ctx.lineTo(x, foot);
      });
      dot(ctx, x, foot + 3, 6, shade(degrees));
    } else draw(carAt, 1);
    if (name() === 'hour') drawLock(ctx, carX, carY - 34, 15, REAL);
    if (!free('car') || moved.car) return;
    const x = px(roadAt()), y = py(positionAt(roadAt()));
    const beat = pulseAt(time);
    stroke(ctx, { color: REAL, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(x, y - 10, 26 + 6 * beat, 0, TAU);
    });
  }

  /* The thermometer of the car, in a tall box at the left of the mountain. In the task it has
     the mark of the level it had; on the mark, the mark is lit. */
  function drawThermometer({ plot, sunY, floor }) {
    const degrees = temperature(hour, carAt);
    const wide = clamp(plot.left - 12, 70, 120);
    const left = Math.max(3, plot.left - 8 - wide);
    const high = Math.min(floor - sunY - SUN - 6, 300);
    const top = floor - high;
    ctx.save();
    ctx.fillStyle = COLOR.bg;
    ctx.beginPath();
    ctx.roundRect(left, top, wide, high, 8);
    ctx.fill();
    ctx.restore();
    stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.85 }, () => {
      ctx.roundRect(left, top, wide, high, 8);
    });
    const tubeX = left + 0.5 * wide;
    const tubeTop = top + 0.1 * high, tubeBottom = top + 0.78 * high;
    const bulb = 8;
    const levelOf = (value) => mix(tubeBottom, tubeTop, clamp((value - COLDEST) / (WARMEST - COLDEST), 0, 1));
    stroke(ctx, { color: COLOR.ink, width: 2.2 * bulb * 0.6, alpha: 0.3, cap: 'round' }, () => {
      ctx.moveTo(tubeX, tubeTop);
      ctx.lineTo(tubeX, tubeBottom);
    });
    stroke(ctx, { color: shade(degrees), width: 2.2 * bulb * 0.4, cap: 'round' }, () => {
      ctx.moveTo(tubeX, levelOf(degrees));
      ctx.lineTo(tubeX, tubeBottom + bulb);
    });
    dot(ctx, tubeX, tubeBottom + bulb, bulb, shade(degrees));
    if (mark === null) return;
    const on = Math.abs(degrees - mark) <= TASK.near, y = levelOf(mark);
    stroke(ctx, { color: COLOR.ink, width: on ? 3.5 : 2, alpha: on ? 1 : 0.7, cap: 'round' }, () => {
      ctx.moveTo(left + 0.14 * wide, y);
      ctx.lineTo(left + 0.86 * wide, y);
    });
  }

  /* One graph: the temperature against the hour, or against the place. Its curve where the
     reader has drawn it and, once the names have come, whole; the point of now on it; then the
     small straight piece at the point and the name of its slope. */
  function drawGraph(box, { color, letter, range, drawn, at, value, slope, what }) {
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.6 }, () => {
      ctx.moveTo(box.left, box.top);
      ctx.lineTo(box.left, box.bottom);
    });
    stroke(ctx, { color, width: 1.6, alpha: 0.85 }, () => {
      ctx.moveTo(box.left, box.bottom);
      ctx.lineTo(box.right, box.bottom);
    });
    label(ctx, 'T', box.left - 5, box.top + 2, { size: 14, italic: true, align: 'right', base: 'top', alpha: 1 });
    label(ctx, letter, box.right + 3, box.bottom, { size: 14, italic: true, base: 'middle', color, alpha: 1 });
    const curve = (start, end, alpha) => {
      if (end - start <= 0) return;
      stroke(ctx, { color, width: 3, alpha, cap: 'round', join: 'round' }, () => {
        for (let i = 0; i <= 60; i++) {
          const u = mix(start, end, i / 60);
          const place = [box.px(u), box.py(value(u))];
          if (i) ctx.lineTo(...place);
          else ctx.moveTo(...place);
        }
      });
    };
    if (from('names')) curve(range[0], range[1], 1);
    else if (drawn) curve(drawn[0], drawn[1], 1);
    if (!from('names') && !drawn) return;
    const x = box.px(at), y = box.py(value(at));
    if (from('names')) {
      // the straight piece: as steep as the curve at the point
      const rise = slope(at) * (box.py(1) - box.py(0)) / (box.px(range[0] + 1) - box.px(range[0]));
      const long = Math.hypot(1, rise);
      stroke(ctx, { color: COLOR.ink, width: 3.2, cap: 'round' }, () => {
        ctx.moveTo(x - PIECE / long, y - PIECE * rise / long);
        ctx.lineTo(x + PIECE / long, y + PIECE * rise / long);
      });
      // its name; lit while its thing is the one that moves, dim and with the padlock of the other while it is held still
      const lit = lastMoved === what, held = name() === 'names' && lastMoved !== null && !lit;
      const size = lit ? 21 : 17, alpha = held ? 0.45 : 1;
      // written in one line over the graph, where no curve passes
      const middle = (box.left + box.right) / 2, nameY = box.top - 9;
      const options = { size, italic: true, alpha, base: 'middle' };
      label(ctx, '∂T/', middle, nameY, { ...options, align: 'right' });
      label(ctx, `∂${letter}`, middle + 1, nameY, { ...options, color });
      if (held) drawLock(ctx, middle + 1.5 * big(size) + 12, nameY - 2, 14, color);
    }
    dot(ctx, x, y, 6, COLOR.bg);
    dot(ctx, x, y, 4.5, color);
  }

  function draw(dt) {
    time += dt;
    clear(view);
    const where = layout();
    drawMountain(where);
    drawThermometer(where);
    drawSun(where);
    drawCars(where);
    const place = roadAt();
    drawGraph(where.hours, {
      color: ALONG_T, letter: 't', range: [DAWN, NOON], drawn: drawnHours, at: hour, what: 'sun',
      value: (h) => temperature(h, carAt),
      slope: (h) => (temperature(h + 0.01, carAt) - temperature(h - 0.01, carAt)) / 0.02,
    });
    if (!from('place')) return;
    drawGraph(where.places, {
      color: REAL, letter: 'x', range: [0, ROAD_END], drawn: drawnPlaces, at: place, what: 'car',
      value: (x) => temperature(hour, x),
      slope: (x) => (temperature(hour, x + 0.005) - temperature(hour, Math.max(0, x - 0.005))) / (x + 0.005 - Math.max(0, x - 0.005)),
    });
  }

  update();
  return {
    draw,
    translate: update,
    done: () => kept,
    guided: () => !last(),
  };
}
