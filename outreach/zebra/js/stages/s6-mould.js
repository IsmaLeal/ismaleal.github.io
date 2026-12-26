/* Stage 6 · a slime mould.
   Step 0: it covers the screen with a web. Each tap leaves an oat flake, and the web gathers into
   tubes that join the flakes; the tubes that nobody uses disappear.
   A button leaves a flake on each city around Tokyo, as in the experiment of 2010 (worlds/cities.js).
   Step 1: the same model on a faint map, of Spain or of the Netherlands, with its main railway lines
   (worlds/country-map.js). The mould lives only on the land; each tap on the land leaves an oat flake.
   In both steps the reader leaves as many flakes as they like, and "again" starts again.
   Steps 2 to 4: the same map with the relief of the country (worlds/spain-relief.js,
   netherlands-relief.js), drawn flat. Step 2 shows it, step 3 says why a road over a mountain is
   longer; in both the mould rests, and its network of step 1, if it had settled, stays as a green
   ghost. Step 4: the mould again, with the same oats, but every length measured over the ground
   (setGround in worlds/mould.js), with the mountains TALLER times as tall as they are; a button
   lays the ghost of step 1 on it, to compare (a button and not a step: a new step could change the
   size of the figure, and that would start the mould again). Each country keeps its oats and its
   ghost of step 1.
   "back" takes back first what the reader has done in the step (../undo.js).
   Going back, a step comes with the oats it had when it was first reached: none in step 1, those of step 1 in
   steps 2 and 3. */
import { byId, createSteps, figureBox, setHighlighted, setPressed, setVisible } from '../dom.js';
import { t } from '../i18n.js';
import { TAU } from '../math.js';
import { createUndo } from '../undo.js';
import { TOKYO, placeCities } from '../worlds/cities.js';
import { MOULD } from '../worlds/looks.js';
import { createMould } from '../worlds/mould.js';
import { createOpenWorld } from '../worlds/open-world.js';
import { createCountryMap } from '../worlds/country-map.js';
import { SPAIN } from '../worlds/spain.js';
import { NETHERLANDS } from '../worlds/netherlands.js';
import { SPAIN_RELIEF } from '../worlds/spain-relief.js';
import { NETHERLANDS_RELIEF } from '../worlds/netherlands-relief.js';

const WALKERS = 0.11;        // per open cell
const ENOUGH = 4;            // oat flakes after which there is a net to look at
const JOINED = 6;            // seconds after the last one at which the net has settled
const MAP_JOINED = 12;       // the same, on the map
const OAT = 8;               // px, the radius of an oat flake, at most: smaller in a small figure
const STAY = 0.33;           // step 0: the share of the walkers left when the net has thinned out
const CITY_ROOM = 30;        // px, between the cities of Tokyo and the edge of the figure
const WARM_UP = 60;          // steps before the reader first sees the web
const STILL = 0.6;           // seconds the figure keeps still before the map is laid on it
const MOVED = 16;            // px: the map is laid again only if the figure asks it to move this much,
const RESIZED = 0.05;        // or to grow or shrink by this part of its size
const UPRIGHT = window.matchMedia('(max-width: 860px) and (orientation: portrait)');   // where the words take their room from the figure
const TALLER = 60;           // times: the mountains for the mould (the relief of the data is smoothed,
                             // its slopes gentle; texts.js says this number: s6c9, s6c9b, s6c10nl)
const RELIEFS = new Map([[SPAIN, SPAIN_RELIEF], [NETHERLANDS, NETHERLANDS_RELIEF]]);

