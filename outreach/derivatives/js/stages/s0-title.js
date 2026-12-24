/* Stage 0 · the title. Under the words, living scenes follow one another: planets, a pendulum,
   ripples, the butterfly of the weather, an epidemic, a quantum particle, two stars that bend space.
   Each one is a differential equation stepped in
   time (js/scenes/), and each answers to the reader's finger. A row of buttons, one per scene,
   says which one is on and takes the reader to any other; after that, or after a touch of a scene,
   the scenes no longer change by themselves. Over each scene, until the reader has touched that
   scene, a grey mark shows what a finger does there: a ring that blinks where to touch, or a dot
   that slides the way to drag.

   A scene is an object with:
     name             the key of its one word in texts.js
     start(frame)     begins anew; frame = { width, height, x, y, radius }, in px: the size of the
                      canvas, and the middle and the radius of the part of it that the words leave
                      free. The scene keeps the frame, which this file keeps up to date.
     tick()           advances the scene by TICK seconds
     draw(ctx)
     press(x, y)      a finger or the mouse has come down at (x, y), in px of the canvas
     drag(x, y)       it has moved, still down
     release()        it has gone up

   Fingers and the page: a finger that moves up or down scrolls to the next stage, as anywhere
   (touch-action: pan-y in ../../outreach.css); the scene gets its press all the same and then a
   release. A touch, a sideways drag and any drag of the mouse belong to the scene. */
import { byId, pointerPosition } from '../dom.js';
import { setText } from '../i18n.js';
import { CALM, TAU } from '../math.js';
import { clear, dot, openCanvas, pulseAt, stroke } from '../draw.js';
import { TICK } from '../scenes/time.js';
import { createPlanets } from '../scenes/planets.js';
import { createPendulum } from '../scenes/pendulum.js';
import { createWaves } from '../scenes/waves.js';
import { createButterfly } from '../scenes/butterfly.js';
import { createEpidemic } from '../scenes/epidemic.js';
import { createQuantum } from '../scenes/quantum.js';
import { createGravity } from '../scenes/gravity.js';

const STAY = 13;             // seconds a scene is shown
const FADE = 1.4;            // seconds a scene takes to come out of the dark, and to go back
const FADE_CHOSEN = 0.3;     // the same, when the reader has asked for another scene
const GREY = 'rgba(244, 239, 230, 0.6)';
const SLIDE = 2.2;           // seconds one slide of the dot that says "drag" takes, with its rest
/* What a finger does in each scene, by the name of the scene: a touch at a place, or a drag from
   one place to another. Places are in radii of the frame from its middle. */
const GESTURES = {
  planets: { drag: [[0.4, -0.5], [0.72, -0.22]] },       // throws a planet
  pendulum: { drag: [[0.1, 0.5], [0.55, 0.15]] },        // takes the weights
  waves: { drag: [[-0.4, -0.3], [0.4, -0.12]] },         // leaves a wake
  butterfly: { tap: [0.5, -0.5] },                       // drops a handful of points
  epidemic: { tap: [0.4, -0.3] },                        // makes somebody ill
  quantum: { tap: [-0.6, -0.2] },                        // sets a particle off
  gravity: { drag: [[0.6, -0.5], [0.6, 0.35]] },         // is a third star
};
const CLEARED = 0.9;         // the fraction of a scene taken away where the words are
const CLEARED_EDGE = 70;     // px over which that ends

