/* Stage 6 · two things change at once. The mountain road of stage 5, and on it the car with a
   thermometer. The temperature depends on two things: the time of day (the sun, which the reader
   drags along its line in the sky) and the place (the car, which the reader drags along the road).

   The moments, one after another with the button "go on"; nothing changes without a press:
     time     the car stands still and the reader moves the sun: 1 h → 2 °C
     space    the sun stands still and the reader moves the car: 1 km → −6 °C
     ratio    the two rules of three become two fractions of numbers
     tiny     the two fractions become dT over dt and dT over dx, with the fractions of numbers
              small under them
     partial  each d becomes ∂, with its name, and the line of the sun and the ground light up
     both     the sun and the car are back at the start and both are free; beside the thermometer,
              from the mark of the start, a bar for the part of the change that comes from the
              time and, hanging from its end, a bar for the part that comes from the place: the
              end of the second is at the level of the thermometer
     total    the whole change written as one equation, dT = ∂T/∂t dt + ∂T/∂x dx, large and in
              the middle; the two bars slide from the thermometer to under their two terms; under
              them, small, the same equation with the numbers of this trip
     surface  the temperature at every place and every hour, drawn as a sheet over the two axes
              x and t; the point of the car on it, and through the point the line of the sheet
              along t and the line along x: the two slopes are the two partial derivatives

   The sun moves by tenths of an hour and the car by tenths of a km, so that every number
   written is exactly what the numbers beside it give.

   What is of time is drawn in the colour GUESS, what is of space in the colour REAL. */
import { TAU, clamp, mix, smoothStep } from '../math.js';
import { byId, createLead, pointerPosition, say, setVisible } from '../dom.js';
import { COLOR, GUESS, REAL, big, clear, dot, label, openCanvas, pulseAt, stroke, textWidth } from '../draw.js';
import { positionAt, speedAt } from '../car.js';
import { drawRuleOfThree, placePlot } from '../plot.js';
import { drawSideCar } from './s5-slope.js';
import { t } from '../i18n.js';

const RANGE = { t: [0, 2.1], x: [0, 105] };     // along the ground, km; the height, m
const ROAD_END = 2;             // km
const DAWN = 8, NOON = 14;      // hours of the day: the two ends of the line of the sun
const WARMING = 2;              // °C in 1 h, anywhere
const COOLING = -6;             // °C in 1 km along the road, at any time
const AT_DAWN = 10;             // °C at the foot of the road at DAWN
const COLDEST = AT_DAWN + COOLING * ROAD_END;
const WARMEST = AT_DAWN + WARMING * (NOON - DAWN);
const temperature = (hour, place) => AT_DAWN + WARMING * (hour - DAWN) + COOLING * place;

