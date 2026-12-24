/* Stage 0 · the title. Under the words, living scenes follow one another: planets, a pendulum,
   ripples, the butterfly of the weather, an epidemic, a quantum particle, two stars that bend space.
   Each one is a differential equation stepped in
   time (js/scenes/), and each answers to the reader's finger. A row of buttons, one per scene,
   says which one is on and takes the reader to any other; after that, or after a touch of a scene,
   the scenes no longer change by themselves.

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
import { GUESS, clear, openCanvas, pulseAt, stroke } from '../draw.js';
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
const RING = [0.5, -0.5];    // where the ring that says "touch" is, in radii of the frame from its middle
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
  let touched = CALM;        // has the reader touched a scene? (with less motion, the scenes are still)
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
      touched = true;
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

  /* A ring that pulses, until the reader's first touch: the scenes can be touched. */
  function drawRing() {
    const beat = pulseAt(seconds);
    stroke(ctx, { color: GUESS, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(frame.x + RING[0] * frame.radius, frame.y + RING[1] * frame.radius, 11 + 5 * beat, 0, TAU);
    });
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
    if (!touched) drawRing();
    clearUnderWords();
    element.style.opacity = light;
  }

  return { draw, done: () => true };
}
