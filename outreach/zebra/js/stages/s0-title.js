/* Stage 0 · the title. A drop is already growing when the page opens; a ring says where to put
   the next one, until the reader's first touch. A small button takes the drops back (../undo.js). */
import { byId } from '../dom.js';
import { setText, t } from '../i18n.js';
import { FEED, KILL, SPREAD_V } from '../recipe.js';
import { LOOKS } from '../skin.js';
import { createUndo } from '../undo.js';

/* Where the first drop and the ring go, as fractions of the screen: the first of each list
   that the words of the page leave free. */
const FIRST_DROP = [[0.2, 0.78], [0.5, 0.86], [0.2, 0.2], [0.5, 0.12]];
const RING = [[0.85, 0.2], [0.5, 0.17], [0.85, 0.74], [0.5, 0.86]];
const WAIT = 0.5;    // seconds before the first drop: the fonts are in, the words are in place

export default function setup(skin) {
  let seconds = 0;
  let dropped = false;
  let touched = false;
  let active = false;
  let ring = null;           // where the ring is; null: to be found; empty: there is no room for it

  const showGuidance = () => setText(byId('s0do'), touched ? 's0do2' : 's0do');

  const undo = createUndo('s0', {
    take: () => ({ dropped, touched, picture: skin.keep() }),
    put({ picture, ...kept }) {
      ({ dropped, touched } = kept);
      ring = null;
      skin.putBack(picture);
      showGuidance();
    },
    drop: ({ picture }) => skin.forget(picture),
  });
  skin.listen(byId('s0').querySelector('.play'), () => 'drop', () => {
    touched = true;
    showGuidance();
  }, () => undo.mark());
  window.addEventListener('resize', () => { ring = null; });
  showGuidance();

  return {
    enter() {
      active = true;
      ring = null;
      skin.show({ kill: KILL, feed: FEED, spreadV: SPREAD_V, keepAlive: false, stripe: skin.wideStripe, look: LOOKS.gold, shape: null });
    },
    leave() {
      active = false;
    },
    draw(dt) {
      if (!active) return;
      seconds += dt;
      if (seconds < WAIT) return;
      if (!dropped) {
        skin.drop(...skin.freeSpot(FIRST_DROP));
        dropped = true;
      }
      if (touched) return;
      if (ring === null) ring = skin.ringSpot(RING) ?? [];
      if (ring.length > 0) skin.callOut(...ring, t('s0on'), seconds);
    },
    done: () => touched,
  };
}
