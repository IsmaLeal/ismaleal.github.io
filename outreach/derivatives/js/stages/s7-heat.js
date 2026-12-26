/* Stage 7 · two things change my temperature. The mountain road of stage 5, and on it the car with
   a thermometer. The temperature depends on two things: the hour (the sun, which the reader drags
   along its line in the sky) and the place (a car, which the reader drags along the road). Under
   the scene, two graphs: the temperature against the hour, and against the place. Each drag draws
   its curve.

   The parts, one after another. A part whose drag is done goes on to the next when the reader
   lets go, and nothing is put back: the next part begins where the reader left everything. Only
   before the task and before the hill, where the picture changes, a button is the way, and its
   words say what it brings ("a dare", "join the two curves"):
     drive   nothing is held still: the reader drags the car, and the hour goes on with the car, as
             on a real trip; the thermometer changes, and nothing says which of the two did it
     hour    the car is held still (a padlock) and the reader drags the sun: the drag draws the
             curve of the temperature against the hour
     place   the sun is held still and the reader drags the car: the drag draws the curve of the
             temperature against the place
     names   on each curve, the small straight piece at the point, and the name of its slope:
             ∂T/∂t and ∂T/∂x. The reader slides the point of each curve; the name of what moves
             is lit, the other is dim, with the padlock of what is held still
     task    both are free, and the thermometer has a mark at the level it had: the reader moves
             the hour and the place so that the thermometer stays on the mark
     hill    the temperature drawn as a ground: the hour one way, the place the other, the
             temperature as the height. It is a hill, and the two curves are its two cuts through
             the point of now. Three parts, as before: only the hour (the point goes along one
             cut, the place has a padlock), only the place (along the other cut), and both at
             once (a finger drags the point anywhere over the hill).
             This is the picture the next stage begins with: a hill with two directions

   The temperature is one piece that depends on the hour plus one that depends on the place, and
   neither is a straight line: it warms fast in the morning and slowly later, and the cold comes
   faster the higher the road is. So a slope is of one moment and one place, as in stages 4 and 5.

   What is of the hour is drawn in the colour ALONG_T, what is of the place in the colour REAL:
   the colours of the cuts along y and along x of stage 8. */
import { TAU, clamp, mix, smoothStep } from '../math.js';
import { byId, createLead, createParts, pointerPosition, setVisible, tell } from '../dom.js';
import { COLOR, REAL, big, clear, dot, drawLock, label, openCanvas, pulseAt, stroke } from '../draw.js';
import { positionAt, speedAt } from '../car.js';
import { placePlot } from '../plot.js';
import { drawSideCar } from './s5-slope.js';
import { setText, t } from '../i18n.js';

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
const PIECE = 0.3;              // of the width of a graph: half the length of the straight line that touches a curve
const MOMENTS = ['drive', 'hour', 'place', 'names', 'task', 'hillhour', 'hillplace', 'hillboth'];
const CHAINED = ['drive', 'hour', 'place', 'hillhour', 'hillplace'];      // these go on by themselves, their drag done and let go
const CAMERA = { yaw: -0.5, pitch: 0.5 };      // how the hill of the temperature is seen: as the hill of stage 8
// from where each part of the hill is seen: the side of what moves runs across, in front
const YAW = { hillhour: CAMERA.yaw, hillplace: CAMERA.yaw - (Math.PI / 2 + 2 * CAMERA.yaw), hillboth: -Math.PI / 4 };
const RISE_SECONDS = 3;                        // the two curves going to their places, and the hill growing from them
const FLOWN = 0.45;                            // of that time: the curves going to their places
const TURN_SECONDS = 1.2;                      // the camera going round to its next place
const MESH = 14;                // squares of that hill each way
const COLD = [150, 190, 235], WARM = [254, 172, 158];      // the colours of the coldest and of the warmest

const shade = (degrees, alpha = 1) => {
  const u = clamp((degrees - COLDEST) / (WARMEST - COLDEST), 0, 1);
  return `rgba(${COLD.map((cold, i) => Math.round(mix(cold, WARM[i], u))).join(', ')}, ${alpha})`;
};

