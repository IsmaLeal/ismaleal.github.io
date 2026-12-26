/* Stage 1 · two substances. The reader decides when everything happens: the picture moves on only
   when they paint or press "next", and a caption never changes by itself while they read it.
   Step 0: the finger is a wide brush, and the reader tries to fill a patch with the golden
           substance. Once painted, the picture stops and waits.
   Step 1: in slow motion, the middle of the patch goes out (a ring marks it); then it stops again.
   Step 2: in slow motion, the rim holds (a white line goes round it); then it stops again.
   Step 3: at the usual speed, the patch turns into stripes.
   Step 4: the finger erases, and the picture grows back, never the same.
   Step 5: a button makes both substances spread equally fast, and the picture dies; then the other one
           gets its advantage back, and the picture draws again.
   "next" goes on at any moment: from step 0 without a patch, one is painted in the middle of the figure.
   "back" to steps 1, 2 or 3 empties the picture and paints the patch again, as it was when the step was first
   reached.
   The patch is only there while the stage is on the screen: whoever comes back to steps 0, 1 or 2, or turns the
   phone in them, paints it again. */
import { byId, createSteps, figureBox, setHighlighted, setPressed, setVisible } from '../dom.js';
import { setText, t } from '../i18n.js';
import { KILL, SPREAD_U, SPREAD_V } from '../recipe.js';
import { LOOKS } from '../skin.js';
import { createUndo } from '../undo.js';

const PAINT = 0;
const MIDDLE = 1;
const RIM = 2;
const STRIPES = 3;
const ERASE = 4;
const EQUAL = 5;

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
const REDRAWN = 3;      // seconds after which the picture is drawing again
const INK = '#F4EFE6';
/* The white line around the patch: this far outside the edge of the brush, in pixels. The gold
   spreads a little past where it was painted, and the line must stay clear of it. */
const RIM_GAP = 14;
/* Half the length of the patch that is painted for the reader who goes on without painting, in widths of the brush. */
const OWN_PATCH = 1.2;