export default function setup() {
  const view = openCanvas('c0');
  const { ctx, element } = view;
  const free = byId('s0free');
  const scenes = [createPlanets(), createPendulum(), createWaves(), createButterfly(), createEpidemic(), createQuantum(), createGravity()];
  const buttonRow = byId('s0scenes');
  const buttons = scenes.map((scene, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    setText(button, scene.name);
    button.addEventListener('click', () => choose(index));
    buttonRow.append(button);
    return button;
  });

  const frame = { width: 0, height: 0, x: 0, y: 0, radius: 0 };
  let beside = false;        // is the free part beside the words? (if not, it is below them)
  let freeStart = 0;         // px: where the free part starts, from the left if beside, from the top if below
  let measured = false;
  let showing = 0;           // index of the scene on screen
  let chosen = null;         // index of the scene the reader has asked for and is not on screen yet
  let byThemselves = true;   // do the scenes follow one another? Until the reader chooses or touches one
  let light = CALM ? 1 : 0;  // 0: the scene is in the dark · 1: it shows
  let shown = 0;             // seconds the scene has been on screen
  let finger = null;         // the id of the pointer that is down
  const touched = new Set(); // the indices of the scenes the reader has touched
  let seconds = 0;
  let owed = 0;              // seconds not yet ticked

  /* The free part of the canvas is the box #s0free, less the room of the buttons at its bottom. */
  function measure() {
    const canvasBox = element.getBoundingClientRect();
    const box = free.getBoundingClientRect();
    const roomBelow = box.bottom - buttonRow.getBoundingClientRect().top;
    beside = box.left - canvasBox.left > 0.2 * canvasBox.width;
    freeStart = beside ? box.left - canvasBox.left : box.top - canvasBox.top;
    frame.width = view.width;
    frame.height = view.height;
    frame.x = box.left - canvasBox.left + box.width / 2;
    frame.y = box.top - canvasBox.top + (box.height - roomBelow) / 2;
    frame.radius = 0.94 * Math.min(box.width, box.height - roomBelow) / 2;
    measured = true;
  }
  new ResizeObserver(() => { measured = false; }).observe(free);

  function show(index) {
    showing = index;
    shown = 0;
    scenes[showing].start(frame);
    markButton(showing);
  }

  function markButton(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index ? 'true' : 'false'));
  }

  function choose(index) {
    byThemselves = false;
    markButton(index);
    if (CALM) show(index);
    else chosen = index === showing ? null : index;
  }

  /* ---------- the reader's finger ---------- */

  if (!CALM) {
    element.addEventListener('pointerdown', (event) => {
      if (finger !== null) return;
      finger = event.pointerId;
      touched.add(showing);
      byThemselves = false;
      if (event.pointerType === 'mouse') element.setPointerCapture(finger);
      scenes[showing].press(...pointerPosition(element, event));
    });
    element.addEventListener('pointermove', (event) => {
      if (event.pointerId !== finger) return;
      scenes[showing].drag(...pointerPosition(element, event));
    });
    for (const end of ['pointerup', 'pointercancel']) {
      element.addEventListener(end, (event) => {
        if (event.pointerId !== finger) return;
        finger = null;
        scenes[showing].release();
      });
    }
  }

  /* ---------- time ---------- */

  function advance(dt) {
    owed += dt;
    for (; owed >= TICK; owed -= TICK) scenes[showing].tick();

    seconds += dt;
    shown += dt;
    const tired = byThemselves && shown > STAY;
    const fade = byThemselves ? FADE : FADE_CHOSEN;
    if (chosen === null && !tired) {
      light = Math.min(1, light + dt / fade);
    } else if (light > 0) {
      light = Math.max(0, light - dt / fade);
    } else {
      show(chosen ?? (showing + 1) % scenes.length);
      chosen = null;
    }
  }

  /* ---------- drawing ---------- */

  /* Takes the scene away where the words are, so that they read over whatever moves. */
  function clearUnderWords() {
    const end = freeStart + CLEARED_EDGE / 2;
    const fading = beside ? ctx.createLinearGradient(0, 0, end, 0) : ctx.createLinearGradient(0, 0, 0, end);
    fading.addColorStop(0, '#000');
    fading.addColorStop(Math.max(0, 1 - CLEARED_EDGE / end), '#000');
    fading.addColorStop(1, 'transparent');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = CLEARED;
    ctx.fillStyle = fading;
    ctx.fillRect(0, 0, beside ? end : view.width, beside ? view.height : end);
    ctx.restore();
  }

  /* The grey mark of the scene on screen: what a finger does there. */
  function drawGesture() {
    const gesture = GESTURES[scenes[showing].name];
    if (!gesture) return;
    const place = ([x, y]) => [frame.x + x * frame.radius, frame.y + y * frame.radius];
    if (gesture.tap) {
      // a ring that blinks around the place to touch
      const beat = pulseAt(seconds);
      const [x, y] = place(gesture.tap);
      stroke(ctx, { color: GREY, width: 2, alpha: 1 - 0.6 * beat }, () => ctx.arc(x, y, 11 + 6 * beat, 0, TAU));
      dot(ctx, x, y, 4, GREY);
      return;
    }
    // a dot that slides from one place to the other, leaves its way behind, rests, and starts again
    const [from, to] = gesture.drag.map(place);
    const part = (seconds % SLIDE) / SLIDE, gone = Math.min(1, part / 0.65);
    const eased = gone * gone * (3 - 2 * gone);
    const at = [from[0] + (to[0] - from[0]) * eased, from[1] + (to[1] - from[1]) * eased];
    const fading = part < 0.65 ? 1 : 1 - (part - 0.65) / 0.35;
    stroke(ctx, { color: GREY, width: 2, alpha: 0.7 * fading, cap: 'round', dash: [2, 6] }, () => {
      ctx.moveTo(...from);
      ctx.lineTo(...at);
    });
    stroke(ctx, { color: GREY, width: 2, alpha: fading }, () => ctx.arc(...at, 11, 0, TAU));
    ctx.save();
    ctx.globalAlpha = fading;
    dot(ctx, ...at, 4, GREY);
    ctx.restore();
  }

  function draw(dt) {
    if (view.width === 0) return;
    const resized = frame.width !== view.width || frame.height !== view.height;
    if (resized || !measured) measure();
    if (resized) {
      finger = null;      // the scene starts anew: a finger that is down no longer holds anything
      show(showing);
    }
    if (!CALM) advance(dt);

    clear(view);
    scenes[showing].draw(ctx);
    if (!CALM && !touched.has(showing)) drawGesture();
    clearUnderWords();
    element.style.opacity = light;
  }

  return { draw, done: () => true };
}