export default function setup(skin, view) {
  const again = byId('s6again');
  const tokyoButton = byId('s6tokyo');
  const compare = byId('s6compare');
  const countryButtons = [[byId('s6es'), SPAIN], [byId('s6nl'), NETHERLANDS]];
  const model = createMould();
  const map = createCountryMap(byId('map'));
  map.use(SPAIN);
  let active = false;
  let seconds = 0;
  let sinceOat = 0;
  let oats = [];             // on the map: where the reader left oats, in units of the map
  let tokyo = false;         // step 0: the flakes are the cities around Tokyo
  let cities = [];           // of Tokyo: { x, y, name }, in pixels
  let sea = null;            // on the map: the cells of the grid that are not land (see country-map.js)
  let asked = null;          // the place of the map that the figure asks for
  let laidAcross = 0;        // the width of the window when the map was laid
  let askedFor = 0;          // seconds for which the figure has asked for that same place
  const before = new Map();  // country → { oats, ghost }: its oats and its network when step 1 was left

  const onMap = () => steps.step >= 1;
  const onRelief = () => steps.step >= 2;
  const resting = () => steps.step === 2 || steps.step === 3;   // the mould is not there
  const ghost = () => before.get(map.data)?.ghost;
  // the ghost can be laid on step 4 while the oats are the same as those of step 1
  const comparable = () => steps.step === 4 && ghost() && oats.length === before.get(map.data).oats.length;
  let comparing = false;     // the reader has asked for it
  const compared = new Set();      // the countries where the reader has seen the comparison
  let flatSeen = false;      // the reader has seen the mould of step 4 in the Netherlands

  const world = createOpenWorld({
    skin, view, model, look: MOULD, stepsPerSecond: 50,
    cell: (width, height) => Math.max(2, Math.sqrt((width * height) / 90000)),
    extra(columns, rows) {
      if (!onMap()) return Math.round(WALKERS * columns * rows);
      sea = map.sea(columns, rows, world.side);
      if (resting()) return 0;
      return Math.round(WALKERS * sea.reduce((sum, value) => sum + (value === 0), 0));
    },
    closed: () => (onMap() ? sea : null),
    onStart(resized) {
      if (resized && !onMap()) undo.clear();       // the step is as at first; on the map, the oats are laid again
      tokyo = false;
      cities = [];
      model.stay = onMap() ? 1 : STAY;
      if (onRelief() && !resting() && map.placed) model.setGround(ground());
      model.scatter();
      model.step(WARM_UP);
      sinceOat = 0;
      if (onMap() && map.placed) for (const oat of oats) feed(oat);
    },
  });

  /* An oat flake on the map: where it is on the screen now, for the model. */
  function feed(oat) {
    const { x, y } = map.at(oat);
    model.feed(x / world.side, y / world.side);
  }

  /* The height of the ground under the middle of each cell of the grid, in cells, the mountains
     TALLER times as tall: a cell is world.side pixels wide, and a pixel 1 / zoom units of the map. */
  function ground() {
    const { columns, rows } = model;
    const { left, top, zoom } = map.place;
    const side = world.side;
    const cell = (side / zoom) * map.relief.metres;      // metres of ground per cell
    const heights = new Float32Array(columns * rows);
    for (let row = 0, i = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++, i++) {
        const metres = map.heightAt(((column + 0.5) * side - left) / zoom, ((row + 0.5) * side - top) / zoom);
        heights[i] = (TALLER * metres) / cell;
      }
    }
    return heights;
  }

  /* The relief and the ghost that this step shows. */
  function showRelief() {
    map.relief = onRelief() ? RELIEFS.get(map.data) : null;
    if (!comparable()) comparing = false;
    map.ghost = steps.step === 2 || steps.step === 3 || comparing ? ghost() ?? null : null;
  }

  /* A new map, not yet placed: placeMap() lays it once the figure keeps still. */
  function startMap() {
    asked = null;
    map.place = null;
    map.show(active && onMap());
    if (active) world.lay();
  }

  const steps = createSteps('s6', 4, (step, previous) => {
    if (previous === 1 && step === 2) {
      // the network of step 1, to compare, if it has settled
      compared.delete(map.data);
      before.set(map.data, { oats: oats.slice(), ghost: settled() ? map.ghostOf(model.first, model.columns, model.rows, world.side) : null });
    }
    if (step < 1 || previous < 1) oats = [];
    comparing = false;
    startMap();
    showRelief();
    showGuidance();
  });

  const undo = createUndo('s6', {
    steps,
    take: () => ({
      sinceOat, oats: oats.slice(), tokyo, cities, sea, asked, askedFor, comparing, compared: [...compared], flatSeen,
      before: [...before], country: map.data, place: map.place, world: world.keep(),
    }),
    put(kept) {
      map.use(kept.country);
      ({ oats, comparing, flatSeen } = kept);
      compared.clear();
      for (const country of kept.compared) compared.add(country);
      before.clear();
      for (const [country, left] of kept.before) before.set(country, left);
      if (world.putBack(kept.world)) {
        ({ sinceOat, tokyo, cities, sea, asked, askedFor } = kept);
        map.place = kept.place;
      } else startMap();             // on a screen of another size the oats are laid again
      showRelief();
      showGuidance();
    },
  });

  steps.move = (part, back) => {
    if (back && part === 0) map.use(SPAIN);     // where its words say that "next" leads
    if (back && part === 1) oats = [];
    if (back && part > 1) oats = (before.get(map.data)?.oats ?? []).slice();
    steps.goTo(part);
  };

  const settled = () => model.foods.length >= ENOUGH && sinceOat > (onMap() ? MAP_JOINED : JOINED);

  /* While the mould grows and once it has settled, the words under the map have the same room, that of the longest:
     if the figure changed its size then, the map would be laid again and the mould would begin again. */
  let roomFor = '';
  function keepRoom() {
    const guide = byId('s6cap').parentElement;
    const lines = !UPRIGHT.matches ? null
      : steps.step === 1 ? [['s6c5', 's6dowait'], ['s6c6', 's6do1next']]
        : steps.step === 4 ? ['s6dowait', 's6docompare', 's6donl', 'doGoOn'].map((todo) => ['s6c9', todo]) : null;
    const now = lines ? `${steps.step} ${guide.clientWidth} ${t('s6c9')}` : '';
    if (now === roomFor) return;
    roomFor = now;
    guide.style.minHeight = '';
    if (!lines) return;
    const copy = guide.cloneNode(true);
    copy.removeAttribute('aria-live');
    Object.assign(copy.style, { position: 'absolute', visibility: 'hidden', width: `${guide.clientWidth}px` });
    const [see, todo] = copy.children;
    for (const element of [see, todo]) element.removeAttribute('id');
    guide.after(copy);
    const heights = lines.map((keys) => {
      [see.textContent, todo.textContent] = keys.map((key) => t(key));
      return copy.offsetHeight;
    });
    copy.remove();
    guide.style.minHeight = `${Math.max(...heights)}px`;
  }

  /* What the reader sees, what to do now and the key idea. */
  function showGuidance() {
    const count = oats.length;
    let line;
    if (steps.step === 0) {
      if (tokyo) line = settled() ? ['s6ctokyodone', 'doNext', 's6k'] : ['s6ctokyo', 's6dowait', 's6k'];
      else if (settled()) line = ['s6c2', 's6dotokyo', 's6krule'];
      else line = model.foods.length > 0 ? ['s6c1', model.foods.length < ENOUGH ? 's6do1' : 's6dowait'] : ['s6c0', 's6do0'];
    } else if (steps.step === 1) {
      const todo = settled() ? 's6do1next' : count === 0 ? 's6domap' : count < ENOUGH ? 's6do1' : 's6dowait';
      line = [settled() ? 's6c6' : count < ENOUGH ? 's6c3' : 's6c5', todo, 's6k2'];
    } else if (steps.step === 2) {
      line = [ghost() ? 's6c7g' : 's6c7', 'doNext', 's6k4'];
    } else if (steps.step === 3) {
      line = ['s6c8', 'doNext', 's6k3'];
    } else if (comparing) {
      line = map.data === NETHERLANDS ? ['s6c10nl', 'doGoOn', 's6k3nl'] : ['s6c10', flatSeen ? 'doGoOn' : 's6donl', 's6k3'];
    } else {
      const seen = map.data === NETHERLANDS || flatSeen ? 'doGoOn' : 's6donl';
      const todo = count === 0 ? 's6domap' : count < ENOUGH ? 's6do1' : !settled() ? 's6dowait'
        : !comparable() ? 'doGoOn' : compared.has(map.data) ? seen : 's6docompare';
      // in the Netherlands with no network of step 1 to compare, what the comparison would say
      line = ['s6c9', todo, map.data === NETHERLANDS && !ghost() ? 's6k3nl' : 's6k5'];
    }
    keepRoom();
    steps.guide(...line);
    setVisible(tokyoButton, steps.step === 0);
    setPressed(tokyoButton, tokyo);
    setHighlighted(tokyoButton, steps.step === 0 && settled() && !tokyo);
    setHighlighted(steps.nextButton, resting() || (steps.step === 1 && settled()) || (tokyo && settled()));
    setVisible(compare, Boolean(comparable()));
    setPressed(compare, comparing);
    setHighlighted(compare, comparable() && !comparing && !compared.has(map.data) && settled());
    for (const [button, country] of countryButtons) {
      setVisible(button, onMap());
      setPressed(button, map.data === country);
    }
  }

  world.listen(byId('s6').querySelector('.play'), (x, y) => {
    if (!skin.isClear(x, y, OAT)) return;
    if (resting()) return;                    // the mould is not there
    if (onMap()) {
      if (!map.placed || !sea) return;
      const cell = Math.floor(y / world.side) * model.columns + Math.floor(x / world.side);
      if (sea[cell]) return;                  // not on the land
      undo.mark();
      const { left, top, zoom } = map.place;
      oats.push({ x: (x - left) / zoom, y: (y - top) / zoom });
      feed(oats[oats.length - 1]);
    } else {
      undo.mark();
      model.feed(x / world.side, y / world.side);
    }
    sinceOat = 0;
  });

  tokyoButton.addEventListener('click', () => {
    if (!world.active) return;
    undo.mark();
    world.lay();
    const [left, top, width, height] = figureBox('s6');
    cities = placeCities(TOKYO, [left + CITY_ROOM, top + CITY_ROOM, width - 2 * CITY_ROOM, height - 2 * CITY_ROOM]);
    for (const { x, y } of cities) model.feed(x / world.side, y / world.side);
    tokyo = true;
    sinceOat = 0;
  });

  compare.addEventListener('click', () => {
    undo.mark();
    comparing = !comparing && Boolean(comparable());
    if (comparing && settled()) compared.add(map.data);
    showRelief();
    showGuidance();
  });

  again.addEventListener('click', () => {
    undo.mark();
    oats = [];
    showRelief();
    world.lay();
  });

  for (const [button, country] of countryButtons) {
    button.addEventListener('click', () => {
      if (map.data === country) return;
      undo.mark();
      map.use(country);
      // from step 2 on, a country comes back with its oats of step 1
      oats = onRelief() ? (before.get(country)?.oats ?? []).slice() : [];
      startMap();
      showRelief();
      showGuidance();
    });
  }

  /* On the map, the mould is laid once the figure has kept still: while the first paragraph folds
     away, the figure grows. Laying it again starts the mould again, so a small change of the figure
     (a caption one line longer) leaves the map where it is; and so does any change of the words once the mould has
     settled, while the map is still inside the figure. The oats stay where they were on the map. */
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
    const [, top, , height] = figureBox('s6');
    const stays = map.place && settled() && laidAcross === window.innerWidth
      && map.place.top >= top - MOVED && map.bottom <= top + height + 2;
    if (askedFor >= STILL && !stays && !near(wanted, map.place)) {
      map.place = wanted;
      laidAcross = window.innerWidth;
      world.lay();
    }
  }

  /* The names of the larger cities around Tokyo, under their flakes, as many as fit. */
  function drawTokyo() {
    const { marks } = skin;
    marks.save();
    marks.font = `${skin.width < 860 ? 16 : 18}px "Berenis ADF Pro", Georgia, serif`;
    marks.textAlign = 'center';
    marks.textBaseline = 'top';
    marks.lineJoin = 'round';
    marks.lineWidth = 5;
    marks.strokeStyle = '#002147';
    marks.fillStyle = '#F4EFE6';
    const written = [];        // the boxes of the names so far; one that would cover another is left out
    for (const { x, y, name } of cities) {
      if (!name) continue;
      const half = marks.measureText(name).width / 2 + 2;
      const box = [x - half, y, x + half, y + 28];
      if (written.some(([left, top, right, bottom]) => box[0] < right && box[2] > left && box[1] < bottom && box[3] > top)) continue;
      written.push(box);
      marks.strokeText(name, x, y + oatSize() + 2);
      marks.fillText(name, x, y + oatSize() + 2);
    }
    marks.restore();
  }

  const oatSize = () => {
    const [, , width, height] = figureBox('s6');
    return Math.min(OAT, Math.max(5, Math.min(width, height) / 42));
  };

  /* The oat flakes: a cream oval with a crease, each turned its own way. */
  function drawOats() {
    const { marks } = skin;
    const size = oatSize();
    model.foods.forEach((food, i) => {
      marks.save();
      marks.translate(food.x * world.side, food.y * world.side);
      marks.rotate(2.4 * i);
      marks.fillStyle = '#F4E6C4';
      marks.strokeStyle = '#8A6A34';
      marks.lineWidth = 1.2;
      marks.beginPath();
      marks.ellipse(0, 0, size, 0.72 * size, 0, 0, TAU);
      marks.fill();
      marks.stroke();
      marks.beginPath();
      marks.moveTo(-0.6 * size, 0);
      marks.quadraticCurveTo(0, 0.22 * size, 0.6 * size, 0);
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
      if (skin.held) dt = 0;               // what has just been put back waits for the words
      sinceOat += dt;
      if (onMap()) placeMap(dt);
      world.draw(dt);
      if (onMap()) {
        map.draw();
        map.drawNames(skin.marks);
        if (map.placed && model.foods.length === 0 && !resting()) {
          const { x, y } = map.at(map.cities[0]);
          skin.callOut(x, y, t('s6tap'), seconds);
        }
      } else if (model.foods.length === 0) {
        const [left, top, width, height] = figureBox('s6');
        skin.callOut(left + width / 2, top + height / 2, t('s6tap'), seconds);
      }
      drawOats();
      drawTokyo();
      showRelief();
      if (steps.step === 4 && map.data === NETHERLANDS && settled()) flatSeen = true;
      showGuidance();
    },
    translate: showGuidance,
    done: () => steps.step === 4 && (comparing || (oats.length > 0 && settled() && !comparable())),
  };
}
