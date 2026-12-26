/* Stage 5b · from the snowflake to the lightning. A tap inside the circle starts a spark, which grows
   until it reaches the rim (worlds/lightning.js). The steps tell what is the same as in the snowflake
   (the same sum: every cell is the mean of its neighbours, so the tips are fed first) and what
   changes (the spark grows one cell at a time, by lot); in step 4 the slider changes eta.
   Every tap starts a new spark; the steps change only when the reader asks.
   "back" takes back first what the reader has done in the step (../undo.js); then it goes to the step before, with the
   slider where it was at first, and back at step 0 the circle is empty again. */
import { byId, createSteps, figureBox, setHighlighted, setVisible } from '../dom.js';
import { t } from '../i18n.js';
import { TAU } from '../math.js';
import { createUndo } from '../undo.js';
import { LIGHTNING } from '../worlds/looks.js';
import { createLightning } from '../worlds/lightning.js';

const CELL = 3;                    // CSS pixels per cell, at least
const FEWEST = 30;                 // cells from the middle to the rim
const MOST = 65;
const ROOM = 0.94;                 // of the half of the figure that the circle takes
/* Cells per second: a few at first, then more as the spark grows, so that a thin spark and a round
   blot take about as long. */
const FEW = 20;
const FASTER = 1.3;                // per second: the rate grows this many times the cells there are
const MOST_IN_A_FRAME = 20;
const KNOB_STEP = 4;               // the step from which the slider counts
const LAST_STEP = 5;

export default function setup(skin, view) {
  const stage = byId('s5b');
  const slider = byId('s5beta');
  const sliderBox = slider.closest('label');
  const etaShown = byId('s5betaval');
  const model = createLightning();
  const owner = {};                // the name under which this stage takes the view
  let active = false;
  let seconds = 0;
  let owed = 0;                    // cells to add, not yet added
  let sparks = 0;                  // taps that started a spark
  let moved = false;               // the reader has moved the slider
  let tried = false;               // and started a spark with it
  let place = null;                // { x, y, side, radius }: the middle of the circle, pixels per cell, cells

  let knob = slider.value;         // where the slider is: it moves by itself, before the page is told

  const steps = createSteps('s5b', LAST_STEP, showGuidance);
  const undo = createUndo('s5b', {
    steps,
    take: () => ({ owed, sparks, moved, tried, knob, place: { ...place }, spark: model.keep() }),
    put(kept) {
      ({ owed, sparks, moved, tried, knob, place } = kept);
      slider.value = knob;
      model.putBack(kept.spark);
      skin.hold();
      showGuidance();
    },
  });
  steps.move = (part, back) => {
    if (back) {
      moved = false;
      tried = false;
      slider.value = knob = slider.defaultValue;
      if (part === 0) {
        sparks = 0;
        if (place) lay();
      }
    }
    steps.goTo(part);
  };

  function lay() {
    const [left, top, width, height] = figureBox('s5b');
    const half = ROOM * Math.min(width, height) / 2;
    const radius = Math.round(Math.min(MOST, Math.max(FEWEST, half / CELL)));
    place = { x: left + width / 2, y: top + height / 2, side: half / radius, radius };
    model.start(radius);
    owed = 0;
  }

  const eta = () => (steps.step >= KNOB_STEP ? Number(slider.value) : 1);

  function showGuidance() {
    const { step } = steps;
    const grownUp = model.isFull;
    const todo = step === 0 && sparks === 0 ? 's5bdo0' : step === KNOB_STEP && !moved ? 's5bdo4'
      : step === KNOB_STEP && !tried ? 's5bdo4tap' : step === LAST_STEP ? 'doGoOn' : grownUp ? 'doNext' : sparks === 0 ? 's5bdo0' : 's5bdowatch';
    steps.guide(step === 3 && sparks === 0 ? 's5bc3first' : `s5bc${step}`, todo, step > 0 ? `s5bk${step}` : '');
    setVisible(sliderBox, steps.step >= KNOB_STEP);
    setVisible(etaShown, steps.step >= KNOB_STEP);
    etaShown.textContent = `η = ${eta().toFixed(1)}`;
    slider.setAttribute('aria-label', t('s5bknob'));
    setHighlighted(slider, steps.step === KNOB_STEP && !moved);
    setHighlighted(steps.nextButton, steps.step < LAST_STEP && model.isFull
      && (steps.step !== KNOB_STEP || tried));
  }

  stage.querySelector('.play').addEventListener('click', (event) => {
    if (!active || !place) return;
    const q = (event.clientX - place.x) / place.side;
    const r = (event.clientY - place.y) / place.side;
    if (Math.hypot(q, r) > place.radius - 3) return;
    undo.mark();
    model.eta = eta();
    if (!model.spark(q, r)) return;
    sparks += 1;
    if (moved) tried = true;
    owed = 0;
    showGuidance();
  });

  slider.addEventListener('input', () => {
    undo.mark();
    knob = slider.value;
    moved = true;
    showGuidance();
  });

  /* The rim of the circle, faint, and where to tap until the first spark. */
  function drawMarks() {
    const { marks } = skin;
    marks.save();
    marks.strokeStyle = 'rgba(244, 239, 230, 0.35)';
    marks.lineWidth = 1.5;
    marks.setLineDash([4, 6]);
    marks.beginPath();
    marks.arc(place.x, place.y, place.radius * place.side, 0, TAU);
    marks.stroke();
    marks.restore();
    if (sparks === 0) skin.callOut(place.x, place.y, t('s5btap'), seconds);
  }

  steps.goTo(0);
  return {
    enter() {
      active = true;
      skin.rest(true);
      view.take(owner);
      if (!place) lay();
      showGuidance();
    },
    leave() {
      active = false;
      view.leave(owner);
      skin.rest(false);
    },
    draw(dt) {
      if (!active) return;
      seconds += dt;
      if (skin.held) dt = 0;               // what has just been put back waits for the words
      const [left, top, width, height] = figureBox('s5b');
      const half = ROOM * Math.min(width, height) / 2;
      if (!skin.held && Math.abs(half / place.radius - place.side) > 0.02 * place.side && model.cells === 0) lay();
      place.x = left + width / 2;          // a caption took or gave a line
      place.y = top + height / 2;
      place.side = half / place.radius;
      if (model.cells > 0 && !model.isFull) {
        owed += (FEW + FASTER * model.cells) * dt;
        const now = Math.min(MOST_IN_A_FRAME, Math.floor(owed));
        model.grow(now);
        owed = Math.min(owed - now, MOST_IN_A_FRAME);
      }
      // the middle of cell (q, r) is at q + 0.5, r + 0.5 cells from the corner of the grid
      const corner = model.middle + 1.5;
      view.draw(model, LIGHTNING, {
        origin: [place.x - corner * place.side, place.y - corner * place.side],
        cellSize: place.side,
        lamp: skin.lamp,
      });
      drawMarks();
      showGuidance();
    },
    translate: showGuidance,
    done: () => steps.step === LAST_STEP,
  };
}
