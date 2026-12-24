/* Stage 4 · no speedometer. The same car and the same trip, already driven: its curve is whole,
   and the speedometer is broken. The reader finds how fast the car was going at the moment NOW
   with a rule of three read off the curve: how far the car went in the hour after NOW, then in
   the minute after, then in the second after. Each time the graph is enlarged around NOW, a
   triangle is drawn on the curve (the time, and the km gone in it), the rule of three is written
   in the corner of the graph, and the needle of the speedometer goes to what the rule says. The
   shorter the time, the closer to the speed the speedometer read at NOW in stage 2: that speed,
   the speed of one instant, is the derivative.

   Inside this file times are in hours from NOW and positions in km from where the car is at
   NOW, as in stage 2. */
import { clamp, mix, smoothStep } from '../math.js';
import { byId, createLead, say, setVisible } from '../dom.js';
import { COLOR, GUESS, REAL, big, clear, label, openCanvas, stroke } from '../draw.js';
import { NOW, SPEED_NOW, drawSpeedometer, positionAt } from '../car.js';
import { drawCarAt, drawRoad, drawRuleOfThree, drawTimeAxis, placePlot, rangeBetween, roadMarks } from '../plot.js';
import { t } from '../i18n.js';

const placeAt = (hours) => positionAt(NOW + hours) - positionAt(NOW);

/* The three times the reader looks at: how long in hours, the name of the button, the mark on
   the axis, the time as written in the rule of three, and the hour as written in that unit. */
const SPANS = [
  { ahead: 1, key: 'hour', tick: '+1 h', one: '1 h' },
  { ahead: 1 / 60, key: 'minute', tick: '+1 min', one: '1 min', hour: '60 min' },
  { ahead: 1 / 3600, key: 'second', tick: '+1 s', one: '1 s', hour: '3600 s' },
];
/* What the graph shows for each: the whole trip for the hour; for the others the time looked at
   and some of the past. Under the triangle, at the right, there is room for the speedometer; over
   the curve, at the left, for the rule of three. */
const BEHIND = 0.6, BEYOND = 1.1, ABOVE = 1.35;      // in times the time looked at
const RANGES = SPANS.map(({ ahead }, index) => ({
  t: [index === 0 ? -NOW : -BEHIND * ahead, BEYOND * ahead],
  x: [index === 0 ? placeAt(-NOW) : -BEHIND * SPEED_NOW * ahead, ABOVE * (index === 0 ? placeAt(1) : SPEED_NOW * ahead)],
}));

const ZOOM_SECONDS = 3.2;       // enlarging the graph, the wait before it included
const WAIT = 0.25;              // the part of it in which the frame shows up and the graph is still
const TRIANGLE_SECONDS = 2.2;   // drawing the triangle: the time, the km, the straight line
const SWING_SECONDS = 0.6;      // the needle going to what the rule of three says
const CURVE_POINTS = 80;

