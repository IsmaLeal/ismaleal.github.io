/* Stage 7 · the end: thanks, the credits, and the way back. The picture grows on,
   and every touch is still a drop. */
import { byId } from '../dom.js';
import { FEED, KILL, SPREAD_V } from '../recipe.js';
import { LOOKS } from '../skin.js';

export default function setup(skin) {
  skin.listen(byId('s7').querySelector('.play'), () => 'drop');
  return {
    enter() {
      skin.show({ kill: KILL, feed: FEED, spreadV: SPREAD_V, stripe: skin.wideStripe, look: LOOKS.gold, shape: null });
      skin.sow(4);
    },
  };
}
