/* Stage 4 · no speedometer. The same car and the same trip, already driven: its curve is whole,
   and the speedometer is covered. The car asks at what moment of the trip it goes fastest. The
   reader moves the time with the round knob on the axis of t; a lens beside the point of the
   curve shows the curve from very close, where it is a small straight line, with its triangle:
   the metres gone in 1 second. With the button "here I go fastest" the cover lifts and the needle
   says the speed at the moment chosen. A miss lights the right moment with a ring, and the reader
   moves the time again; after a hit the speedometer stays uncovered and follows the knob. How
   steep the curve is at each instant is the speed at that instant: the derivative. */
import { TAU, clamp, mix, smoothStep } from '../math.js';
import { byId, createLead, pointerPosition, say, setVisible } from '../dom.js';
import { COLOR, GUESS, REAL, big, clear, dot, label, openCanvas, pencilLine, pulseAt, stroke, textWidth } from '../draw.js';
import { FASTEST_AT, drawSpeedometer, positionAt, speedAt } from '../car.js';
import { drawCarAt, drawRoad, drawTimeAxis, placePlot } from '../plot.js';
import { t } from '../i18n.js';

const TRIP = 2;                 // hours
const RANGE = { t: [0, 2.1], x: [0, 105] };
const MARKS = [50, 100].map((km) => ({ km, text: `${km} km` }));
const TICKS = [1, 2].map((hour) => ({ t: hour, text: `${hour} h` }));
const START = 0.4;              // hours: where the knob is at first
const SAMPLES = 160;            // points of the curve

const NEAR_SPEED = 0.9;         // a moment at which the car goes this much of its top speed is a hit,
const NEAR_PX = 8;              // and so is a knob this close to the right place
const GRAB_REACH = 50;          // px
const KNOB = 11;                // px: the radius of the knob
const SWING_SECONDS = 0.7;      // the needle going to the speed when the cover lifts

