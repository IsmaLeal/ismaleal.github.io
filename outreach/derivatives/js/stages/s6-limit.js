/* Stage 6 · what a derivative is, exactly. Any curve f(x), a point x₀ and a step Δx; one thing
   more at each press of "go on":
     curve     the curve and the point x₀
     step      the step Δx to the right, and the second point
     triangle  the triangle of the two points, and the straight line through them
     division  the slope written as a fraction: what the curve goes up, over the step
     shrink    the reader drags the end of the step towards x₀; a lens shows the piece of curve
               over the step and the straight line: with a tiny step they are the same
     limit     the fraction gets "lim" before it and "df/dx =" before that: the derivative
     time      two buttons, f(x) and f(t), change the letter of the bottom axis everywhere

   The colours are those of stages 4 and 5: the curve REAL, what goes up GUESS, the step in ink;
   the straight line through the two points has its own colour, LINE. */
import { TAU, clamp } from '../math.js';
import { byId, createLead, createParts, pointerPosition, setVisible, tell } from '../dom.js';
import { COLOR, GUESS, REAL, big, clear, dot, label, openCanvas, pulseAt, stroke, textWidth } from '../draw.js';
import { t } from '../i18n.js';

const LINE = '#9BD69C';         // --a2 of ../../outreach.css
const RANGE = { x: [0, 4.2], y: [0, 5] };
const f = (x) => 0.25 * x * x + 0.5;
const POINT = 1.5;              // x₀
const SLOPE = 0.5 * POINT;      // of the curve at x₀
const FIRST_STEP = 2;           // Δx at first
const LONGEST = 2.5, TINY = 0.01;
const SNAP = 0.07;              // a step shorter than this becomes TINY
const SAMPLES = 120;
const KNOB = 11;                // px
const GRAB_REACH = 50;          // px
const WORDS = 17;
const MOMENTS = ['curve', 'step', 'triangle', 'division', 'shrink', 'limit', 'time'];

