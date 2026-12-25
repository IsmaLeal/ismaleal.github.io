/* Stage 3 · the two rules on a surface: round dishes that get a drop. In one it only spreads, in another it
   only multiplies, in another it does both. First each rule has a dish of its own (the one that only spreads
   comes out of the 83 glasses of many.js); then a large dish has both,
   beside the other two in small, and the same drop falls in the three at the same moment:
   du/dt = D (d²u/dx² + d²u/dy²) + alpha u (1 - u), by Euler steps on a grid; nothing crosses the edge of a dish.
   With the three, how much protein there is in each one over time: the mean level of the dish, 1 when it is full. */
import { concColour, css, GROWTH, INK, SPREAD } from "./colour.js";
import { cornerOf, tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { PARAMS } from "./model.js";
import { atMost, FONT, isUpright, prepare, text, wordSize } from "./vessel.js";

const CELLS = 114;                 // across a dish
const FINE = 342;                  // across one where nothing spreads: its drop keeps a sharp edge
const WIDTH = 38;                  // of a dish, in its own units (those of wave.js)
const SEEN = 0.1;
const DROP = { level: 0.5, reach: 2.5 };
const UNITS_PER_SECOND = 1.2;      // of the model's time
const DT = 0.04;                   // the longest step of the sum
const SAFE = 0.2;                  // and the largest D x dt / dx² of one step
const SPAN = 8;                    // of the model's time, in the drawing beside the dishes
const COVERED = 0.99;              // of the radius: the dish with both rules is full
const FADED = 0.03;                // the drop that only spreads has thinned out: no place is above this
const SETTLED = 0.02;              // the drop that only multiplies is full: it grows by less than this part of itself
const LONGEST_RUN = 24;            // of the model's time: with the slowest rules, it ends here

const KINDS = {
  spread: { name: "spread", spread: true, grow: false, colour: SPREAD },
  grow: { name: "grow", spread: false, grow: true, colour: GROWTH },
  both: { name: "both", spread: true, grow: true, colour: INK },
};

/* A round dish of so many cells across: the cells inside it, and for each of them its four neighbours; a
   neighbour beyond the edge is the cell itself, so that nothing crosses. */
function makeGrid(cells) {
  const inside = [];
  const beside = new Int32Array(cells * cells * 4);
  const middle = (cells - 1) / 2;
  const within = (i, j) => Math.hypot(i - middle, j - middle) <= cells / 2 - 0.5;
  for (let j = 0; j < cells; j += 1) {
    for (let i = 0; i < cells; i += 1) {
      if (!within(i, j)) continue;
      const k = j * cells + i;
      inside.push(k);
      [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].forEach(([a, b], way) => {
        beside[4 * k + way] = within(a, b) ? b * cells + a : k;
      });
    }
  }
  return { cells, dx: WIDTH / cells, inside, beside };
}

/* One Euler step of length dt of a dish. */
function dishStep({ dx, inside, beside }, u, D, alpha, dt) {
  const next = new Float32Array(u.length);
  const rate = D / (dx * dx);
  for (const k of inside) {
    const n = 4 * k;
    const around = u[beside[n]] + u[beside[n + 1]] + u[beside[n + 2]] + u[beside[n + 3]] - 4 * u[k];
    next[k] = u[k] + dt * (rate * around + alpha * u[k] * (1 - u[k]));
  }
  return next;
}

/* How much protein there is: 1 when all of the dish is full. */
function amountOf({ inside }, u) {
  return inside.reduce((sum, k) => sum + u[k], 0) / inside.length;
}

/* How far the protein has got: 1 when all of the dish is above SEEN, the level that the page counts as reached
   (stages/shared.js). */
function reachOf({ inside }, u) {
  return Math.sqrt(inside.filter((k) => u[k] >= SEEN).length / inside.length);
}

/* Whether the drop of a dish has shown what its rules do. */
function finished({ name }, grid, u) {
  const { inside } = grid;
  if (name === "both") return reachOf(grid, u) > COVERED;
  if (name === "spread") return inside.every((k) => u[k] < FADED);
  let all = 0;
  let growing = 0;
  for (const k of inside) { all += u[k]; growing += u[k] * (1 - u[k]); }
  return growing < SETTLED * all;
}

/* Words in two lines of about the same length. */
function halves(words) {
  const spaces = [...words.matchAll(/ /g)].map(({ index }) => index);
  if (!spaces.length) return [words];
  const at = spaces.reduce((best, i) => (Math.abs(i - words.length / 2) < Math.abs(best - words.length / 2) ? i : best));
  return [words.slice(0, at), words.slice(at + 1)];
}

export class Dishes {
  /* names: the dishes (KINDS); the first one is the large one, and the one that says when the run ends.
     onChange(state): "idle", "run" or "rest" (it has ended). */
  constructor(canvas, names, onChange) {
    this.canvas = canvas;
    this.dishes = names.map((name) => KINDS[name]);
    this.spreads = this.dishes.some((dish) => dish.spread);
    this.grid = makeGrid(this.spreads ? CELLS : FINE);
    this.onChange = onChange;
    this.D = 1;
    this.alpha = PARAMS.alpha;
    this.places = this.dishes.map(() => ({ x: 0, y: 0, r: 1 }));
    this.pictures = this.dishes.map(() => {
      const picture = document.createElement("canvas");
      picture.width = this.grid.cells;
      picture.height = this.grid.cells;
      return picture;
    });
    this.loop = createLoop((seconds) => this.move(seconds));
    this.clear();
    this.bind();
  }

  clear() {
    this.dropped = false;      // the reader has let a drop fall
    this.levels = this.dishes.map(() => new Float32Array(this.grid.cells ** 2));
    this.past = this.dishes.map(() => []);
    this.time = 0;
    this.state = "idle";
  }

  bind() {
    const c = this.canvas;
    let held = null;               // { id, dish }: the finger, and the dish that it paints
    const paint = (event) => {
      const frame = c.getBoundingClientRect();
      const { x, y, r } = this.places[held.dish];
      this.drop((event.clientX - frame.left - x) / r, (event.clientY - frame.top - y) / r);
    };
    c.addEventListener("pointerdown", (event) => {
      if (held) return;
      const frame = c.getBoundingClientRect();
      const far = this.places.map(({ x, y, r }) => Math.hypot(event.clientX - frame.left - x, event.clientY - frame.top - y) - r);
      held = { id: event.pointerId, dish: far.indexOf(Math.min(...far)) };
      c.setPointerCapture(event.pointerId);
      this.clear();
      paint(event);
    });
    c.addEventListener("pointermove", (event) => { if (held && event.pointerId === held.id) paint(event); });
    const release = (event) => { if (held && event.pointerId === held.id) held = null; };
    c.addEventListener("pointerup", release);
    c.addEventListener("pointercancel", release);
    c.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      this.clear();
      this.drop(0, 0);
    });
  }

  /* The same drop in every dish, at (x, y) from their centres, in radii. */
  drop(x, y) {
    const far = Math.max(1, Math.hypot(x, y) / 0.9);         // a finger outside: the nearest place inside
    const [px, py] = [(x / far) * (WIDTH / 2), (y / far) * (WIDTH / 2)];
    const { cells, dx, inside } = this.grid;
    for (const k of inside) {
      const cx = ((k % cells) + 0.5) * dx - WIDTH / 2;
      const cy = (Math.floor(k / cells) + 0.5) * dx - WIDTH / 2;
      const s = Math.hypot(cx - px, cy - py) / DROP.reach;
      if (s >= 1) continue;
      const level = DROP.level * Math.cos((Math.PI / 2) * s) ** 2;
      for (const u of this.levels) u[k] = Math.max(u[k], level);
    }
    this.state = "run";
    this.dropped = true;
    this.note();
    this.draw();
    this.onChange(this.state);
    this.loop.start();
  }

  /* The dish starts with these levels: levelAt(x, y), with x and y from its centre, in radii. */
  pour(levelAt) {
    this.clear();
    const { cells, inside } = this.grid;
    for (const k of inside) {
      const level = levelAt((2 * ((k % cells) + 0.5)) / cells - 1, (2 * (Math.floor(k / cells) + 0.5)) / cells - 1);
      for (const u of this.levels) u[k] = level;
    }
    this.state = "run";
    this.note();
  }

  /* A place of the dish with hardly any protein, [x, y] from its centre, in radii: the centre, if it has thinned out
     there, or else the emptiest place not far from it. */
  calmest() {
    const [u] = this.levels;
    const { cells, inside } = this.grid;
    const from = (k) => [(2 * ((k % cells) + 0.5)) / cells - 1, (2 * (Math.floor(k / cells) + 0.5)) / cells - 1];
    const middle = Math.floor(cells / 2) * (cells + 1);
    if (u[middle] < FADED) return [0, 0];
    return from(inside.filter((k) => Math.hypot(...from(k)) < 0.6).reduce((best, k) => (u[k] < u[best] ? k : best), middle));
  }

  note() {
    this.levels.forEach((u, d) => this.past[d].push([this.time, amountOf(this.grid, u)]));
  }

  move(seconds) {
    if (this.state !== "run") return false;
    const units = seconds * UNITS_PER_SECOND;
    const longest = this.spreads ? Math.min(DT, (SAFE * this.grid.dx ** 2) / this.D) : DT;
    const pieces = Math.max(1, Math.ceil(units / longest));
    for (let p = 0; p < pieces; p += 1) {
      this.levels = this.levels.map((u, d) => dishStep(
        this.grid, u, this.dishes[d].spread ? this.D : 0, this.dishes[d].grow ? this.alpha : 0, units / pieces,
      ));
    }
    this.time += units;
    this.note();
    if (finished(this.dishes[0], this.grid, this.levels[0]) || this.time > LONGEST_RUN) this.state = "rest";
    this.draw();
    this.onChange(this.state);
    return this.state === "run";
  }

  pause() {
    this.loop.stop();
  }

  resume() {
    this.draw();
    if (this.state === "run") this.loop.start();
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    this.corner = cornerOf(this.canvas);
    const graph = this.dishes.length > 1 ? this.placeThree(ctx, w, h) : this.placeOne(w, h);
    this.dishes.forEach((_, d) => this.drawDish(ctx, d));
    if (graph) this.drawAmount(ctx, graph);
  }

  /* painted: whether the picture of the dish is already that of its levels. */
  drawDish(ctx, d, painted = false) {
    const dish = this.dishes[d];
    const { x, y, r } = this.places[d];
    if (!painted) this.paint(d);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = css(INK, 0.05);
    ctx.fill();
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.pictures[d], x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
    ctx.strokeStyle = css(dish.colour, 0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    if (this.state === "idle" && this.dishes.length > 1) {        // a dish on its own is touched anywhere: no mark
      ctx.fillStyle = css([254, 172, 158], 0.35);
      ctx.beginPath();
      ctx.arc(x, y, (r * DROP.reach) / (WIDTH / 2), 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.named(d)) text(ctx, tr(`dish_${dish.name}`), x, y - r - wordSize(16) * 0.9, { size: 16, colour: dish.colour });
  }

  /* Whether the name of the dish is in the drawing. On a phone held upright the two small ones have it under them, with
     the slider of their rule (index.html). */
  named(d) {
    return d === 0 || !isUpright();
  }

  placeOne(w, h) {
    const words = wordSize(16) * 1.6;
    const r = Math.max(20, Math.min(w - 8, h - words - 8, atMost(620)) / 2);
    this.places = [{ x: w / 2, y: words + (h - words) / 2, r }];
    return null;
  }

  /* On a phone held upright: the large dish with the drawing of how much each one has at its right, and under them the two
     small ones, each over the slider of its rule: first the one that only spreads. */
  placeUpright(ctx, w, h) {
    const line = wordSize(16);
    const words = line * 1.6;
    const gap = 8;
    ctx.font = `${line}px ${FONT}`;
    const narrowest = Math.max(...["dishAmount", "growthTimeAxis"].map((key) => ctx.measureText(tr(key)).width)) + 4;
    const room = h - words - gap - 4;                        // for the two diameters
    const large = Math.max(20, Math.min(w - 2 * gap - narrowest, 0.6 * room));
    const small = Math.max(20, Math.min(w / 2 - gap, room - large));
    const top = (h - words - gap - large - small) / 2 + words;
    const y = top + large + gap + small / 2;
    this.places = [
      { x: 2 + large / 2, y: top + large / 2, r: large / 2 },
      { x: (3 * w) / 4, y, r: small / 2 },
      { x: w / 4, y, r: small / 2 },
    ];
    const from = large + 2 * gap;
    return { x: from, y: top + line, w: w - from - 6, h: large - 2.6 * line, title: [tr("dishAmount")] };
  }

  /* The large dish, the two small ones in a column at its right, and the place of the drawing of how much each
     one has: under them, or at their right when its words fit there and the dishes come out larger. */
  placeThree(ctx, w, h) {
    if (isUpright()) return this.placeUpright(ctx, w, h);
    const words = wordSize(16) * 1.6;
    const gap = Math.max(10, w * 0.02);
    ctx.font = `${wordSize(16)}px ${FONT}`;
    const widest = Math.max(...this.dishes.slice(1).map(({ name }) => ctx.measureText(tr(`dish_${name}`)).width));
    // the radius of the large dish, so that the small ones (and their words) are as high as it, in this room
    const fit = (wide, high) => Math.max(20, Math.min(
      (high - words) / 2, (wide - gap + (words + gap) / 2) / 3, (wide - gap - widest) / 2,
    ));
    // on a low canvas (a phone that is short, or held sideways) the drawing under them is lower too, and at
    // their right its words take two lines
    const low = h < 260;
    const foot = Math.max(low ? 36 : 84, h * (low ? 0.17 : 0.24)) + (low ? 3.2 : 3.6) * wordSize(16);
    const under = fit(Math.min(w, atMost(860)) - 4, h - foot - 4);
    const title = low ? halves(tr("dishAmount")) : [tr("dishAmount")];
    const drawing = Math.max(0.2 * w, ...[...title, tr("growthTimeAxis")].map((words) => ctx.measureText(words).width)) + 2 * gap + 8;
    const beside = fit(w - drawing, h - 6);
    const aside = beside > under;
    const R = aside ? beside : under;
    const r = Math.max(10, (2 * R - words - gap) / 4);
    const column = Math.max(2 * r, widest);
    const wide = 2 * R + gap + column;
    const left = aside ? 2 : (w - wide) / 2;
    const top = Math.max(0, (h - (aside ? 6 : foot + 4) - words - 2 * R) / 2) + words;
    const x = left + 2 * R + gap + column / 2;
    this.places = [
      { x: left + R, y: top + R, r: R },
      { x, y: top + r, r },
      { x, y: top + 2 * R - r, r },
    ];
    const line = wordSize(16);
    if (aside) {
      const from = left + wide + 2 * gap;
      const head = line * (title.length > 1 ? 2.2 : 1);
      return { x: from, y: top + head, w: w - from - 6, h: 2 * R - 1.4 * line - head, title };
    }
    const y = top + 2 * R + 2 * line;
    return { x: left, y, w: wide, h: h - y - 1.6 * line, title: [tr("dishAmount")] };
  }

  /* The levels of a dish as a small picture, lit from the upper left as if they were a relief. */
  paint(d) {
    const u = this.levels[d];
    const { cells, inside, beside } = this.grid;
    const steep = (1.5 * cells) / CELLS;       // the same relief with finer cells
    const ctx = this.pictures[d].getContext("2d");
    const image = ctx.createImageData(cells, cells);
    for (const k of inside) {
      const n = 4 * k;
      const slope = u[beside[n + 1]] - u[beside[n]] + u[beside[n + 3]] - u[beside[n + 2]];
      const light = 1 + Math.max(-0.45, Math.min(0.45, steep * slope));
      const colour = concColour(u[k]);
      for (let v = 0; v < 3; v += 1) image.data[n + v] = Math.min(255, colour[v] * light);
      image.data[n + 3] = 255 * Math.min(1, 0.25 + 6 * u[k]);
    }
    ctx.putImageData(image, 0, 0);
  }

  drawAmount(ctx, { x, y, w, h, title }) {
    const span = Math.max(SPAN, this.time);
    const at = (t) => x + (t / span) * w;
    const up = (amount) => y + h * (1 - amount);
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
    title.forEach((words, i) => text(ctx, words, x, y - 15 - 18 * (title.length - 1 - i), { size: 16, alpha: 0.9, align: "left" }));
    text(ctx, tr("growthTimeAxis"), x + w, y + h + 14, { size: 16, alpha: 0.75, align: "right" });
    this.dishes.forEach((dish, d) => {
      const past = this.past[d];
      if (!past.length) return;
      ctx.beginPath();
      for (const [t, amount] of past) ctx.lineTo(at(t), up(amount));
      ctx.strokeStyle = css(dish.colour);
      ctx.lineWidth = dish.name === "both" ? 3.5 : 2.5;
      ctx.lineJoin = "round";
      ctx.stroke();
      const [t, amount] = past[past.length - 1];
      ctx.fillStyle = css(dish.colour);
      ctx.beginPath();
      ctx.arc(at(t), up(amount), 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}
