/* Stage 5 · a snow crystal. It grows from one frozen cell; the slider changes the air around it, and
   the six arms change at once, because the same thing happens to the six. The ice keeps the colour of the
   air in which it froze. A small button takes back what the reader has done (../undo.js). */
import { byId, figureBox, setHighlighted, showGuide } from '../dom.js';
import { t } from '../i18n.js';
import { createUndo } from '../undo.js';
import { FLAKE } from '../worlds/looks.js';
import { createFlake } from '../worlds/flake.js';

const CELL = 1.9;                  // CSS pixels per cell, at least
const FEWEST = 80;                 // cells from the middle to the rim
const MOST = 125;
/* What the ice catches from the air, from the dry end of the slider to the damp one: each step of
   the slider multiplies it by the same amount. */
const DRY = 0.0001;
const DAMP = 0.03;
const GROWS = 8;                   // cells per second, from the middle outwards, whatever the air
const MOST_STEPS_IN_A_FRAME = 5;

export default function setup(skin, view) {
  const slider = byId('s5air');
  const again = byId('s5again');
  const model = createFlake();
  const owner = {};                // the name under which this stage takes the view
  let active = false;
  let moved = 0;                   // times that the reader has moved the slider while a crystal grew
  let grown = 0;                   // cells the crystal should have reached by now
  let place = null;                // { x, y, side }: its middle, and pixels per cell

  /* Pixels per cell of a crystal that fills the figure: its tips stop before the rim of the grid (see FULL in
     ../worlds/flake.js). */
  function sideFor(radius) {
    const [, , width, height] = figureBox('s5');
    return Math.min(width, height) / 2 / (0.88 * radius);
  }

  function start() {
    const [left, top, width, height] = figureBox('s5');
    const half = Math.min(width, height) / 2;
    const radius = Math.round(Math.min(MOST, Math.max(FEWEST, half / CELL)));
    place = { x: left + width / 2, y: top + height / 2, side: sideFor(radius) };
    model.air = Number(slider.value);
    model.start(radius);
    grown = 2;
  }

  function showGuidance() {
    const state = place && model.isFull ? (moved > 0 ? 2 : 3) : moved > 0 ? 1 : 0;
    showGuide('s5', `s5see${state}`, `s5do${state}`, moved > 0 ? 's5k' : '');
    setHighlighted(slider, state === 0);
    setHighlighted(again, state >= 2);
    slider.setAttribute('aria-label', t('s5knob'));
  }

  let air = slider.value;          // where the slider is: it moves by itself, before the page is told
  const undo = createUndo('s5', {
    take: () => ({ screen: `${skin.width} ${skin.height}`, moved, grown, air, place: { ...place }, crystal: model.keep() }),
    put(kept) {
      ({ moved, grown, air, place } = kept);
      slider.value = air;
      model.putBack(kept.crystal);
      if (kept.screen !== `${skin.width} ${skin.height}`) place.side = sideFor(model.middle);
      skin.hold();
      showGuidance();
    },
  });

  slider.addEventListener('input', () => {
    undo.mark();
    air = slider.value;
    if (!model.isFull) moved += 1;     // on a crystal that has stopped, the air changes nothing
    showGuidance();
  });
  again.addEventListener('click', () => {
    undo.mark();
    start();
  });

  return {
    enter() {
      active = true;
      skin.rest(true);
      view.take(owner);
      start();
      showGuidance();
    },
    leave() {
      active = false;
      view.leave(owner);
      skin.rest(false);
    },
    draw(dt) {
      if (!active) return;
      if (skin.held) dt = 0;             // what has just been put back waits for the words
      const [left, top, width, height] = figureBox('s5');
      if (Math.abs(left + width / 2 - place.x) > 1 || Math.abs(top + height / 2 - place.y) > 1) {
        place.x = left + width / 2;        // a caption took or gave a line
        place.y = top + height / 2;
      }
      model.air = Number(slider.value);
      model.catches = DRY * (DAMP / DRY) ** Number(slider.value);
      grown = Math.min(grown + GROWS * dt, model.reach + 3);
      for (let n = 0; n < MOST_STEPS_IN_A_FRAME && model.reach < grown; n++) model.step(1);
      // the middle cell of the grid lies at 1.5 and √3 / 2 times `middle`, in cells
      view.draw(model, FLAKE, {
        origin: [place.x - 1.5 * model.middle * place.side, place.y - (Math.sqrt(3) / 2) * model.middle * place.side],
        cellSize: place.side,
        lamp: skin.lamp,
      });
      showGuidance();
    },
    translate: showGuidance,
    done: () => moved > 0 && model.isFull,
  };
}
