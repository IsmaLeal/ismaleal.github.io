/* Stage 1 · two substances.
   Step 0: the finger is a wide brush, and the reader tries to fill a patch with the golden
   substance. The model runs in slow motion while the brush paints and for a moment after: the
   middle of the patch goes out, its rim stays, and stripes are left.
   Step 1: the finger erases, and the picture grows back, never the same. */
import { byId, createSteps, figureBox, showKeyIdea, setHighlighted } from '../dom.js';
import { t } from '../i18n.js';
import { clamp, mix } from '../math.js';
import { KILL } from '../recipe.js';
import { LOOKS } from '../skin.js';

/* The pace of the model while the brush paints, as a part of its usual pace: at the usual one the
   middle of a patch is gone in a twentieth of a second, before anyone can see that it was there. */
const SLOW = 0.03;
const SLOW_SECONDS = 2.2;   // the slow motion lasts this long after the last stroke
const BACK_SECONDS = 1.6;   // and takes this long to come back to the usual pace
const SEEN = 6.5;       // seconds after the last stroke at which the patch has turned into stripes
const RUBBED = 160;     // pixels of rubbing after which the reader has erased
const HEALED = 5;       // seconds after the last rub at which the wound has closed

export default function setup(skin) {
  const keyIdea = byId('s1key');
  let active = false;
  let seconds = 0;
  let painted = false;       // has the reader painted since the page opened?
  let sincePaint = 0;        // seconds
  let rubbed = 0;            // pixels
  let sinceRub = 0;          // seconds

  const steps = createSteps('s1', 1, () => {
    showGuidance();
  });

  /* The caption, the key idea and the control that pulses, from what the reader has done. */
  function showGuidance() {
    let caption = 's1c0';
    let key = '';
    const seen = painted && sincePaint > SEEN;
    if (steps.step === 0 && painted) {
      caption = seen ? 's1c0b' : 's1c0a';
      if (seen) key = 's1k1';
    }
    if (steps.step === 1) {
      caption = 's1c1';
      if (rubbed > RUBBED) caption = sinceRub > HEALED ? 's1c1c' : 's1c1b';
      if (rubbed > RUBBED && sinceRub > HEALED) key = 's1k2';
    }
    steps.say(t(caption));
    showKeyIdea(keyIdea, key);
    setHighlighted(steps.nextButton, steps.step === 0 && seen);
  }

  /* Slow motion while the brush paints and just after; then the usual pace comes back. */
  function setPace() {
    let pace = 1;
    if (active && steps.step === 0 && painted) {
      const back = clamp((sincePaint - SLOW_SECONDS) / BACK_SECONDS, 0, 1);
      pace = mix(SLOW, 1, back * back * (3 - 2 * back));
    }
    skin.setSpeed(pace);
  }

  skin.listen(byId('s1').querySelector('.play'), () => (steps.step === 0 ? 'paint' : 'wipe'), (tool, distance) => {
    if (tool === 'paint') {
      painted = true;
      sincePaint = 0;
    }
    if (tool === 'wipe') {
      rubbed += distance;
      sinceRub = 0;
    }
  });

  /* The middle of the figure, where the first stroke and the first rub are asked for. */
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
      // a reader who left in the middle of the slow motion comes back to the usual pace
      sincePaint = Math.max(sincePaint, SLOW_SECONDS + BACK_SECONDS);
      showGuidance();
    },
    leave() {
      active = false;
      setPace();
    },
    draw(dt) {
      if (!active) return;
      seconds += dt;
      sincePaint += dt;
      sinceRub += dt;
      setPace();
      showGuidance();
      const { x, y } = middle();
      if (steps.step === 0 && !painted) skin.callOut(x, y, t('s1paint'), seconds);
      if (steps.step === 1 && rubbed === 0) skin.callOut(x, y, t('s1rub'), seconds);
    },
    translate: showGuidance,
    done: () => steps.step === 1 && rubbed > RUBBED && sinceRub > HEALED,
  };
}