export default function setup() {
  const view = openCanvas('c4');
  const { ctx, element } = view;
  const line = byId('s4line');
  const hereButton = byId('s4here');
  const lead = createLead('s4');

  let hours = START;            // the moment the knob is at
  let dragged = false;          // has the reader moved the knob?
  let grabbed = null;           // px from the finger to the knob, while dragging
  let answer = 'none';          // none · miss · hit: what the last press of the button gave
  let won = false;              // has the reader ever hit?
  let swing = 1;                // the needle going from 0 to the speed, from 0 to 1
  let time = 0;

  const plotNow = () => placePlot(view, RANGE);
  /* The metres gone in 1 second at a moment, as written, and the km/h they come to. */
  const metresAt = (moment) => Number((speedAt(moment) / 3.6).toFixed(1));
  const kmhAt = (moment) => Math.round(3.6 * metresAt(moment));

  function update() {
    setVisible(hereButton, !won);
    hereButton.disabled = !dragged || answer !== 'none';
    lead(dragged && answer === 'none' && !won ? hereButton : undefined);

    let more;
    if (won) {
      say(line, 's4hit', t('metres')(metresAt(hours)), kmhAt(hours));
      more = 's4hitMore';
    } else if (answer === 'miss') {
      say(line, 's4miss', kmhAt(hours));
      more = 's4missMore';
    } else {
      say(line, 's4start');
      more = 's4startMore';
    }
    const paragraph = document.createElement('span');
    paragraph.className = 'more';
    say(paragraph, more);
    line.append(paragraph);
  }

  hereButton.addEventListener('click', () => {
    const plot = plotNow();
    const close = Math.abs(plot.px(hours) - plot.px(FASTEST_AT)) <= NEAR_PX;
    answer = close || speedAt(hours) >= NEAR_SPEED * speedAt(FASTEST_AT) ? 'hit' : 'miss';
    if (answer === 'hit') won = true;
    swing = 0;
    update();
  });

  /* ---------- moving the time ---------- */

  function moveKnob(x) {
    const plot = plotNow();
    hours = clamp(mix(RANGE.t[0], RANGE.t[1], (x - plot.left) / (plot.right - plot.left)), 0, TRIP);
    const changed = !dragged || answer === 'miss';
    dragged = true;
    if (answer === 'miss') answer = 'none';      // the cover is back on, for another try
    if (changed || won) update();
  }
  element.addEventListener('pointerdown', (event) => {
    const x = pointerPosition(element, event)[0];
    const knobX = plotNow().px(hours);
    // near the knob the drag is relative; anywhere else the knob comes under the finger
    grabbed = Math.abs(x - knobX) < GRAB_REACH ? knobX - x : 0;
    element.setPointerCapture?.(event.pointerId);
    if (grabbed === 0) moveKnob(x);
  });
  element.addEventListener('pointermove', (event) => {
    if (grabbed === null) return;
    moveKnob(pointerPosition(element, event)[0] + grabbed);
  });
  for (const end of ['pointerup', 'pointercancel']) {
    element.addEventListener(end, () => {
      grabbed = null;
    });
  }

  /* ---------- drawing ---------- */

  function drawCurve(plot) {
    stroke(ctx, { color: REAL, width: 3, cap: 'round', join: 'round' }, () => {
      for (let i = 0; i <= SAMPLES; i++) ctx.lineTo(plot.px(TRIP * i / SAMPLES), plot.py(positionAt(TRIP * i / SAMPLES)));
    });
  }

  /* The knob on the axis of t, under the point of the curve, with an arrow at each side; a ring
     pulses around it until the reader has moved it. */
  function drawKnob(plot) {
    const x = plot.px(hours);
    pencilLine(ctx, x, plot.bottom, x, plot.py(positionAt(hours)), GUESS, 0.4);
    dot(ctx, x, plot.bottom, KNOB, GUESS);
    stroke(ctx, { color: COLOR.bg, width: 2, cap: 'round', join: 'round' }, () => {
      for (const side of [-1, 1]) {
        ctx.moveTo(x + side * 2, plot.bottom - 4);
        ctx.lineTo(x + side * 6, plot.bottom);
        ctx.lineTo(x + side * 2, plot.bottom + 4);
      }
    });
    if (dragged) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: GUESS, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(x, plot.bottom, KNOB + 5 + 6 * beat, 0, TAU);
    });
  }

  /* The lens: the curve around its point seen from very close, where it is a small straight line
     as steep as the curve is there, with its triangle (1 second along, the metres gone up) and
     under it that rule of three in words. It stands in the top left corner of the graph, where
     the curve never goes, and a thin line joins it to the point. */
  function drawLens(plot) {
    const x = plot.px(hours);
    const y = plot.py(positionAt(hours));
    // the length of the small straight line: larger on a larger graph
    const piece = clamp(0.16 * Math.min(plot.right - plot.left, plot.bottom - plot.top), 62, 110);
    const radius = piece / 2 + 14;
    const words = big(17);
    const caption = `1 s → ${t('metres')(metresAt(hours))}`;
    const centreX = plot.left + radius + 8;
    const centreY = plot.top + radius;
    // how steep the curve is at the point, on this screen
    const slope = speedAt(hours) * (plot.py(0) - plot.py(1)) / (plot.px(1) - plot.px(0));
    const along = piece / Math.hypot(1, slope), up = along * slope;
    const fromX = centreX - along / 2, fromY = centreY + up / 2;

    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.7 }, () => {
      ctx.arc(x, y, 6, 0, TAU);
      const reach = Math.hypot(x - centreX, y - centreY);
      if (reach > radius + 8) {
        ctx.moveTo(x + (centreX - x) * 6 / reach, y + (centreY - y) * 6 / reach);
        ctx.lineTo(centreX + (x - centreX) * radius / reach, centreY + (y - centreY) * radius / reach);
      }
    });
    ctx.save();
    ctx.fillStyle = COLOR.bg;
    ctx.beginPath();
    ctx.arc(centreX, centreY, radius, 0, TAU);
    ctx.fill();
    ctx.fillRect(plot.left + 2, centreY + radius + 2, textWidth(ctx, caption, 17) + 12, 1.5 * words);
    ctx.restore();
    stroke(ctx, { color: COLOR.ink, width: 1.6, alpha: 0.9 }, () => {
      ctx.arc(centreX, centreY, radius, 0, TAU);
    });
    stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.85 }, () => {
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(fromX + along, fromY);
    });
    stroke(ctx, { color: GUESS, width: 5 }, () => {
      ctx.moveTo(fromX + along, fromY);
      ctx.lineTo(fromX + along, fromY - up);
    });
    stroke(ctx, { color: REAL, width: 3, cap: 'round' }, () => {
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(fromX + along, fromY - up);
    });
    label(ctx, caption, plot.left + 8, centreY + radius + 0.85 * words, {
      size: 17, color: GUESS, base: 'middle', alpha: 1,
    });
  }

  /* The speedometer, under the curve at the right; covered, a disc hides its needle. */
  function drawDial(plot) {
    const radius = clamp(0.2 * Math.min(plot.right - plot.left, plot.bottom - plot.top), 36, 92);
    const x = plot.right - radius - 6;
    const y = plot.bottom - 0.55 * radius - 2 * big(Math.max(14, radius / (3.4 * big(1)))) - 2 * KNOB;
    const covered = answer === 'none' && !won;
    drawSpeedometer(ctx, x, y, radius, covered ? null : speedAt(hours) * smoothStep(swing));
    if (!covered) return;
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = COLOR.ink;
    ctx.beginPath();
    ctx.arc(x, y, 0.8 * radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function draw(dt) {
    time += dt;
    swing = Math.min(1, swing + dt / SWING_SECONDS);
    clear(view);
    const plot = plotNow();
    drawRoad(ctx, plot, MARKS);
    drawTimeAxis(ctx, plot, TICKS);
    drawDial(plot);
    if (answer === 'miss') {
      // where the car goes fastest: the place to take the knob to
      const beat = pulseAt(time);
      stroke(ctx, { color: GUESS, width: 2.5, alpha: 0.95 - 0.4 * beat }, () => {
        ctx.arc(plot.px(FASTEST_AT), plot.py(positionAt(FASTEST_AT)), 12 + 5 * beat, 0, TAU);
      });
    }
    drawCarAt(ctx, plot, positionAt(hours), hours, REAL);
    drawLens(plot);
    drawCurve(plot);      // over the words of the lens, which hide only the pencil line of the car
    drawKnob(plot);
  }

  update();
  return { draw, translate: update, done: () => won, guided: () => !won };
}
