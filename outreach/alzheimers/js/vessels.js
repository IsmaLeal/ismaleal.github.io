/* Regions as glasses joined by pipes: the spreading term of the model, on a toy network. The levels change
   by fisherStep() of model.js with the growth switched off; the widths of the glasses are the volumes of the
   regions, and the pipes are the connections, as thick as they are strong. The numbers of the network are
   made up, so that it fits the screen and takes a few seconds.
   What flows along a pipe is RHO x its strength x the difference of the two levels; the green arrows
   show it. */
import { drawBecoming, shown, WHOLE } from "./becomeglasses.js";
import { css, GROWTH, INK, SPREAD } from "./colour.js";
import { cornerOf, lessMotion, numberText, tr } from "./dom.js";
import { FULL, picturesFor, sizeIn } from "./liquid.js";
import { createLoop } from "./loop.js";
import { drawProtein } from "./misfold.js";
import { fisherStep, laplacian } from "./model.js";
import { atMost, arrow, bindLevels, drawGlass, glassWidth, heightOf, prepare, text } from "./vessel.js";

const EVEN = 0.012;        // levels closer than this count as equal

/* A chain of glasses. volumes: their widths; pipes: the strength of the connection of each glass with the
   next; levels: where they begin; rho: how fast they even out, per second. */
export const CHAINS = {
  two: { volumes: [1, 1], pipes: [1], levels: [0.35, 0.35], rho: 0.4 },
  four: { volumes: [1, 2, 1, 1], pipes: [2, 0.6, 1.2], levels: [0, 0, 0, 0], rho: 0.9 },
};

