/* Stage n · the reader's name. What is typed becomes the silhouette, a few drops fall inside, and the word
   fills up; then it can be kept as a picture, made here in the browser. A small button takes back what the reader
   has done (../undo.js). */
import { byId, figureBox, setHighlighted, showGuide } from '../dom.js';
import { t } from '../i18n.js';
import { clamp } from '../math.js';
import { FEED, SPREAD_V } from '../recipe.js';
import { wordShape } from '../shapes.js';
import { LOOKS } from '../skin.js';
import { createUndo } from '../undo.js';

const KILLS = [0.060, 0.0572, 0.0628];           // stripes, holes, spots
const COLOURS = [LOOKS.night, LOOKS.fish, LOOKS.zebra, LOOKS.finger];
const DROPS = 14;
const TYPING = 0.45;                             // seconds after the last key at which the word is drawn again
const STRIPES_IN_A_LETTER = 14;                  // from the top of a tall letter to its foot
const THINNEST = 7;                              // px, of a stripe
const ROOM = 26;                                 // px around the word in the picture that is kept

export default function setup(skin) {
  const field = byId('snname');
  const save = byId('snsave');
  let active = false;
  let typed = false;
  let saved = false;
  let sinceKey = -1;             // seconds since the last key, until the word is drawn; -1 otherwise
  let shown = '';
  let pattern = 0;
  let colour = 0;

  const word = () => field.value.trim() || t('snfirst');

  function showGuidance() {
    showGuide('sn', typed ? 'snsee1' : 'snsee0', typed ? (saved ? 'doGoOn' : 'sndo1') : 'sndo0', typed ? 'snk' : '');
    field.placeholder = t('snname');
    field.setAttribute('aria-label', t('snname'));
    setHighlighted(field, !typed);
    setHighlighted(save, typed && !saved);
  }

  function place() {
    const box = figureBox('sn');
    const drawing = wordShape(word(), box[2], box[3]);
    const zoom = Math.min(box[2] / drawing.width, box[3] / drawing.height);
    shown = word();
    skin.show({
      kill: KILLS[pattern], feed: FEED, spreadV: SPREAD_V, keepAlive: true,
      stripe: clamp((200 * zoom) / STRIPES_IN_A_LETTER, THINNEST, 30),
      look: COLOURS[colour],
      shape: { drawing, box },
    });
    skin.wipe();
    skin.sow(DROPS);
  }

  let written = field.value;     // what the field says: it changes by itself, before the page is told
  const undo = createUndo('sn', {
    take: () => ({ typed, saved, sinceKey, shown, pattern, colour, written, picture: skin.keep() }),
    put({ picture, ...kept }) {
      ({ typed, saved, sinceKey, shown, pattern, colour, written } = kept);
      field.value = written;
      if (!skin.putBack(picture) || (sinceKey < 0 && word() !== shown)) place();
      showGuidance();
    },
    drop: ({ picture }) => skin.forget(picture),
  });

  field.addEventListener('input', () => {
    undo.mark({ run: 'typing' });
    written = field.value;
    typed = typed || field.value.trim() !== '';
    saved = false;                 // what was kept is another word
    sinceKey = 0;
    showGuidance();
  });
  field.addEventListener('keydown', (event) => { if (event.key === 'Enter') field.blur(); });
  byId('snpattern').addEventListener('click', () => {
    undo.mark();
    pattern = (pattern + 1) % KILLS.length;
    if (!active) return;
    skin.show({ kill: KILLS[pattern] });
    skin.sow(DROPS);
  });
  byId('sncolour').addEventListener('click', () => {
    undo.mark();
    colour = (colour + 1) % COLOURS.length;
    if (active) skin.show({ look: COLOURS[colour] });
  });
  save.addEventListener('click', () => {
    if (!active) return;
    undo.mark();
    saved = true;
    showGuidance();
    skin.photograph(skin.shapeBox(ROOM)).toBlob((blob) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${word()}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    }, 'image/png');
  });
  window.addEventListener('resize', () => { if (active) place(); });
  skin.listen(byId('sn').querySelector('.play'), () => 'drop', null, () => undo.mark());

  showGuidance();
  return {
    enter() {
      active = true;
      place();
      showGuidance();
    },
    leave() {
      active = false;
      skin.show({ keepAlive: false });
      field.blur();
    },
    draw(dt) {
      if (!active || sinceKey < 0) return;
      sinceKey += dt;
      if (sinceKey < TYPING) return;
      sinceKey = -1;
      if (word() !== shown) place();
    },
    translate() {
      showGuidance();
      if (active && word() !== shown) place();
    },
    done: () => typed && saved,
  };
}
