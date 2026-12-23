/* Stage 3 · the two rules on a surface: three round dishes that get the same drop at the same moment. In the
   first one it only spreads, in the second it only multiplies, in the third it does both:
   du/dt = D (d²u/dx² + d²u/dy²) + alpha u (1 - u), by Euler steps on a grid; nothing crosses the edge of a dish.
   Under them, how far the protein has got in each one: the radius of a circle as large as the part of the
   dish that is above SEEN, the level that the page counts as reached (stages/shared.js). */
import { concColour, css, GROWTH, INK, SPREAD } from "./colour.js";
import { tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { PARAMS } from "./model.js";
import { atMost, prepare, text } from "./vessel.js";

const CELLS = 114;                 // across a dish
const WIDTH = 38;                  // of a dish, in its own units (those of wave.js)
const DX = WIDTH / CELLS;
const SEEN = 0.1;
const DROP = { level: 0.5, reach: 2.5 };
const UNITS_PER_SECOND = 1.2;      // of the model's time
const DT = 0.04;                   // the longest step of the sum
const SAFE = 0.2;                  // and the largest D x dt / dx² of one step
const SPAN = 8;                    // of the model's time, in the drawing under the dishes
const COVERED = 0.99;              // of the radius: the third dish is full
const LONGEST_RUN = 24;            // of the model's time: with the slowest rules, it ends here

const DISHES = [
  { name: "spread", spread: true, grow: false, colour: SPREAD },
  { name: "grow", spread: false, grow: true, colour: GROWTH },
  { name: "both", spread: true, grow: true, colour: INK },
];

/* The cells inside the round dish, and for each of them its four neighbours; a neighbour beyond the edge is
   the cell itself, so that nothing crosses. */
const inside = [];
const beside = new Int32Array(CELLS * CELLS * 4);
{
  const middle = (CELLS - 1) / 2;
  const within = (i, j) => Math.hypot(i - middle, j - middle) <= CELLS / 2 - 0.5;
  for (let j = 0; j < CELLS; j += 1) {
    for (let i = 0; i < CELLS; i += 1) {
      if (!within(i, j)) continue;
      const k = j * CELLS + i;
      inside.push(k);
      [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].forEach(([a, b], way) => {
        beside[4 * k + way] = within(a, b) ? b * CELLS + a : k;
      });
    }
  }
}

/* One Euler step of length dt of a dish. */
export function dishStep(u, D, alpha, dt) {
  const next = new Float32Array(u.length);
  const rate = D / (DX * DX);
  for (const k of inside) {
    const n = 4 * k;
    const around = u[beside[n]] + u[beside[n + 1]] + u[beside[n + 2]] + u[beside[n + 3]] - 4 * u[k];
    next[k] = u[k] + dt * (rate * around + alpha * u[k] * (1 - u[k]));
  }
  return next;
}

/* How far the protein has got: 1 when all of the dish is above SEEN. */
export function reachOf(u) {
  return Math.sqrt(inside.filter((k) => u[k] >= SEEN).length / inside.length);
}

export class Dishes {
  /* onChange(state): "idle", "run" or "rest" (the third dish is full). */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.D = 1;
    this.alpha = PARAMS.alpha;
    this.places = DISHES.map(() => ({ x: 0, y: 0, r: 1 }));
    this.pictures = DISHES.map(() => {
      const picture = document.createElement("canvas");
      picture.width = CELLS;
      picture.height = CELLS;
      return picture;
    });
    this.loop = createLoop((seconds) => this.move(seconds));
    this.clear();
    this.bind();
  }

  clear() {
    this.levels = DISHES.map(() => new Float32Array(CELLS * CELLS));
    this.past = DISHES.map(() => []);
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
      const x = event.clientX - c.getBoundingClientRect().left;
      const far = this.places.map((place) => Math.abs(place.x - x));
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

  /* The same drop in the three dishes, at (x, y) from their centres, in radii. */
  drop(x, y) {
    const far = Math.max(1, Math.hypot(x, y) / 0.9);         // a finger outside: the nearest place inside
    const [px, py] = [(x / far) * (WIDTH / 2), (y / far) * (WIDTH / 2)];
    for (const k of inside) {
      const cx = ((k % CELLS) + 0.5) * DX - WIDTH / 2;
      const cy = (Math.floor(k / CELLS) + 0.5) * DX - WIDTH / 2;
      const s = Math.hypot(cx - px, cy - py) / DROP.reach;
      if (s >= 1) continue;
      const level = DROP.level * Math.cos((Math.PI / 2) * s) ** 2;
      for (const u of this.levels) u[k] = Math.max(u[k], level);
    }
    this.state = "run";
    this.note();
    this.draw();
    this.onChange(this.state);
    this.loop.start();
  }

  note() {
    this.levels.forEach((u, d) => this.past[d].push([this.time, reachOf(u)]));
  }

  move(seconds) {
    if (this.state !== "run") return false;
    const units = seconds * UNITS_PER_SECOND;
    const pieces = Math.max(1, Math.ceil(units / Math.min(DT, (SAFE * DX * DX) / this.D)));
    for (let p = 0; p < pieces; p += 1) {
      this.levels = this.levels.map((u, d) => dishStep(
        u, DISHES[d].spread ? this.D : 0, DISHES[d].grow ? this.alpha : 0, units / pieces,
      ));
    }
    this.time += units;
    this.note();
    const both = this.past[2];
    if (both[both.length - 1][1] > COVERED || this.time > LONGEST_RUN) this.state = "rest";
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
    const gap = Math.max(8, w * 0.03);
    const across = Math.min(w, atMost(860));
    const words = 26;
    const foot = Math.max(84, h * 0.28);
    const r = Math.max(20, Math.min((across - 2 * gap) / 6, (h - words - foot - 40) / 2));
    const left = w / 2 - 2 * r - gap;
    const y = words + r + Math.max(0, (h - words - foot - 40 - 2 * r) / 2);
    this.places = DISHES.map((dish, d) => ({ x: left + d * (2 * r + gap), y, r }));
    DISHES.forEach((dish, d) => {
      const { x } = this.places[d];
      this.paint(d);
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
      if (this.state === "idle") {
        ctx.fillStyle = css([254, 172, 158], 0.35);
        ctx.beginPath();
        ctx.arc(x, y, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      text(ctx, tr(`dish_${dish.name}`), x, y - r - 15, { size: Math.max(16, Math.min(19, r / 3.1)), colour: dish.colour });
    });
    const x = Math.max(8, left - r);
    this.drawReach(ctx, { x, y: y + r + 36, w: w - 2 * x, h: h - (y + r + 36) - 24 });
  }

  /* The levels of a dish as a small picture, lit from the upper left as if they were a relief. */
  paint(d) {
    const u = this.levels[d];
    const ctx = this.pictures[d].getContext("2d");
    const image = ctx.createImageData(CELLS, CELLS);
    for (const k of inside) {
      const n = 4 * k;
      const slope = u[beside[n + 1]] - u[beside[n]] + u[beside[n + 3]] - u[beside[n + 2]];
      const light = 1 + Math.max(-0.45, Math.min(0.45, 1.5 * slope));
      const colour = concColour(u[k]);
      for (let v = 0; v < 3; v += 1) image.data[n + v] = Math.min(255, colour[v] * light);
      image.data[n + 3] = 255 * Math.min(1, 0.25 + 6 * u[k]);
    }
    ctx.putImageData(image, 0, 0);
  }

  drawReach(ctx, { x, y, w, h }) {
    const span = Math.max(SPAN, this.time);
    const at = (t) => x + (t / span) * w;
    const up = (reach) => y + h * (1 - reach);
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
    text(ctx, tr("dishReach"), x, y - 15, { size: 16, alpha: 0.9, align: "left" });
    text(ctx, tr("growthTimeAxis"), x + w, y + h + 14, { size: 16, alpha: 0.75, align: "right" });
    DISHES.forEach((dish, d) => {
      const past = this.past[d];
      if (!past.length) return;
      ctx.beginPath();
      for (const [t, reach] of past) ctx.lineTo(at(t), up(reach));
      ctx.strokeStyle = css(dish.colour);
      ctx.lineWidth = dish.name === "both" ? 3.5 : 2.5;
      ctx.lineJoin = "round";
      ctx.stroke();
      const [t, reach] = past[past.length - 1];
      ctx.fillStyle = css(dish.colour);
      ctx.beginPath();
      ctx.arc(at(t), up(reach), 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}
