/* Stage 3b · a sea shell, put in after stage 3. A shell grows only at its edge, and what is painted
   there stays: one row of cells, drawn again one line lower every time the shell grows, paints the
   pattern (js/worlds/shell.js). The reader decides when everything happens: the shell grows only
   while they hold "grow", and a caption changes only when they act.
   Step 0: a tap on the edge lights a spot (or several).
   Step 1: the reader grows the shell: the lit part spreads to both sides, two slanted lines.
   Step 2: the rules, in words; growing on, the middle goes out.
   Steps 3 and 4: the sums of one step, in easy numbers. The shell waits.
   Step 5: the third substance; growing on, new waves are born and meet, and triangles close.
   Step 6: the shell is the reader's: taps light more spots, and "another shell" starts again.
   Steps 1, 2 and 5 stop growing once they have shown what they are there to show. They stop at
   lines counted from the moment the middle goes out, which depends on where the spots were lit:
   a copy of the shell, grown ahead without being drawn, finds that moment. */
import { byId, createSteps, figureBox, setHighlighted, setVisible, showKeyIdea } from '../dom.js';
import { t } from '../i18n.js';
import { SHELL } from '../worlds/looks.js';
import { MARGIN, createShell } from '../worlds/shell.js';

const TAP = 0;
const SPREAD = 1;
const MIDDLE = 2;
const GAINS = 3;
const BRAKE = 4;
const WAVES = 5;
const OWN = 6;

const COLUMNS = 300;               // cells along the edge
const FEWEST_ROWS = 40;
const LINES_PER_SECOND = 24;       // while "grow" is held
const MOST_LINES_IN_A_FRAME = 3;
/* The middle has gone out at the first line at which fewer than this part of the most cells ever
   pigmented at once are pigmented. If that never happens within LOOK_AHEAD lines, it is taken
   to happen at USUAL_OUT, about where it happens for one spot in the middle. */
const OUT = 0.4;
const LOOK_AHEAD = 300;
const USUAL_OUT = 58;
/* Where steps 1, 2 and 5 stop, in lines from the line at which the middle goes out. */
const BEFORE_OUT = -6;
const AFTER_OUT = 14;
const WAVES_SEEN = 110;