export default function setup() {
  const view = openCanvas('c6');
  const { ctx, element } = view;
  const line = byId('s6line');
  const nextButton = byId('s6next');
  const letterButtons = { x: byId('s6x'), t: byId('s6t') };
  const lead = createLead('s6');

  let moment = 0;               // index in MOMENTS
  let step = FIRST_STEP;        // Δx
  let dragged = false;
  let grabbed = null;           // px from the finger to the knob, while dragging
  let letter = 'x';             // of the bottom axis: x or t
  let seenTime = false;         // has the reader put the time along the bottom?
  let time = 0;

  const name = () => MOMENTS[moment];
  const from = (other) => moment >= MOMENTS.indexOf(other);
  const tiny = () => step === TINY;
  const canGoOn = () => (name() === 'shrink' ? tiny() : name() !== 'time');
  const secant = () => (f(POINT + step) - f(POINT)) / step;
  /* The size of the words of the graph: large where there is room. */
  const words = () => (view.width > 700 ? 23 : 15);
  const formula = () => (view.width > 700 ? 30 : 23);      // the size of the formula at most
  const room = () => big(WORDS) * formula() / 23;           // the formula takes 3.4 of these over the graph
  const heights = () => [`f(${letter}₀)`, `f(${letter}₀ + Δ${letter})`];

  /* The box of the graph: under the room for the formula, and over that for the words of the axis. */
  function layout() {
    // at the left, room for the words of the two heights; under the graph, for those of the two marks
    const left = textWidth(ctx, heights()[1], words()) + 16, right = view.width - big(words()) - 10;
    const top = 3.4 * room() + 14, bottom = view.height - big(words()) - 2 * KNOB - 8;
    const [x0, x1] = RANGE.x, [y0, y1] = RANGE.y;
    return {
      left, right, top, bottom,
      px: (x) => left + (right - left) * (x - x0) / (x1 - x0),
      py: (y) => bottom - (bottom - top) * (y - y0) / (y1 - y0),
    };
  }

  function update() {
    setVisible(nextButton, canGoOn());
    for (const button of Object.values(letterButtons)) setVisible(button, name() === 'time');
    lead(canGoOn() ? nextButton : name() === 'time' && !seenTime ? letterButtons.t : undefined);
    // the last part: before the time has been put along the bottom, with it there, and with the space again
    const key = name() === 'shrink' && !tiny() ? 'shrink0'
      : name() !== 'time' ? name() : letter === 't' ? 'time' : seenTime ? 'space' : 'time0';
    tell(line, 's6' + key, letter);
    parts();
  }

  nextButton.addEventListener('click', () => {
    moment = Math.min(MOMENTS.length - 1, moment + 1);
    update();
  });
  const parts = createParts('s6', {
    canBack: () => moment > 0,
    canOn: () => moment < MOMENTS.length - 1,
    back() {
      moment--;
      letter = 'x';             // the time comes only in the last part
      if (!from('shrink')) {    // these parts show a step that can be seen, and the reader has not shrunk it yet
        step = FIRST_STEP;
        dragged = false;
      }
      update();
    },
    on() {
      if (name() === 'shrink') step = TINY;      // the part after it needs the step shrunk
      moment++;
      update();
    },
  });
  for (const [which, button] of Object.entries(letterButtons)) {
    button.addEventListener('click', () => {
      letter = which;
      if (which === 't') seenTime = true;
      update();
    });
  }

  /* ---------- dragging the end of the step ---------- */

  function moveKnob(x) {
    const { left, right } = layout();
    const before = tiny();
    const raw = RANGE.x[0] + (RANGE.x[1] - RANGE.x[0]) * (x - left) / (right - left) - POINT;
    step = raw < SNAP ? TINY : clamp(raw, SNAP, LONGEST);
    const first = !dragged;
    dragged = true;
    if (first || before !== tiny()) update();
  }
  element.addEventListener('pointerdown', (event) => {
    if (!from('shrink')) return;
    const x = pointerPosition(element, event)[0];
    const knobX = layout().px(POINT + step);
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

  function drawAxes(box) {
    const lit = name() === 'time' && letter === 't';      // the axis of time, lit
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.6 }, () => {
      ctx.moveTo(box.left, box.top);
      ctx.lineTo(box.left, box.bottom);
      if (!lit) ctx.lineTo(box.right, box.bottom);
    });
    if (lit) {
      const beat = pulseAt(time);
      stroke(ctx, { color: GUESS, width: 4, alpha: 0.9 - 0.4 * beat, cap: 'round' }, () => {
        ctx.moveTo(box.left, box.bottom);
        ctx.lineTo(box.right, box.bottom);
      });
    }
    label(ctx, letter, box.right + 3, box.bottom, {
      size: words() + (lit ? 3 : 0), color: lit ? GUESS : COLOR.ink, base: 'middle', italic: true, alpha: lit ? 1 : 0.85,
    });
    label(ctx, `f(${letter})`, box.left + 8, box.top + 2, { size: words(), base: 'top', italic: true, alpha: 0.85 });
  }

  function drawCurve(box) {
    stroke(ctx, { color: REAL, width: 3, cap: 'round', join: 'round' }, () => {
      for (let i = 0; i <= SAMPLES; i++) {
        const x = RANGE.x[0] + (RANGE.x[1] - RANGE.x[0]) * i / SAMPLES;
        ctx.lineTo(box.px(x), box.py(f(x)));
      }
    });
  }

  /* The point x₀ with its mark on the axis and its height on the other axis; from the step on, the second point, the step along
     the axis and its knob; from the triangle on, the triangle and the straight line. */
  function drawPoints(box) {
    const ax = box.px(POINT), ay = box.py(f(POINT));
    const bx = box.px(POINT + step), by = box.py(f(POINT + step));
    const size = words();
    const mark = { size, align: 'center', base: 'top', italic: true, alpha: 1 };
    if (from('triangle')) {
      // the straight line through the two points, across the graph
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.left, box.top, box.right - box.left, box.bottom - box.top);
      ctx.clip();
      const tilt = (by - ay) / (bx - ax);
      stroke(ctx, { color: LINE, width: 2.2 }, () => {
        ctx.moveTo(box.left, ay + tilt * (box.left - ax));
        ctx.lineTo(box.right, ay + tilt * (box.right - ax));
      });
      ctx.restore();
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.85 }, () => {
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, ay);
      });
      stroke(ctx, { color: GUESS, width: 5 }, () => {
        ctx.moveTo(bx, ay);
        ctx.lineTo(bx, by);
      });
      if (bx - ax > 2.2 * big(size)) label(ctx, `Δ${letter}`, (ax + bx) / 2, ay + 5, mark);
    }
    stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.5, dash: [4, 4] }, () => {
      // from each point down to its mark, and across to its height
      ctx.moveTo(box.left, ay);
      ctx.lineTo(ax, ay);
      ctx.lineTo(ax, box.bottom);
      if (from('step')) {
        ctx.moveTo(box.left, by);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx, box.bottom);
      }
    });
    const height = { size, align: 'right', base: 'middle', italic: true, alpha: 1 };
    const apart = ay - by > 1.15 * big(size);      // room for the words of the second height
    label(ctx, heights()[0], box.left - 7, ay, height);
    if (from('step') && apart) label(ctx, heights()[1], box.left - 7, by, height);
    dot(ctx, ax, ay, 5.5, COLOR.ink);
    const far = bx - ax > 3.6 * big(size);       // room for the words of the second mark
    label(ctx, `${letter}₀`, from('step') && !far ? ax - 4 : ax, box.bottom + KNOB + 4, { ...mark, align: from('step') && !far ? 'right' : 'center' });
    if (!from('step')) return;
    dot(ctx, bx, by, 5.5, COLOR.ink);
    if (far) label(ctx, `${letter}₀ + Δ${letter}`, bx, box.bottom + KNOB + 4, mark);
    if (!from('shrink')) {
      dot(ctx, bx, box.bottom, 4, COLOR.ink);
      return;
    }
    // the knob, with an arrow at each side; a ring pulses around it until the reader has moved it
    dot(ctx, bx, box.bottom, KNOB, GUESS);
    stroke(ctx, { color: COLOR.bg, width: 2, cap: 'round', join: 'round' }, () => {
      for (const side of [-1, 1]) {
        ctx.moveTo(bx + side * 2, box.bottom - 4);
        ctx.lineTo(bx + side * 6, box.bottom);
        ctx.lineTo(bx + side * 2, box.bottom + 4);
      }
    });
    if (dragged) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: GUESS, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(bx, box.bottom, KNOB + 5 + 6 * beat, 0, TAU);
    });
  }

  /* The lens: what is over the step, seen so close that the step fills the lens: the piece of
     curve, the straight line and the triangle. It stands at the top left, where the curve is low. */
  function drawLens(box) {
    const radius = clamp(0.17 * Math.min(box.right - box.left, box.bottom - box.top), 44, 84);
    const centreX = box.left + radius + 14, centreY = box.top + radius + 1.6 * big(words());
    const ax = box.px(POINT), ay = box.py(f(POINT));
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.7 }, () => {
      const reach = Math.hypot(ax - centreX, ay - centreY);
      ctx.moveTo(ax, ay);
      ctx.lineTo(centreX + (ax - centreX) * radius / reach, centreY + (ay - centreY) * radius / reach);
    });
    ctx.save();
    ctx.beginPath();
    ctx.arc(centreX, centreY, radius, 0, TAU);
    ctx.fillStyle = COLOR.bg;
    ctx.fill();
    ctx.clip();
    // how many px of height a unit of f takes for each px a unit of x takes, on this screen
    const ratio = ((box.bottom - box.top) / (RANGE.y[1] - RANGE.y[0])) / ((box.right - box.left) / (RANGE.x[1] - RANGE.x[0]));
    const rise = secant() * ratio;
    const along = 1.35 * radius / Math.hypot(1, rise), up = along * rise;
    const fromX = centreX - along / 2, fromY = centreY + up / 2;
    const place = (x) => [fromX + along * (x - POINT) / step, fromY - along * ratio * (f(x) - f(POINT)) / step];
    stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.85 }, () => {
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(fromX + along, fromY);
    });
    stroke(ctx, { color: GUESS, width: 5 }, () => {
      ctx.moveTo(fromX + along, fromY);
      ctx.lineTo(fromX + along, fromY - up);
    });
    stroke(ctx, { color: LINE, width: 2.2 }, () => {
      ctx.moveTo(fromX - along, fromY + up);
      ctx.lineTo(fromX + 2 * along, fromY - 2 * up);
    });
    stroke(ctx, { color: REAL, width: 3, cap: 'round', join: 'round' }, () => {
      for (let i = 0; i <= 40; i++) ctx.lineTo(...place(POINT + step * (-0.6 + 2.2 * i / 40)));
    });
    ctx.restore();
    stroke(ctx, { color: COLOR.ink, width: 1.6, alpha: 0.9 }, () => {
      ctx.arc(centreX, centreY, radius, 0, TAU);
    });
  }

  /* The formula over the graph: the fraction; from the limit on, "lim" before it and the
     derivative with its letters before that. As large as fits in the width of the canvas. */
  function drawFormula(box) {
    const y = 1.7 * room() + 4;
    const withLimit = from('limit');
    const value = `= ${t('decimals')(withLimit ? SLOPE : secant())}`;
    /* Draws it, or only measures it: returns the x where it ends. */
    const write = (size, paint) => {
      let x = 10;
      const gap = 0.3 * big(size);
      const fraction = (top, bottom) => {
        const width = Math.max(textWidth(ctx, top, size), textWidth(ctx, bottom, size)) + 8;
        if (paint) {
          const options = { size, align: 'center', italic: true, alpha: 1 };
          label(ctx, top, x + width / 2, y - 0.3 * big(size), { ...options, color: GUESS, base: 'alphabetic' });
          label(ctx, bottom, x + width / 2, y + 0.3 * big(size), { ...options, base: 'top' });
          stroke(ctx, { color: COLOR.ink, width: 1.6 }, () => {
            ctx.moveTo(x, y);
            ctx.lineTo(x + width, y);
          });
        }
        x += width + gap;
      };
      const word = (text, italic = false) => {
        if (paint) label(ctx, text, x, y, { size, base: 'middle', italic, alpha: 1 });
        x += textWidth(ctx, text, size) + gap;
      };
      if (withLimit) {
        fraction('df', `d${letter}`);
        word('=');
        const under = `Δ${letter}→0`;
        const width = Math.max(textWidth(ctx, 'lim', size), textWidth(ctx, under, 0.6 * size));
        if (paint) {
          label(ctx, 'lim', x + width / 2, y, { size, align: 'center', base: 'middle', alpha: 1 });
          label(ctx, under, x + width / 2, y + 0.65 * big(size), { size: 0.6 * size, align: 'center', base: 'top', italic: true, alpha: 1 });
        }
        x += width + gap;
      }
      fraction(`f(${letter}₀ + Δ${letter}) − f(${letter}₀)`, `Δ${letter}`);
      word(value);
      return x - gap;
    };
    let size = formula();
    while (size > 10 && write(size, false) > box.right) size -= 0.5;
    write(size, true);
  }

  function draw(dt) {
    time += dt;
    clear(view);
    const box = layout();
    drawAxes(box);
    drawCurve(box);
    drawPoints(box);
    if (from('shrink')) drawLens(box);
    if (from('division')) drawFormula(box);
  }

  update();
  return {
    draw,
    translate: update,
    done: () => seenTime,
    guided: () => !seenTime,
  };
}
