/* Stage 2 · how far a molecule gets from one collision to the next: a drop of marked molecules let go at one point
   among others much heavier (in grey), which do not move. Every one goes straight until it hits a grey one, and
   bounces (collide.js); that alone makes the crowd of them follow the diffusion equation. The grey ones are a tile
   that repeats beyond the drawing, so that no wall is near. The marked ones do not hit each other: 900 at one
   point would burst. The green circle holds half of the dots; three rings, 1, 2 and 3 steps of the ruler
   away, tell when it gets there; and the drawing beside it is its radius over time. */
import { hit } from "./collide.js";
import { CHANGE, css, INK, SPREAD } from "./colour.js";
import { numberText, tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { atMost, arrow, FONT, prepare, text, wordSize } from "./vessel.js";

const DOTS = 900;
const RINGS = 3;
const HEAVY = 0.032;                           // the radius of a grey molecule, in steps of the ruler, as all these
const LIGHT = 0.018;                           // that of a marked one
const APART = 2 * (HEAVY + LIGHT) + 0.01;      // between two grey ones, at least: a marked one fits, and is never caught
const PER_SQUARE = 42;                         // grey ones in a square of side 1: from one hit to the next, about 0.16
const PACE = 6;                                // the speed of the marked ones, per second
const CELL = APART + 0.01;                     // the grey ones are looked up in squares of about this side
const SPAN = 9.6;                              // seconds that the drawing over time holds
const TRAIL = 500;

export class Cloud {
  /* onChange(state): "idle", "run" or "rest" (the circle has reached the last ring). */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.tile = [7, 7];
    this.loop = createLoop((seconds) => this.move(seconds));
    this.clear();
    canvas.addEventListener("pointerdown", () => this.release());
    canvas.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      this.release();
    });
  }

  clear() {
    this.dots = Array.from({ length: DOTS }, () => {
      const way = Math.random() * 2 * Math.PI;
      return { x: 0, y: 0, vx: PACE * Math.cos(way), vy: PACE * Math.sin(way) };
    });
    this.fill();
    this.trail = [[0, 0]];
    this.past = [[0, 0]];          // [time, radius of the circle]
    this.reached = [];             // when it got to each ring
    this.time = 0;
    this.state = "idle";
  }

  /* The grey molecules, over a tile as large as the drawing (this.tile, in steps of the ruler); none is where the
     marked ones are let go, the corner of the tile. */
  fill() {
    const [wide, high] = this.tile;
    this.columns = Math.floor(wide / CELL);
    this.rows = Math.floor(high / CELL);
    this.cells = Array.from({ length: this.columns * this.rows }, () => []);
    this.others = [];
    const count = Math.round(wide * high * PER_SQUARE);
    for (let tries = 0; this.others.length < count && tries < 40 * count; tries += 1) {
      const [x, y] = [Math.random() * wide, Math.random() * high];
      const corner = Math.hypot(Math.min(x, wide - x), Math.min(y, high - y));
      if (corner < APART || this.near(x, y, APART)) continue;
      const one = { x, y };
      this.others.push(one);
      this.cells[this.cellOf(x, y)].push(one);
    }
  }

  /* The square of the tile where (x, y), a place in the tile, is. */
  cellOf(x, y) {
    const [wide, high] = this.tile;
    return Math.min(this.columns - 1, Math.floor((x / wide) * this.columns))
      + this.columns * Math.min(this.rows - 1, Math.floor((y / high) * this.rows));
  }

  /* The way [dx, dy] from (x, y) to a grey one nearer than `reach`, or null. */
  near(x, y, reach) {
    const [wide, high] = this.tile;
    const { columns, rows } = this;
    x -= wide * Math.floor(x / wide);
    y -= high * Math.floor(y / high);
    const [i, j] = [Math.floor((x / wide) * columns), Math.floor((y / high) * rows)];
    for (let row = j - 1; row <= j + 1; row += 1) {
      for (let column = i - 1; column <= i + 1; column += 1) {
        for (const other of this.cells[((column + columns) % columns) + columns * ((row + rows) % rows)]) {
          let dx = other.x - x;
          let dy = other.y - y;
          if (dx > wide / 2) dx -= wide; else if (dx < -wide / 2) dx += wide;
          if (dy > high / 2) dy -= high; else if (dy < -high / 2) dy += high;
          if (dx * dx + dy * dy < reach * reach) return [dx, dy];
        }
      }
    }
    return null;
  }

  /* The marked ones go on for dt seconds. */
  step(dt) {
    for (const dot of this.dots) {
      dot.x += dot.vx * dt;
      dot.y += dot.vy * dt;
      const met = this.near(dot.x, dot.y, HEAVY + LIGHT);
      if (!met) continue;
      const back = 2 * hit(...met, dot.vx, dot.vy);        // twice: what it hits is so heavy that it sends all of it back
      dot.vx -= back * met[0];
      dot.vy -= back * met[1];
    }
  }

  release() {
    this.clear();
    this.state = "run";
    this.onChange(this.state);
    this.loop.start();
  }

  move(seconds) {
    if (this.state !== "run") return false;
    this.time += seconds;
    const pieces = Math.max(1, Math.ceil((PACE * seconds) / (LIGHT + HEAVY / 2)));      // short: none jumps over another
    for (let k = 0; k < pieces; k += 1) this.step(seconds / pieces);
    this.trail.push([this.dots[0].x, this.dots[0].y]);
    if (this.trail.length > TRAIL) this.trail.shift();
    const far = this.dots.map((dot) => Math.hypot(dot.x, dot.y)).sort((a, b) => a - b);
    const radius = far[DOTS / 2];
    this.past.push([this.time, radius]);
    if (radius >= this.reached.length + 1) this.reached.push(this.time);
    if (this.reached.length === RINGS) this.state = "rest";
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
    const beside = w > 1.35 * h;                       // the drawing over time goes beside the dots, or under
    const field = beside
      ? { x: 0, y: 0, w: Math.min(w * 0.56, h * 1.25), h }
      : { x: 0, y: 0, w, h: h * (h < 280 ? 0.55 : 0.62) };      // on a low canvas, some height for the drawing under them
    if (beside) field.x = Math.max(0, (w - field.w - Math.min(w * 0.42, atMost(420))) / 2);
    this.drawDots(ctx, field);
    this.drawRadius(ctx, beside
      ? { x: field.x + field.w + 40, y: Math.max(40, h * 0.2), w: Math.min(w * 0.42, atMost(420)) - 56, h: h - 2 * Math.max(40, h * 0.2) }
      : { x: 34, y: field.h + 30, w: w - 50, h: h - field.h - 58 });
  }

  drawDots(ctx, { x, y, w, h }) {
    const unit = (Math.min(w, h) / 2 - 16) / RINGS;
    const cx = x + w / 2;
    const cy = y + h / 2;
    if (this.state === "idle" && (Math.abs(w / unit - this.tile[0]) > 0.01 || Math.abs(h / unit - this.tile[1]) > 0.01)) {
      this.tile = [w / unit, h / unit];
      this.fill();
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    // the grey ones; a drawing that has grown since they were let go shows the tile again beside itself
    const size = HEAVY * unit;
    const [wide, high] = this.tile;
    const spot = (px, py, r) => { ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, Math.PI * 2); };
    ctx.fillStyle = css(INK, 0.24);
    ctx.beginPath();
    for (const one of this.others) {
      for (let px = cx + (one.x - wide * Math.ceil(w / unit / wide / 2 + 0.5)) * unit; px < x + w + size; px += wide * unit) {
        if (px < x - size) continue;
        for (let py = cy + (one.y - high * Math.ceil(h / unit / high / 2 + 0.5)) * unit; py < y + h + size; py += high * unit) {
          if (py > y - size) spot(px, py, size);
        }
      }
    }
    ctx.fill();
    for (let k = 1; k <= RINGS; k += 1) {
      const there = this.reached.length >= k;
      ctx.strokeStyle = css(INK, there ? 0.75 : 0.3);
      ctx.lineWidth = there ? 1.6 : 1;
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, k * unit, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = css(CHANGE, 0.75);
    if (this.state !== "idle") {
      ctx.beginPath();
      for (const dot of this.dots) spot(cx + dot.x * unit, cy + dot.y * unit, Math.max(1.2, LIGHT * unit));
      ctx.fill();
    }
    ctx.strokeStyle = css(INK, 0.55);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (const [dx, dy] of this.trail) ctx.lineTo(cx + dx * unit, cy + dy * unit);
    ctx.stroke();
    ctx.fillStyle = css(INK);
    ctx.beginPath();
    ctx.arc(cx + this.dots[0].x * unit, cy + this.dots[0].y * unit, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (this.state === "idle") {
      ctx.fillStyle = css([254, 172, 158], 0.3);
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = css(SPREAD);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, this.past[this.past.length - 1][1] * unit, 0, Math.PI * 2);
      ctx.stroke();
    }
    // the number of each ring, over its top
    for (let k = 1; k <= RINGS; k += 1) {
      ctx.fillStyle = "rgb(0,33,71)";
      ctx.beginPath();
      ctx.arc(cx, cy - k * unit, 11, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, String(k), cx, cy - k * unit + 1, { size: 18 });
    }
    ctx.restore();
  }

  drawRadius(ctx, { x, y, w, h }) {
    const span = Math.max(SPAN, this.time);
    const at = (t) => x + (t / span) * w;
    const up = (r) => y + h * (1 - r / (RINGS + 0.25));
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
    ctx.font = `${wordSize(16)}px ${FONT}`;
    const start = Math.min(x - 8, x + w + 14 - ctx.measureText(tr("cloudRadius")).width);      // never out of the canvas
    text(ctx, tr("cloudRadius"), start, y - 16, { size: 16, colour: SPREAD, align: "left" });
    text(ctx, tr("growthTimeAxis"), x + w, y + h + 15, { size: 16, alpha: 0.75, align: "right" });
    for (let k = 1; k <= RINGS; k += 1) {
      const when = this.reached[k - 1];
      ctx.strokeStyle = css(INK, 0.3);
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.moveTo(x, up(k));
      ctx.lineTo(x + w, up(k));
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, String(k), x - 9, up(k), { size: 16, alpha: 0.85, align: "right" });
      if (when === undefined) continue;
      // how long it has taken, as an arrow along its own height
      const from = k > 1 ? this.reached[k - 2] : 0;
      arrow(ctx, at(from), up(k), at(when), up(k), INK, 2);
    }
    ctx.beginPath();
    for (const [t, r] of this.past) ctx.lineTo(at(t), up(r));
    ctx.strokeStyle = css(SPREAD);
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.stroke();
    this.reached.forEach((when, k) => {
      ctx.fillStyle = css(SPREAD);
      ctx.beginPath();
      ctx.arc(at(when), up(k + 1), 5, 0, Math.PI * 2);
      ctx.fill();
      // under the curve, where there is nothing else
      const late = at(when) > x + w - 60;
      text(ctx, `${numberText(when, 1)} s`, at(when) + (late ? 0 : 8), up(k + 1) + 18, { size: 17, colour: SPREAD, align: late ? "right" : "left" });
    });
  }
}