export default function setup(skin, view) {
  const keyIdea = byId('s3bkey');
  const grow = byId('s3bgrow');
  const again = byId('s3bagain');
  const model = createShell();
  const owner = {};                // the name under which this stage takes the view
  let active = false;
  let seconds = 0;
  let spots = [];                  // the spots lit by the reader: { x, line }, x in cells
  let out = USUAL_OUT;             // the line at which the middle goes out
  let holding = false;             // is "grow" held down?
  let owed = 0;                    // lines to grow, not yet grown
  let place = null;                // { left, top, width, height, cell }: the figure, in pixels

  /* The line at which a step stops growing: it has shown what it is there to show. */
  function end(step) {
    if (step === TAP) return 0;
    if (step === SPREAD) return Math.max(8, out + BEFORE_OUT);
    if (step === MIDDLE || step === GAINS || step === BRAKE) return out + AFTER_OUT;
    if (step === WAVES) return out + WAVES_SEEN;
    return Infinity;
  }

  function finished() {
    const step = steps.step;
    if (step === TAP) return spots.length > 0;
    if (step === GAINS || step === BRAKE) return true;
    return model.lines >= end(step);
  }

  const canGrow = () => active && spots.length > 0 && model.lines < end(steps.step)
    && [SPREAD, MIDDLE, WAVES, OWN].includes(steps.step);

  /* The figure: the shell fills its width; its height holds as many lines as fit. */
  function measure() {
    const [left, top, width, height] = figureBox('s3b');
    const cell = Math.max(width, COLUMNS) / COLUMNS;     // before the page is laid out, width is 0
    return { left, top, width, height, cell, rows: Math.max(FEWEST_ROWS, Math.floor(height / cell)) };
  }

  /* Grows the shell again, from its first line to `lines`, with the same spots and the same cells:
     after the figure has changed size, or when the reader steps back. */
  function regrow(lines, rates = model.rates) {
    model.start(COLUMNS, place.rows, rates);
    for (let line = 0; ; line++) {
      for (const spot of spots) if (spot.line === line) model.light(spot.x);
      if (line >= lines) break;
      model.grow();
    }
  }

  /* A new edge, with nothing lit and new cells. */
  function startAgain() {
    spots = [];
    out = USUAL_OUT;
    model.start(COLUMNS, place.rows);
  }

  /* Grows a copy of the shell ahead, undrawn, to find the line at which the middle goes out. */
  function findOut() {
    const ahead = createShell();
    ahead.start(COLUMNS, 2, model.rates);
    for (const spot of spots) ahead.light(spot.x);
    let most = 0;
    for (let line = 1; line <= LOOK_AHEAD; line++) {
      ahead.grow();
      const pigmented = ahead.pigmented;
      most = Math.max(most, pigmented);
      if (most > 0 && pigmented < OUT * most) return line;
    }
    return USUAL_OUT;
  }

  const steps = createSteps('s3b', OWN, (step, previous) => {
    holding = false;
    if (step === TAP) startAgain();
    else if (previous === TAP) out = findOut();
    else if (step < previous) {
      // the spots lit later, in step 6, are forgotten; with none left, the edge is lit again
      spots = spots.filter((spot) => spot.line === 0);
      if (spots.length === 0) {
        queueMicrotask(() => steps.goTo(TAP));
        return;
      }
      out = findOut();
      regrow(end(step - 1));
    }
    showGuidance();
  });

  /* The caption depends only on the step, and on whether a spot is lit: it changes when the reader
     does something, never while they read. */
  function showGuidance() {
    const step = steps.step;
    steps.say(t(step === TAP && spots.length > 0 ? 's3bc0lit' : `s3bc${step}`));
    let key = '';
    if (step === SPREAD && finished()) key = 's3bk1';
    if (step === MIDDLE && finished()) key = 's3bk2';
    if (step === WAVES && finished()) key = 's3bk5';
    if (step === OWN) key = 's3bk6';
    showKeyIdea(keyIdea, key);
    setVisible(grow, [SPREAD, MIDDLE, WAVES, OWN].includes(step));
    setVisible(again, step === OWN);
    grow.disabled = !canGrow();
    setHighlighted(grow, canGrow() && model.lines === 0);
    setHighlighted(steps.nextButton, step < OWN && finished());
    steps.nextButton.disabled = step === TAP && spots.length === 0;
  }

  /* "grow" grows the shell while it is held: by the finger, the mouse, or the space bar. */
  function hold(now) {
    if (now && !holding && canGrow()) owed = Math.max(owed, 1);   // a short press grows one line
    holding = now;
  }
  grow.addEventListener('pointerdown', (event) => {
    if (event.button > 0) return;
    grow.setPointerCapture(event.pointerId);
    hold(true);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) grow.addEventListener(name, () => hold(false));
  grow.addEventListener('contextmenu', (event) => event.preventDefault());
  grow.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      hold(true);
    }
  });
  grow.addEventListener('keyup', () => hold(false));
  grow.addEventListener('blur', () => hold(false));

  again.addEventListener('click', () => {
    startAgain();
    showGuidance();
  });

  /* A tap on the shell lights the cell of the edge below the finger, in steps 0 and 6. */
  byId('s3b').querySelector('.play').addEventListener('pointerdown', (event) => {
    if (!active || event.button > 0 || (steps.step !== TAP && steps.step !== OWN)) return;
    const box = byId('s3b').getBoundingClientRect();
    const x = event.clientX - box.left - place.left;
    const y = event.clientY - box.top - place.top;
    if (x < 0 || x > place.width || y < -place.height * 0.1 || y > place.height) return;
    const spot = { x: Math.min(COLUMNS - 1, Math.floor(x / place.cell)), line: model.lines };
    spots.push(spot);
    model.light(spot.x);
    showGuidance();
  });

  /* Has the figure moved or changed size (a caption took or gave a line, the window changed)? */
  function fitFigure() {
    const now = measure();
    const resized = Math.abs(now.width - place.width) > 1 || now.rows !== place.rows;
    place = now;
    if (resized) regrow(model.lines);
  }

  place = measure();
  steps.goTo(TAP);
  return {
    enter() {
      active = true;
      skin.rest(true);
      view.take(owner);
      fitFigure();
      showGuidance();
    },
    leave() {
      active = false;
      holding = false;
      view.leave(owner);
      skin.rest(false);
    },
    draw(dt) {
      if (!active) return;
      seconds += dt;
      fitFigure();
      if (holding && canGrow()) owed += LINES_PER_SECOND * dt;
      for (let n = 0; n < MOST_LINES_IN_A_FRAME && owed >= 1 && canGrow(); n++) {
        model.grow();
        owed -= 1;
      }
      if (!canGrow()) owed = 0;
      else owed = Math.min(owed, 1);
      const origin = [place.left - MARGIN * place.cell, place.top - MARGIN * place.cell];
      view.draw(model, SHELL, { origin, cellSize: place.cell, lamp: skin.lamp });
      showGuidance();
      if (steps.step === TAP && spots.length === 0) {
        skin.callOut(place.left + place.width / 2, place.top + (model.edge + 0.5) * place.cell, t('s3btap'), seconds);
      }
    },
    translate: showGuidance,
    done: () => steps.step === OWN,
  };
}
