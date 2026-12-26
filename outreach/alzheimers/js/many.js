/* Stage 2 · as many glasses as the brain has regions, 83, all of the same size, in rows, each one joined by a pipe
   to those beside, over and under it. The reader fills any of them, and what was in it ends up shared among all.
   The levels change by fisherStep() of model.js with the growth switched off, as in vessels.js; the network is made
   up. The glasses are small: the one that the hand holds is drawn larger, over the rest, and shrinks back when it is
   let go; and a glass is tinted, more the higher its level, so that what little it has is seen too.
   When what the reader poured into a glass has thinned out, or as soon as a second one is let go, the glasses turn
   into a dish seen from above (fromabove.js), where a drop only spreads (dishes.js) and the reader can pour more. */
import { css, GROWTH, INK } from "./colour.js";
import { Dishes } from "./dishes.js";
import { cornerOf, lessMotion } from "./dom.js";
import { drawFromAbove, levelsOfDish, WHOLE } from "./fromabove.js";
import { drawLiquid } from "./liquid.js";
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
const PALE = 0.2;          // when even the fullest glass is below this, one alone has shown how it thins out
const POURED = 0.05;       // a glass let go under this level has got nothing

export class Many {
  /* onChange(state): "idle", "held", "flow", "even", "turn" (the glasses are turning into the dish) or "dish", after
     every change. dish: the canvas of the dish, over the other. */
  constructor(canvas, dish, onChange) {
    this.canvas = canvas;
    this.dish = new Dishes(dish, ["spread"], () => {
      if (!this.dish.dropped || this.touched) return;
      this.touched = true;
      this.onChange(this.state);
    });
    this.onChange = onChange;
    this.glasses = [];
    this.held = null;          // { i, id }: the glass in the hand, and the finger
    this.chosen = 0;           // the one that the arrow keys move
    this.loop = createLoop((seconds) => this.move(seconds));
    this.join(12);
    this.clear();
    canvas.addEventListener("pointerdown", (event) => {
      if (this.held || this.turned || !this.glasses.length) return;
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
      const { i } = this.held;
      this.held = null;
      this.release(i);
    };
    canvas.addEventListener("pointerup", drop);
    canvas.addEventListener("pointercancel", drop);
    canvas.addEventListener("keydown", (event) => {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -this.columns, ArrowDown: this.columns }[event.key];
      if (this.turned || (!by && event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      if (by) {
        this.chosen = Math.max(0, Math.min(COUNT - 1, this.chosen + by));
        this.draw();
      } else {
        this.levels[this.chosen] = 1;
        this.release(this.chosen);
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

  /* The glasses are not there to be filled any more. */
  get turned() {
    return this.state === "turn" || this.state === "dish";
  }

  clear() {
    this.poured = 0;           // how many times the reader has let go of a glass with something in it
    this.time = 0;             // seconds since the glasses began to turn into the dish
    this.touched = false;      // the reader has let a drop fall in the dish
    this.dish.pause();
    this.show(false);
    this.levels = new Float64Array(COUNT);
    this.held = null;
    this.large = null;         // the glass drawn larger, and how much: 1 in the hand, 0 as the rest
    this.state = "idle";
  }

  /* The canvas of the dish, or that of the glasses. */
  show(dish) {
    const focused = document.activeElement === this.canvas;
    this.canvas.hidden = dish;
    this.dish.canvas.hidden = !dish;
    if (dish && focused) this.dish.canvas.focus({ preventScroll: true });
  }

  turn() {
    this.dish.pour(levelsOfDish(this.levels, this.rows));
    this.dish.paint(0);
    this.stood = this.corner;
    this.state = "turn";
    this.time = lessMotion() ? WHOLE : 0;
  }

  /* What the reader leaves on going to the next step, which goes on from it (comecloser.js): the dish, or the glasses,
     which then turn into it there. corner: where the canvas was; place: the dish on it; turned: the seconds of the turn
     that have gone by. Null if nothing has been drawn. */
  leave() {
    const { dish } = this;
    if (!this.corner) return null;
    if (!this.turned) this.turn();
    const there = this.state === "dish";
    if (!there) dish.placeOne(...this.size);
    return {
      corner: there ? dish.corner : this.corner,
      stood: this.stood,
      place: { ...dish.places[0] },
      turned: there ? WHOLE : this.time,
      move: (seconds) => { dish.move(seconds); dish.paint(0); },
      calmest: () => dish.calmest(),
      draw: (ctx, place) => { dish.places = [place]; dish.drawDish(ctx, 0, true); },
      drawTurn: (ctx, time, place, x, y) => { dish.places = [place]; this.drawTurn(ctx, time, place, x, y); },
    };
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

  release(i) {
    if (this.levels[i] > POURED) this.poured += 1;
    this.state = "flow";
    this.onChange(this.state);
    this.draw();
    this.loop.start();
  }

  move(seconds) {
    if (this.state === "turn") {
      this.time += seconds;
      if (this.time < WHOLE) { this.draw(); return true; }
      this.state = "dish";
      this.show(true);
      this.dish.resume();
      this.onChange(this.state);
      return false;
    }
    if (this.state !== "flow" && this.state !== "even") return this.held !== null;
    this.levels = fisherStep(this.L, this.volumes, this.levels, { rho: RHO, alpha: 0 }, seconds);
    if (this.large) this.large.much -= seconds / SHRINK;
    if (this.large && this.large.much <= 0) this.large = null;
    const most = Math.max(...this.levels);
    const apart = most - Math.min(...this.levels);
    if (this.state === "flow" && (most < THIN || apart < STILL)) this.state = "even";
    if (!this.large && (this.poured > 1 || (this.poured === 1 && most < PALE))) this.turn();
    this.draw();
    this.onChange(this.state);
    return this.state === "turn" || apart >= STILL;
  }

  pause() {
    this.loop.stop();
    this.dish.pause();
    this.large = null;
    if (this.held) { this.held = null; this.state = "flow"; }
  }

  /* What is not in this object, after it has been put back as it was (../../undo.js). */
  restored() {
    this.show(this.state === "dish");
  }

  resume() {
    this.draw();
    if (this.state === "dish") this.dish.resume();
    else if (this.state !== "idle") this.loop.start();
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
    this.rows = { x0, y0, wide, high, columns: this.columns, r: wide * 0.34, h: high * 0.68 };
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
    if (this.state === "dish") { this.dish.draw(); return; }
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    this.corner = cornerOf(this.canvas);
    if (this.state !== "turn") this.layout(w, h);
    const { glasses, levels } = this;
    if (this.state === "turn") {
      this.dish.placeOne(w, h);
      // the glasses begin where the reader saw them last
      this.drawTurn(ctx, this.time, this.dish.places[0], this.stood[0] - this.corner[0], this.stood[1] - this.corner[1]);
      return;
    }
    const faint = this.large ? 1 - 0.55 * this.large.much : 1;      // the rest, behind the one that is held
    this.drawPipes(ctx, faint);
    glasses.forEach((glass, i) => {
      if (this.large && this.large.i === i) return;
      const r = glass.w / 4;
      ctx.beginPath();
      ctx.roundRect(glass.x, glass.y, glass.w, glass.h, [0, 0, r, r]);
      ctx.fillStyle = "rgb(0,33,71)";
      ctx.fill();
      ctx.fillStyle = css(GROWTH, Math.min(0.4, 0.8 * Math.sqrt(levels[i])) * faint);
      ctx.fill();
      if (levels[i] * glass.h > 1) {                   // with less, only its tint is seen
        ctx.save();
        ctx.clip();
        ctx.globalAlpha = faint;
        drawLiquid(ctx, glass, levels[i]);
        ctx.restore();
      }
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

  /* One moment of the turn into the dish, with the glasses (x, y) away from where they stood. */
  drawTurn(ctx, time, place, x, y) {
    const rows = { ...this.rows, x0: this.rows.x0 + x, y0: this.rows.y0 + y };
    drawFromAbove(ctx, time, this.levels, rows, place, () => {
      ctx.translate(x, y);
      this.drawPipes(ctx, 1);
    }, () => this.dish.drawDish(ctx, 0, true));
  }

  drawPipes(ctx, faint) {
    const { glasses, levels } = this;
    for (const [i, j] of this.pipes) {
      const [a, b] = [glasses[i], glasses[j]];
      const level = (levels[i] + levels[j]) / 2;
      ctx.fillStyle = css(level > STILL ? GROWTH : INK, (level > STILL ? 0.6 : 0.2) * faint);
      const thick = Math.max(2, a.w * 0.14);
      if (j === i + 1) ctx.fillRect(a.x + a.w, a.y + a.h * 0.78, b.x - a.x - a.w, thick);
      else ctx.fillRect(a.x + a.w / 2 - thick / 2, a.y + a.h, thick, b.y - a.y - a.h);
    }
  }
}
