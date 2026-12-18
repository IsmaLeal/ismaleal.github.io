/* Stage 6 · a slime mould.
   Step 0: it covers the screen with a web. Each tap leaves an oat flake, and the web gathers into
   tubes that join the flakes; the tubes that nobody uses disappear.
   Step 1: the same model on a faint map of Spain with its main railway lines (worlds/spain-map.js).
   The mould lives only on the land, and a tap leaves an oat flake on the nearest city. */
import { byId, createSteps, figureBox, setHighlighted, showKeyIdea } from '../dom.js';
import { t } from '../i18n.js';
import { TAU } from '../math.js';
import { MOULD } from '../worlds/looks.js';
import { createMould } from '../worlds/mould.js';
import { createOpenWorld } from '../worlds/open-world.js';
import { createSpainMap } from '../worlds/spain-map.js';

const WALKERS = 0.11;        // per open cell
const ENOUGH = 4;            // oat flakes after which there is a net to look at
const JOINED = 6;            // seconds after the last one at which the net has settled
const MAP_JOINED = 12;       // the same, on the map
const MOST_OATS = 24;
const OAT = 7;               // px, the radius of an oat flake
const WARM_UP = 60;          // steps before the reader first sees the web
const CITY_REACH = 34;       // px: a tap this close to a city leaves the oats on it
const STILL = 0.6;           // seconds the figure keeps still before the map is laid on it
const MOVED = 16;            // px: the map is laid again only if the figure asks it to move this much,
const RESIZED = 0.05;        // or to grow or shrink by this part of its size

export default function setup(skin, view) {
  const keyIdea = byId('s6key');
  const again = byId('s6again');
  const model = createMould();
  const map = createSpainMap(byId('map'));
  let active = false;
  let seconds = 0;
  let sinceOat = 0;
  let fed = [];              // on the map: the cities with oats, in the order they got them
  let asked = null;          // the place of the map that the figure asks for
  let askedFor = 0;          // seconds for which the figure has asked for that same place

  const onMap = () => steps.step === 1;

  const world = createOpenWorld({
    skin, view, model, look: MOULD, stepsPerSecond: 50,
    cell: (width, height) => Math.max(2, Math.sqrt((width * height) / 90000)),
    extra(columns, rows) {
      if (!onMap()) return Math.round(WALKERS * columns * rows);
      const land = map.sea(columns, rows, world.side).reduce((sum, value) => sum + (value === 0), 0);
      return Math.round(WALKERS * land);
    },
    closed: (columns, rows, side) => (onMap() ? map.sea(columns, rows, side) : null),
    onStart() {
      model.scatter();
      model.step(WARM_UP);
      sinceOat = 0;
      if (onMap()) for (const city of fed) feed(city);
    },
  });

  function feed(city) {
    const { x, y } = map.at(city);
    model.feed(x / world.side, y / world.side);
  }

  const steps = createSteps('s6', 1, () => {
    fed = [];
    asked = null;
    map.place = null;
    map.show(active && onMap());
    if (active) world.lay();
    showGuidance();
  });

  const settled = () => (onMap()
    ? fed.length === map.cities.length && sinceOat > MAP_JOINED
    : model.foods.length >= ENOUGH && sinceOat > JOINED);

  function showGuidance() {
    let caption;
    let key = '';
    if (onMap()) {
      const left = map.cities.length - fed.length;
      caption = fed.length === 0 ? t('s6c3') : left > 0 ? t('s6c4')(left) : settled() ? t('s6c6') : t('s6c5');
      key = settled() ? 's6k2' : 's6k';
    } else {
      const oats = model.foods.length;
      caption = t(settled() ? 's6c2' : oats > 0 ? 's6c1' : 's6c0');
      if (settled()) key = 's6k';
    }
    steps.say(caption);
    showKeyIdea(keyIdea, key);
    again.disabled = onMap() ? fed.length === 0 : model.foods.length === 0;
    setHighlighted(steps.nextButton, !onMap() && settled());
  }

  world.listen(byId('s6').querySelector('.play'), (x, y) => {
    if (onMap()) {
      if (!map.placed) return;
      let nearest = null;
      let distance = CITY_REACH;
      for (const city of map.cities) {
        const at = map.at(city);
        const d = Math.hypot(at.x - x, at.y - y);
        if (d < distance) [nearest, distance] = [city, d];
      }
      if (!nearest || fed.includes(nearest)) return;
      fed.push(nearest);
      feed(nearest);
      sinceOat = 0;
      return;
    }
    if (model.foods.length >= MOST_OATS || !skin.isClear(x, y, OAT)) return;
    model.feed(x / world.side, y / world.side);
    sinceOat = 0;
  });
  again.addEventListener('click', () => {
    fed = [];
    world.lay();
  });

  /* On the map, the mould is laid once the figure has kept still: while the first paragraph folds
     away, the figure grows. Laying it again starts the mould again, so a small change of the figure
     (a caption one line longer) leaves the map where it is. The cities that had oats get them again. */
  function placeMap(dt) {
    const wanted = map.placeFor(figureBox('s6'));
    const same = (a, b) => a && b && Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1
      && Math.abs(a.zoom - b.zoom) < 0.002;
    const near = (a, b) => {
      if (!b) return false;
      const [p, q] = [map.middleOf(a), map.middleOf(b)];
      return Math.abs(a.zoom / b.zoom - 1) < RESIZED && Math.hypot(p.x - q.x, p.y - q.y) < MOVED;
    };
    if (same(wanted, asked)) askedFor += dt;
    else [asked, askedFor] = [wanted, 0];
    if (askedFor >= STILL && !near(wanted, map.place)) {
      map.place = wanted;
      world.lay();
    }
  }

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

  /* On the map, a small ring that beats on every city still without oats. */
  function drawWaitingCities() {
    const { marks } = skin;
    const pulse = 0.5 + 0.5 * Math.sin(seconds * 4);
    marks.save();
    marks.strokeStyle = '#FEAC9E';
    marks.lineWidth = 1.5;
    marks.globalAlpha = 0.35 + 0.45 * pulse;
    for (const city of map.cities) {
      if (fed.includes(city)) continue;
      const { x, y } = map.at(city);
      marks.beginPath();
      marks.arc(x, y, 6 + 2.5 * pulse, 0, TAU);
      marks.stroke();
    }
    marks.restore();
  }

  steps.goTo(0);
  return {
    enter() {
      active = true;
      world.enter();
      map.show(onMap());
      showGuidance();
    },
    leave() {
      active = false;
      world.leave();
      map.show(false);
    },
    draw(dt) {
      if (!active) return;
      seconds += dt;
      sinceOat += dt;
      if (onMap()) placeMap(dt);
      world.draw(dt);
      if (onMap()) {
        map.draw();
        if (map.placed) {
          drawWaitingCities();
          if (fed.length === 0) {
            const { x, y } = map.at(map.cities[0]);
            skin.callOut(x, y, t('s6tapcity'), seconds);
          }
        }
      } else if (model.foods.length === 0) {
        const [left, top, width, height] = figureBox('s6');
        skin.callOut(left + width / 2, top + height / 2, t('s6tap'), seconds);
      }
      drawOats();
      if (onMap()) map.drawNames(skin.marks);
      showGuidance();
    },
    translate: showGuidance,
    done: () => onMap() && settled(),
  };
}
