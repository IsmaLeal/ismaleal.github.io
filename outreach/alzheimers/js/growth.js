/* One region that multiplies: the growth term of the model alone, with the model's own growth rate.
   Three drawings side by side share the height of the level: the glass; how fast it grows at every level
   (the curve alpha c (1 - c), lying on its side); and the level over time. */
import { css, GROWTH, INK } from "./colour.js";
import { tr } from "./dom.js";
import { fisherStep, laplacian, PARAMS } from "./model.js";
import { atMost, arrow, bindLevels, drawGlass, heightOf, prepare, text } from "./vessel.js";

const ALONE = { L: laplacian([[0]]), volumes: [1] };   // a network of one region
const UNITS_PER_SECOND = 0.6;                          // of the model's time
const LONGEST_STEP = 0.04;
const FULL = 0.995;
const EMPTY = 0.004;
const WINDOW = 7;                                      // how much time the drawing over time holds
const FASTEST = 0.25;                                  // the largest c (1 - c)

export class Growth {
  /* onChange(state, level): "idle", "held", "grow", "full" or "empty", after every change. */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.level = 0.5;
    this.state = "idle";
    this.past = [];            // [time, level] since the hand let go
    this.running = false;
    this.glass = { x: 0, y: 0, w: 1, h: 1 };
    bindLevels(canvas, {
      glasses: () => [this.glass],
      level: () => this.level,
      onTake: () => { this.state = "held"; this.past = []; },
      onLevel: (i, level) => { this.level = level; this.draw(); this.onChange("held", level); },
      onDrop: () => this.release(),
    });
  }

  release() {
    this.state = this.level < EMPTY ? "empty" : (this.level > FULL ? "full" : "grow");
    if (this.state === "empty") this.level = 0;
    this.past = [[0, this.level]];
    this.draw();
    this.onChange(this.state, this.level);
    if (this.state === "grow") this.run();
  }

  run() {
    if (this.running) return;
    this.running = true;
    let before = performance.now();
    const tick = (now) => {
      if (this.state !== "grow") this.running = false;
      if (!this.running) return;
      const dt = Math.min(LONGEST_STEP, Math.max(0, (now - before) / 1000)) * UNITS_PER_SECOND;
      before = now;
      [this.level] = fisherStep(ALONE.L, ALONE.volumes, [this.level], { rho: 0, alpha: PARAMS.alpha }, dt);
      this.past.push([this.past[this.past.length - 1][0] + dt, this.level]);
      if (this.level > FULL) this.state = "full";
      this.draw();
      this.onChange(this.state, this.level);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  pause() {
    this.running = false;
  }

  resume() {
    this.draw();
    if (this.state === "grow") this.run();
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const across = Math.min(w - 12, atMost(760));
    const left = (w - across) / 2;
    const top = 44;
    const high = Math.max(60, Math.min(h - top - 30, atMost(430)));
    const y = top + Math.max(0, (h - top - 30 - high) / 2);
    const glass = { x: left, y, w: Math.min(130, across * 0.22), h: high };
    this.glass = glass;
    const level = heightOf(glass, this.level);
    const size = 16;

    // how fast it grows at every level: the curve lies on its side, next to the glass
    const speed = { x: glass.x + glass.w + across * 0.07, w: across * 0.26 };
    const speedAt = (c) => speed.x + (speed.w * c * (1 - c)) / FASTEST;
    ctx.beginPath();
    ctx.moveTo(speed.x, y + high);
    for (let k = 0; k <= 40; k += 1) ctx.lineTo(speedAt(k / 40), heightOf(glass, k / 40));
    ctx.closePath();
    const fill = ctx.createLinearGradient(speed.x, 0, speed.x + speed.w, 0);
    fill.addColorStop(0, css(GROWTH, 0.04));
    fill.addColorStop(1, css(GROWTH, 0.34));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = css(GROWTH, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, tr("growthSpeed"), speed.x, y - 26, { size, colour: GROWTH, align: "left" });
    const spoken = speed.x + ctx.measureText(tr("growthSpeed")).width;      // where its words end

    // the level over time, next to it
    const time = { x: speed.x + speed.w + across * 0.07 };
    time.w = left + across - time.x;
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(time.x, y);
    ctx.lineTo(time.x, y + high);
    ctx.lineTo(time.x + time.w, y + high);
    ctx.stroke();
    text(ctx, tr("growthTime"), Math.max(time.x, spoken + 10), y - 26, { size, alpha: 0.85, align: "left" });
    text(ctx, tr("growthTimeAxis"), time.x + time.w, y + high + 16, { size, alpha: 0.7, align: "right" });

    // the same height in the three drawings
    ctx.strokeStyle = css(INK, 0.4);
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(glass.x + glass.w, level);
    ctx.lineTo(time.x, level);
    ctx.stroke();
    ctx.setLineDash([]);
    arrow(ctx, speed.x, level, speedAt(this.level), level, GROWTH, 4);
    ctx.save();
    ctx.shadowColor = css(GROWTH);
    ctx.shadowBlur = 16;
    ctx.fillStyle = css(GROWTH);
    ctx.beginPath();
    ctx.arc(speedAt(this.level), level, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (this.past.length) {
      // the window moves along if the growth takes longer than it
      const now = this.past[this.past.length - 1][0];
      const from = Math.max(0, now - WINDOW);
      const at = (t) => time.x + ((t - from) / WINDOW) * time.w;
      ctx.beginPath();
      this.past.filter(([t]) => t >= from).forEach(([t, c], k) => {
        if (k === 0) ctx.moveTo(at(t), heightOf(glass, c)); else ctx.lineTo(at(t), heightOf(glass, c));
      });
      ctx.strokeStyle = css(GROWTH, 0.2);
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = css(GROWTH);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = css(GROWTH);
      ctx.beginPath();
      ctx.arc(at(now), level, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawGlass(ctx, glass, this.level, this.state === "idle" ? 2 : 1);
  }
}
