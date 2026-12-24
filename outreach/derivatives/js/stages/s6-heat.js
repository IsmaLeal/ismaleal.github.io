/* Stage 6 · two things change at once. The mountain road of stage 5, and on it the car with a
   thermometer. The temperature depends on two things: the time of day (the sun, which the reader
   drags along its line in the sky) and the place (the car, which the reader drags along the road).

   The moments, one after another with the button "go on":
     time     the car stands still and the reader moves the sun: 1 h → 2 °C
     space    the sun stands still and the reader moves the car: 1 km → −6 °C
     ratio    the two rules of three as two fractions
     tiny     the two fractions with their letters: dT over dt, dT over dx
     partial  the d written ∂, and the line of the sun and the ground lit
     name     partial derivatives
     both     the same trip in three ways, each with its button: first the sun and then the car,
              first the car and then the sun, the two at once; the thermometer ends the same, and
              two bars beside it show the part of the change that comes from the time and the part
              that comes from the place
     total    the whole change written as one equation, dT = ∂T/∂t dt + ∂T/∂x dx, large, and
              under it, small, the same with the numbers of the trip
     surface  the temperature at every place and every hour, drawn as a sheet over the two axes
              x and t; the point of the car on it, and through the point the line of the sheet
              along t and the line along x: the two slopes are the two partial derivatives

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
const DRIVE_TO = 1.5;           // km: where the drive of the last moment ends
const DRIVE_SECONDS = 6;
const WORDS = 17;
const SMALL = 13;               // the size of the small row of numbers under the equation
const MOMENTS = ['time', 'space', 'ratio', 'tiny', 'partial', 'name', 'both', 'total', 'surface'];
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
  const WAYS = ['sun', 'car', 'pair'];      // the three ways of the trip: which goes first
  const wayButtons = WAYS.map((way) => byId('s6' + way));
  const lead = createLead('s6');

  let moment = 0;               // index in MOMENTS
  let hour = DAWN;              // where the sun is
  let place = 0;                // km: where the car is
  let sunMoved = false, carMoved = false;
  let grabbed = null;           // { what: 'sun' | 'car', offset } while dragging
  let driving = false;
  let way = 'pair';             // the way of the trip being driven
  const tried = new Set();      // the ways the reader has seen whole
  let drive = 0;                // the drive of the last moment, from 0 to 1
  let time = 0;

  const name = () => MOMENTS[moment];
  const last = () => moment === MOMENTS.length - 1;
  const driveMoment = () => name() === 'both' || name() === 'total';
  const canGoOn = () => (name() === 'time' ? hour - DAWN >= ENOUGH_HOURS
    : name() === 'space' ? place >= ENOUGH_KM : name() === 'both' ? tried.size === WAYS.length : !last());

  /* Where everything goes: the corner for the words at the top, under it the line of the sun,
     and under that the mountain. */
  function layout() {
    const plot = placePlot(view, RANGE);
    const sunY = plot.top + 3 * big(WORDS) + 10 + SUN + 6 + 1.4 * big(SMALL);      // room for the small row
    const peak = sunY + SUN + 16;      // the height on the canvas of 100 m
    return {
      plot, sunY,
      px: plot.px,
      py: (metres) => plot.bottom - (plot.bottom - peak) * metres / 100,
      sunX: (h) => mix(plot.left + SUN, plot.right - SUN, (h - DAWN) / (NOON - DAWN)),
    };
  }

  function update() {
    setVisible(nextButton, canGoOn() && !driving);
    for (const button of wayButtons) setVisible(button, driveMoment() && !driving);
    const untried = wayButtons.find((button, index) => !tried.has(WAYS[index]));
    lead(driving ? undefined : name() === 'both' && untried ? untried : canGoOn() ? nextButton : undefined);
    const key = name() === 'time' && !sunMoved ? 'time0' : name() === 'space' && !carMoved ? 'space0'
      : name() === 'both' && !canGoOn() ? 'both0' : name();
    say(line, 's6' + key);
  }

  nextButton.addEventListener('click', () => {
    moment = Math.min(MOMENTS.length - 1, moment + 1);
    update();
  });
  wayButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      way = WAYS[index];
      hour = DAWN;
      place = 0;
      drive = 0;
      driving = true;
      update();
    });
  });

  /* ---------- dragging the sun and the car ---------- */

  const free = (what) => !driving && (what === 'sun' ? name() !== 'space' : name() !== 'time');

  function move(what, x) {
    const { plot } = layout();
    const before = canGoOn();
    if (what === 'sun') {
      hour = clamp(mix(DAWN, NOON, (x - plot.left - SUN) / (plot.right - plot.left - 2 * SUN)), DAWN, NOON);
      const first = !sunMoved;
      sunMoved = true;
      if (first || before !== canGoOn()) update();
    } else {
      place = clamp(mix(RANGE.t[0], RANGE.t[1], (x - plot.left) / (plot.right - plot.left)), 0, ROAD_END);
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
    const at = what === 'sun' ? sunX(hour) : px(place);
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
    const lit = moment >= MOMENTS.indexOf('partial');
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
    const x = px(place), y = py(positionAt(place));
    const slope = speedAt(place) * (py(0) - py(1)) / (px(1) - px(0));
    drawSideCar(ctx, x, y, -Math.atan(slope), 1);
    if (name() !== 'space' || carMoved) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: REAL, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(x, y - 10, 26 + 6 * beat, 0, TAU);
    });
  }

  /* The thermometer of the car, in a box at the bottom right; at the last moment, at its left,
     two bars: how much of the change since dawn at the foot of the road comes from the time,
     and how much from the place. */
  function drawThermometer({ plot }) {
    const withBars = driveMoment() && (driving || tried.size > 0);
    // with the bars the box is larger on a small screen, for their numbers to fit
    const side = clamp(0.24 * Math.min(plot.right - plot.left, plot.bottom - plot.top), withBars ? 88 : 58, 120);
    const width = withBars ? 2.3 * side : side;
    const left = plot.right - width - 4;
    const top = plot.bottom - side - big(13) - 14;
    const degrees = temperature(hour, place);
    ctx.save();
    ctx.fillStyle = COLOR.bg;
    ctx.beginPath();
    ctx.roundRect(left, top, width, side, 8);
    ctx.fill();
    ctx.restore();
    stroke(ctx, { color: COLOR.ink, width: Math.max(2, side / 30), alpha: 0.85 }, () => {
      ctx.roundRect(left, top, width, side, 8);
    });
    // the tube and its bulb
    const tubeX = left + width - side / 2;
    const tubeTop = top + 0.12 * side, tubeBottom = top + 0.56 * side;
    const bulb = 0.085 * side;
    const level = mix(tubeBottom, tubeTop, clamp((degrees - COLDEST) / (WARMEST - COLDEST), 0, 1));
    stroke(ctx, { color: COLOR.ink, width: 0.11 * side, alpha: 0.3, cap: 'round' }, () => {
      ctx.moveTo(tubeX, tubeTop);
      ctx.lineTo(tubeX, tubeBottom);
    });
    stroke(ctx, { color: shade(degrees), width: 0.07 * side, cap: 'round' }, () => {
      ctx.moveTo(tubeX, level);
      ctx.lineTo(tubeX, tubeBottom + bulb);
    });
    dot(ctx, tubeX, tubeBottom + bulb, bulb, shade(degrees));
    label(ctx, t('degrees')(degrees), tubeX, top + 0.86 * side, {
      size: Math.max(13, side / (4.4 * big(1))), align: 'center', base: 'middle', alpha: 1,
    });
    if (!withBars) return;
    const parts = [
      { degrees: WARMING * (hour - DAWN), color: GUESS, letter: 't' },
      { degrees: COOLING * place, color: REAL, letter: 'x' },
    ];
    const zero = top + 0.5 * side;
    const reach = 0.24 * side;                                 // the length of the longest bar
    const most = Math.max(WARMEST - AT_DAWN, AT_DAWN - COLDEST);
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.6 }, () => {
      ctx.moveTo(left + 0.1 * side, zero);
      ctx.lineTo(left + 1.2 * side, zero);
    });
    parts.forEach((part, index) => {
      const x = left + (0.36 + 0.58 * index) * side;
      const length = reach * part.degrees / most;
      ctx.save();
      ctx.fillStyle = part.color;
      ctx.fillRect(x - 0.11 * side, zero - Math.max(0, length), 0.22 * side, Math.abs(length));
      ctx.restore();
      const up = part.degrees >= 0;
      label(ctx, t('change')(part.degrees).replace(' °C', ''), x, zero - length + (up ? -4 : 4), {
        size: Math.max(12, side / (7 * big(1))), color: part.color, align: 'center', base: up ? 'alphabetic' : 'top', alpha: 1,
      });
      label(ctx, part.letter, x, zero + (up ? 4 : -4), {
        size: Math.max(13, side / (7 * big(1))), color: part.color, align: 'center', base: up ? 'top' : 'alphabetic', italic: true, alpha: 1,
      });
    });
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

  /* The corner at the top: the rule of three of what the reader is moving; then the two
     fractions, step by step. */
  function drawCorner({ plot }) {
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
      return;
    }
    const y = plot.top + 1.5 * big(WORDS);
    if (name() === 'total') {
      /* The whole change as one equation; draws it, or only measures it: returns the x where it ends. */
      const write = (size, paint) => {
        let x = plot.left + 10;
        const word = (text, color = COLOR.ink) => {
          if (paint) label(ctx, text, x, y, { size, color, base: 'middle', italic: true, alpha: 1 });
          x += textWidth(ctx, text, size) + 0.3 * big(size);
        };
        word('dT');
        word('=');
        x += fraction(x, y, size, '∂T', '∂t', GUESS, true, paint) + 0.2 * big(size);
        word('dt', GUESS);
        word('+');
        x += fraction(x, y, size, '∂T', '∂x', REAL, true, paint) + 0.2 * big(size);
        word('dx', REAL);
        return x;
      };
      let size = 25;
      while (size > 12 && write(size, false) > plot.right) size -= 1;
      write(size, true);
      /* Under it, small: the same equation with the numbers of the trip since dawn at the foot
         of the road. */
      const numbers = [
        { text: `${t('change')(temperature(hour, place) - AT_DAWN)} =`, color: COLOR.ink },
        { text: `${t('whole')(WARMING)} °C/h · ${t('amount')(hour - DAWN, 'h')}`, color: GUESS },
        { text: `${COOLING < 0 ? '−' : '+'} ${Math.abs(COOLING)} °C/km · ${t('amount')(place, 'km')}`, color: REAL },
      ];
      let small = SMALL;
      const gap = () => 0.35 * big(small);
      const width = () => numbers.reduce((sum, { text }) => sum + textWidth(ctx, text, small) + gap(), -gap());
      while (small > 9 && width() > plot.right - 8) small -= 0.5;
      let x = Math.max(8, Math.min(plot.left + 10, plot.right - width()));
      for (const { text, color } of numbers) {
        label(ctx, text, x, plot.top + 3 * big(WORDS) + 6 + 0.7 * big(SMALL), { size: small, color, base: 'middle', alpha: 1 });
        x += textWidth(ctx, text, small) + gap();
      }
      return;
    }
    const letter = name() === 'ratio' ? null : name() === 'tiny' ? 'd' : '∂';      // also at the sheet
    const pieces = [
      { top: `${t('whole')(WARMING)} °C`, bottom: '1 h', axis: 't', value: `${t('whole')(WARMING)} °C/h`, color: GUESS },
      { top: `${t('whole')(COOLING)} °C`, bottom: '1 km', axis: 'x', value: `${t('whole')(COOLING)} °C/km`, color: REAL },
    ];
    /* Draws the two, or only measures them: returns the x where they end. */
    const write = (size, paint) => {
      let x = plot.left + 10;
      for (const piece of pieces) {
        if (letter === null) {
          x += fraction(x, y, size, piece.top, piece.bottom, piece.color, false, paint);
        } else {
          x += fraction(x, y, size, `${letter}T`, `${letter}${piece.axis}`, piece.color, true, paint);
          const value = `= ${piece.value}`;
          if (paint) label(ctx, value, x + 0.35 * big(size), y, { size, base: 'middle', alpha: 1 });
          x += 0.35 * big(size) + textWidth(ctx, value, size);
        }
        x += 1.1 * big(size);
      }
      return x - 1.1 * big(size);
    };
    // as large as fits in the width of the graph
    let size = 25;
    while (size > 12 && write(size, false) > plot.right) size -= 1;
    write(size, true);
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
    if (driving) {
      drive = Math.min(1, drive + dt / DRIVE_SECONDS);
      // which goes in the first half of the trip and which in the second; or the two all along
      const first = smoothStep(Math.min(1, 2 * drive)), second = smoothStep(Math.max(0, 2 * drive - 1));
      const whole = smoothStep(drive);
      hour = mix(DAWN, NOON, way === 'sun' ? first : way === 'car' ? second : whole);
      place = DRIVE_TO * (way === 'car' ? first : way === 'sun' ? second : whole);
      if (drive === 1) {
        driving = false;
        tried.add(way);
        update();
      }
    }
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
  }

  update();
  return {
    draw,
    translate: update,
    done: last,
    guided: () => !last(),
  };
}