export default function setup() {
  const view = openCanvas('c7');
  const { ctx, element } = view;
  const line = byId('s7line');
  const nextButton = byId('s7next');
  const lead = createLead('s7');

  let moment = 0;               // index in MOMENTS
  let hour = DAWN;              // where the sun is
  let carAt = 0;                // km: where the car is
  let driven = null;            // [from, to]: the places the car has been through on its drive
  let drawnHours = null;        // [from, to]: the hours the sun has been through
  let drawnPlaces = null;       // [from, to]: the places the car has been through with the sun held still
  let moved = { sun: false, car: false };      // what the reader has dragged in this part
  let lastMoved = null;         // 'sun' or 'car': what the reader dragged last
  let mark = null;              // °C: the mark on the thermometer, in the task
  let kept = false;             // has the reader done the task?
  let crossed = null;           // [from, to]: how far the point has gone in this part of the hill
  let roamed = false;           // has the reader dragged the point over the hill, both free, and let go?
  let yaw = CAMERA.yaw;         // from where the hill is seen now
  let risen = 1;                // 0..1: how far the passage from the two curves to the hill has gone
  let grabbed = null;           // { what: 'sun' | 'car', offset } while dragging
  let time = 0;

  const name = () => MOMENTS[moment];
  const last = () => moment === MOMENTS.length - 1;
  const from = (other) => moment >= MOMENTS.indexOf(other);
  const span = (drawn) => (drawn ? drawn[1] - drawn[0] : 0);
  /* Has the reader done what the part asks for? */
  const canGoOn = () => (name() === 'drive' ? span(driven) >= ENOUGH_KM
    : name() === 'hour' ? span(drawnHours) >= ENOUGH_HOURS
    : name() === 'place' ? span(drawnPlaces) >= ENOUGH_KM
      : name() === 'names' ? moved.sun && moved.car
        : name() === 'task' ? kept
          : name() === 'hillhour' ? span(crossed) >= ENOUGH_HOURS
            : name() === 'hillplace' ? span(crossed) >= ENOUGH_KM : false);
  /* Is the button "go on" the way on? Where the next part does not come by itself. */
  const pressing = () => canGoOn() && !CHAINED.includes(name());
  /* On the drive the sun is not held still, but only the car is dragged: the hour goes with the car. */
  const free = (what) => (what === 'sun' ? !['place', 'drive', 'hillplace'].includes(name()) : !['hour', 'hillhour'].includes(name()));
  const onHill = () => name().startsWith('hill');
  /* Does the ring say that this is the thing to move? Until the reader moves it; and where the words do not ask
     for it, again each time the reader lets it go before having moved it enough. */
  const toMove = (what) => free(what) && name() !== 'names'
    && (!moved[what] || (['drive', 'hour', 'place'].includes(name()) && grabbed === null && !canGoOn()));

  /* Where everything goes: the line of the sun at the top; under it the thermometer, in a box
     at the left, and the mountain; and under them the two graphs side by side, from one side of
     the canvas to the other. */
  function layout() {
    const whole = placePlot(view, RANGE);
    const boxWide = clamp(0.19 * view.width, 58, 120);      // the box of the thermometer
    const left = 3 + boxWide + 12;
    const plot = {
      ...whole, left, boxWide,
      px: (km) => left + (whole.right - left) * (km - RANGE.t[0]) / (RANGE.t[1] - RANGE.t[0]),
    };
    const all = plot.bottom - plot.top;
    const graphHigh = clamp(0.32 * all, 70, 190);
    const floor = plot.bottom - graphHigh - 34;        // the ground of the mountain
    const sunY = plot.top + SUN + 6;
    const peak = sunY + SUN + 2.2 * big(14) + 6;       // the height on the canvas of 100 m
    const first = big(14) + 10;                        // at the left of each graph, room for its letter T
    const gap = big(14) + 26, wide = (plot.right - first - gap) / 2;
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
      hours: graph(first, [DAWN, NOON]),
      places: graph(first + wide + gap, [0, ROAD_END]),
    };
  }

  function update() {
    setVisible(nextButton, pressing());
    if (pressing()) setText(nextButton, 's7go' + name());      // its words say what a press brings
    lead(pressing() ? nextButton : undefined);
    // where nothing comes by itself, a part whose drag has been done no longer says what to do
    const done = (name() === 'names' && canGoOn()) || (last() && roamed);
    tell(line, name() === 'task' && kept ? 's7kept' : 's7' + name() + (done ? 'Done' : ''));
    parts();
  }

  const parts = createParts('s7', {
    canBack: () => moment > 0,
    canOn: () => !last(),
    back: () => goTo(moment - 1),
    on: () => goTo(moment + 1),
    undo: {
      sign: () => JSON.stringify([moment, hour, carAt, moved, kept, roamed]),
      keep: () => ({ moment, hour, carAt, driven, drawnHours, drawnPlaces, moved, lastMoved, mark, done: kept, crossed, roamed }),
      restore(before) {
        ({ moment, hour, carAt, driven, drawnHours, drawnPlaces, moved, lastMoved, mark, done: kept, crossed, roamed } = before);
        grabbed = null;
        update();
      },
    },
  });
  nextButton.addEventListener('click', () => {
    parts.clear();
    goTo(moment + 1);
  });
  /* A part begins, as it is the first time it is reached. */
  function goTo(index) {
    const before = moment;
    moment = Math.max(0, Math.min(MOMENTS.length - 1, index));
    risen = 1;
    moved = { sun: false, car: false };
    lastMoved = null;
    grabbed = null;
    kept = false;
    crossed = null;
    roamed = false;
    mark = null;
    if (name() === 'drive') {
      hour = DAWN;
      carAt = 0;
      driven = null;
      drawnHours = null;
      drawnPlaces = null;
    } else if (name() === 'hour') {
      hour = DAWN;
      carAt = CAR_AT;
      drawnHours = null;
      drawnPlaces = null;
    } else if (name() === 'place') {
      carAt = CAR_AT;
      drawnPlaces = null;
    } else if (name() === 'hillhour') {
      // the point stays where the reader left it; coming on from the task, the hill is made from the two curves
      yaw = YAW.hillhour;
      if (before < moment) risen = 0;
    } else if (name() === 'task') {
      hour = TASK.hour;
      carAt = TASK.place;
      mark = temperature(hour, carAt);
    }
    update();
  }
  /* The part that follows begins where the reader has left everything: nothing is put back. */
  function chain() {
    moment++;
    moved = { sun: false, car: false };
    lastMoved = null;
    crossed = null;
    if (name() === 'hour') drawnHours = null;
    if (name() === 'place') drawnPlaces = null;
    update();
  }

  /* ---------- dragging the sun and the car ---------- */

  const widen = (drawn, value) => (drawn ? [Math.min(drawn[0], value), Math.max(drawn[1], value)] : [value, value]);

  /* The sun goes to this hour, or the car to this place. */
  function move(what, value) {
    const before = canGoOn(), keptBefore = kept;
    if (what === 'sun') {
      hour = clamp(value, DAWN, NOON);
      if (name() === 'hour') drawnHours = widen(drawnHours, hour);
    } else {
      carAt = clamp(value, 0, ROAD_END);
      if (name() === 'place') drawnPlaces = widen(drawnPlaces, carAt);
      if (name() === 'drive') {
        // on the drive the hour goes on with the car: dawn at the foot of the road, noon at its end
        hour = mix(DAWN, NOON, carAt / ROAD_END);
        driven = widen(driven, carAt);
      }
    }
    if (name() === 'hillhour' && what === 'sun') crossed = widen(crossed, hour);
    if (name() === 'hillplace' && what === 'car') crossed = widen(crossed, carAt);
    moved[what] = true;
    lastMoved = what;
    // the task is done once both have gone far and the thermometer is on its mark
    if (name() === 'task' && Math.abs(hour - TASK.hour) >= TASK.hours && Math.abs(carAt - TASK.place) >= TASK.km
      && Math.abs(temperature(hour, carAt) - mark) <= TASK.near) kept = true;
    if (before !== canGoOn() || keptBefore !== kept) update();
  }
  /* The hour, or the place, that a place of the canvas along x means: on a graph, or in the scene. */
  function valueAt(what, x, onGraph) {
    const { plot, hours, places } = layout();
    if (onGraph) {
      const box = what === 'sun' ? hours : places, range = what === 'sun' ? [DAWN, NOON] : [0, ROAD_END];
      return mix(range[0], range[1], (x - box.left) / (box.right - box.left));
    }
    return what === 'sun' ? mix(DAWN, NOON, (x - plot.left - SUN) / (plot.right - plot.left - 2 * SUN))
      : mix(RANGE.t[0], RANGE.t[1], (x - plot.left) / (plot.right - plot.left));
  }
  element.addEventListener('pointerdown', (event) => {
    const [x, y] = pointerPosition(element, event);
    const { sunY, sunX, px, hours, places } = layout();
    // on the hill of the temperature, a finger under the sky slides the point, from where it is
    if (onHill() && !(y < sunY + SUN + 14 && free('sun'))) {
      grabbed = { slide: { from: [x, y], hour, place: carAt } };
      element.setPointerCapture?.(event.pointerId);
      return;
    }
    // once the names have come, a finger on a graph slides the point of its curve
    if (from('names') && y > hours.top - 24) {
      const what = x < (hours.right + places.left) / 2 ? 'sun' : 'car';
      grabbed = { what, offset: 0, onGraph: true };
      element.setPointerCapture?.(event.pointerId);
      move(what, valueAt(what, x, true));
      return;
    }
    // in the sky the finger takes the sun, lower the car; if only one is free, that one
    let what = y < sunY + SUN + 14 ? 'sun' : 'car';
    if (!free(what)) what = what === 'sun' ? 'car' : 'sun';
    const at = what === 'sun' ? sunX(hour) : px(carAt);
    // near it the drag is relative; anywhere else it comes under the finger
    const offset = Math.abs(x - at) < GRAB_REACH ? at - x : 0;
    grabbed = { what, offset, onGraph: false };
    element.setPointerCapture?.(event.pointerId);
    if (offset === 0) move(what, valueAt(what, x, false));
  });
  element.addEventListener('pointermove', (event) => {
    if (grabbed === null) return;
    if (grabbed.slide) {
      const [x, y] = pointerPosition(element, event);
      const { from, hour: hourBefore, place: placeBefore } = grabbed.slide;
      const { size, onGround } = surface();
      // one way only: the finger going right takes the point on; both at once: the point goes where the finger goes
      const [goneT, goneX] = name() === 'hillboth' ? onGround(x - from[0], y - from[1]) : [(x - from[0]) / size, (x - from[0]) / size];
      if (free('sun')) move('sun', hourBefore + (NOON - DAWN) * goneT);
      if (free('car')) move('car', placeBefore + ROAD_END * goneX);
      return;
    }
    move(grabbed.what, valueAt(grabbed.what, pointerPosition(element, event)[0] + grabbed.offset, grabbed.onGraph));
  });
  for (const end of ['pointerup', 'pointercancel']) {
    element.addEventListener(end, () => {
      if (grabbed === null) return;
      grabbed = null;
      // the task is done too, however short the way, if the thermometer is let go on its mark and the hour alone
      // would have taken it well away: the place has undone that
      if (name() === 'task' && !kept && Math.abs(temperature(hour, carAt) - mark) <= TASK.near
        && Math.abs(temperature(hour, TASK.place) - mark) > 2 * TASK.near) kept = true;
      if (last() && moved.sun) roamed = true;
      // the drag of this part is done, and let go: the next part comes
      if (CHAINED.includes(name()) && canGoOn()) chain();
      else update();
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
    if (name() === 'place' || name() === 'hillplace') drawLock(ctx, x + (x - SUN - 32 < plot.left ? 1 : -1) * (SUN + 20), sunY, 15, ALONG_T);
    if (!toMove('sun')) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: ALONG_T, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(x, sunY, SUN + 10 + 6 * beat, 0, TAU);
    });
  }

  /* The car on the road; held still, it has a padlock. A ring pulses around it while it is the
     thing to move. */
  function drawCars({ px, py }) {
    const x = px(carAt), y = py(positionAt(carAt));
    const slope = speedAt(carAt) * (py(0) - py(1)) / (px(1) - px(0));
    drawSideCar(ctx, x, y, -Math.atan(slope), 1);
    if (name() === 'hour') drawLock(ctx, x, y - 34, 15, REAL);
    if (!toMove('car')) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: REAL, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(x, y - 10, 26 + 6 * beat, 0, TAU);
    });
  }

  /* The thermometer of the car, in a tall box at the left of the mountain. In the task it has
     the mark of the level it had; on the mark, the mark is lit.
     With the hill the thermometer is its height: `gone` is how far the tube has gone from its
     box, which goes pale, to stand on the corner of the ground, from 0 to 1. */
  function drawThermometer({ plot, sunY, floor }, gone = 0) {
    const degrees = temperature(hour, carAt);
    const wide = plot.boxWide;
    const left = 3;
    const high = Math.min(floor - sunY - SUN - 6, 300);
    const top = floor - high;
    if (gone < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - gone;
      ctx.fillStyle = COLOR.bg;
      ctx.beginPath();
      ctx.roundRect(left, top, wide, high, 8);
      ctx.fill();
      ctx.restore();
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.85 * (1 - gone) }, () => {
        ctx.roundRect(left, top, wide, high, 8);
      });
    }
    const tubeX = left + 0.5 * wide;
    const tubeTop = top + 0.1 * high, tubeBottom = top + 0.78 * high;
    // the two ends of the tube, the coldest and the warmest: in the box, or on the corner of the ground
    const hill = gone > 0 ? surface() : null;
    const between = (from, to) => (hill ? [mix(from[0], to[0], gone), mix(from[1], to[1], gone)] : from);
    const cold = between([tubeX, tubeBottom], hill?.at(0, 0, 0)), warm = between([tubeX, tubeTop], hill?.at(0, 0, 1));
    const along = (u) => [mix(cold[0], warm[0], u), mix(cold[1], warm[1], u)];
    const bulb = mix(8, 6, gone);
    const levelOf = (value) => along(clamp((value - COLDEST) / (WARMEST - COLDEST), 0, 1));
    stroke(ctx, { color: COLOR.ink, width: 2.2 * bulb * 0.6, alpha: 0.3, cap: 'round' }, () => {
      ctx.moveTo(...along(mix(1, 1.12, gone)));
      ctx.lineTo(...cold);
    });
    stroke(ctx, { color: shade(degrees), width: 2.2 * bulb * 0.4, cap: 'round' }, () => {
      ctx.moveTo(...levelOf(degrees));
      ctx.lineTo(...along(-bulb * (1 - gone) / (tubeBottom - tubeTop)));
    });
    dot(ctx, ...along(-bulb * (1 - gone) / (tubeBottom - tubeTop)), bulb, shade(degrees));
    if (mark === null || gone > 0) return;
    const on = Math.abs(degrees - mark) <= TASK.near, y = levelOf(mark)[1];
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
    if (from('names')) curve(range[0], range[1], 0.5);      // paler: the line that touches it is the thing to look at
    else if (drawn) curve(drawn[0], drawn[1], 1);
    if (!from('names') && !drawn) return;
    const x = box.px(at), y = box.py(value(at));
    if (from('names')) {
      // the straight line that touches the curve at the point: long, and brighter than the curve
      const rise = slope(at) * (box.py(1) - box.py(0)) / (box.px(range[0] + 1) - box.px(range[0]));
      const long = Math.hypot(1, rise);
      // as long as fits between the two sides of the graph
      const half = clamp(PIECE * (box.right - box.left), 34, 120);
      const back = Math.min(half, (x - box.left) * long + 14), on = Math.min(half, (box.right - x) * long + 14);
      stroke(ctx, { color: COLOR.ink, width: 4.5, cap: 'round' }, () => {
        ctx.moveTo(x - back / long, y - back * rise / long);
        ctx.lineTo(x + on / long, y + on * rise / long);
      });
      // the name of its slope, on the line: over the point, on the side where the curve is not
      // lit while its thing is the one that moves, dim and with the padlock of the other while it is held still
      const lit = lastMoved === what, held = name() === 'names' && lastMoved !== null && !lit;
      const size = lit ? 21 : 17, alpha = held ? 0.45 : 1;
      const away = 14 + 0.6 * big(size);
      const wide = 1.6 * big(size);
      // over the middle of the line as drawn, which at an end of the graph is not the point
      const along = (on - back) / 2;
      const middle = clamp(x + (along + away * rise) / long, box.left + wide, box.right - wide - (held ? 26 : 0));
      const nameY = Math.max(y + (along * rise - away) / long, box.top - 14);
      const options = { size, italic: true, alpha, base: 'middle' };
      label(ctx, '∂T/', middle, nameY, { ...options, align: 'right' });
      label(ctx, `∂${letter}`, middle + 1, nameY, { ...options, color });
      if (held) drawLock(ctx, middle + 1.5 * big(size) + 12, nameY - 2, 14, color);
    }
    dot(ctx, x, y, 7.5, COLOR.bg);
    dot(ctx, x, y, 6, color);
    if (name() !== 'names' || moved[what]) return;
    const beat = pulseAt(time);
    stroke(ctx, { color, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(x, y, 14 + 6 * beat, 0, TAU);
    });
  }

  /* ---------- the temperature as a hill ---------- */

  /* Where the hill of the temperature goes, and where a place of its ground at a height is on the
     canvas: the hour along one side of the ground, the place along the other, both from 0 to 1. */
  function surface() {
    const { plot, sunY } = layout();
    const top = sunY + SUN + 2.4 * big(14), bottom = plot.bottom - 18;
    // the hill has the whole width of the canvas, but for the letter of a side at each end
    const left = big(17) + 6, right = view.width - big(17) - 6;
    const cos = Math.cos(yaw), sin = Math.sin(yaw), tilt = Math.sin(CAMERA.pitch);
    // the ground is at most 1.42 sizes wide on the canvas and 0.68 high; the hill stands up to `tall` over it,
    // and higher where the canvas has room over it, as on a phone held upright
    const size = Math.min((right - left) / 1.45, (bottom - top) / 1.12);
    const tall = clamp(bottom - top - 0.68 * size - 14, 0.5 * size * Math.cos(CAMERA.pitch), 0.7 * size);
    const centreX = (left + right) / 2, centreY = bottom - 0.68 * size * tilt;
    return {
      size,
      /* How far on the ground a move of the finger on the canvas is. */
      onGround: (px, py) => [(px * cos - py * sin / tilt) / size, (-px * sin - py * cos / tilt) / size],
      at: (gx, gy, height = 0) => [
        centreX + size * ((gx - 0.5) * cos - (gy - 0.5) * sin),
        centreY - size * tilt * ((gx - 0.5) * sin + (gy - 0.5) * cos) - tall * height,
      ],
    };
  }

  /* The hill: its squares in the colour of their temperature, the far ones first; the two cuts
     through the point of now, each in the colour of its curve, with the line that touches it;
     the point, and its place on the ground. */
  function drawSurface(grown = 1) {
    const { at } = surface();
    const nowX = (hour - DAWN) / (NOON - DAWN), nowY = carAt / ROAD_END;
    const hourAt = (gx) => mix(DAWN, NOON, gx), placeAt = (gy) => ROAD_END * gy;
    const high = (gx, gy) => (temperature(hourAt(gx), placeAt(gy)) - COLDEST) / (WARMEST - COLDEST);
    const path = (points) => points.forEach((point, index) => (index ? ctx.lineTo(...point) : ctx.moveTo(...point)));
    // the squares, the far ones first
    const far = (i, j) => (i + 0.5) * Math.sin(yaw) + (j + 0.5) * Math.cos(yaw);
    const squares = Array.from({ length: MESH * MESH }, (_, n) => [n % MESH, Math.floor(n / MESH)]).sort((a, b) => far(...b) - far(...a));
    for (const [i, j] of squares) {
      // each cut sweeps to its two sides: the squares near a cut come first
      const away = Math.min(Math.abs((i + 0.5) / MESH - nowX), Math.abs((j + 0.5) / MESH - nowY));
      const there = clamp((1.1 * grown - away) / 0.1, 0, 1);      // at the end even the farthest from both cuts
      if (there === 0) continue;
      const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => at(a / MESH, b / MESH, high(a / MESH, b / MESH)));
      ctx.fillStyle = shade(temperature(hourAt((i + 0.5) / MESH), placeAt((j + 0.5) / MESH)), 0.8 * there);
      ctx.beginPath();
      path(corners);
      ctx.closePath();
      ctx.fill();
      stroke(ctx, { color: COLOR.bg, width: 1, alpha: 0.5 * there }, () => {
        path(corners);
        ctx.closePath();
      });
    }
    // the two near sides of the hill, down to the ground, so that it stands on it
    for (const side of [(u) => [u, 0], (u) => [1, u]]) {
      ctx.fillStyle = `rgba(244, 239, 230, ${0.12 * clamp((grown - 0.8) / 0.2, 0, 1)})`;
      ctx.beginPath();
      path([at(...side(0)), ...Array.from({ length: 21 }, (_, n) => at(...side(n / 20), high(...side(n / 20)))), at(...side(1))]);
      ctx.closePath();
      ctx.fill();
    }
    // the ground: its two sides with their letters, and the height
    stroke(ctx, { color: ALONG_T, width: 2.5, cap: 'round' }, () => path([at(0, 0), at(1, 0)]));
    stroke(ctx, { color: REAL, width: 2.5, cap: 'round' }, () => path([at(1, 0), at(1, 1)]));
    const letter = { size: 17, italic: true, alpha: 1, base: 'middle', align: 'center' };
    const [tX, tY] = at(0.5, -0.1), [xX, xY] = at(1.1, 0.5), [topX, topY] = at(0, 0, 1.12);
    label(ctx, 't', tX, tY, { ...letter, color: ALONG_T });
    label(ctx, 'x', xX, xY, { ...letter, color: REAL });
    // what is held still has its padlock
    if (!free('sun')) drawLock(ctx, tX + 18, tY, 13, ALONG_T);
    if (!free('car')) drawLock(ctx, xX + 18, xY, 13, REAL);
    // the height: the tube of my thermometer, which stands on the corner of the ground
    drawThermometer(layout(), 1);
    label(ctx, 'T', topX - 12, topY + 4, letter);
    // the two cuts through the point of now: the curves of before
    const gx = (hour - DAWN) / (NOON - DAWN), gy = carAt / ROAD_END;
    const cut = (color, along, alpha = 1) => {
      stroke(ctx, { color: COLOR.bg, width: 6, alpha: 0.55 * alpha, cap: 'round', join: 'round' }, () => path(Array.from({ length: 41 }, (_, n) => along(n / 40))));
      stroke(ctx, { color, width: 3.5, alpha, cap: 'round', join: 'round' }, () => path(Array.from({ length: 41 }, (_, n) => along(n / 40))));
    };
    // while the hill grows from the two curves, both are there; then the one of what is held still goes
    const going = 1 - clamp((grown - 0.7) / 0.3, 0, 1);
    // only the cut along what moves; with both free, the two
    if (free('sun') || going > 0) cut(ALONG_T, (u) => at(u, gy, high(u, gy)), free('sun') ? 1 : going);
    if (free('car') || going > 0) cut(REAL, (u) => at(gx, u, high(gx, u)), free('car') ? 1 : going);
    // the line that touches each cut at the point
    const reach = 0.16, small = 0.01;
    const touch = (stepX, stepY) => {
      const slope = (high(gx + small * stepX, gy + small * stepY) - high(gx - small * stepX, gy - small * stepY)) / (2 * small);
      stroke(ctx, { color: COLOR.ink, width: 4, cap: 'round' }, () => path([
        at(gx - reach * stepX, gy - reach * stepY, high(gx, gy) - reach * slope),
        at(gx + reach * stepX, gy + reach * stepY, high(gx, gy) + reach * slope),
      ]));
    };
    if (free('sun')) touch(1, 0);
    if (free('car')) touch(0, 1);
    // my car on the side of the place, where I am, as the sun in the sky says the hour
    const [carX, carY] = at(1, gy), [endX, endY] = at(1, 1), [startX, startY] = at(1, 0);
    stroke(ctx, { color: REAL, width: 1.2, alpha: 0.6, dash: [3, 4] }, () => path([at(gx, gy), [carX, carY]]));
    drawCarAt(carX, carY, Math.atan2(endY - startY, endX - startX), clamp(surface().size / 380, 0.7, 1.5));
    // the point, and under it its place on the ground
    const [x, y] = at(gx, gy, high(gx, gy));
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.7, dash: [3, 4] }, () => path([[x, y], at(gx, gy)]));
    dot(ctx, ...at(gx, gy), 3, COLOR.ink);
    dot(ctx, x, y, 8, COLOR.bg);
    dot(ctx, x, y, 6, COLOR.ink);
    if (moved.car || moved.sun) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.95 - 0.5 * beat }, () => ctx.arc(x, y, 15 + 6 * beat, 0, TAU));
  }

  function drawCarAt(x, y, angle, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    drawSideCar(ctx, 0, 0, angle, 1);
    ctx.restore();
  }

  /* The passage to the hill, its first half: what was on the canvas goes pale, and each thing of
     the two graphs goes to its place on the hill: the two curves to the two cuts, the two sides
     of the graphs to the two sides of the ground, the car to the side of the place. */
  function drawFlight(where, gone) {
    const { hours, places, px, py } = where;
    const { at, size } = surface();
    const hourAt = (gx) => mix(DAWN, NOON, gx), placeAt = (gy) => ROAD_END * gy;
    const high = (gx, gy) => (temperature(hourAt(gx), placeAt(gy)) - COLDEST) / (WARMEST - COLDEST);
    const gx = (hour - DAWN) / (NOON - DAWN), gy = carAt / ROAD_END;
    const between = (from, to) => [mix(from[0], to[0], gone), mix(from[1], to[1], gone)];
    ctx.save();
    // what was drawn goes pale, and the grid of the page stays
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = gone;
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.restore();
    const line = (style, points) => stroke(ctx, { cap: 'round', join: 'round', ...style }, () => {
      points.forEach((point, index) => (index ? ctx.lineTo(...point) : ctx.moveTo(...point)));
    });
    // the sides of the graphs go to the sides of the ground
    line({ color: ALONG_T, width: 2.5 }, [between([hours.left, hours.bottom], at(0, 0)), between([hours.right, hours.bottom], at(1, 0))]);
    line({ color: REAL, width: 2.5 }, [between([places.left, places.bottom], at(1, 0)), between([places.right, places.bottom], at(1, 1))]);
    const letter = { size: 17, italic: true, alpha: 1, base: 'middle', align: 'center' };
    const [topX, topY] = at(0, 0, 1.12);
    label(ctx, 't', ...between([hours.right + 8, hours.bottom], at(0.5, -0.1)), { ...letter, color: ALONG_T });
    label(ctx, 'x', ...between([places.right + 8, places.bottom], at(1.1, 0.5)), { ...letter, color: REAL });
    label(ctx, 'T', ...between([hours.left - 10, hours.top + 8], [topX - 12, topY + 4]), letter);
    // the thermometer leaves its box and goes to stand on the corner of the ground: it is the height of the hill
    drawThermometer(where, gone);
    // the two curves go to the two cuts
    const steps = Array.from({ length: 41 }, (_, n) => n / 40);
    line({ color: ALONG_T, width: 3.5 }, steps.map((u) => between([hours.px(hourAt(u)), hours.py(temperature(hourAt(u), carAt))], at(u, gy, high(u, gy)))));
    line({ color: REAL, width: 3.5 }, steps.map((u) => between([places.px(placeAt(u)), places.py(temperature(hour, placeAt(u)))], at(gx, u, high(gx, u)))));
    // the point of each curve: the two become one
    const here = at(gx, gy, high(gx, gy));
    for (const [point, color] of [[[hours.px(hour), hours.py(temperature(hour, carAt))], ALONG_T], [[places.px(carAt), places.py(temperature(hour, carAt))], REAL]]) {
      const [x, y] = between(point, here);
      dot(ctx, x, y, 8, COLOR.bg);
      dot(ctx, x, y, 6, gone < 1 ? color : COLOR.ink);
    }
    // the car goes to the side of the place
    const road = speedAt(carAt) * (py(0) - py(1)) / (px(1) - px(0));
    const [endX, endY] = at(1, 1), [startX, startY] = at(1, 0);
    drawCarAt(...between([px(carAt), py(positionAt(carAt))], at(1, gy)), mix(-Math.atan(road), Math.atan2(endY - startY, endX - startX), gone), mix(1, clamp(size / 380, 0.7, 1.5), gone));
  }

  function drawGraphs(where) {
    if (name() === 'drive') return;
    drawGraph(where.hours, {
      color: ALONG_T, letter: 't', range: [DAWN, NOON], drawn: drawnHours, at: hour, what: 'sun',
      value: (h) => temperature(h, carAt),
      slope: (h) => (temperature(h + 0.01, carAt) - temperature(h - 0.01, carAt)) / 0.02,
    });
    if (!from('place')) return;
    drawGraph(where.places, {
      color: REAL, letter: 'x', range: [0, ROAD_END], drawn: drawnPlaces, at: carAt, what: 'car',
      value: (x) => temperature(hour, x),
      slope: (x) => (temperature(hour, x + 0.005) - temperature(hour, Math.max(0, x - 0.005))) / (x + 0.005 - Math.max(0, x - 0.005)),
    });
  }

  function draw(dt) {
    time += dt;
    // after the reader's press, the camera goes round to the side of what moves now
    if (onHill()) {
      const left = YAW[name()] - yaw, step = (Math.PI / 2) * dt / TURN_SECONDS;
      yaw = Math.abs(left) <= step ? YAW[name()] : yaw + Math.sign(left) * step;
      risen = Math.min(1, risen + dt / RISE_SECONDS);
    }
    clear(view);
    const where = layout();
    if (onHill() && risen < FLOWN) {
      // the two curves go to their places on the hill, and the thermometer with them
      drawMountain(where);
      drawGraphs(where);
      drawFlight(where, smoothStep(risen / FLOWN));
      drawSun(where);
      return;
    }
    if (onHill()) {
      drawSurface(smoothStep((risen - FLOWN) / (1 - FLOWN)));
      drawSun(where);
      return;
    }
    drawMountain(where);
    drawThermometer(where);
    drawSun(where);
    drawCars(where);
    drawGraphs(where);
  }

  update();
  return {
    draw,
    translate: update,
    done: () => last() && moved.sun,      // the last part asks for a drag over the hill, which moves both
    guided: () => !last(),
  };
}
