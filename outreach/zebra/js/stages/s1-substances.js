/* Stage 1 · two substances. The reader decides when everything happens: the picture moves on only
   when they paint or press "next", and a caption never changes by itself while they read it.
   Step 0: the finger is a wide brush, and the reader tries to fill a patch with the golden
           substance. Once painted, the picture stops and waits.
   Step 1: in slow motion, the middle of the patch goes out (a ring marks it); then it stops again.
   Step 2: in slow motion, the rim holds (a white line goes round it); then it stops again.
   Step 3: at the usual speed, the patch turns into stripes.
   Step 4: the finger erases, and the picture grows back, never the same.
   Going back to any step before the eraser means painting again. */
import { byId, createSteps, figureBox, setHighlighted, setPressed, setVisible, showKeyIdea } from '../dom.js';
import { t } from '../i18n.js';
import { KILL } from '../recipe.js';
import { LOOKS } from '../skin.js';

const PAINT = 0;
const MIDDLE = 1;
const RIM = 2;
const STRIPES = 3;
const ERASE = 4;

/* The pace of the model in slow motion, as a part of its usual pace: at the usual one the middle
   of a patch is gone in a twentieth of a second, before anyone can see that it was there. */
const SLOW = 0.03;
/* How long the model runs in steps 1 and 2 before it stops and waits, in seconds of its own time
   (seconds on screen in slow motion times SLOW): long enough for the middle to go out, and then
   for the rim to be seen holding. */
const MIDDLE_TIME = 3 * SLOW;
const RIM_TIME = 4 * SLOW;
const SEEN = 6.5;       // seconds at the usual pace after which the patch has turned into stripes
const NEW_PATCH = 1;    // seconds without painting after which a stroke starts a new patch
const RUBBED = 160;     // pixels of rubbing after which the reader has erased
const HEALED = 5;       // seconds after the last rub at which the wound has closed
const INK = '#F4EFE6';
/* The white line around the patch: this far outside the edge of the brush, in pixels. The gold
   spreads a little past where it was painted, and the line must stay clear of it. */
const RIM_GAP = 14;

