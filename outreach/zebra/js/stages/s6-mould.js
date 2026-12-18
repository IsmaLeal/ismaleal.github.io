/* Stage 6 · a slime mould.
   Step 0: it covers the screen with a web. Each tap leaves an oat flake, and the web gathers into
   tubes that join the flakes; the tubes that nobody uses disappear.
   Step 1: the same model on a faint map, of Spain or of the Netherlands, with its main railway lines
   (worlds/country-map.js). The mould lives only on the land; each tap on the land leaves an oat flake.
   In both steps the reader leaves as many flakes as they like, and "again" starts again. */
import { byId, createSteps, figureBox, setHighlighted, setPressed, setVisible, showKeyIdea } from '../dom.js';
import { t } from '../i18n.js';
import { TAU } from '../math.js';
import { MOULD } from '../worlds/looks.js';
import { createMould } from '../worlds/mould.js';
import { createOpenWorld } from '../worlds/open-world.js';
import { createCountryMap } from '../worlds/country-map.js';
import { SPAIN } from '../worlds/spain.js';
import { NETHERLANDS } from '../worlds/netherlands.js';

const WALKERS = 0.11;        // per open cell
const ENOUGH = 4;            // oat flakes after which there is a net to look at
const JOINED = 6;            // seconds after the last one at which the net has settled
const MAP_JOINED = 12;       // the same, on the map
const OAT = 7;               // px, the radius of an oat flake
const WARM_UP = 60;          // steps before the reader first sees the web
const STILL = 0.6;           // seconds the figure keeps still before the map is laid on it
const MOVED = 16;            // px: the map is laid again only if the figure asks it to move this much,
const RESIZED = 0.05;        // or to grow or shrink by this part of its size

export default function setup(skin, view) {
  const keyIdea = byId('s6key');
  const again = byId('s6again');
  const countryButtons = [[byId('s6es'), SPAIN], [byId('s6nl'), NETHERLANDS]];
  const model = createMould();
  const map = createCountryMap(byId('map'));
  map.use(SPAIN);
  let active = false;
  let seconds = 0;
  let sinceOat = 0;
  let oats = [];             // on the map: where the reader left oats, in units of the map
  let sea = null;            // on the map: the cells of the grid that are not land (see country-map.js)
  let asked = null;          // the place of the map that the figure asks for
  let askedFor = 0;          // seconds for which the figure has asked for that same place

  const onMap = () => steps.step === 1;

  const world = createOpenWorld({
    skin, view, model, look: MOULD, stepsPerSecond: 50,
    cell: (width, height) => Math.max(2, Math.sqrt((width * height) / 90000)),
    extra(columns, rows) {
      if (!onMap()) return Math.round(WALKERS * columns * rows);
      sea = map.sea(columns, rows, world.side);
      return Math.round(WALKERS * sea.reduce((sum, value) => sum + (value === 0), 0));
    },
    closed: () => (onMap() ? sea : null),
    onStart() {
      model.scatter();
      model.step(WARM_UP);
      sinceOat = 0;
      if (onMap()) for (const oat of oats) feed(oat);
    },
  });

  /* An oat flake on the map: where it is on the screen now, for the model. */
  function feed(oat) {
    const { x, y } = map.at(oat);
    model.feed(x / world.side, y / world.side);
  }

  /* A new map, not yet placed: placeMap() lays it once the figure keeps still. */
  function startMap() {
    oats = [];
    asked = null;
    map.place = null;
    map.show(active && onMap());
    if (active) world.lay();
  }

  const steps = createSteps('s6', 1, () => {
    startMap();
    showGuidance();
  });

  const settled = () => model.foods.length >= ENOUGH && sinceOat > (onMap() ? MAP_JOINED : JOINED);

  function showGuidance() {
    let caption;
    let key = '';
    if (onMap()) {
      caption = oats.length === 0 ? 's6c3' : settled() ? 's6c6' : oats.length < ENOUGH ? 's6c4' : 's6c5';
      key = settled() ? 's6k2' : 's6k';
    } else {
      caption = settled() ? 's6c2' : model.foods.length > 0 ? 's6c1' : 's6c0';
      if (settled()) key = 's6k';
    }
    steps.say(t(caption));
    showKeyIdea(keyIdea, key);
    setHighlighted(steps.nextButton, !onMap() && settled());
    for (const [button, country] of countryButtons) {
      setVisible(button, onMap());
      setPressed(button, map.data === country);
    }
  }

  world.listen(byId('s6').querySelector('.play'), (x, y) => {
    if (!skin.isClear(x, y, OAT)) return;
    if (onMap()) {
      if (!map.placed || !sea) return;
      const cell = Math.floor(y / world.side) * model.columns + Math.floor(x / world.side);
      if (sea[cell]) return;                  // not on the land
      const { left, top, zoom } = map.place;
      oats.push({ x: (x - left) / zoom, y: (y - top) / zoom });
      feed(oats[oats.length - 1]);
    } else {
      model.feed(x / world.side, y / world.side);
    }
    sinceOat = 0;
  });

  again.addEventListener('click', () => {
    oats = [];
    world.lay();
  });

  for (const [button, country] of countryButtons) {
    button.addEventListener('click', () => {
      if (map.data === country) return;
      map.use(country);
      startMap();
      showGuidance();
    });
  }

  /* On the map, the mould is laid once the figure has kept still: while the first paragraph folds
     away, the figure grows. Laying it again starts the mould again, so a small change of the figure
     (a caption one line longer) leaves the map where it is. The oats stay where they were on the map. */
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
        map.drawNames(skin.marks);
        if (map.placed && model.foods.length === 0) {
          const { x, y } = map.at(map.cities[0]);
          skin.callOut(x, y, t('s6tap'), seconds);
        }
      } else if (model.foods.length === 0) {
        const [left, top, width, height] = figureBox('s6');
        skin.callOut(left + width / 2, top + height / 2, t('s6tap'), seconds);
      }
      drawOats();
      showGuidance();
    },
    translate: showGuidance,
    done: () => onMap() && settled(),
  };
}