export default function setup() {
  const view = openCanvas('c4');
  const { ctx } = view;
  const line = byId('s4line');
  const buttons = SPANS.map(({ key }) => byId('s4' + key));
  const lead = createLead('s4');

  let selected = -1;            // the time on screen: an index of SPANS, or none yet
  let lastReached = false;      // has the reader ever selected the last time?
  const seen = [false, false, false];     // has the triangle of each time been drawn to its end?
  let aim = 1;                  // the graph going from `rangeFrom` to that of the selected time, from 0 to 1
  let rangeFrom = RANGES[0];
  let triangle = 0;             // the triangle of the selected time being drawn, from 0 to 1
  let needleFrom = null;        // the needle goes from one reading
  let needleTo = null;          // to another,
  let swing = 1;                // from 0 to 1

  const isZoom = () => selected >= 0 && rangeFrom.t[1] !== RANGES[selected].t[1];
  const wait = () => (isZoom() ? WAIT : 0);
  const progress = () => smoothStep((aim - wait()) / (1 - wait()));
  const rangeNow = () => (selected < 0 ? RANGES[0] : rangeBetween(rangeFrom, RANGES[selected], progress()));
  /* What the rule of three of a time says, in km/h, as the reader reads it: with the km rounded
     as they are written. */
  const speedOf = (index) => Math.round(placeAt(SPANS[index].ahead) / SPANS[index].ahead);
  /* The km gone in a time, as written. */
  const goneIn = (index) => (index === 2 ? t('metres')(1000 * placeAt(SPANS[2].ahead)) : t('distance')(placeAt(SPANS[index].ahead)));

  /* The sentence, and under it, once the triangle is whole, what to do next. */
  function update() {
    const moving = selected >= 0 && (aim < 1 || triangle < 1);
    let next;                   // the first time not seen yet, once the one before it has been
    buttons.forEach((button, index) => {
      const open = index === 0 || seen[index - 1];
      setVisible(button, open);
      button.disabled = moving;
      button.setAttribute('aria-pressed', index === selected ? 'true' : 'false');
      if (open && !seen[index] && index !== selected) next = button;
    });
    lead(moving ? undefined : next);

    let more;
    if (selected < 0) {
      say(line, 's4start');
      more = 's4startMore';
    } else {
      say(line, 's4' + SPANS[selected].key, goneIn(selected), speedOf(selected));
      if (seen[selected]) more = 's4' + SPANS[selected].key + 'More';
    }
    if (!more) return;
    const paragraph = document.createElement('span');
    paragraph.className = 'more';
    say(paragraph, more, SPEED_NOW);
    line.append(paragraph);
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (index === selected) return;
      rangeFrom = rangeNow();
      selected = index;
      if (index === SPANS.length - 1) lastReached = true;
      aim = 0;
      triangle = 0;
      update();
    });
  });

  /* ---------- drawing ---------- */

  function advance(dt) {
    if (selected < 0) return;
    if (aim < 1) aim = Math.min(1, aim + dt / (isZoom() ? ZOOM_SECONDS : 0.01));
    else if (triangle < 1) {
      triangle = Math.min(1, triangle + dt / TRIANGLE_SECONDS);
      if (triangle === 1) {
        seen[selected] = true;
        needleFrom = needleTo ?? 0;
        needleTo = speedOf(selected);
        swing = 0;
        update();
      }
    }
    swing = Math.min(1, swing + dt / SWING_SECONDS);
  }

  function drawCurve(plot, range) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(plot.left, 0, view.width, plot.bottom);    // what the graph leaves behind as it grows is not drawn
    ctx.clip();
    const from = Math.max(-NOW, range.t[0]), to = Math.min(NOW, range.t[1]);
    stroke(ctx, { color: REAL, width: 3, cap: 'round', join: 'round' }, () => {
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

  /* The triangle of the selected time, as far as it has been drawn: first the time, along the
     level of the car at NOW; then the km gone, straight up; then the straight line that joins the
     two points of the curve, which is the rule of three. */
  function drawTriangle(plot) {
    const { ahead } = SPANS[selected];
    const gone = placeAt(ahead);
    const base = clamp(triangle / 0.35, 0, 1);
    const side = clamp((triangle - 0.35) / 0.3, 0, 1);
    const slope = clamp((triangle - 0.65) / 0.35, 0, 1);
    stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.85 }, () => {
      ctx.moveTo(plot.px(0), plot.py(0));
      ctx.lineTo(plot.px(ahead * base), plot.py(0));
    });
    if (side > 0) {
      stroke(ctx, { color: GUESS, width: 5 }, () => {
        ctx.moveTo(plot.px(ahead), plot.py(0));
        ctx.lineTo(plot.px(ahead), plot.py(gone * side));
      });
    }
    if (side === 1) {
      // low on the side, where the straight line is far from it
      label(ctx, goneIn(selected), plot.px(ahead) - 10, plot.py(0.28 * gone), { size: 16, color: GUESS, align: 'right', base: 'middle', alpha: 1 });
    }
    if (slope > 0) {
      stroke(ctx, { color: GUESS, width: 2, dash: [6, 5], cap: 'round' }, () => {
        ctx.moveTo(plot.px(0), plot.py(0));
        ctx.lineTo(plot.px(ahead * slope), plot.py(gone * slope));
      });
    }
  }

  function draw(dt) {
    advance(dt);
    clear(view);
    const range = rangeNow();
    const plot = placePlot(view, range);
    const span = SPANS[selected];

    drawRoad(ctx, plot, roadMarks(range.x));
    const ticks = [{ t: 0, text: `${NOW} h` }];
    if (span && aim === 1) ticks.push({ t: span.ahead, text: span.tick, color: GUESS });
    drawTimeAxis(ctx, plot, ticks);
    drawCurve(plot, range);
    drawZoomFrame(plot);
    drawCarAt(ctx, plot, 0, 0, REAL);
    if (span && aim === 1) {
      drawTriangle(plot);
      if (triangle > 0.35) drawCarAt(ctx, plot, placeAt(span.ahead), span.ahead, GUESS, true);
      if (triangle === 1) {
        // the rule of three: what the curve gives, and for the shorter times what it comes to in an hour
        const rows = [{ from: span.one, to: goneIn(selected), color: REAL }];
        if (span.hour) rows.push({ from: span.hour, to: `${speedOf(selected)} km`, color: GUESS });
        drawRuleOfThree(ctx, plot, rows);
      }
    }

    // under the level of the car at NOW, at the right: nothing else is ever drawn there
    const room = plot.bottom - plot.py(0);
    const radius = Math.min(clamp(0.2 * Math.min(plot.right - plot.left, plot.bottom - plot.top), 36, 92), (room - 16) / 2.14);
    const speed = needleTo === null ? null : mix(needleFrom, needleTo, smoothStep(swing));
    drawSpeedometer(ctx, plot.right - radius - 6, plot.bottom - 0.55 * radius - 2 * big(Math.max(14, radius / (3.4 * big(1)))) - 6, radius, speed);
  }

  update();
  return { draw, translate: update, done: () => seen[2], guided: () => !lastReached };
}
