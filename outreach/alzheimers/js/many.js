/* Stage 2 · as many glasses as the brain has regions, 83, all of the same size, in rows, each one joined by a pipe
   to those beside, over and under it. The reader fills any of them, and what was in it ends up shared among all.
   The levels change by fisherStep() of model.js with the growth switched off, as in vessels.js; the network is made
   up. The glasses are small: the one that the hand holds is drawn larger, over the rest, and shrinks back when it is
   let go; and a glass is tinted with the colour of its level, so that what little it has is seen too. */
import { concColour, css, INK } from "./colour.js";
import { createLoop } from "./loop.js";
import { fisherStep, laplacian } from "./model.js";
import { atMost, drawGlass, prepare } from "./vessel.js";

const COUNT = 83;
const RHO = 0.4;           // how fast two neighbours even out, per second
const SHAPE = 1.6;         // the place of a glass is about this many times as high as it is wide
const THIN = 0.06;         // when even the fullest glass is below this, it has been diluted
const STILL = 0.002;       // and when the levels differ by less than this, nothing moves any more
const SHRINK = 0.5;        // seconds that the glass takes to go back to its size
const HELD_HIGH = 130;     // the least height of the glass that is held

export class Many {
  /* onChange(state): "idle", "held", "flow" or "even", after every change. */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.glasses = [];
    this.held = null;          // { i, id }: the glass in the hand, and the finger
    this.chosen = 0;           // the one that the arrow keys move
    this.loop = createLoop((seconds) => this.move(seconds));
    this.join(12);
    this.clear();
    canvas.addEventListener("pointerdown", (event) => {
      if (this.held || !this.glasses.length) return;
      const box = canvas.getBoundingClientRect();
      const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      const far = this.glasses.map((g) => Math.hypot(x - (g.x + g.w / 2), y - (g.y + g.h / 2)));
      const i = far.indexOf(Math.min(...far));
      if (far[i] > 60) return;
      canvas.setPointerCapture(event.pointerId);
      this.held = { i, id: event.pointerId };
      this.chosen = i;
      this.pull(event);
      this.loop.start();
    });
    canvas.addEventListener("pointermove", (event) => {
      if (this.held && this.held.id === event.pointerId) this.pull(event);
    });
    const drop = (event) => {
      if (!this.held || this.held.id !== event.pointerId) return;
      this.held = null;
      this.release();
    };
    canvas.addEventListener("pointerup", drop);
    canvas.addEventListener("pointercancel", drop);
    canvas.addEventListener("keydown", (event) => {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -this.columns, ArrowDown: this.columns }[event.key];
      if (!by && event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (by) {
        this.chosen = Math.max(0, Math.min(COUNT - 1, this.chosen + by));
        this.draw();
      } else {
        this.levels[this.chosen] = 1;
        this.release();
      }
    });
  }

  /* The pipes of the glasses in rows of so many. */
  join(columns) {
    this.columns = columns;
    this.pipes = [];
    for (let i = 0; i < COUNT; i += 1) {
      if ((i + 1) % columns && i + 1 < COUNT) this.pipes.push([i, i + 1]);
      if (i + columns < COUNT) this.pipes.push([i, i + columns]);
    }
    const A = Array.from({ length: COUNT }, () => new Array(COUNT).fill(0));
    for (const [i, j] of this.pipes) { A[i][j] = 1; A[j][i] = 1; }
    this.L = laplacian(A);
    this.volumes = new Array(COUNT).fill(1);
  }

  clear() {
    this.levels = new Float64Array(COUNT);
    this.held = null;
    this.large = null;         // the glass drawn larger, and how much: 1 in the hand, 0 as the rest
    this.state = "idle";
  }

  /* The level of the glass in the hand goes to where the finger is. */
  pull(event) {
    const glass = this.larger(this.held.i);
    const y = event.clientY - this.canvas.getBoundingClientRect().top;
    this.levels[this.held.i] = Math.max(0, Math.min(1, 1 - (y - glass.y) / glass.h));
    this.large = { i: this.held.i, much: 1 };
    this.state = "held";
    this.draw();
    this.onChange(this.state);
  }

  release() {
    this.state = "flow";
    this.onChange(this.state);
    this.draw();
    this.loop.start();
  }

  move(seconds) {
    if (this.state !== "flow" && this.state !== "even") return this.held !== null;
    this.levels = fisherStep(this.L, this.volumes, this.levels, { rho: RHO, alpha: 0 }, seconds);
    if (this.large) this.large.much -= seconds / SHRINK;
    if (this.large && this.large.much <= 0) this.large = null;
    const most = Math.max(...this.levels);
    const apart = most - Math.min(...this.levels);
    if (this.state === "flow" && (most < THIN || apart < STILL)) this.state = "even";
    this.draw();
    this.onChange(this.state);
    return apart >= STILL;
  }

  pause() {
    this.loop.stop();
    this.large = null;
    if (this.held) { this.held = null; this.state = "flow"; }
  }

  resume() {
    this.draw();
    if (this.state === "flow" || this.state === "even") this.loop.start();
  }

  /* Where the glasses stand on a canvas of w x h. */
  layout(w, h) {
    this.size = [w, h];
    const across = Math.min(w - 8, atMost(760));
    const down = Math.min(h - 8, atMost(620));
    if (this.state === "idle") {                       // as many in a row as suits the shape of the canvas
      const columns = Math.max(5, Math.min(20, Math.round(Math.sqrt((COUNT * SHAPE * across) / down))));
      if (columns !== this.columns) this.join(columns);
    }
    const rows = Math.ceil(COUNT / this.columns);
    const wide = across / this.columns;
    const high = Math.min(down / rows, wide * 2.2);
    const [x0, y0] = [(w - across) / 2, (h - high * rows) / 2];
    this.glasses = Array.from({ length: COUNT }, (_, i) => ({
      x: x0 + (i % this.columns) * wide + wide * 0.16,
      y: y0 + Math.floor(i / this.columns) * high + high * 0.16,
      w: wide * 0.68,
      h: high * 0.68,
    }));
  }

  /* Glass i as it is drawn in the hand: larger, around the same place, and whole on the canvas. */
  larger(i) {
    const { x, y, w, h } = this.glasses[i];
    const high = Math.min(this.size[1] - 34, Math.max(HELD_HIGH, h * 1.5));
    const wide = Math.max(w * 1.5, high * 0.42);
    return {
      x: Math.max(3, Math.min(this.size[0] - wide - 3, x + w / 2 - wide / 2)),
      y: Math.max(28, Math.min(this.size[1] - high - 6, y + h / 2 - high / 2)),
      w: wide,
      h: high,
    };
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    this.layout(w, h);
    const { glasses, levels } = this;
    const faint = this.large ? 1 - 0.55 * this.large.much : 1;      // the rest, behind the one that is held
    for (const [i, j] of this.pipes) {
      const [a, b] = [glasses[i], glasses[j]];
      const level = (levels[i] + levels[j]) / 2;
      ctx.fillStyle = css(level > STILL ? concColour(level) : INK, (level > STILL ? 0.6 : 0.2) * faint);
      const thick = Math.max(2, a.w * 0.14);
      if (j === i + 1) ctx.fillRect(a.x + a.w, a.y + a.h * 0.78, b.x - a.x - a.w, thick);
      else ctx.fillRect(a.x + a.w / 2 - thick / 2, a.y + a.h, thick, b.y - a.y - a.h);
    }
    glasses.forEach((glass, i) => {
      if (this.large && this.large.i === i) return;
      const r = glass.w / 4;
      ctx.beginPath();
      ctx.roundRect(glass.x, glass.y, glass.w, glass.h, [0, 0, r, r]);
      ctx.fillStyle = "rgb(0,33,71)";
      ctx.fill();
      ctx.fillStyle = css(concColour(levels[i]), Math.min(0.4, 0.8 * Math.sqrt(levels[i])) * faint);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = css(concColour(levels[i]), 0.95 * faint);
      const high = levels[i] * glass.h;
      ctx.fillRect(glass.x, glass.y + glass.h - high, glass.w, high);
      ctx.restore();
      ctx.strokeStyle = css(INK, 0.55 * faint);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(glass.x, glass.y);
      ctx.lineTo(glass.x, glass.y + glass.h - r);
      ctx.quadraticCurveTo(glass.x, glass.y + glass.h, glass.x + r, glass.y + glass.h);
      ctx.lineTo(glass.x + glass.w - r, glass.y + glass.h);
      ctx.quadraticCurveTo(glass.x + glass.w, glass.y + glass.h, glass.x + glass.w, glass.y + glass.h - r);
      ctx.lineTo(glass.x + glass.w, glass.y);
      ctx.stroke();
    });
    if (document.activeElement === this.canvas && this.canvas.matches(":focus-visible") && !this.held) {
      const glass = glasses[this.chosen];
      ctx.strokeStyle = css(INK);
      ctx.lineWidth = 2.5;
      ctx.strokeRect(glass.x - 4, glass.y - 4, glass.w + 8, glass.h + 8);
    }
    if (!this.large) return;
    const { i, much } = this.large;
    const [small, big] = [glasses[i], this.larger(i)];
    const between = (side) => small[side] + (big[side] - small[side]) * much;
    const glass = { x: between("x"), y: between("y"), w: between("w"), h: between("h") };
    ctx.fillStyle = "rgb(0,33,71)";
    ctx.beginPath();
    ctx.roundRect(glass.x - 2, glass.y - 14, glass.w + 4, glass.h + 18, 14);
    ctx.fill();
    drawGlass(ctx, glass, levels[i], this.held ? 1 : 0);
  }
}
