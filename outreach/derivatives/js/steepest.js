/* What stages 4 and 5 share: the curve of the trip, whole; a question (where is it steepest?);
   a round knob on the horizontal axis that the reader drags; a lens that shows the curve from
   very close as a small straight line with its triangle; a rule of three in the corner of the
   graph; a gauge that is covered until the reader answers with a button. Then the reader looks
   through the lens: a tap on it and it grows over the graph, which goes dim, with the sides of its
   triangle named, and the rule of three becomes a fraction in the corner; another tap and it goes
   closer (a piece a hundred times smaller: the fraction comes to the same); the last tap puts the
   letters of very small pieces on the triangle and on the fraction: the derivative. The reader
   then moves the knob again, the lens goes back to its corner, and the horizontal axis lights up:
   what kind of derivative this is.

   The phases:  intro (only with opening.intro)  →  ask  →  the steps, once the reader hits
     hit       the cover is off the gauge; the lens asks for a tap
     close0…   the lens over the graph, one step for each of scene.zooms; a tap on it goes on
     tiny      the letters; the knob asks to be moved
     axis      the knob has been moved: the letter of the horizontal axis lit, and with
               scene.others, this derivative beside those of the stages before

   A stage gives `scene`:
     marks, ticks, axisLetter   the words of the two axes
     back(plot, hours, shown)   what is behind the curve; shown: the intro, from 0 to 1
     front(plot, hours, shown)  what is over the curve
     gauge(plot, hours, covered, swing, room)   the gauge under the curve at the right
     rows(hours, open)          the rows of the rule of three: [{ from, to }]; open: cover off
     zooms                      how large the piece of each close look is, the first being 1
     fraction(hours, zoom)      { top, bottom, value }: the rule as a fraction and what it comes to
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
const OPEN_SECONDS = 0.5;       // the lens growing over the graph, or going back to its corner
const ZOOM_SECONDS = 0.55;      // the lens going closer
const MOVED = 0.2;              // hours: the knob moved this far with the letters on, the gauge has been seen to follow
const VEIL = 0.72;              // how dim the graph goes behind the lens
const WORDS = 17;               // the size of the rule of three

export function setupSteepest(id, scene, { intro = false } = {}) {
  const view = openCanvas('c' + id.slice(1));
  const { ctx, element } = view;
  const line = byId(id + 'line');
  const goButton = byId(id + 'go');             // only with an intro
  const hereButton = byId(id + 'here');
  const lead = createLead(id);
  const STEPS = ['hit', ...scene.zooms.map((zoom, index) => 'close' + index), 'tiny', 'axis'];
  const lastStep = STEPS.length - 1, tinyStep = lastStep - 1;

  let shown = intro ? 0 : 1;    // the intro, from 0 to 1
  let showing = false;
  let hours = START;            // the place the knob is at
  let dragged = false;          // has the reader moved the knob?
  let grabbed = null;           // px from the finger to the knob, while dragging
  let answer = 'none';          // none · miss · hit: what the last press of the button gave
  let step = -1;                // the step of the ending, an index of STEPS; -1 until the reader hits
  let swing = 1;                // the gauge going from 0 to its reading, from 0 to 1
  let wide = false;             // is the lens over the graph?
  let opening = 0;              // the lens on its way there, from 0 to 1
  let zooming = 1;              // the lens going closer, from 0 to 1
  let travelled = 0;            // hours the knob has been moved with the letters on
  let time = 0;

  const plotNow = () => placePlot(view, RANGE);
  const asking = () => shown === 1 && step < 0;
  /* Is the reader looking through the lens? Then a tap on it goes on, and the knob stays. */
  const looking = () => step >= 0 && step < tinyStep;
  /* How large the piece of the close look on screen is: 1 before the first, and with the letters the last. */
  const zoomOf = (at) => scene.zooms[clamp(at - 1, 0, scene.zooms.length - 1)];

  function update() {
    if (goButton) setVisible(goButton, shown === 0 && !showing);
    setVisible(hereButton, asking());
    hereButton.disabled = !dragged || answer !== 'none';
    lead(goButton && shown === 0 && !showing ? goButton
      : asking() && dragged && answer === 'none' ? hereButton : undefined);

    if (shown < 1) tell(line, id + (showing ? 'introRun' : 'intro'));
    else if (step >= 0) tell(line, id + STEPS[step]);
    else if (answer === 'miss') tell(line, id + 'miss', scene.missWords(hours));
    else tell(line, id + (dragged ? 'found' : 'start'));      // once the knob has been moved: how to answer
    parts();
  }
  /* The ending goes to this step, with the lens where that step has it. */
  function setStep(to) {
    const closer = to > step && to >= 2 && to <= tinyStep;      // a look closer, or the letters: the triangle comes anew
    step = to;
    wide = step >= 1 && step <= tinyStep;
    if (closer) zooming = 0;
    travelled = 0;
    update();
  }
  /* The parts: the intro, if any; the question; and the steps of the ending. */
  const parts = createParts(id, {
    canBack: () => step >= 0 || (intro && (shown > 0 || showing)),
    canOn: () => step < lastStep,
    back() {
      if (step > 0) {
        if (step >= tinyStep) hours = FASTEST_AT;      // the close looks are at the place that was found
        setStep(step - 1);
      } else if (step === 0) {
        answer = 'none';
        setStep(-1);
      } else {
        shown = 0;
        showing = false;
        update();
      }
    },
    on() {
      if (shown < 1) {
        shown = 1;
        showing = false;
        update();
      } else if (step < 0) {
        // the answer: the knob at the right place, and the cover off
        hours = FASTEST_AT;
        dragged = true;
        answer = 'hit';
        swing = 0;
        setStep(0);
      } else setStep(step + 1);
    },
    undo: {
      sign: () => JSON.stringify([showing || shown > 0, hours, dragged, answer, step, wide]),
      keep: () => ({ shown, showing, hours, dragged, answer, step, wide, travelled }),
      restore(kept) {
        ({ shown, showing, hours, dragged, answer, step, wide, travelled } = kept);
        grabbed = null;
        zooming = 1;
        update();
      },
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
    swing = 0;
    if (answer === 'hit') setStep(0);
    else update();
  });

  /* ---------- moving the knob ---------- */

  function moveKnob(x) {
    const plot = plotNow();
    const before = hours;
    hours = clamp(mix(RANGE.t[0], RANGE.t[1], (x - plot.left) / (plot.right - plot.left)), 0, TRIP);
    travelled += Math.abs(hours - before);
    const changed = !dragged || answer === 'miss';
    dragged = true;
    if (answer === 'miss') answer = 'none';      // the cover is back on, for another try
    if (changed) update();
  }
  element.addEventListener('pointerdown', (event) => {
    if (shown < 1) return;
    const [x, y] = pointerPosition(element, event);
    const lens = lensNow(plotNow());
    const onLens = Math.hypot(x - lens.x, y - lens.y) <= lens.radius + 10;
    if (looking()) {
      // a tap on the lens: it grows over the graph, goes closer, and at last shows the letters
      if (onLens) setStep(step + 1);
      return;
    }
    if (step === tinyStep) {
      // with the letters on, the lens goes back to its corner as soon as the knob is wanted
      if (onLens && wide) return;
      wide = false;
    }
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
      if (grabbed === null) return;
      grabbed = null;
      // the knob has been moved with the letters on, and let go: the gauge was seen to follow
      if (step === tinyStep && travelled >= MOVED) setStep(lastStep);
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
    // a ring beats round it while it waits to be moved
    if (dragged && !(step === tinyStep && travelled === 0)) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: GUESS, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(x, plot.bottom, KNOB + 5 + 6 * beat, 0, TAU);
    });
  }

  /* Where the lens is, and how large: in its corner, at the top left of the graph under the rule
     of three, where the curve never goes; or, while the reader looks through it, over the middle
     of the graph. */
  function lensNow(plot) {
    const width = plot.right - plot.left, height = plot.bottom - plot.top;
    const under = plot.top + 3 * big(WORDS) + 12;       // under the two rows of the rule of three
    const small = clamp(0.16 * Math.min(width, height), 62, 110) / 2 + 14;
    const large = clamp(Math.min(0.37 * width, 0.5 * (plot.bottom - under) - 6), small, 190);
    const open = smoothStep(opening);
    return {
      open,
      radius: mix(small, large, open),
      x: mix(plot.left + small + 8, (plot.left + plot.right) / 2, open),
      y: under + mix(small, large, open),
    };
  }

  /* The lens: the curve around its point seen from very close, where it is a straight line as
     steep as the curve is there, with its triangle: what goes along, and in the colour of the top
     of the fraction what goes up. A thin line joins it to the point. Over the graph, the sides of
     the triangle have their names: those of the fraction in the corner. */
  function drawLens(plot) {
    const x = plot.px(hours);
    const y = plot.py(positionAt(hours));
    const lens = lensNow(plot);
    const { radius, open } = lens;
    // the length of the small straight line: larger on a larger lens
    const piece = mix(2 * (radius - 14), 1.25 * radius, open);
    // how steep the curve is at the point, on this screen
    const slope = speedAt(hours) * (plot.py(0) - plot.py(1)) / (plot.px(1) - plot.px(0));
    const along = piece / Math.hypot(1, slope), up = along * slope;

    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.7 }, () => {
      ctx.arc(x, y, 6, 0, TAU);
      const reach = Math.hypot(x - lens.x, y - lens.y);
      if (reach > radius + 8) {
        ctx.moveTo(x + (lens.x - x) * 6 / reach, y + (lens.y - y) * 6 / reach);
        ctx.lineTo(lens.x + (x - lens.x) * radius / reach, lens.y + (y - lens.y) * radius / reach);
      }
    });
    ctx.save();
    ctx.fillStyle = COLOR.bg;
    ctx.beginPath();
    ctx.arc(lens.x, lens.y, radius, 0, TAU);
    ctx.fill();
    ctx.clip();
    if (open > 0) {
      // over the graph the straight line crosses the whole lens: from close, that is all the curve is
      const middle = lens.x - 0.22 * radius * open;
      stroke(ctx, { color: REAL, width: 3, cap: 'round', alpha: open }, () => {
        ctx.moveTo(middle - 2 * radius, lens.y + 2 * radius * slope);
        ctx.lineTo(middle + 2 * radius, lens.y - 2 * radius * slope);
      });
    }
    /* The triangle, this many times its size and this strong; with the names of its sides, if
       any: that of what goes up at its right, and that of what goes along under it, clear of the
       straight line. Over the graph the triangle stands left of the middle, to leave them room. */
    const triangle = (scale, alpha, names) => {
      const run = along * scale, rise = up * scale;
      const fromX = lens.x - 0.22 * radius * open - run / 2, fromY = lens.y + rise / 2;
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.85 * alpha }, () => {
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(fromX + run, fromY);
      });
      stroke(ctx, { color: GUESS, width: 5, alpha }, () => {
        ctx.moveTo(fromX + run, fromY);
        ctx.lineTo(fromX + run, fromY - rise);
      });
      stroke(ctx, { color: REAL, width: 3, cap: 'round', alpha }, () => {
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(fromX + run, fromY - rise);
      });
      if (!names) return;
      const size = radius > 120 ? 19 : 15;
      label(ctx, names.bottom, fromX + 0.4 * run, fromY + 7, { size, base: 'top', italic: names.italic, alpha: alpha * open });
      label(ctx, names.top, fromX + run + 9, fromY - rise / 2, { size, color: GUESS, base: 'middle', italic: names.italic, alpha: alpha * open });
    };
    /* The names of the sides at a step: the numbers of its fraction, or the letters. */
    const namesAt = (at) => (at < 1 ? null : at >= tinyStep ? { ...scene.letters, italic: true } : { ...scene.fraction(hours, zoomOf(at)), italic: false });
    const closer = smoothStep(zooming);
    if (closer < 1) {
      // going closer: the triangle there was grows out of the lens, and the new one comes from its middle
      triangle(mix(1, 3.2, closer), 1 - closer, namesAt(step - 1));
      triangle(mix(0.3, 1, closer), closer, namesAt(step));
    } else triangle(1, 1, namesAt(step));
    ctx.restore();
    stroke(ctx, { color: COLOR.ink, width: 1.6, alpha: 0.9 }, () => {
      ctx.arc(lens.x, lens.y, radius, 0, TAU);
    });
    if (!looking() || zooming < 1) return;
    // a ring beats round the lens while a tap on it goes on
    const beat = pulseAt(time);
    stroke(ctx, { color: GUESS, width: 2.2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(lens.x, lens.y, radius + 5 + 5 * beat, 0, TAU);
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

  /* The corner of the graph: the rule of three while the reader looks for the place; then, at
     each look through the lens, the rule as a fraction; at last the fraction with its letters,
     and beside it the derivatives of the stages before. */
  function drawCorner(plot) {
    if (step < 1) {
      const open = answer !== 'none' || step >= 0;
      drawRuleOfThree(ctx, plot, scene.rows(hours, open).map((row, index) => ({ ...row, color: index === 0 ? REAL : GUESS })));
      return;
    }
    const { top, bottom, value } = scene.fraction(hours, zoomOf(step));
    const size = plot.right - plot.left > 500 ? 25 : 19;      // large where there is room
    const y = plot.top + 1.5 * big(WORDS);
    ctx.save();
    ctx.fillStyle = COLOR.bg;       // what crosses the corner passes behind
    ctx.fillRect(plot.left + 2, plot.top - 4, 0.7 * (plot.right - plot.left), 3 * big(WORDS) + 8);
    ctx.restore();
    let x = plot.left + 10;
    if (step === lastStep && scene.others) {
      for (const other of scene.others) x += drawFraction(x, y, size, other.top, other.bottom, true, 0.75) + 1.4 * big(size);
    }
    x += step < tinyStep ? drawFraction(x, y, size, top, bottom, false) : drawFraction(x, y, size, scene.letters.top, scene.letters.bottom, true);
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
    opening = clamp(opening + (wide ? dt : -dt) / OPEN_SECONDS, 0, 1);
    zooming = Math.min(1, zooming + dt / ZOOM_SECONDS);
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
    drawCurve(plot);      // over the corner, whose backing hides only what the scene drew behind
    scene.front(ctx, plot, hours, eased);
    if (step === lastStep) drawAxisLit(plot, scene.axisLetter(1));
    if (looking()) drawKnob(plot);      // it stays where it is while the reader looks through the lens, and goes dim with the graph
    if (opening > 0) {
      // the reader looks through the lens: the graph goes dim behind it, and the corner stays
      ctx.save();
      ctx.globalAlpha = VEIL * smoothStep(opening);
      ctx.fillStyle = COLOR.bg;
      ctx.fillRect(0, 0, view.width, view.height);
      ctx.restore();
      drawCorner(plot);
    }
    drawLens(plot);
    if (!looking()) drawKnob(plot);
  }

  update();
  return {
    draw,
    translate: update,
    done: () => step === lastStep,
    guided: () => step < lastStep,
  };
}
