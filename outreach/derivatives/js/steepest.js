/* What stages 4 and 5 share: the curve of the trip, whole; a question (where is it steepest?);
   a round knob on the horizontal axis that the reader drags; a lens that shows the curve from
   very close as a small straight line with its triangle; a rule of three in the corner of the
   graph; a gauge that is covered until the reader answers with a button; and then, step by step
   with a button, the same thing written as a fraction, as a derivative with its letters, and
   named after the horizontal axis.

   The phases:  intro (only with opening.intro)  →  ask  →  steps 0, 1, 2 … once the reader hits
     step 0   the steeper, the more
     step 1   the rule of three as a fraction: what goes up over what goes along
     step 2   the same fraction with the letters of very small pieces: the derivative
     step 3   the letter of the horizontal axis lit: what kind of derivative this is
     step 4   (only with `others`) this derivative beside those of the stages before

   A stage gives `scene`:
     marks, ticks, axisLetter   the words of the two axes
     back(plot, hours, shown)   what is behind the curve; shown: the intro, from 0 to 1
     front(plot, hours, shown)  what is over the curve
     gauge(plot, hours, covered, swing, room)   the gauge under the curve at the right
     rows(hours, open)          the rows of the rule of three: [{ from, to }]; open: cover off
     fraction(hours)            { top, bottom, value }: the rule as a fraction and what it comes to
     letters                    { top, bottom }: 'dx' and 'dt'
     others                     the derivatives of earlier stages, [{ top, bottom }], for the last step
     missWords(hours)           what the sentence of a miss says of the place chosen */
import { TAU, clamp, mix, smoothStep } from './math.js';
import { byId, createLead, createParts, pointerPosition, setVisible, tell } from './dom.js';
import { COLOR, GUESS, REAL, big, clear, dot, label, openCanvas, pencilLine, pulseAt, stroke, textWidth } from './draw.js';
import { FASTEST_AT, positionAt, speedAt } from './car.js';
import { drawRuleOfThree, drawTimeAxis, placePlot } from './plot.js';

export const TRIP = 2;          // hours
const RANGE = { t: [0, 2.1], x: [0, 105] };
const START = 0.4;              // hours: where the knob is at first
const SAMPLES = 160;            // points of the curve

const NEAR_SPEED = 0.9;         // a place this steep, as a part of the steepest, is a hit,
const NEAR_PX = 8;              // and so is a knob this close to the right place
const GRAB_REACH = 50;          // px
export const KNOB = 11;         // px: the radius of the knob
const SWING_SECONDS = 0.7;      // the gauge going to its reading when the cover lifts
const INTRO_SECONDS = 2.4;      // the intro, if any
const STEP_KEYS = ['hit', 'ratio', 'tiny', 'axis', 'both'];
const WORDS = 17;               // the size of the rule of three

