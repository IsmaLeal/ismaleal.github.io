/* Stage 4 · the glass that fills by itself, with a drain. Four scenes on one canvas, and the glass goes from each one
   to the next: the reader opens the drain; the protein blocks it; two glasses with the same protein and different
   drains; and the same small drop again and again. The numbers are those of region.js. */
import { concColour, css, GROWTH, INK, ROOM } from "./colour.js";
import { lessMotion, tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { BASE, BEST, endOf, openingOf, stepRegion } from "./region.js";
import { atMost, bindLevels, drawGlass, prepare, text } from "./vessel.js";

export const [OPEN, BLOCK, TWO, DROPS] = [0, 1, 2, 3];
const PACE = 2.2;                  // of the model's time, per second
const SLOW = 0.07;                 // when all changes more slowly than this, the time goes faster
const FASTEST = 7;                 // this many times, at most
const DT = 0.02;
const DROP = 0.1;                  // the protein of a drop
const FALL = 0.55;                 // seconds that it takes to fall
const SPAN = 22;                   // of the model's time, in the drawing over time
const LEAST = 0.002;               // with the drain in the hand the glass is never quite empty: it can fill again
const START = { [OPEN]: [[1, -BASE]], [BLOCK]: [[0.15, 1.4]], [TWO]: [[0.2, 1.4], [0.2, 0.95]], [DROPS]: [[0, 1.4]] };

/* The drain under a glass. opening, best: from 0 to 1, how open it is and how open it has been; flow: how much runs. */
export function drawDrain(ctx, glass, { opening, best, level, travel, long = 48 }) {
  const middle = glass.x + glass.w / 2;
  const wide = Math.min(glass.w * 0.62, 70);
  const [y0, y1] = [glass.y + glass.h, glass.y + glass.h + long];
  const half = (wide / 2) * opening;
  const colour = concColour(level);
  // what blocks it, or the lid that the reader opens
  for (const side of [-1, 1]) {
    const inner = middle + side * half;
    const was = middle + side * (wide / 2) * best;
    ctx.fillStyle = css(INK, 0.16);
    ctx.fillRect(Math.min(was, middle + side * (wide / 2)), y0, Math.abs(wide / 2 - (wide / 2) * best), long);
    if (Math.abs(was - inner) < 0.5) continue;
    ctx.fillStyle = css(GROWTH, 0.55);
    ctx.beginPath();
    ctx.moveTo(was, y0);
    for (let k = 0; k <= 8; k += 1) {
      const lump = 1 + 0.22 * Math.sin(k * 2.3 + side) * Math.min(1, Math.abs(was - inner) / 6);
      ctx.lineTo(was + (inner - was) * lump, y0 + (long * k) / 8);
    }
    ctx.lineTo(was, y1);
    ctx.closePath();
    ctx.fill();
  }
  if (half > 0.5) {
    ctx.fillStyle = "rgb(0,33,71)";                      // the foot of the glass is open there
    ctx.fillRect(middle - half, y0 - 2, 2 * half, 4);
    if (level > 0.003) {
      ctx.fillStyle = css(colour, 0.25 + 0.35 * Math.min(1, level * 4));
      ctx.fillRect(middle - half, y0 - 2, 2 * half, long + 2);
      if (!lessMotion()) {
        const every = 15;
        ctx.fillStyle = css(colour, Math.min(0.95, 0.35 + 3 * level));
        const size = Math.max(1.5, Math.min(4, half * 0.35));
        for (let y = y0 + (travel % every); y < y1 + 26; y += every) {
          ctx.globalAlpha = Math.max(0, Math.min(1, (y1 + 26 - y) / 26));
          for (const at of half > 8 ? [-0.5, 0.5] : [0]) {
            ctx.beginPath();
            ctx.arc(middle + at * half, y + (at > 0 ? every / 2 : 0), size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  ctx.strokeStyle = css(ROOM, 0.9);
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(middle + (side * wide) / 2, y0 + 1);
    ctx.lineTo(middle + (side * wide) / 2, y1);
    ctx.stroke();
  }
}

export class DrainGlasses {
  /* onChange(state), after every change: "idle", "held", "run"; then "clean" or "ill"; with two glasses "clean",
     "ill" (both the same) or "split"; with the drain in the hand "open" or "empty". */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.places = [{ x: 0, y: 0, w: 1, h: 1 }];
    this.view = null;              // where everything is now, on its way to where the scene wants it
    this.loop = createLoop((seconds) => this.move(seconds));
    this.use(OPEN);
    bindLevels(canvas, {
      glasses: () => this.places.slice(0, this.glasses.length),
      level: (i) => this.glasses[i].c,
      onTake: () => {
        if (this.scene === DROPS) this.letFall();
        if (this.scene === BLOCK || this.scene === TWO) this.begin("held");
      },
      onLevel: (i, level) => {
        if (this.scene !== BLOCK && this.scene !== TWO) return;
        for (const glass of this.glasses) glass.c = level;           // two glasses always get the same
        this.draw();
        this.onChange(this.state);
      },
      onDrop: () => {
        if (this.state !== "held") return;
        this.state = "run";
        this.onChange(this.state);
        this.loop.start();
      },
    });
    canvas.addEventListener("keydown", (event) => {
      if (this.scene !== DROPS || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      this.letFall();
    });
  }

  use(scene) {
    this.scene = scene;
    this.begin("idle");
    this.drops = 0;                // that have fallen
    this.falling = null;           // seconds since the drop in the air was let go
  }

  /* The glasses as the scene begins, but with the protein that they have if the hand is on them. */
  begin(state) {
    const kept = state === "held" ? this.glasses.map(({ c }) => c) : null;
    const clean = openingOf(START[this.scene][0][1]);         // of two drains, the second begins with something in it
    this.glasses = START[this.scene].map(([c, l], i) => ({ c: kept ? kept[i] : c, l, best: clean, travel: 0, end: null }));
    this.past = [];
    this.time = 0;
    this.state = state;
  }

  /* The drain in the hand of the reader: from 0 to 1. */
  open(share) {
    this.glasses[0].l = share * (BASE + BEST) - BASE;
    this.glasses[0].best = openingOf(this.glasses[0].l);
    this.state = "open";
    this.onChange(this.state);
    this.loop.start();
  }

  letFall() {
    if (this.falling !== null || this.state === "run") return;
    if (this.state === "ill") { this.use(DROPS); }
    this.falling = 0;
    this.state = "run";
    this.onChange(this.state);
    this.loop.start();
  }

  move(seconds) {
    const settled = this.follow(seconds);
    let going = false;
    if (this.falling !== null) {
      this.falling += seconds;
      going = true;
      if (this.falling >= FALL) {
        this.falling = null;
        this.drops += 1;
        this.glasses[0].c += DROP;
        this.glasses[0].end = null;
      }
    } else if (this.state === "run" || this.state === "open" || this.state === "empty") going = this.flow(seconds);
    this.draw();
    return going || !settled;
  }

  flow(seconds) {
    const hand = this.scene === OPEN;
    const changes = this.glasses.filter(({ end }) => !end).flatMap(({ c, l }) => {
      const [c1, l1] = stepRegion([c, l], 1, !hand);
      return [Math.abs(c1 - c), Math.abs(l1 - l)];
    });
    const faster = hand ? 1 : Math.max(1, Math.min(FASTEST, SLOW / Math.max(1e-9, ...changes)));
    const units = seconds * PACE * faster;
    const pieces = Math.max(1, Math.ceil(units / DT));
    for (const glass of this.glasses) {
      for (let p = 0; p < pieces && !glass.end; p += 1) {
        [glass.c, glass.l] = stepRegion([glass.c, glass.l], units / pieces, !hand);
        if (hand) glass.c = Math.max(LEAST, glass.c);
        else glass.end = endOf([glass.c, glass.l]);
      }
      if (glass.end === "clean") glass.c = 0;
      glass.travel += seconds * 130 * Math.min(1, 0.25 + 2.2 * glass.c);
    }
    if (hand) {
      const state = this.glasses[0].c < 0.02 ? "empty" : "open";
      if (state !== this.state) { this.state = state; this.onChange(state); }
      return true;
    }
    this.time += units;
    this.past.push([this.time, this.glasses[0].c, openingOf(this.glasses[0].l)]);
    if (this.glasses.some(({ end }) => !end)) return true;
    const ends = new Set(this.glasses.map(({ end }) => end));
    this.state = ends.size > 1 ? "split" : [...ends][0];
    this.onChange(this.state);
    return false;
  }

  /* Everything goes to its place in the scene. Returns whether it is there. */
  follow(seconds) {
    const goal = this.goal();
    if (!this.view || lessMotion()) { this.view = goal; return true; }
    const s = 1 - Math.exp(-seconds * 6);
    let far = 0;
    for (const key of Object.keys(goal)) {
      this.view[key] += (goal[key] - this.view[key]) * s;
      far = Math.max(far, Math.abs(goal[key] - this.view[key]));
    }
    if (far > 0.002) return false;
    this.view = goal;
    return true;
  }

  /* Where the middle of each glass is, in widths of the drawing; and how much the second one and the drawing over
     time are there. */
  goal() {
    if (this.scene === OPEN) return { first: 0.5, second: 1.2, both: 0, graph: 0 };
    if (this.scene === TWO) return { first: 0.27, second: 0.73, both: 1, graph: 0 };
    return { first: 0.16, second: 1.2, both: 0, graph: 1 };
  }

  /* The first glass, for the drawing that takes it on: plane.js, comeFrom. */
  get first() {
    const { c, l } = this.glasses[0];
    return { c, l, place: this.places[0], long: this.long };
  }

  pause() {
    this.loop.stop();
  }

  resume() {
    this.draw();
    this.loop.start();
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    if (!this.view) this.view = this.goal();
    const { view } = this;
    const across = Math.min(w - 12, atMost(720));
    const left = (w - across) / 2;
    const long = Math.min(48, h * 0.13);
    this.long = long;
    const top = 40;
    const high = Math.max(50, Math.min(h - top - long - 30, atMost(400)));
    const y = top + Math.max(0, (h - top - long - 30 - high) / 2);
    const wide = Math.min(140, across * 0.29);
    this.places = [view.first, view.second].map((x) => ({ x: left + x * across - wide / 2, y, w: wide, h: high }));
    if (view.graph > 0.01) {
      ctx.save();
      ctx.globalAlpha = view.graph;
      this.drawTimes(ctx, { x: left + across * 0.4, y, w: across * 0.6, h: high });
      ctx.restore();
    }
    const glasses = this.glasses.length > 1 ? this.glasses : [this.glasses[0]];
    glasses.forEach((glass, i) => {
      const place = this.places[i];
      ctx.save();
      if (i) ctx.globalAlpha = view.both;
      const hold = this.scene === BLOCK || this.scene === TWO ? (this.state === "idle" ? 2 : 1) : 0;
      drawGlass(ctx, place, glass.c, hold);
      drawDrain(ctx, place, { opening: openingOf(glass.l), best: glass.best, level: glass.c, travel: glass.travel, long });
      if (this.scene === TWO) {
        text(ctx, tr(i ? "drainWorse" : "drainGood"), place.x + place.w / 2, y - 26, { size: 16, colour: ROOM });
      }
      ctx.restore();
    });
    if (this.scene === DROPS && this.state !== "run") this.drawDrop(ctx, this.places[0], 0, true);
    if (this.falling !== null) this.drawDrop(ctx, this.places[0], this.falling / FALL, false);
  }

  /* The drop: waiting over the glass, or on its way to the level. */
  drawDrop(ctx, place, share, waiting) {
    const x = place.x + place.w / 2;
    const from = place.y - 22;
    const y = from + (place.y + place.h * (1 - this.glasses[0].c) - from) * share * share;
    ctx.fillStyle = css(GROWTH, waiting ? 0.25 : 0);
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(GROWTH);
    ctx.beginPath();
    ctx.moveTo(x, y - 13);
    ctx.bezierCurveTo(x + 3, y - 6, x + 8, y - 1, x + 8, y + 4);
    ctx.arc(x, y + 4, 8, 0, Math.PI);
    ctx.bezierCurveTo(x - 8, y - 1, x - 3, y - 6, x, y - 13);
    ctx.fill();
  }

  /* The protein and the drain over time. */
  drawTimes(ctx, { x, y, w, h }) {
    const span = Math.max(SPAN, this.time);
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
    text(ctx, tr("growthTimeAxis"), x + w, y + h + 16, { size: 16, alpha: 0.7, align: "right" });
    text(ctx, tr("drainProtein"), x, y - 26, { size: 16, colour: GROWTH, align: "left" });
    text(ctx, tr("drainWord"), x + w, y - 26, { size: 16, colour: ROOM, align: "right" });
    const first = this.glasses[0];
    const past = this.past.length ? this.past : [[0, first.c, openingOf(first.l)]];
    for (const [k, colour] of [[2, ROOM], [1, GROWTH]]) {
      const at = (p) => [x + (p[0] / span) * w, y + h * (1 - p[k])];
      ctx.beginPath();
      for (const p of past) ctx.lineTo(...at(p));
      ctx.strokeStyle = css(colour);
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.fillStyle = css(colour);
      ctx.beginPath();
      ctx.arc(...at(past[past.length - 1]), 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