export default function setup(skin) {
  const keyIdea = byId('s1key');
  const slowButton = byId('s1slow');
  let active = false;
  let seconds = 0;
  let slow = true;           // is the slow motion on?
  let painted = false;       // has the reader painted in step 0 since it last began?
  let sincePaint = 0;        // seconds
  let ran = 0;               // seconds of the model's own time since the step began
  let patch = [];            // the segments of the last patch painted: [from, to]
  let rubbed = 0;            // pixels
  let sinceRub = 0;          // seconds

  const steps = createSteps('s1', ERASE, (step, previous) => {
    ran = 0;
    // the picture cannot run backwards: back to a step before the eraser means painting again
    if (step < previous && step !== PAINT && step < ERASE) {
      queueMicrotask(() => steps.goTo(PAINT));
      return;
    }
    if (step === PAINT) painted = false;
    showGuidance();
  });

  /* Has the step shown what it is there to show? Then the picture waits for "next". */
  function finished() {
    const step = steps.step;
    if (step === PAINT) return painted;
    if (step === MIDDLE) return ran >= MIDDLE_TIME;
    if (step === RIM) return ran >= RIM_TIME;
    if (step === STRIPES) return ran >= SEEN;
    return rubbed > RUBBED && sinceRub > HEALED;
  }

  /* The caption depends only on the step, and on whether the reader has painted: it changes when
     the reader does something, never while they read. */
  function showGuidance() {
    const step = steps.step;
    const caption = step === PAINT ? (painted ? 's1c0done' : 's1c0') : `s1c${step}`;
    steps.say(t(caption));
    let key = '';
    if (step === STRIPES && finished()) key = 's1k1';
    if (step === ERASE && finished()) key = 's1k2';
    showKeyIdea(keyIdea, key);
    setVisible(slowButton, step === MIDDLE || step === RIM);
    setPressed(slowButton, slow);
    setHighlighted(steps.nextButton, step < ERASE && finished());
  }

  /* The pace of the model: still while a step waits, slow in the middle and rim steps. */
  function pace() {
    if (!active) return 1;
    const step = steps.step;
    if (step === PAINT) return painted ? 0 : 1;
    if (step === MIDDLE || step === RIM) return finished() ? 0 : slow ? SLOW : 1;
    return 1;
  }

  slowButton.addEventListener('click', () => {
    slow = !slow;
    showGuidance();
  });

  const tool = () => {
    if (steps.step === PAINT) return 'paint';
    return steps.step === ERASE ? 'wipe' : null;
  };
  skin.listen(byId('s1').querySelector('.play'), tool, (used, distance, from, to) => {
    if (used === 'paint') {
      if (sincePaint > NEW_PATCH || !painted) patch = [];
      patch.push([from, to]);
      painted = true;
      sincePaint = 0;
    }
    if (used === 'wipe') {
      rubbed += distance;
      sinceRub = 0;
    }
  });

  /* The middle of the figure, where the first stroke and the first rub are asked for. */
  function middle() {
    const [left, top, width, height] = figureBox('s1');
    return { x: left + width / 2, y: top + height / 2 };
  }

  /* The point of the patch nearest to its centre: inside the patch, whatever its shape. */
  function patchMiddle() {
    const points = patch.flat();
    const centre = {
      x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
      y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
    };
    return points.reduce((best, p) => (Math.hypot(p.x - centre.x, p.y - centre.y)
      < Math.hypot(best.x - centre.x, best.y - centre.y) ? p : best));
  }

  /* A thin white line around the patch, a little outside it: the strokes, as wide as the brush and
     a little more, with the inside cut out. Drawn apart, so that the cut does not touch the other marks. */
  const rimCanvas = document.createElement('canvas');
  function drawRim(pulse) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    rimCanvas.width = Math.round(skin.width * ratio);
    rimCanvas.height = Math.round(skin.height * ratio);
    const pen = rimCanvas.getContext('2d');
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    const radius = skin.toolRadius('paint');
    const strokes = new Path2D();
    for (const [from, to] of patch) {
      strokes.moveTo(from.x, from.y);
      strokes.lineTo(to.x, to.y);
    }
    pen.strokeStyle = INK;
    pen.lineWidth = 2 * (radius + RIM_GAP + 2);
    pen.stroke(strokes);
    pen.globalCompositeOperation = 'destination-out';
    pen.lineWidth = 2 * (radius + RIM_GAP);
    pen.stroke(strokes);
    const { marks } = skin;
    marks.save();
    marks.globalAlpha = 0.5 + 0.4 * pulse;
    marks.drawImage(rimCanvas, 0, 0, skin.width, skin.height);
    marks.restore();
  }

  steps.goTo(PAINT);
  return {
    enter() {
      active = true;
      skin.show({ kill: KILL, stripe: skin.wideStripe, look: LOOKS.gold, shape: null });
      skin.sow(3);    // for the reader who arrives before anything has grown
      skin.setSpeed(pace());
      showGuidance();
    },
    leave() {
      active = false;
      skin.setSpeed(1);
    },
    draw(dt) {
      if (!active) return;
      seconds += dt;
      sincePaint += dt;
      sinceRub += dt;
      const speed = pace();
      ran += speed * dt;
      skin.setSpeed(speed);
      showGuidance();
      const step = steps.step;
      const { x, y } = middle();
      if (step === PAINT && !painted) skin.callOut(x, y, t('s1paint'), seconds);
      if (patch.length > 0 && step === MIDDLE) {
        const at = patchMiddle();
        skin.callOut(at.x, at.y, t('s1middle'), seconds);
      }
      if (patch.length > 0 && step === RIM) drawRim(0.5 + 0.5 * Math.sin(seconds * 4));
      if (step === ERASE && rubbed === 0) skin.callOut(x, y, t('s1rub'), seconds);
    },
    translate: showGuidance,
    done: () => steps.step === ERASE && finished(),
  };
}
