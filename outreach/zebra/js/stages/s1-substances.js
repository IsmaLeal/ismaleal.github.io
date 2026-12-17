/* Stage 1 · two substances.
   Step 0: a magnifying glass over the picture shows the food: it is short around the gold.
   Step 1: the finger erases, and the picture grows back, never the same. */
import { byId, createSteps, figureBox, showKeyIdea, setHighlighted } from '../dom.js';
import { t } from '../i18n.js';
import { KILL } from '../recipe.js';
import { LOOKS } from '../skin.js';

const LOOKED = 260;     // pixels of dragging the lens after which the reader has seen the food
const RUBBED = 160;     // pixels of rubbing after which the reader has erased
const HEALED = 5;       // seconds after the last rub at which the wound has closed

export default function setup(skin) {
  const keyIdea = byId('s1key');
  let active = false;
  let seconds = 0;
  let lens = null;           // where the magnifying glass is, kept from visit to visit
  let draggedLens = 0;       // pixels
  let rubbed = 0;            // pixels
  let sinceRub = 0;          // seconds

  const steps = createSteps('s1', 1, () => {
    showStep();
  });

  function showStep() {
    if (!active) return;
    skin.setLens(steps.step === 0 ? lens : null);
    showGuidance();
  }

  /* The caption, the key idea and the control that pulses, from what the reader has done. */
  function showGuidance() {
    let caption = 's1c0';
    let key = '';
    if (steps.step === 0 && draggedLens > LOOKED) {
      caption = 's1c0b';
      key = 's1k1';
    }
    if (steps.step === 1) {
      caption = 's1c1';
      if (rubbed > RUBBED) caption = sinceRub > HEALED ? 's1c1c' : 's1c1b';
      if (rubbed > RUBBED && sinceRub > HEALED) key = 's1k2';
    }
    steps.say(t(caption));
    showKeyIdea(keyIdea, key);
    setHighlighted(steps.nextButton, steps.step === 0 && draggedLens > LOOKED);
  }

  skin.listen(byId('s1').querySelector('.play'), () => (steps.step === 0 ? 'lens' : 'wipe'), (tool, distance) => {
    if (tool === 'lens') draggedLens += distance;
    if (tool === 'wipe') {
      rubbed += distance;
      sinceRub = 0;
    }
  });

  /* The middle of the figure, where the lens starts and where the first rub is asked for. */
  function middle() {
    const [left, top, width, height] = figureBox('s1');
    return { x: left + width / 2, y: top + height / 2 };
  }

  steps.goTo(0);
  return {
    enter() {
      active = true;
      skin.show({ kill: KILL, stripe: skin.wideStripe, look: LOOKS.gold, shape: null });
      skin.sow(3);    // for the reader who arrives before anything has grown
      lens = lens || middle();
      showStep();
    },
    leave() {
      active = false;
      skin.setLens(null);
    },
    draw(dt) {
      if (!active) return;
      seconds += dt;
      sinceRub += dt;
      showGuidance();
      if (steps.step === 0 && draggedLens === 0) {
        skin.word(`✥ ${t('s1drag')}`, lens.x, lens.y + skin.lensRadius + 20);
      }
      if (steps.step === 1 && rubbed === 0) {
        const { x, y } = middle();
        skin.callOut(x, y, t('s1rub'), seconds);
      }
    },
    translate: showGuidance,
    done: () => steps.step === 1 && rubbed > RUBBED && sinceRub > HEALED,
  };
}
