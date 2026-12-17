/* Stage 2 · one number. A slider moves along a strip of the patterns it gives; the number it
   changes is how fast the golden substance fades (`kill` in ../recipe.js), and the picture
   turns into the pattern under the knob. A touch on the picture is a drop. */
import { byId, showKeyIdea, setHighlighted } from '../dom.js';
import { t, setText } from '../i18n.js';
import { LOOKS } from '../skin.js';

/* The pattern that each value of the slider gives, seen in the model: [up to this value, caption]. */
const PATTERNS = [[0.0578, 's2holes'], [0.0597, 's2maze'], [0.0618, 's2stripes'], [Infinity, 's2dots']];

export default function setup(skin) {
  const slider = byId('s2kill');
  const caption = byId('s2cap');
  const keyIdea = byId('s2key');
  let active = false;
  let moved = false;

  const kill = () => Number(slider.value);

  function showGuidance() {
    setText(caption, moved ? PATTERNS.find(([upTo]) => kill() < upTo)[1] : 's2c0');
    showKeyIdea(keyIdea, moved ? 's2k' : '');
    setHighlighted(slider, !moved);
    slider.setAttribute('aria-label', t('s2knob'));
  }

  slider.addEventListener('input', () => {
    moved = true;
    if (active) skin.show({ kill: kill() });
    showGuidance();
  });
  skin.listen(byId('s2').querySelector('.play'), () => 'drop');

  showGuidance();
  return {
    enter() {
      active = true;
      skin.show({ kill: kill(), stripe: skin.wideStripe, look: LOOKS.gold, shape: null });
      skin.sow(3);
    },
    leave() {
      active = false;
    },
    translate: showGuidance,
    done: () => moved,
  };
}