const SAMPLES = 120;
const SUN = 11;                 // px: the radius of the sun
const GRAB_REACH = 50;          // px
const ENOUGH_HOURS = 1;         // how far the reader must take the sun, and the car, before going on
const ENOUGH_KM = 0.5;
const STEP = 0.1;               // the sun moves by this many hours, and the car by this many km
const WORDS = 17;
const SMALL = 13;               // the size of the small row of numbers under the equation
const PART = 12;                // the size of the numbers of the two parts, under their terms
const CHANGE_SECONDS = 0.7;     // after the press of "go on": what was written goes and the next comes
const SLIDE_SECONDS = 1.3;      // the bars going under their terms
const MOMENTS = ['time', 'space', 'ratio', 'tiny', 'partial', 'both', 'total', 'surface'];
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
  let place = 0;                // km: where the car is, in tenths: what every number is made from
  let carAt = 0;                // km: where the car is drawn: under the finger, with no steps
  let sunMoved = false, carMoved = false;
  let grabbed = null;           // { what: 'sun' | 'car', offset } while dragging
  let time = 0;
  let since = 0;                // seconds since this moment began
  let barBoxes = [];            // where the two bars are beside the thermometer: [x, y, width, height] each
  let termBoxes = [];           // where the two bars go under their terms of the equation

  const name = () => MOMENTS[moment];
  const last = () => moment === MOMENTS.length - 1;
  const withBars = () => name() === 'both' || name() === 'total';
  const canGoOn = () => (name() === 'time' ? hour - DAWN >= ENOUGH_HOURS
    : name() === 'space' ? place >= ENOUGH_KM : name() === 'both' ? hour > DAWN && place > 0
      : !last());
  const snap = (value) => Math.round(value / STEP) * STEP;

  /* Where everything goes: the corner for the words at the top, under it the line of the sun,
     and under that the mountain. */
  function layout() {
    const plot = placePlot(view, RANGE);
    const sunY = plot.top + 3 * big(WORDS) + 10 + SUN + 6 + 1.4 * big(SMALL) + 1.5 * big(PART);      // room for the two small rows
    const peak = sunY + SUN + 16;      // the height on the canvas of 100 m
    return {
      plot, sunY,
      px: plot.px,
      py: (metres) => plot.bottom - (plot.bottom - peak) * metres / 100,
      sunX: (h) => mix(plot.left + SUN, plot.right - SUN, (h - DAWN) / (NOON - DAWN)),
    };
  }

  function update() {
    setVisible(nextButton, canGoOn());
    lead(canGoOn() ? nextButton : undefined);
    say(line, 's6' + (name() === 'time' && !sunMoved ? 'time0' : name() === 'space' && !carMoved ? 'space0' : name()));
  }

  nextButton.addEventListener('click', () => {
    moment = Math.min(MOMENTS.length - 1, moment + 1);
    since = 0;
    if (name() === 'both') {      // back at the start: dawn, at the foot of the road
      hour = DAWN;
      place = 0;
      carAt = 0;
    }
    update();
  });

  /* ---------- dragging the sun and the car ---------- */

  const free = (what) => (what === 'sun' ? name() !== 'space' : name() !== 'time');

  function move(what, x) {
    const { plot } = layout();
    const before = canGoOn();
    if (what === 'sun') {
      hour = snap(clamp(mix(DAWN, NOON, (x - plot.left - SUN) / (plot.right - plot.left - 2 * SUN)), DAWN, NOON));
      const first = !sunMoved;
      sunMoved = true;
      if (first || before !== canGoOn()) update();
    } else {
      carAt = clamp(mix(RANGE.t[0], RANGE.t[1], (x - plot.left) / (plot.right - plot.left)), 0, ROAD_END);
      place = snap(carAt);
      const first = !carMoved;
      carMoved = true;
      if (first || before !== canGoOn()) update();
    }
  }
  element.addEventListener('pointerdown', (event) => {
    const [x, y] = pointerPosition(element, event);
    const { sunY, sunX, px } = layout();
    // in the sky the finger takes the sun, on the mountain the car; if only one is free, that one
    let what = y < sunY + SUN + 14 ? 'sun' : 'car';
    if (!free(what)) what = what === 'sun' ? 'car' : 'sun';
    if (!free(what)) return;
    const at = what === 'sun' ? sunX(hour) : px(carAt);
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

  /* The mountain, coloured by its temperature at this hour, and the road on it. */
  function drawMountain({ plot, px, py }) {
    const paint = ctx.createLinearGradient(px(0), 0, px(ROAD_END), 0);
    paint.addColorStop(0, shade(temperature(hour, 0), 0.55));
    paint.addColorStop(1, shade(temperature(hour, ROAD_END), 0.55));
    ctx.save();
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.moveTo(px(0), plot.bottom);
    for (let i = 0; i <= SAMPLES; i++) ctx.lineTo(px(ROAD_END * i / SAMPLES), py(positionAt(ROAD_END * i / SAMPLES)));
    ctx.lineTo(px(ROAD_END), plot.bottom);
    ctx.fill();
    ctx.restore();
    stroke(ctx, { color: REAL, width: 3, cap: 'round', join: 'round' }, () => {
      for (let i = 0; i <= SAMPLES; i++) ctx.lineTo(px(ROAD_END * i / SAMPLES), py(positionAt(ROAD_END * i / SAMPLES)));
    });
  }

  /* The ground with its letter x, and the line of the sun with its letter t; lit, once the
     derivatives are named after them. */
  function drawAxes({ plot, px, sunY }) {
    // lit once each d has become ∂
    const lit = moment > MOMENTS.indexOf('partial') || (name() === 'partial' && since >= CHANGE_SECONDS / 2);
    const beat = pulseAt(time);
    const style = (color) => (lit ? { color, width: 4, alpha: 0.9 - 0.4 * beat, cap: 'round' } : { color: COLOR.ink, width: 1.2, alpha: 0.6 });
    stroke(ctx, style(REAL), () => {
      ctx.moveTo(plot.left, plot.bottom);
      ctx.lineTo(plot.right, plot.bottom);
    });
    stroke(ctx, style(GUESS), () => {
      ctx.moveTo(plot.left, sunY);
      ctx.lineTo(plot.right, sunY);
    });
    const letter = { size: lit ? 17 : 14, base: 'middle', italic: true, alpha: 1 };
    label(ctx, 'x', plot.right + 3, plot.bottom, { ...letter, color: REAL });
    label(ctx, 't', plot.right + 3, sunY, { ...letter, color: GUESS });
    for (const km of [1, 2]) {
      label(ctx, `${km} km`, px(km), plot.bottom + 8, { size: 13, align: 'center', base: 'top' });
    }
  }

  /* The sun on its line, with the time of day beside it; a ring pulses around it while it is
     the thing to move. */
  function drawSun({ plot, sunY, sunX }) {
    const x = sunX(hour);
    if (name() === 'surface') {      // the mountain and its axes are not drawn: the line of the sun here
      stroke(ctx, { color: GUESS, width: 3, alpha: 0.8, cap: 'round' }, () => {
        ctx.moveTo(plot.left, sunY);
        ctx.lineTo(plot.right, sunY);
      });
    }
    stroke(ctx, { color: GUESS, width: 2, cap: 'round' }, () => {
      for (let ray = 0; ray < 8; ray++) {
        const angle = TAU * ray / 8;
        ctx.moveTo(x + (SUN + 3) * Math.cos(angle), sunY + (SUN + 3) * Math.sin(angle));
        ctx.lineTo(x + (SUN + 7) * Math.cos(angle), sunY + (SUN + 7) * Math.sin(angle));
      }
    });
    dot(ctx, x, sunY, SUN, GUESS);
    const clock = t('clock')(hour);
    const atLeft = x + SUN + 12 + textWidth(ctx, clock, 14) > plot.right;
    label(ctx, clock, x + (atLeft ? -1 : 1) * (SUN + 12), sunY + SUN + 0.9 * big(14), {
      size: 14, color: GUESS, align: atLeft ? 'right' : 'left', alpha: 1,
    });
    if (name() !== 'time' || sunMoved) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: GUESS, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(x, sunY, SUN + 10 + 6 * beat, 0, TAU);
    });
  }

  function drawCar({ plot, px, py }) {
    const x = px(carAt), y = py(positionAt(carAt));
    const slope = speedAt(carAt) * (py(0) - py(1)) / (px(1) - px(0));
    drawSideCar(ctx, x, y, -Math.atan(slope), 1);
    if (name() !== 'space' || carMoved) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: REAL, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(x, y - 10, 26 + 6 * beat, 0, TAU);
    });
  }

  /* The thermometer of the car, in a tall box at the left of the mountain, where nothing else is.
     From "both" on the box also holds, at the left of the tube: the mark of the start (dawn, at the foot of the road);
     from that mark, the bar of the part of the change that comes from the time; hanging from
     the end of that bar, the bar of the part that comes from the place. The end of the second
     bar is at the level of the thermometer. A part that is still nothing is an empty outline. */
  function drawThermometer({ plot, sunY }) {
    const degrees = temperature(hour, place);
    const wide = clamp(plot.left - 12, 92, 170);
    const left = Math.max(3, plot.left - 8 - wide);
    const high = Math.min(plot.bottom - sunY - SUN - 6, 300);
    const top = plot.bottom - high;
    ctx.save();
    ctx.fillStyle = COLOR.bg;
    ctx.beginPath();
    ctx.roundRect(left, top, wide, high, 8);
    ctx.fill();
    ctx.restore();
    stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.85 }, () => {
      ctx.roundRect(left, top, wide, high, 8);
    });
    // the tube and its bulb
    const tubeX = left + 0.74 * wide;
    const tubeTop = top + 0.12 * high, tubeBottom = top + 0.76 * high;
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
    label(ctx, t('degrees')(degrees), left + wide / 2, top + 0.92 * high, { size: 15, align: 'center', base: 'middle', alpha: 1 });
    if (!withBars()) return;

    const fromTime = WARMING * (hour - DAWN), fromPlace = COOLING * place;
    const start = levelOf(AT_DAWN), middle = levelOf(AT_DAWN + fromTime), end = levelOf(degrees);
    const timeX = left + 0.4 * wide, placeX = left + 0.56 * wide, thick = 0.11 * wide;
    const numbers = { size: 11.5, align: 'center', alpha: 1 };
    // the mark of the start, across to the tube, with its temperature
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.7 }, () => {
      ctx.moveTo(left + 0.07 * wide, start);
      ctx.lineTo(tubeX, start);
    });
    label(ctx, t('degrees')(AT_DAWN).replace(' °C', ''), left + 0.06 * wide, start + 3, { size: 10.5, base: 'top', alpha: 0.9 });
    label(ctx, t('s6start'), left + 0.06 * wide, start - 4, { size: 9, alpha: 0.9 });
    /* A bar from one level to another; nothing yet: an empty outline. */
    const bar = (x, from, to, color, text, above) => {
      if (Math.abs(to - from) < 0.5) {
        stroke(ctx, { color, width: 1.4, dash: [3, 3] }, () => {
          ctx.rect(x - thick / 2, from - (above ? 12 : 0), thick, 12);
        });
        return;
      }
      ctx.save();
      ctx.fillStyle = color;
      ctx.fillRect(x - thick / 2, Math.min(from, to), thick, Math.abs(to - from));
      ctx.restore();
      label(ctx, text, x, to + (above ? -4 : 4), { ...numbers, color, base: above ? 'alphabetic' : 'top' });
    };
    bar(timeX, start, middle, GUESS, t('change')(fromTime).replace(' °C', ''), true);
    bar(placeX, middle, end, REAL, t('change')(fromPlace).replace(' °C', ''), false);
    barBoxes = [
      [timeX - thick / 2, Math.min(start, middle), thick, Math.abs(middle - start)],
      [placeX - thick / 2, Math.min(middle, end), thick, Math.abs(end - middle)],
    ];
    // from the end of one bar to the start of the next, and from the end of the last to the tube
    stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.6, dash: [3, 3] }, () => {
      ctx.moveTo(timeX, middle);
      ctx.lineTo(placeX, middle);
      ctx.moveTo(placeX, end);
      ctx.lineTo(tubeX, end);
    });
    if (name() !== 'total' || Math.abs(end - start) < 0.5) return;
    // at the right of the tube: the whole change, from the mark of the start to the level
    const edge = tubeX + 0.12 * wide;
    stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.9 }, () => {
      ctx.moveTo(edge - 4, start);
      ctx.lineTo(edge, start);
      ctx.lineTo(edge, end);
      ctx.lineTo(edge - 4, end);
    });
    label(ctx, t('change')(degrees - AT_DAWN).replace(' °C', ''), edge + 1, Math.min(start, end) - 4, { size: 11.5, align: 'center', alpha: 1 });
  }

  /* A fraction with its left edge at x and its bar at the height y: the top in ink, the bottom
     in the colour of its axis. Returns its width. */
  function fraction(x, y, size, top, bottom, color, italic, paint = true) {
    const width = Math.max(textWidth(ctx, top, size), textWidth(ctx, bottom, size)) + 8;
    if (!paint) return width;
    const options = { size, align: 'center', italic, alpha: 1 };
    label(ctx, top, x + width / 2, y - 0.3 * big(size), { ...options, base: 'alphabetic' });
    label(ctx, bottom, x + width / 2, y + 0.3 * big(size), { ...options, color, base: 'top' });
    stroke(ctx, { color: COLOR.ink, width: 1.6 }, () => {
      ctx.moveTo(x, y);
      ctx.lineTo(x + width, y);
    });
    return width;
  }

  /* Hides what has just been drawn in the corner, by this much, from 0 to 1: one thing goes
     and the next comes. */
  function veil({ sunY }, amount) {
    if (amount <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, amount);
    ctx.fillStyle = COLOR.bg;
    ctx.fillRect(0, 0, view.width, sunY - SUN - 9);
    ctx.restore();
  }

  /* The two derivatives side by side with their values, written with this letter (d or ∂); or,
     with no letter, the two fractions of numbers. As large as fits in the width of the graph.
     With `under`, the fraction of numbers of each is written small under it. */
  function drawPair({ plot }, letter, under = false) {
    const y = plot.top + 1.5 * big(WORDS);
    const pieces = [
      { top: `${t('whole')(WARMING)} °C`, bottom: '1 h', axis: 't', value: `${t('whole')(WARMING)} °C/h`, color: GUESS },
      { top: `${t('whole')(COOLING)} °C`, bottom: '1 km', axis: 'x', value: `${t('whole')(COOLING)} °C/km`, color: REAL },
    ];
    /* Draws the two, or only measures them: returns the x where they end. */
    const write = (size, paint) => {
      let x = plot.left + 10;
      for (const piece of pieces) {
        if (paint && under) {
          label(ctx, `${piece.top} / ${piece.bottom}`, x, plot.top + 3 * big(WORDS) + 6 + 0.7 * big(SMALL), { size: SMALL, color: piece.color, base: 'middle', alpha: 1 });
        }
        if (letter === null) {
          x += fraction(x, y, size, piece.top, piece.bottom, piece.color, false, paint) + 2.2 * big(size);
        } else {
          x += fraction(x, y, size, `${letter}T`, `${letter}${piece.axis}`, piece.color, true, paint);
          const value = `= ${piece.value}`;
          if (paint) label(ctx, value, x + 0.35 * big(size), y, { size, base: 'middle', alpha: 1 });
          x += 0.35 * big(size) + textWidth(ctx, value, size) + 1.1 * big(size);
        }
      }
      return x - (letter === null ? 2.2 : 1.1) * big(size);
    };
    let size = under ? 19 : 25;      // smaller with a row of numbers under it
    while (size > 12 && write(size, false) > plot.right) size -= 1;
    write(size, true);
  }

  /* The whole change as one equation, large and in the middle of the graph; under each of its
     two terms, the place its bar slides to, with the number of that part; and under those,
     small, the same equation with the numbers of the trip since dawn at the foot of the road. */
  function drawEquation({ plot }) {
    const y = plot.top + 1.5 * big(WORDS);
    const terms = [];
    /* Draws it from this x, or only measures it: returns the x where it ends. */
    const write = (size, from, paint) => {
      let x = from;
      const word = (text, color = COLOR.ink) => {
        if (paint) label(ctx, text, x, y, { size, color, base: 'middle', italic: true, alpha: 1 });
        x += textWidth(ctx, text, size) + 0.3 * big(size);
      };
      word('dT');
      word('=');
      for (const [axis, color] of [['t', GUESS], ['x', REAL]]) {
        const start = x;
        x += fraction(x, y, size, '∂T', `∂${axis}`, color, true, paint) + 0.2 * big(size);
        word(`d${axis}`, color);
        if (paint) terms.push([start, x - 0.3 * big(size)]);
        if (axis === 't') word('+');
      }
      return x - 0.3 * big(size);
    };
    let size = 19;      // no larger: under it go the bars
    while (size > 12 && write(size, 0, false) > plot.right - plot.left - 10) size -= 1;
    const width = write(size, 0, false);
    write(size, plot.left + (plot.right - plot.left - width) / 2, true);

    const barY = plot.top + 3 * big(WORDS) + 3;
    termBoxes = terms.map(([start, end]) => [start, barY, end - start, 4]);
    if (since >= SLIDE_SECONDS) {
      const parts = [[WARMING * (hour - DAWN), GUESS], [COOLING * place, REAL]];
      parts.forEach(([degrees, color], index) => {
        const [start, end] = terms[index];
        label(ctx, t('change')(degrees), (start + end) / 2, barY + 7, { size: PART, color, align: 'center', base: 'top', alpha: 1 });
      });
    }
    const numbers = [
      { text: `${t('s6trip')} ${t('change')(temperature(hour, place) - AT_DAWN)} =`, color: COLOR.ink },
      { text: `${t('whole')(WARMING)} °C/h · ${t('amount')(hour - DAWN, 'h')}`, color: GUESS },
      { text: `${COOLING < 0 ? '−' : '+'} ${Math.abs(COOLING)} °C/km · ${t('amount')(place, 'km')}`, color: REAL },
    ];
    let small = SMALL;
    const gap = () => 0.35 * big(small);
    const rowWidth = () => numbers.reduce((sum, { text }) => sum + textWidth(ctx, text, small) + gap(), -gap());
    while (small > 9 && rowWidth() > view.width - 16) small -= 0.5;
    let x = clamp(plot.left + (plot.right - plot.left - rowWidth()) / 2, 8, Math.max(8, view.width - 8 - rowWidth()));
    for (const { text, color } of numbers) {
      label(ctx, text, x, barY + 7 + 1.5 * big(PART) + 0.5 * big(SMALL), { size: small, color, base: 'middle', alpha: 1 });
      x += textWidth(ctx, text, small) + gap();
    }
  }

  /* The two bars on their way from the thermometer to under their terms of the equation. */
  function drawSlide() {
    const u = smoothStep(since / SLIDE_SECONDS);
    [GUESS, REAL].forEach((color, index) => {
      const from = barBoxes[index], to = termBoxes[index];
      if (!from || !to) return;
      ctx.save();
      ctx.fillStyle = color;
      ctx.fillRect(mix(from[0], to[0], u), mix(from[1], to[1], u), mix(from[2], to[2], u), mix(from[3], to[3], u));
      ctx.restore();
    });
  }

  /* The corner at the top, moment by moment. */
  function drawCorner(where) {
    const { plot } = where;
    if (name() === 'time' || name() === 'space') {
      const ofTime = name() === 'time';
      const span = ofTime ? hour - DAWN : place;
      if (span < 0.05) return;
      const rate = ofTime ? WARMING : COOLING;
      const unit = ofTime ? 'h' : 'km';
      drawRuleOfThree(ctx, plot, [
        { from: t('amount')(span, unit), to: t('change')(rate * span), color: COLOR.ink },
        { from: `1 ${unit}`, to: `${t('whole')(rate)} °C`, color: ofTime ? GUESS : REAL },
      ]);
    } else if (name() === 'ratio' || name() === 'tiny' || name() === 'partial') {
      /* One change at each press of "go on": the two rules of three become two fractions of
         numbers; those become the letters with d; each d becomes ∂. */
      const states = [
        () => drawRuleOfThree(ctx, plot, [
          { from: '1 h', to: `${t('whole')(WARMING)} °C`, color: GUESS },
          { from: '1 km', to: `${t('whole')(COOLING)} °C`, color: REAL },
        ]),
        () => drawPair(where, null),
        () => drawPair(where, 'd', true),
        () => drawPair(where, '∂'),
      ];
      const to = ['ratio', 'tiny', 'partial'].indexOf(name()) + 1;
      const u = since / CHANGE_SECONDS;
      states[u < 0.5 ? to - 1 : to]();
      veil(where, 1 - Math.abs(2 * u - 1));
    } else if (name() === 'total') {
      drawEquation(where);
    } else {
      drawPair(where, '∂');
    }
  }

  /* The temperature at every place and every hour, as a sheet seen from the side and a little
     from above: x runs to the right, t runs away from the reader, T runs up. On it, the point
     of the car at this hour, and the two lines of the sheet through the point. Above it stays
     the line of the sun, which the reader still drags; a drag below moves the car. */
  function drawSheet({ plot, sunY }) {
    const top = sunY + SUN + 1.6 * big(14);
    const wide = plot.right - plot.left, high = plot.bottom - top;
    const originX = plot.left + 0.04 * wide, originY = plot.bottom - 0.04 * high;
    // the place on the canvas of a place (km), an hour and a temperature
    const at = (km, h, degrees) => {
      const u = km / ROAD_END, v = (h - DAWN) / (NOON - DAWN), w = (degrees - COLDEST) / (WARMEST - COLDEST);
      return [originX + 0.62 * wide * u + 0.3 * wide * v, originY - 0.26 * high * v - 0.6 * high * w];
    };
    const onSheet = (km, h) => at(km, h, temperature(h, km));
    const path = (points) => {
      points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    };
    // the floor, with its two axes, and the axis of T
    const floor = (km, h) => at(km, h, COLDEST);
    stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.35 }, () => {
      path([floor(0, DAWN), floor(ROAD_END, DAWN), floor(ROAD_END, NOON), floor(0, NOON), floor(0, DAWN)]);
    });
    stroke(ctx, { color: REAL, width: 2.5, cap: 'round' }, () => path([floor(0, DAWN), floor(ROAD_END, DAWN)]));
    stroke(ctx, { color: GUESS, width: 2.5, cap: 'round' }, () => path([floor(ROAD_END, DAWN), floor(ROAD_END, NOON)]));
    stroke(ctx, { color: COLOR.ink, width: 1.6, alpha: 0.8 }, () => path([floor(0, DAWN), at(0, DAWN, WARMEST + 3)]));
    const letter = { size: 17, italic: true, alpha: 1, base: 'middle' };
    const [xEndX, xEndY] = floor(ROAD_END / 2, DAWN);
    label(ctx, 'x', xEndX, xEndY + big(13), { ...letter, color: REAL, align: 'center' });
    const [tEndX, tEndY] = floor(ROAD_END, (DAWN + NOON) / 2);
    label(ctx, 't', tEndX + 10, tEndY + 4, { ...letter, color: GUESS });
    const [topX, topY] = at(0, DAWN, WARMEST + 3);
    label(ctx, 'T', topX + 8, topY + 4, letter);
    // the sheet, in pieces from the farthest hour to the nearest
    const ACROSS = 8, DEEP = 6;
    for (let j = DEEP - 1; j >= 0; j--) {
      for (let i = 0; i < ACROSS; i++) {
        const km0 = ROAD_END * i / ACROSS, km1 = ROAD_END * (i + 1) / ACROSS;
        const h0 = mix(DAWN, NOON, j / DEEP), h1 = mix(DAWN, NOON, (j + 1) / DEEP);
        ctx.save();
        ctx.fillStyle = shade(temperature((h0 + h1) / 2, (km0 + km1) / 2), 0.6);
        ctx.strokeStyle = COLOR.bg;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        path([onSheet(km0, h0), onSheet(km1, h0), onSheet(km1, h1), onSheet(km0, h1)]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    // through the point of the car: the line of the sheet along x and the line along t
    stroke(ctx, { color: REAL, width: 3.5, cap: 'round' }, () => path([onSheet(0, hour), onSheet(ROAD_END, hour)]));
    stroke(ctx, { color: GUESS, width: 3.5, cap: 'round' }, () => path([onSheet(place, DAWN), onSheet(place, NOON)]));
    const [x, y] = onSheet(place, hour);
    const [footX, footY] = floor(place, hour);
    stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.6, dash: [4, 4] }, () => path([[x, y], [footX, footY]]));
    dot(ctx, footX, footY, 3, COLOR.ink);
    dot(ctx, x, y, 7, COLOR.ink);
    dot(ctx, x, y, 4.5, shade(temperature(hour, place)));
    label(ctx, t('degrees')(temperature(hour, place)), x, y - 13, { size: 15, align: 'center', alpha: 1 });
  }

  function draw(dt) {
    time += dt;
    since += dt;
    // let go, the car rolls the little that is left to its tenth of a km
    if (grabbed?.what !== 'car') carAt = Math.abs(place - carAt) < 0.001 ? place : mix(carAt, place, Math.min(1, 12 * dt));
    clear(view);
    const where = layout();
    if (name() === 'surface') {
      drawSheet(where);
      drawCorner(where);
      drawSun(where);
      return;
    }
    drawMountain(where);
    drawAxes(where);
    drawThermometer(where);
    drawCorner(where);
    drawSun(where);
    drawCar(where);
    if (name() === 'total') drawSlide();
    if (name() !== 'both') return;
    // what the reader has not moved from the start yet has a ring
    stroke(ctx, { color: COLOR.ink, width: 2.2, alpha: 0.95 }, () => {
      if (hour === DAWN) ctx.arc(where.sunX(hour), where.sunY, SUN + 12, 0, TAU);
    });
    stroke(ctx, { color: COLOR.ink, width: 2.2, alpha: 0.95 }, () => {
      if (place === 0) ctx.arc(where.px(place), where.py(positionAt(place)) - 10, 28, 0, TAU);
    });
  }

  update();
  return {
    draw,
    translate: update,
    done: last,
    guided: () => !last(),
  };
}
