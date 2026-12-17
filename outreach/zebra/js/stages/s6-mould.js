/* Stage 6 · a slime mould. It covers the screen with a web. Each tap leaves an oat flake, and the web
   gathers into tubes that join the flakes; the tubes that nobody uses disappear. */
import { byId, figureBox, showKeyIdea } from '../dom.js';
import { t, setText } from '../i18n.js';
import { TAU } from '../math.js';
import { MOULD } from '../worlds/looks.js';
import { createMould } from '../worlds/mould.js';
import { createOpenWorld } from '../worlds/open-world.js';

const WALKERS = 0.11;        // per cell
const ENOUGH = 4;            // oat flakes after which there is a net to look at
const JOINED = 6;            // seconds after the last one at which the net has settled
const MOST_OATS = 24;
const OAT = 7;               // px, the radius of an oat flake
const WARM_UP = 60;          // steps before the reader first sees the web

export default function setup(skin, view) {
  const caption = byId('s6cap');
  const keyIdea = byId('s6key');
  const again = byId('s6again');
  const model = createMould();
  let seconds = 0;
  let sinceOat = 0;

  const world = createOpenWorld({
    skin, view, model, look: MOULD, stepsPerSecond: 50,
    cell: (width, height) => Math.max(2, Math.sqrt((width * height) / 90000)),
    extra: (columns, rows) => Math.round(WALKERS * columns * rows),
    onStart() {
      model.scatter();
      model.step(WARM_UP);
      sinceOat = 0;
    },
  });

  function showGuidance() {
    const oats = model.foods.length;
    const settled = oats >= ENOUGH && sinceOat > JOINED;
    setText(caption, settled ? 's6c2' : oats > 0 ? 's6c1' : 's6c0');
    showKeyIdea(keyIdea, settled ? 's6k' : '');
    again.disabled = oats === 0;
  }

  world.listen(byId('s6').querySelector('.play'), (x, y) => {
    if (model.foods.length >= MOST_OATS || !skin.isClear(x, y, OAT)) return;
    model.feed(x / world.side, y / world.side);
    sinceOat = 0;
  });
  again.addEventListener('click', () => world.lay());

  /* The oat flakes: a cream oval with a crease, each turned its own way. */
  function drawOats() {
    const { marks } = skin;
    model.foods.forEach((food, i) => {
      marks.save();
      marks.translate(food.x * world.side, food.y * world.side);
      marks.rotate(2.4 * i);
      marks.fillStyle = '#F4E6C4';
      marks.strokeStyle = '#8A6A34';
      marks.lineWidth = 1.2;
      marks.beginPath();
      marks.ellipse(0, 0, OAT, 0.72 * OAT, 0, 0, TAU);
      marks.fill();
      marks.stroke();
      marks.beginPath();
      marks.moveTo(-0.6 * OAT, 0);
      marks.quadraticCurveTo(0, 0.22 * OAT, 0.6 * OAT, 0);
      marks.stroke();
      marks.restore();
    });
  }

  return {
    enter: world.enter,
    leave: world.leave,
    draw(dt) {
      if (!world.active) return;
      seconds += dt;
      sinceOat += dt;
      world.draw(dt);
      drawOats();
      if (model.foods.length === 0) {
        const [left, top, width, height] = figureBox('s6');
        skin.callOut(left + width / 2, top + height / 2, t('s6tap'), seconds);
      }
      showGuidance();
    },
    translate: showGuidance,
    done: () => model.foods.length >= ENOUGH && sinceOat > JOINED,
  };
}
