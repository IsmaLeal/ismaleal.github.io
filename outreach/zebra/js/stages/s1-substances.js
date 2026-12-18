/* Stage 1 · two substances.
   Step 0: the finger is a wide brush, and the reader tries to fill a patch with the golden
   substance. A slow-motion button starts pressed. After the last stroke the caption and a mark on
   the picture send the eyes first to the middle of the patch, which goes out, then to its rim,
   which holds; then the reader is asked to take the slow motion off, and stripes are left.
   Step 1: the finger erases, and the picture grows back, never the same. */
import { byId, createSteps, figureBox, setHighlighted, setPressed, setVisible, showKeyIdea } from '../dom.js';
import { t } from '../i18n.js';
import { KILL } from '../recipe.js';
import { LOOKS } from '../skin.js';

/* The pace of the model in slow motion, as a part of its usual pace: at the usual one the middle
   of a patch is gone in a twentieth of a second, before anyone can see that it was there. */
const SLOW = 0.03;
/* In slow motion, seconds after the last stroke: until MIDDLE_UNTIL the eyes go to the middle,
   until RIM_UNTIL to the rim; then the reader is asked to take the slow motion off. */
const MIDDLE_UNTIL = 3.5;
const RIM_UNTIL = 7.5;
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
  let painted = false;       // has the reader painted since the page opened?
  let sincePaint = 0;        // seconds
  let fastFor = 0;           // seconds at the usual pace since the last stroke
  let patch = [];            // the segments of the last patch painted: [from, to]
  let rubbed = 0;            // pixels
  let sinceRub = 0;          // seconds

  const steps = createSteps('s1', 1, () => {
    showGuidance();
  });

  /* Where the patch is in its story: before painting, the middle, the rim, waiting for the
     slow motion to come off, at the usual pace, or turned into stripes. */
  function phase() {
    if (!painted) return 'none';
    if (fastFor > SEEN) return 'seen';
    if (!slow) return 'fast';
    if (sincePaint < MIDDLE_UNTIL) return 'middle';
    if (sincePaint < RIM_UNTIL) return 'rim';
    return 'unslow';
  }

  /* The caption, the key idea and the control that pulses, from what the reader has done. */
  function showGuidance() {
    let caption = slow ? 's1c0' : 's1c0off';
    let key = '';
    const now = phase();
    if (steps.step === 0 && painted) {
      caption = { middle: 's1c0a', rim: 's1c0r', unslow: 's1c0s', fast: 's1c0f', seen: 's1c0b' }[now];
      if (now === 'seen') key = 's1k1';
    }
    if (steps.step === 1) {
      caption = 's1c1';
      if (rubbed > RUBBED) caption = sinceRub > HEALED ? 's1c1c' : 's1c1b';
      if (rubbed > RUBBED && sinceRub > HEALED) key = 's1k2';
    }
    steps.say(t(caption));
    showKeyIdea(keyIdea, key);
    setVisible(slowButton, steps.step === 0);
    setPressed(slowButton, slow);
    // the button pulses when it has something to say: it is on before the first stroke, and it is
    // to be taken off once the rim has been seen
    setHighlighted(slowButton, steps.step === 0 && ((slow && !painted) || now === 'unslow'));
    setHighlighted(steps.nextButton, steps.step === 0 && now === 'seen');
  }

  function setPace() {
    skin.setSpeed(active && steps.step === 0 && slow ? SLOW : 1);
  }

  slowButton.addEventListener('click', () => {
    slow = !slow;
    setPace();
    showGuidance();
  });

  skin.listen(byId('s1').querySelector('.play'), () => (steps.step === 0 ? 'paint' : 'wipe'), (tool, distance, from, to) => {
    if (tool === 'paint') {
      if (sincePaint > NEW_PATCH || !painted) patch = [];
      patch.push([from, to]);
      painted = true;
      sincePaint = 0;
      fastFor = 0;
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

  steps.goTo(0);
  return {
    enter() {
      active = true;
      skin.show({ kill: KILL, stripe: skin.wideStripe, look: LOOKS.gold, shape: null });
      skin.sow(3);    // for the reader who arrives before anything has grown
      setPace();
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
      if (!slow && painted) fastFor += dt;
      sinceRub += dt;
      setPace();
      showGuidance();
      const { x, y } = middle();
      if (steps.step === 0 && !painted) skin.callOut(x, y, t('s1paint'), seconds);
      if (steps.step === 0 && painted && patch.length > 0) {
        const pulse = 0.5 + 0.5 * Math.sin(seconds * 4);
        const now = phase();
        if (now === 'middle') {
          const at = patchMiddle();
          skin.callOut(at.x, at.y, t('s1middle'), seconds);
        }
        if (now === 'rim') drawRim(pulse);
      }
      if (steps.step === 1 && rubbed === 0) skin.callOut(x, y, t('s1rub'), seconds);
    },
    translate: showGuidance,
    done: () => steps.step === 1 && rubbed > RUBBED && sinceRub > HEALED,
  };
}