export default function setup(skin) {
  const same = byId('s1same');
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
  let race = 'ahead';        // the other spreads faster: 'ahead'; as fast as the gold: 'same'; ahead again: 'back'
  let sinceRace = 0;         // seconds since it last changed
  let dead = false;          // has everything golden gone out?
  let died = false;          // has the reader seen it go out, at any time?
  let paintedOn = 0;         // the width of the screen when the patch was painted
  let restoring = false;     // a step before the eraser is being put back as it was (see move)

  const steps = createSteps('s1', EQUAL, (step, previous) => {
    ran = 0;
    if (race === 'same') changeRace('ahead');
    race = 'ahead';
    if (step === ERASE) rubbed = 0;
    // the picture cannot run backwards: back to a step before the eraser means painting again
    if (step < previous && step !== PAINT && step < ERASE && !restoring) {
      queueMicrotask(() => steps.goTo(PAINT));
      return;
    }
    if (step === PAINT) {
      painted = false;
      slow = true;            // the slow motion that the words promise
    }
    showGuidance();
  });

  const undo = createUndo('s1', {
    steps,
    take: () => ({ slow, painted, sincePaint, ran, patch: patch.slice(), rubbed, sinceRub, race, sinceRace, dead, died, paintedOn, picture: skin.keep() }),
    put({ picture, ...kept }) {
      ({ slow, painted, sincePaint, ran, patch, rubbed, sinceRub, race, sinceRace, dead, died, paintedOn } = kept);
      if (!skin.putBack(picture)) skin.show({ stripe: skin.wideStripe });
      showGuidance();
    },
    drop: ({ picture }) => skin.forget(picture),
  });

  /* What "back" and "next" do (steps.move, createSteps in ../dom.js).
     On from the first step with nothing painted: a patch in the middle of the figure.
     Back to the middle, the rim or the stripes: the picture cannot run backwards, so it is emptied and the
     patch painted again; the model then runs first for as long as it had run when that step was first reached. */
  function move(part, back) {
    if (!back && steps.step === PAINT && !painted && active) {
      const { x, y } = middle();
      const half = OWN_PATCH * skin.toolRadius('paint');
      patch = [[{ x: x - half, y }, { x: x + half, y }]];
      skin.paint(x - half, y, x + half, y);
      painted = true;
      paintedOn = skin.width;
    }
    const repaint = back && part > PAINT && part < ERASE && skin.width === paintedOn;    // on another screen, the reader paints
    restoring = repaint;
    steps.goTo(part);
    restoring = false;
    if (!repaint) return;
    if (active) {
      skin.sow(0);
      skin.wipe();
      for (const [from, to] of patch) skin.paint(from.x, from.y, to.x, to.y);
    }
    ran = -[0, 0, MIDDLE_TIME, MIDDLE_TIME + RIM_TIME][part];
    showGuidance();
  }
  steps.move = move;

  function changeRace(wanted) {
    race = wanted;
    sinceRace = 0;
    dead = false;
    if (!active) return;
    skin.show({ spreadV: race === 'same' ? SPREAD_U : SPREAD_V });
    if (race !== 'same') skin.sow(7);
  }

  same.addEventListener('click', () => {
    undo.mark();
    // the head start given back before the gold has gone out: as at the beginning of the step
    changeRace(race !== 'same' ? 'same' : died ? 'back' : 'ahead');
    showGuidance();
  });

  /* Has the step shown what it is there to show? Then the picture waits for "next". */
  function finished() {
    const step = steps.step;
    if (step === PAINT) return painted;
    if (step === MIDDLE) return ran >= MIDDLE_TIME;
    if (step === RIM) return ran >= RIM_TIME;
    if (step === STRIPES) return ran >= SEEN;
    if (step === ERASE) return rubbed > RUBBED && sinceRub > HEALED;
    return race === 'back' && sinceRace > REDRAWN;
  }

  /* The caption depends only on the step, and on what the reader has done: it never changes by itself
     while they read. What to do now does: it says when it is time to go on. */
  function showGuidance() {
    const step = steps.step;
    const over = finished();
    if (step === PAINT) steps.guide(painted ? 's1c0done' : 's1c0', painted ? 's1do0done' : 's1do0');
    if (step === MIDDLE || step === RIM) steps.guide(`s1c${step}`, over ? 'doNext' : 's1dowatch');
    if (step === STRIPES) steps.guide('s1c3', over ? 'doNext' : 's1dowait', over ? 's1k1' : '');
    if (step === ERASE) steps.guide('s1c4', over ? 'doNext' : rubbed > RUBBED ? 's1do4wait' : 's1do4', over ? 's1k2' : '');
    if (step === EQUAL) {
      const see = { ahead: 's1c5', same: 's1c5same', back: 's1c5back' }[race];
      const todo = { ahead: 's1do5', same: dead ? 's1do5back' : 's1dowait', back: over ? 'doGoOn' : 's1dowait' }[race];
      steps.guide(see, todo, over ? 's1k3' : '');
    }
    setVisible(slowButton, step === MIDDLE || step === RIM);
    setPressed(slowButton, slow);
    setVisible(same, step === EQUAL);
    setText(same, race === 'same' ? 's1ahead' : 's1same');
    setHighlighted(same, step === EQUAL && (race === 'ahead' || dead));
    setHighlighted(steps.nextButton, step < EQUAL && over);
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
    undo.mark();
    slow = !slow;
    showGuidance();
  });

  const tool = () => {
    if (steps.step === PAINT) return 'paint';
    if (steps.step === EQUAL) return 'drop';
    return steps.step === ERASE ? 'wipe' : null;
  };
  skin.listen(byId('s1').querySelector('.play'), tool, (used, distance, from, to) => {
    if (used === 'paint') {
      if (sincePaint > NEW_PATCH || !painted) patch = [];
      patch.push([from, to]);
      painted = true;
      paintedOn = skin.width;
      sincePaint = 0;
    }
    if (used === 'wipe') {
      rubbed += distance;
      sinceRub = 0;
    }
  }, () => undo.mark());

  /* The marks of these steps are on the patch: without it, the reader paints another. */
  function paintAgain() {
    if (steps.step >= STRIPES || (!painted && steps.step === PAINT)) return;
    undo.clear();
    steps.goTo(PAINT);
  }
  window.addEventListener('resize', () => { if (active && skin.width !== paintedOn) paintAgain(); });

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
      paintAgain();
      skin.setSpeed(pace());
      showGuidance();
    },
    leave() {
      active = false;
      skin.setSpeed(1);
      if (race === 'same') race = 'ahead';
      skin.show({ spreadV: SPREAD_V });
    },
    draw(dt) {
      if (!active) return;
      seconds += dt;
      if (skin.held) dt = 0;       // what has just been put back waits for the words
      sincePaint += dt;
      sinceRub += dt;
      sinceRace += dt;
      if (race === 'same' && !dead && sinceRace > 1 && skin.goldShare() < 0.0005) dead = died = true;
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
    done: () => steps.step === EQUAL && finished(),
  };
}
