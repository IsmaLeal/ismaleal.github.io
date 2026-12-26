/* Stage m · two numbers. A map with every drawing of the model (../../data/map.webp): to the right the golden
   substance fades faster, upwards more food arrives. The picture behind the page is that of the marked point.
   What to say of each point was measured when the map was made (../../data/map.js).
   A small button takes back what the reader has done (../undo.js). */
import { FEEDS, KILLS, PLACES } from '../../data/map.js';
import { byId, setHighlighted, setPressed, showGuide } from '../dom.js';
import { t } from '../i18n.js';
import { clamp, mix } from '../math.js';
import { FEED, SPREAD_V } from '../recipe.js';
import { LOOKS } from '../skin.js';
import { createUndo } from '../undo.js';

/* The buttons: [kill, feed], chosen by eye in the model, and what to say there if it is not what the map says. */
const FAMOUS = {
  smdivide: { at: [0.0642, 0.035], see: 'smseedivide' },
  smmaze: { at: [0.061, 0.05] },
  smbubbles: { at: [0.0608, 0.0608], see: 'smseebubbles' },
  smrestless: { at: [0.0503, 0.0152], see: 'smm' },
};
const START = [0.060, 0.035];        // where stage 2 leaves the reader
const KEY_STEP = 0.02;               // of the map, for each press of an arrow key

const place = ([from, to], value) => (value - from) / (to - from);

export default function setup(skin) {
  const pad = byId('smpad');
  const pin = pad.querySelector('.pin');
  let active = false;
  let moved = false;
  let famous = '';                   // the button pressed last, until the point moves
  let x = place(KILLS, START[0]);    // 0 to 1, from the left
  let y = place(FEEDS, START[1]);    // 0 to 1, from the top
  const seen = new Set();            // the letters of PLACES where the reader has been

  const letter = () => {
    const row = PLACES[clamp(Math.floor(y * PLACES.length), 0, PLACES.length - 1)];
    return row[clamp(Math.floor(x * row.length), 0, row.length - 1)];
  };

  function showGuidance() {
    const see = FAMOUS[famous]?.see ?? `sm${letter()}`;
    const restless = seen.has('m');
    showGuide('sm', moved ? see : 'smsee0', !moved ? 'smdo0' : !restless ? 'smdo1' : seen.has('famous') ? 'doGoOn' : 'smdo2', moved ? 'smk' : '');
    for (const id of Object.keys(FAMOUS)) setPressed(byId(id), id === famous);
    setHighlighted(pad, !moved);
    pin.style.left = `${100 * x}%`;
    pin.style.top = `${100 * y}%`;
    pad.setAttribute('aria-label', t('smpad'));
  }

  const undo = createUndo('sm', {
    take: () => ({ moved, famous, x, y, seen: [...seen], picture: skin.keep() }),
    put({ picture, ...kept }) {
      ({ moved, famous, x, y } = kept);
      seen.clear();
      for (const one of kept.seen) seen.add(one);
      if (!skin.putBack(picture)) skin.show({ stripe: skin.wideStripe });
      showGuidance();
    },
    drop: ({ picture }) => skin.forget(picture),
  });

  function goTo(newX, newY, button = '') {
    undo.mark();
    x = clamp(newX, 0, 1);
    y = clamp(newY, 0, 1);
    famous = button;
    moved = true;
    seen.add(button === 'smrestless' ? 'm' : letter());
    if (button) seen.add('famous');
    if (active) skin.show({ kill: mix(...KILLS, x), feed: mix(...FEEDS, y) });
    showGuidance();
  }

  const goToPointer = (event) => {
    const box = pad.getBoundingClientRect();
    goTo((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
  };
  pad.addEventListener('pointerdown', (event) => {
    if (event.button > 0) return;
    pad.setPointerCapture(event.pointerId);
    goToPointer(event);
  });
  pad.addEventListener('pointermove', (event) => {
    if (pad.hasPointerCapture(event.pointerId)) goToPointer(event);
  });
  pad.addEventListener('keydown', (event) => {
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] ?? [0, 0];
    if (!dx && !dy) return;
    event.preventDefault();
    event.stopPropagation();       // on the map, the arrows do not change stage
    goTo(x + KEY_STEP * dx, y + KEY_STEP * dy);
  });
  for (const [id, { at }] of Object.entries(FAMOUS)) {
    byId(id).addEventListener('click', () => {
      goTo(place(KILLS, at[0]), place(FEEDS, at[1]), id);
      if (!active || id === 'smmaze') return;
      skin.wipe();                 // these are best seen from the beginning
      skin.sow(6);
    });
  }
  skin.listen(byId('sm').querySelector('.play'), () => 'drop', null, () => undo.mark());

  showGuidance();
  return {
    enter() {
      active = true;
      skin.show({ kill: mix(...KILLS, x), feed: mix(...FEEDS, y), spreadV: SPREAD_V, keepAlive: true, stripe: skin.wideStripe, look: LOOKS.gold, shape: null });
      skin.sow(5);
    },
    leave() {
      active = false;
      skin.show({ feed: FEED, keepAlive: false });
    },
    translate: showGuidance,
    done: () => seen.has('m') && seen.has('famous'),
  };
}
