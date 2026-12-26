/* A picture of its own over the whole screen, for a stage: lays the grid of the model, keeps the
   words of the page free, and turns the finger's touches into places of the grid.
   The stage decides what happens; the model (waves.js, mould.js) knows how. */
import { mix } from '../math.js';

/* A finger that has moved less than this, in pixels, has tapped. */
const TAP = 9;

/* skin, view: those of the page. model, look: see view.js.
   cell: CSS pixels per cell, on a screen this wide.
   stepsPerSecond: of the model, if the machine can.
   extra(columns, rows): passed on to model.resize (the mould: how many walkers).
   closed(columns, rows, side), if given: 255 in the cells to close besides those under the words.
   onStart(resized): the grid has just been laid, empty; resized: because the screen has another size. */
export function createOpenWorld({ skin, view, model, look, cell, stepsPerSecond, extra, closed, onStart }) {
  let side = 0;            // pixels per cell
  let version = -1;        // of the words, when the holes were last made
  let owed = 0;
  let pace = 1 / 60;       // seconds per frame, smoothed
  let effort = 1;          // the share of the steps the machine manages
  let laid = '';

  const world = {
    active: false,
    get side() { return side; },

    /* A new, empty grid. */
    lay(resized = false) {
      side = cell(skin.width, skin.height);
      const columns = Math.ceil(skin.width / side);
      const rows = Math.ceil(skin.height / side);
      laid = `${skin.width} ${skin.height}`;
      model.resize(columns, rows, extra?.(columns, rows));
      version = -1;
      world.keepWordsFree();
      onStart(resized);
    },

    /* The grid as it is, to put it back later (../undo.js); and that grid again: false if the screen has another
       size now, and it cannot be. */
    keep: () => ({ side, laid, owed, model: model.keep() }),
    putBack(kept) {
      if (kept.laid !== `${skin.width} ${skin.height}`) return false;
      ({ side, laid, owed } = kept);
      model.putBack(kept.model);
      version = -1;
      skin.hold();
      return true;
    },

    keepWordsFree() {
      if (version === skin.wordsVersion) return;
      version = skin.wordsVersion;
      const holes = skin.wordHoles(model.columns, model.rows, side);
      const more = closed?.(model.columns, model.rows, side);
      if (more) for (let i = 0; i < holes.length; i++) holes[i] |= more[i];
      model.setHoles(holes);
    },

    enter() {
      world.active = true;
      skin.rest(true);
      view.take(world);
      if (laid !== `${skin.width} ${skin.height}`) world.lay(true);
    },

    leave() {
      world.active = false;
      view.leave(world);
      skin.rest(false);
    },

    draw(dt) {
      if (!world.active) return;
      if (laid !== `${skin.width} ${skin.height}`) world.lay(true);
      if (!skin.held) world.keepWordsFree();
      pace = mix(pace, dt, 0.1);
      if (pace > 0.036) effort = Math.max(0.2, effort * 0.97);
      else if (pace < 0.022) effort = Math.min(1, effort * 1.01);
      if (!skin.held) owed += stepsPerSecond * dt * effort;
      model.step(Math.floor(owed));
      owed -= Math.floor(owed);
      view.draw(model, look, { origin: [0, 0], cellSize: side, lamp: skin.lamp });
    },

    /* onTap(x, y) and onDrag(from, to), in pixels, for the touches on `element`. */
    listen(element, onTap, onDrag) {
      const fingers = new Map();
      element.addEventListener('pointerdown', (event) => {
        if (event.button > 0) return;
        fingers.set(event.pointerId, { x: event.clientX, y: event.clientY, dragging: false });
        element.setPointerCapture(event.pointerId);
      });
      element.addEventListener('pointermove', (event) => {
        const from = fingers.get(event.pointerId);
        if (!from || !onDrag) return;
        const to = { x: event.clientX, y: event.clientY, dragging: true };
        if (!from.dragging && Math.hypot(to.x - from.x, to.y - from.y) < TAP) return;
        fingers.set(event.pointerId, to);
        onDrag(from, to);
      });
      element.addEventListener('pointerup', (event) => {
        const from = fingers.get(event.pointerId);
        fingers.delete(event.pointerId);
        if (!from || from.dragging) return;
        if (Math.hypot(event.clientX - from.x, event.clientY - from.y) < TAP) onTap(event.clientX, event.clientY);
      });
      element.addEventListener('pointercancel', (event) => fingers.delete(event.pointerId));
    },
  };
  return world;
}