export function setupSteepest(id, scene, { intro = false } = {}) {
  const view = openCanvas('c' + id.slice(1));
  const { ctx, element } = view;
  const line = byId(id + 'line');
  const goButton = byId(id + 'go');             // only with an intro
  const hereButton = byId(id + 'here');
  const nextButton = byId(id + 'next');
  const lead = createLead(id);
  const lastStep = scene.others ? 4 : 3;

  let shown = intro ? 0 : 1;    // the intro, from 0 to 1
  let showing = false;
  let hours = START;            // the place the knob is at
  let dragged = false;          // has the reader moved the knob?
  let grabbed = null;           // px from the finger to the knob, while dragging
  let answer = 'none';          // none · miss · hit: what the last press of the button gave
  let step = -1;                // the step of the ending; -1 until the reader hits
  let swing = 1;                // the gauge going from 0 to its reading, from 0 to 1
  let time = 0;

  const plotNow = () => placePlot(view, RANGE);
  const asking = () => shown === 1 && step < 0;

  function update() {
    if (goButton) setVisible(goButton, shown === 0 && !showing);
    setVisible(hereButton, asking());
    setVisible(nextButton, step >= 0 && step < lastStep);
    hereButton.disabled = !dragged || answer !== 'none';
    lead(goButton && shown === 0 && !showing ? goButton
      : asking() && dragged && answer === 'none' ? hereButton
        : step >= 0 && step < lastStep ? nextButton : undefined);

    if (shown < 1) tell(line, id + (showing ? 'introRun' : 'intro'));
    else if (step >= 0) tell(line, id + STEP_KEYS[step]);
    else if (answer === 'miss') tell(line, id + 'miss', scene.missWords(hours));
    else tell(line, id + (dragged ? 'found' : 'start'));      // once the knob has been moved: how to answer
    parts();
  }
  /* The parts: the intro, if any; the question; and the steps of the ending. */
  const parts = createParts(id, {
    canBack: () => step >= 0 || (intro && (shown > 0 || showing)),
    canOn: () => step < lastStep,
    back() {
      if (step > 0) step--;
      else if (step === 0) {
        step = -1;
        answer = 'none';
      } else {
        shown = 0;
        showing = false;
      }
      update();
    },
    on() {
      if (shown < 1) {
        shown = 1;
        showing = false;
      } else if (step < 0) {
        // the answer: the knob at the right place, and the cover off
        hours = FASTEST_AT;
        dragged = true;
        answer = 'hit';
        step = 0;
        swing = 0;
      } else step++;
      update();
    },
  });

  goButton?.addEventListener('click', () => {
    showing = true;
    update();
  });
  hereButton.addEventListener('click', () => {
    const plot = plotNow();
    const close = Math.abs(plot.px(hours) - plot.px(FASTEST_AT)) <= NEAR_PX;
    answer = close || speedAt(hours) >= NEAR_SPEED * speedAt(FASTEST_AT) ? 'hit' : 'miss';
    if (answer === 'hit') step = 0;
    swing = 0;
    update();
  });
  nextButton.addEventListener('click', () => {
    step = Math.min(lastStep, step + 1);
    update();
  });

  /* ---------- moving the knob ---------- */

  function moveKnob(x) {
    const plot = plotNow();
    hours = clamp(mix(RANGE.t[0], RANGE.t[1], (x - plot.left) / (plot.right - plot.left)), 0, TRIP);
    const changed = !dragged || answer === 'miss';
    dragged = true;
    if (answer === 'miss') answer = 'none';      // the cover is back on, for another try
    if (changed) update();
  }
  element.addEventListener('pointerdown', (event) => {
    if (shown < 1) return;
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

  /* The knob on the horizontal axis, under the point of the curve, with an arrow at each side;
     a ring pulses around it until the reader has moved it. */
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
     as steep as the curve is there, with its triangle: what goes along, and in the colour of the
     top of the fraction what goes up. It stands at the top left of the graph, under the rule of
     three, where the curve never goes, and a thin line joins it to the point. */
  function drawLens(plot) {
    const x = plot.px(hours);
    const y = plot.py(positionAt(hours));
    // the length of the small straight line: larger on a larger graph
    const piece = clamp(0.16 * Math.min(plot.right - plot.left, plot.bottom - plot.top), 62, 110);
    const radius = piece / 2 + 14;
    const centreX = plot.left + radius + 8;
    const centreY = plot.top + 3 * big(WORDS) + 12 + radius;      // under the two rows of the rule of three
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
  }

  /* A fraction with its left edge at x and its bar at the height y, in letters of this size: the
     top in the colour of what goes up, the bottom in that of what goes along. Returns its width. */
  function drawFraction(x, y, size, top, bottom, italic, alpha = 1) {
    const width = Math.max(textWidth(ctx, top, size), textWidth(ctx, bottom, size)) + 8;
    const options = { size, align: 'center', italic, alpha };
    label(ctx, top, x + width / 2, y - 0.3 * big(size), { ...options, color: GUESS, base: 'alphabetic' });
    label(ctx, bottom, x + width / 2, y + 0.3 * big(size), { ...options, color: COLOR.ink, base: 'top' });
    stroke(ctx, { color: COLOR.ink, width: 1.6, alpha }, () => {
      ctx.moveTo(x, y);
      ctx.lineTo(x + width, y);
    });
    return width;
  }

  /* The corner of the graph: the rule of three while the reader looks for the place; then, step
     by step, the rule as a fraction, the fraction with its letters, and beside it the derivatives
     of the stages before. */
  function drawCorner(plot) {
    if (step < 1) {
      const open = answer !== 'none' || step >= 0;
      drawRuleOfThree(ctx, plot, scene.rows(hours, open).map((row, index) => ({ ...row, color: index === 0 ? REAL : GUESS })));
      return;
    }
    const { top, bottom, value } = scene.fraction(hours);
    const size = plot.right - plot.left > 500 ? 25 : 19;      // large where there is room
    const y = plot.top + 1.5 * big(WORDS);
    ctx.save();
    ctx.fillStyle = COLOR.bg;       // what crosses the corner passes behind
    ctx.fillRect(plot.left + 2, plot.top - 4, 0.7 * (plot.right - plot.left), 3 * big(WORDS) + 8);
    ctx.restore();
    let x = plot.left + 10;
    if (step === 4) {
      for (const other of scene.others) x += drawFraction(x, y, size, other.top, other.bottom, true, 0.75) + 1.4 * big(size);
    }
    x += step === 1 ? drawFraction(x, y, size, top, bottom, false) : drawFraction(x, y, size, scene.letters.top, scene.letters.bottom, true);
    label(ctx, `= ${value}`, x + 0.4 * big(size), y, { size, base: 'middle', alpha: 1 });
  }

  /* The horizontal axis and its letter, lit: what this derivative is named after. */
  function drawAxisLit(plot, letter) {
    const beat = pulseAt(time);
    stroke(ctx, { color: GUESS, width: 4, alpha: 0.9 - 0.45 * beat, cap: 'round' }, () => {
      ctx.moveTo(plot.left, plot.bottom);
      ctx.lineTo(plot.right, plot.bottom);
    });
    ctx.save();
    ctx.fillStyle = COLOR.bg;
    ctx.fillRect(plot.right + 1, plot.bottom - 0.7 * big(16), big(16), 1.4 * big(16));
    ctx.restore();
    label(ctx, letter, plot.right + 3, plot.bottom, { size: 17, color: GUESS, base: 'middle', italic: true, alpha: 1 });
  }

  function draw(dt) {
    time += dt;
    swing = Math.min(1, swing + dt / SWING_SECONDS);
    if (showing) {
      shown = Math.min(1, shown + dt / INTRO_SECONDS);
      if (shown === 1) {
        showing = false;
        update();
      }
    }
    clear(view);
    const plot = plotNow();
    const eased = smoothStep(shown);
    scene.back(ctx, plot, hours, eased);
    drawTimeAxis(ctx, plot, scene.ticks(eased), scene.axisLetter(eased));
    if (shown < 1) {
      drawCurve(plot);
      scene.front(ctx, plot, hours, eased);
      return;
    }
    scene.gauge(ctx, plot, hours, asking() && answer === 'none', smoothStep(swing));
    if (answer === 'miss') {
      // the steepest place: where to take the knob
      const beat = pulseAt(time);
      stroke(ctx, { color: GUESS, width: 2.5, alpha: 0.95 - 0.4 * beat }, () => {
        ctx.arc(plot.px(FASTEST_AT), plot.py(positionAt(FASTEST_AT)), 12 + 5 * beat, 0, TAU);
      });
    }
    drawCorner(plot);
    drawLens(plot);
    drawCurve(plot);      // over the corner, whose backing hides only what the scene drew behind
    scene.front(ctx, plot, hours, eased);
    if (step >= 3) drawAxisLit(plot, scene.axisLetter(1));
    drawKnob(plot);
  }

  update();
  return {
    draw,
    translate: update,
    done: () => step === lastStep,
    guided: () => step < lastStep,
  };
}
