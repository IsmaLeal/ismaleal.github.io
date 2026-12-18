/* Stage 4 · waves. A tap is a spark, and the spark becomes a ring. The finger cuts the ring, and
   its loose ends curl up into spirals that never stop. */
import { byId, createFullView, figureBox, setHighlighted, showKeyIdea } from '../dom.js';
import { t, setText } from '../i18n.js';
import { createOpenWorld } from '../worlds/open-world.js';
import { WAVES } from '../worlds/looks.js';
import { createWaves } from '../worlds/waves.js';

const SPARK = 4;             // the radius of a spark, in cells
const CUT = 3.5;             // and of the finger that cuts
const BEAT = 2.6;            // seconds between the sparks that go off by themselves until the first touch
const CURLED = 3;            // seconds after the last cut at which the ends have curled
const ENOUGH = 60;           // pixels of cutting

export default function setup(skin, view) {
  const caption = byId('s4cap');
  const keyIdea = byId('s4key');
  const again = byId('s4again');
  const fullView = createFullView('s4', byId('s4full'));
  const model = createWaves();
  let seconds = 0;
  let nextBeat = 0;
  let taps = 0;
  let cut = 0;              // pixels
  let sinceCut = 0;         // seconds

  function middle() {
    const [left, top, width, height] = figureBox('s4');
    return [left + width / 2, top + height / 2];
  }

  const world = createOpenWorld({
    skin, view, model, look: WAVES, stepsPerSecond: 150,
    cell: (width, height) => Math.max(2, Math.sqrt((width * height) / 110000)),
    onStart() {
      taps = 0;
      cut = 0;
      nextBeat = 0;
      seconds = 0;
    },
  });

  const spark = (x, y) => model.spark(x / world.side, y / world.side, SPARK);

  function showGuidance() {
    const curled = cut > ENOUGH && sinceCut > CURLED;
    setText(caption, curled ? 's4c2' : cut > ENOUGH ? 's4c1b' : taps > 0 ? 's4c1' : 's4c0');
    showKeyIdea(keyIdea, curled ? 's4k' : '');
    again.disabled = taps === 0 && cut === 0;
    setHighlighted(again, false);
  }

  world.listen(byId('s4').querySelector('.play'), (x, y) => {
    spark(x, y);
    taps += 1;
  }, (from, to) => {
    model.cut(from.x / world.side, from.y / world.side, to.x / world.side, to.y / world.side, CUT);
    cut += Math.hypot(to.x - from.x, to.y - from.y);
    sinceCut = 0;
  });
  again.addEventListener('click', () => world.lay());

  return {
    enter: world.enter,
    leave() {
      world.leave();
      fullView.leave();
    },
    draw(dt) {
      if (!world.active) return;
      seconds += dt;
      sinceCut += dt;
      const [x, y] = middle();
      if (taps === 0 && cut === 0 && seconds > nextBeat) {
        spark(x, y);
        nextBeat = seconds + BEAT;
      }
      world.draw(dt);
      if (taps === 0 && cut === 0) skin.callOut(x, y, t('s4tap'), seconds);
      showGuidance();
    },
    translate: showGuidance,
    done: () => cut > ENOUGH && sinceCut > CURLED,
  };
}