export class Vessels {
  /* onChange(state): "idle", "held" (the hand moves a level), "flow" or "even", after every change. */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.loop = createLoop((seconds) => this.move(seconds));
    this.travel = [];
    this.glasses = [];
    this.use("two");
    bindLevels(canvas, {
      glasses: () => this.glasses,
      level: (i) => this.levels[i],
      onTake: () => { this.from = null; this.state = "held"; },
      onLevel: (i, level) => { this.levels[i] = level; this.draw(); this.onChange("held"); },
      onDrop: () => this.release(),
    });
  }

  /* Change to another chain, at rest. */
  use(name) {
    const { volumes, pipes, levels, rho } = CHAINS[name];
    const n = volumes.length;
    const A = volumes.map(() => new Array(n).fill(0));
    pipes.forEach((w, i) => { A[i][i + 1] = w; A[i + 1][i] = w; });
    this.L = laplacian(A);
    this.volumes = volumes;
    this.pipes = pipes;
    this.rho = rho;
    this.levels = Float64Array.from(levels);
    this.travel = pipes.map(() => 0);
    this.state = "idle";
    this.from = null;              // the two rooms on their way to be the glasses: see comeFrom
    this.loop.stop();
  }

  /* The largest difference between two glasses. */
  difference() {
    return Math.max(...this.levels) - Math.min(...this.levels);
  }

  release() {
    this.state = this.difference() < EVEN ? "even" : "flow";
    this.onChange(this.state);
    this.draw();
    this.loop.start();
  }

  /* The glasses even out, also before the reader touches them; and what is in them never stands quite still. */
  move(seconds) {
    if (this.from) {
      this.from.time += seconds;
      if (this.from.time >= WHOLE) this.from = null;
    } else if (this.state !== "held") {
      this.pipes.forEach((w, i) => { this.travel[i] += 220 * this.flow(i) * seconds / Math.sqrt(w); });
      this.levels = fisherStep(this.L, this.volumes, this.levels, { rho: this.rho, alpha: 0 }, seconds);
      if (this.state === "flow") {
        if (this.difference() < EVEN) this.state = "even";
        this.onChange(this.state);
      }
    }
    this.draw();
    return this.state === "flow" || this.from !== null || !lessMotion();
  }

  /* The two rooms of crowd.js, { corner, bad, … }, become the two glasses (becomeglasses.js): what they had is what
     the glasses have. */
  comeFrom(rooms) {
    if (!rooms || !rooms.bad) return;
    this.levels = Float64Array.from([0, 1], (k) => rooms.dots.filter((dot) => dot.bad && (dot.x < 1 ? 0 : 1) === k).length / FULL);
    if (!lessMotion()) this.from = { rooms, time: 0 };
  }

  /* The stage leaves the screen: the liquid waits. */
  pause() {
    this.loop.stop();
  }

  resume() {
    this.draw();
    this.loop.start();
  }

  /* What flows along pipe i: positive to the right. */
  flow(i) {
    return this.rho * this.pipes[i] * (this.levels[i] - this.levels[i + 1]);
  }

  /* Where the glasses stand on a canvas of w x h. */
  layout(w, h) {
    const count = this.volumes.length;
    const wide = this.volumes.reduce((a, b) => a + b, 0);
    const across = Math.min(w - 16, atMost(640));
    const gap = count === 2 ? Math.max(104, across * 0.3) : across * 0.13;
    const top = 34;
    const high = Math.max(60, Math.min(h - top - 46, atMost(430)));
    const unit = Math.min(glassWidth(count === 2 ? 120 : 110, high), (across - gap * (count - 1)) / wide);
    const used = unit * wide + gap * (count - 1);
    let x = (w - used) / 2;
    const y = top + Math.max(0, (h - top - 46 - high) / 2);
    this.glasses = this.volumes.map((v) => {
      const glass = { x, y, w: unit * v, h: high };
      x += unit * v + gap;
      return glass;
    });
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    this.layout(w, h);
    const { glasses, levels } = this;
    if (this.from) {
      const { rooms, time } = this.from;
      const [left, top] = cornerOf(this.canvas);
      const place = { ...rooms, x: rooms.x + rooms.corner[0] - left, y: rooms.y + rooms.corner[1] - top };
      drawBecoming(ctx, time, place, glasses, levels, this.pipeOf(0));
      if (shown(time) === 0) return;
      ctx.globalAlpha = shown(time);
    }
    this.pipes.forEach((_, i) => this.drawPipe(ctx, i));
    glasses.forEach((glass, i) => {
      const untouched = this.state === "idle" && i === 0;
      drawGlass(ctx, glass, levels[i], untouched ? 2 : 1, { full: FULL * this.volumes[i] });
      text(ctx, numberText(levels[i]), glass.x + glass.w / 2, glass.y - 24, { size: 18, colour: GROWTH });
    });
    if (glasses.length === 2) this.drawDifference(ctx);
    ctx.globalAlpha = 1;
  }

  /* The height and the thickness of pipe i. */
  pipeOf(i) {
    const { y, h } = this.glasses[i];
    return { y: y + h - 26, thick: 13 * Math.sqrt(this.pipes[i]) };
  }

  drawPipe(ctx, i) {
    const [a, b] = [this.glasses[i], this.glasses[i + 1]];
    const { y, thick } = this.pipeOf(i);
    const x0 = a.x + a.w;
    const x1 = b.x;
    const [la, lb] = [this.levels[i], this.levels[i + 1]];
    const fill = ctx.createLinearGradient(x0, 0, x1, 0);
    fill.addColorStop(0, css(GROWTH, Math.min(0.4, 0.8 * Math.sqrt(la))));
    fill.addColorStop(1, css(GROWTH, Math.min(0.4, 0.8 * Math.sqrt(lb))));
    ctx.fillStyle = fill;
    ctx.fillRect(x0 - 2, y - thick / 2, x1 - x0 + 4, thick);
    ctx.strokeStyle = css(INK, 0.5);
    ctx.lineWidth = 1.4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x0, y + (s * thick) / 2);
      ctx.lineTo(x1, y + (s * thick) / 2);
      ctx.stroke();
    }
    // the proteins in it, which move as fast as the protein flows
    const flow = this.state === "held" ? 0 : this.flow(i);
    const size = Math.abs(flow) / this.rho;
    if (size > 0.004 && !lessMotion()) {
      const every = 17;
      const start = ((this.travel[i] % every) + every) % every;
      const own = Math.min(0.62 * thick, sizeIn(a, FULL * this.volumes[i]));
      const pictures = picturesFor(own);
      for (let x = x0 + start; x < x1; x += every) {
        drawProtein(ctx, pictures, true, x, y, (x / every) * 0.9, own);
      }
    }
    // the arrow under the pipe: as long as the flow is large (the short pipes need a longer arrow)
    const reach = Math.min(1, size * (this.glasses.length === 2 ? 1 : 2)) * (x1 - x0) * 0.46 * Math.sign(flow);
    const middle = (x0 + x1) / 2;
    arrow(ctx, middle - reach, y + thick / 2 + 13, middle + reach, y + thick / 2 + 13, SPREAD);
  }

  /* Between two glasses: both levels, and the difference, in green. */
  drawDifference(ctx) {
    const [a, b] = this.glasses;
    const [ya, yb] = [heightOf(a, this.levels[0]), heightOf(b, this.levels[1])];
    const middle = (a.x + a.w + b.x) / 2;
    ctx.strokeStyle = css(INK, 0.45);
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    for (const [x, y] of [[a.x + a.w, ya], [b.x, yb]]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(middle, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (this.difference() < EVEN) return;
    arrow(ctx, middle, Math.min(ya, yb), middle, Math.max(ya, yb), SPREAD, 3);
    // the number goes over the higher level, where nothing else is written
    const size = 16;
    const top = Math.min(ya, yb);
    const y = Math.max(a.y + 6, top - 14);
    text(ctx, `${tr("difference")} ${numberText(this.difference())}`, middle, y, { size, colour: SPREAD });
  }
}
