/* Regions as glasses joined by pipes: the spreading term of the model, on a toy network. The levels change
   by fisherStep() of model.js with the growth switched off; the widths of the glasses are the volumes of the
   regions, and the pipes are the connections, as thick as they are strong. The numbers of the network are
   made up, so that it fits the screen and takes a few seconds.
   What flows along a pipe is RHO x its strength x the difference of the two levels; the green arrows
   show it. */
import { concColour, css, INK, SPREAD } from "./colour.js";
import { lessMotion, numberText, tr } from "./dom.js";
import { fisherStep, laplacian } from "./model.js";
import { arrow, bindLevels, drawGlass, heightOf, prepare, text } from "./vessel.js";

const EVEN = 0.012;        // levels closer than this count as equal
const LONGEST_STEP = 0.04; // seconds: a late frame does not make the sum jump

/* A chain of glasses. volumes: their widths; pipes: the strength of the connection of each glass with the
   next; levels: where they begin; rho: how fast they even out, per second. */
export const CHAINS = {
  two: { volumes: [1, 1], pipes: [1], levels: [0.35, 0.35], rho: 0.4 },
  sizes: { volumes: [1, 3], pipes: [1], levels: [0.35, 0.35], rho: 0.6 },
  four: { volumes: [1, 1, 1, 1], pipes: [2, 0.6, 1.2], levels: [0, 0, 0, 0], rho: 0.9 },
};

export class Vessels {
  /* onChange(state): "idle", "held" (the hand moves a level), "flow" or "even", after every change. */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.running = false;
    this.travel = [];
    this.glasses = [];
    this.use("two");
    bindLevels(canvas, {
      glasses: () => this.glasses,
      level: (i) => this.levels[i],
      onTake: () => { this.state = "held"; },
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
    this.running = false;
  }

  /* All the protein: the levels times the widths. */
  total() {
    return this.levels.reduce((sum, c, i) => sum + c * this.volumes[i], 0);
  }

  /* The largest difference between two glasses. */
  difference() {
    return Math.max(...this.levels) - Math.min(...this.levels);
  }

  release() {
    this.state = this.difference() < EVEN ? "even" : "flow";
    this.onChange(this.state);
    this.draw();
    if (this.state === "flow") this.run();
  }

  run() {
    if (this.running) return;
    this.running = true;
    let before = performance.now();
    const tick = (now) => {
      if (this.state !== "flow") this.running = false;
      if (!this.running) return;
      const dt = Math.min(LONGEST_STEP, Math.max(0, (now - before) / 1000));
      before = now;
      this.pipes.forEach((w, i) => { this.travel[i] += 220 * this.flow(i) * dt / Math.sqrt(w); });
      this.levels = fisherStep(this.L, this.volumes, this.levels, { rho: this.rho, alpha: 0 }, dt);
      if (this.difference() < EVEN) this.state = "even";
      this.draw();
      this.onChange(this.state);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* The stage leaves the screen: the liquid waits. */
  pause() {
    this.running = false;
  }

  resume() {
    this.draw();
    if (this.state === "flow") this.run();
  }

  /* What flows along pipe i: positive to the right. */
  flow(i) {
    return this.rho * this.pipes[i] * (this.levels[i] - this.levels[i + 1]);
  }

  /* Where the glasses stand on a canvas of w x h. */
  layout(w, h) {
    const count = this.volumes.length;
    const wide = this.volumes.reduce((a, b) => a + b, 0);
    const across = Math.min(w - 16, 640);
    const gap = count === 2 ? Math.max(104, across * 0.3) : across * 0.13;
    const unit = Math.min(count === 2 ? 120 : 110, (across - gap * (count - 1)) / wide);
    const used = unit * wide + gap * (count - 1);
    let x = (w - used) / 2;
    const top = 34;
    const high = Math.max(60, Math.min(h - top - 46, 430));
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
    this.pipes.forEach((strength, i) => this.drawPipe(ctx, i, strength));
    glasses.forEach((glass, i) => {
      const untouched = this.state === "idle" && i === 0;
      drawGlass(ctx, glass, levels[i], untouched ? 2 : 1);
      text(ctx, numberText(levels[i]), glass.x + glass.w / 2, glass.y - 24, { size: 16, colour: concColour(levels[i]) });
    });
    if (glasses.length === 2) this.drawDifference(ctx);
  }

  drawPipe(ctx, i, strength) {
    const [a, b] = [this.glasses[i], this.glasses[i + 1]];
    const thick = 13 * Math.sqrt(strength);
    const y = a.y + a.h - 26;
    const x0 = a.x + a.w;
    const x1 = b.x;
    const [ca, cb] = [concColour(this.levels[i]), concColour(this.levels[i + 1])];
    const fill = ctx.createLinearGradient(x0, 0, x1, 0);
    fill.addColorStop(0, css(ca, 0.5));
    fill.addColorStop(1, css(cb, 0.5));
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
    // the drops, which move as fast as the protein flows
    const flow = this.state === "flow" ? this.flow(i) : 0;
    const size = Math.abs(flow) / this.rho;
    if (size > 0.004 && !lessMotion()) {
      const every = 17;
      const start = ((this.travel[i] % every) + every) % every;
      ctx.fillStyle = css(INK, Math.min(0.95, 0.35 + size));
      for (let x = x0 + start; x < x1; x += every) {
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.6, thick * 0.2), 0, Math.PI * 2);
        ctx.fill();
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
    const size = Math.min(15, (b.x - a.x - a.w) / 7.5);
    const top = Math.min(ya, yb);
    const y = Math.max(a.y + 6, top - 14);
    text(ctx, `${tr("difference")} ${numberText(this.difference())}`, middle, y, { size, colour: SPREAD });
  }
}
