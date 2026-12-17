/* Stage 4 · the end: thanks, the credits, and the way back. The picture grows on,
   and every touch is still a drop. */
import { byId } from '../dom.js';
import { KILL } from '../recipe.js';
import { LOOKS } from '../skin.js';

export default function setup(skin) {
  skin.listen(byId('s4').querySelector('.play'), () => 'drop');
  return {
    enter() {
      skin.show({ kill: KILL, stripe: skin.wideStripe, look: LOOKS.gold, shape: null });
      skin.sow(4);
    },
  };
}
