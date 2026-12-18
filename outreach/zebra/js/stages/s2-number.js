/* Stage 2 · one number. A slider moves along a strip of the patterns it gives; the number it
   changes is how fast the golden substance fades (`kill` in ../recipe.js), and the picture
   turns into the pattern under the knob. A touch on the picture is a drop. A button empties
   the picture: the reader then puts the first drop wherever they like, and watches what the
   number chosen makes of it. */
import { byId, createFullView, figureBox, showKeyIdea, setHighlighted } from '../dom.js';
import { t, setText } from '../i18n.js';
import { LOOKS } from '../skin.js';

/* The pattern that each value of the slider gives, seen in the model: [up to this value, caption]. */
const PATTERNS = [[0.0578, 's2holes'], [0.0597, 's2maze'], [0.0618, 's2stripes'], [Infinity, 's2dots']];

export default function setup(skin) {
  const slider = byId('s2kill');
  const clearButton = byId('s2clear');
  const caption = byId('s2cap');
  const keyIdea = byId('s2key');
  const fullView = createFullView('s2', byId('s2full'));
  let active = false;
  let moved = false;
  let empty = false;        // the reader has emptied the picture and not touched it since
  let seconds = 0;          // since the picture was emptied

  const kill = () => Number(slider.value);

  function showGuidance() {
    let text = moved ? PATTERNS.find(([upTo]) => kill() < upTo)[1] : 's2c0';
    if (empty) text = 's2cempty';
    setText(caption, text);
    showKeyIdea(keyIdea, moved ? 's2k' : '');
    setHighlighted(slider, !moved);
    slider.setAttribute('aria-label', t('s2knob'));
  }

  slider.addEventListener('input', () => {
    moved = true;
    if (active) skin.show({ kill: kill() });
    showGuidance();
  });
  clearButton.addEventListener('click', () => {
    if (!active) return;
    skin.sow(0);      // no drops still to come from the arrival at the stage
    skin.wipe();
    empty = true;
    seconds = 0;
    showGuidance();
  });
  skin.listen(byId('s2').querySelector('.play'), () => 'drop', () => {
    if (!empty) return;
    empty = false;
    showGuidance();
  });

  showGuidance();
  return {
    enter() {
      active = true;
      skin.show({ kill: kill(), stripe: skin.wideStripe, look: LOOKS.gold, shape: null });
      skin.sow(3);
      // the drops just asked for fill the picture again
      empty = false;
      showGuidance();
    },
    leave() {
      active = false;
      fullView.leave();
    },
    draw(dt) {
      if (!active || !empty) return;
      seconds += dt;
      const [left, top, width, height] = figureBox('s2');
      skin.callOut(left + width / 2, top + height / 2, t('s2tap'), seconds);
    },
    translate: showGuidance,
    done: () => moved,
  };
}
