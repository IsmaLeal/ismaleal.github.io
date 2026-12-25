/* One region that multiplies: the growth term of the model alone, with the model's own growth rate.
   Three drawings side by side share the height of the level: the glass; how fast it grows at every level
   (the curve alpha c (1 - c), lying on its side); and the level over time.
   Whatever the level it starts from, the curve over time is a part of one and the same S: the part before the
   start is drawn too, as if in pencil. */
import { css, GROWTH, INK } from "./colour.js";
import { lessMotion, tr } from "./dom.js";
import { logistic } from "./line.js";
import { Mixed } from "./liquid.js";
import { createLoop } from "./loop.js";
import { fisherStep, laplacian, PARAMS } from "./model.js";
import { atMost, arrow, bindLevels, drawGlass, glassWidth, heightOf, prepare, text } from "./vessel.js";

const ALONE = { L: laplacian([[0]]), volumes: [1] };   // a network of one region
const UNITS_PER_SECOND = 0.6;                          // of the model's time
const FULL = 0.995;
const EMPTY = 0.004;
const REACH = 2.9;                                     // the drawing over time goes from this long before the level is one half to this long after
const FASTEST = 0.25;                                  // the largest c (1 - c)

/* When the S is at a level. It never gets to 0 or to 1: from EMPTY and FULL on, they count as those. */
function timeOf(level) {
  const c = Math.max(EMPTY, Math.min(FULL, level));
  return Math.log(c / (1 - c)) / PARAMS.alpha;
}

export class Growth {
  /* onChange(state, level): "idle", "held", "grow", "full" or "empty", after every change. */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.level = 0.5;
    this.mixed = new Mixed();
    this.state = "idle";
    this.past = [];            // [time, level] since the hand let go; time 0 is where the S is at one half
    this.loop = createLoop((seconds) => this.move(seconds));
    this.glass = { x: 0, y: 0, w: 1, h: 1 };
    bindLevels(canvas, {
      glasses: () => [this.glass],
      level: () => this.level,
      onTake: () => { this.state = "held"; this.past = []; },
      onLevel: (i, level) => { this.level = level; this.draw(); this.onChange("held", level); },
      onDrop: () => this.release(),
    });
  }

  /* As it was before any hand. */
  clear() {
    this.level = 0.5;
    this.state = "idle";
    this.past = [];
  }

  release() {
    this.state = this.level < EMPTY ? "empty" : (this.level > FULL ? "full" : "grow");
    if (this.state === "empty") this.level = 0;
    this.past = [[timeOf(this.level), this.level]];
    this.draw();
    this.onChange(this.state, this.level);
    this.loop.start();
  }

  move(seconds) {
    if (this.state === "grow") {
      const dt = seconds * UNITS_PER_SECOND;
      [this.level] = fisherStep(ALONE.L, ALONE.volumes, [this.level], { rho: 0, alpha: PARAMS.alpha }, dt);
      this.past.push([this.past[this.past.length - 1][0] + dt, this.level]);
      if (this.level > FULL) this.state = "full";
      this.onChange(this.state, this.level);
    }
    this.draw();
    return this.state === "grow" || !lessMotion();     // what is in the glass never stands quite still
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
    const across = Math.min(w - 12, atMost(760));
    const left = (w - across) / 2;
    const top = 44;
    const high = Math.max(60, Math.min(h - top - 30, atMost(430)));
    const y = top + Math.max(0, (h - top - 30 - high) / 2);
    const glass = { x: left, y, w: Math.min(glassWidth(130, high), across * 0.22), h: high };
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
    for (const [r, alpha] of [[14, 0.12], [10, 0.2], [6, 1]]) {
      ctx.fillStyle = css(GROWTH, alpha);
      ctx.beginPath();
      ctx.arc(speedAt(this.level), level, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const at = (t) => time.x + ((t + REACH) / (2 * REACH)) * time.w;
    const start = this.past.length ? this.past[0] : [timeOf(this.level), this.level];
    if (this.state !== "idle" && start[1] >= EMPTY) this.drawPencil(ctx, at, (c) => heightOf(glass, c), start[0]);
    if (this.past.length && this.state !== "empty") {
      ctx.beginPath();
      for (const [t, c] of this.past) ctx.lineTo(at(t), heightOf(glass, c));
      ctx.strokeStyle = css(GROWTH, 0.2);
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = css(GROWTH);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    if (this.state !== "idle" && start[1] >= EMPTY) {
      ctx.fillStyle = css(GROWTH);
      ctx.beginPath();
      ctx.arc(at(this.past.length ? this.past[this.past.length - 1][0] : start[0]), level, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawGlass(ctx, glass, this.level, this.state === "idle" ? 2 : 1, { mixed: this.mixed });
  }

  /* The S up to the time `until`, in pencil: two thin grey strokes that waver a little, each on its own. */
  drawPencil(ctx, at, up, until) {
    ctx.strokeStyle = css(INK, 0.6);
    ctx.lineWidth = 1.4;
    for (const hand of [0, 2.4]) {
      ctx.beginPath();
      for (let k = 0; k <= 90; k += 1) {
        const t = -REACH + (2 * REACH * k) / 90;
        if (t > until) break;
        const waver = 1 * Math.sin(k * 0.9 + hand) + 0.8 * Math.sin(k * 0.37 + 3 * hand);
        ctx.lineTo(at(t) + 1.6 * Math.sin(k * 0.55 + 2 * hand), up(logistic(0.5, PARAMS.alpha, t)) + waver);
      }
      ctx.lineTo(at(until), up(logistic(0.5, PARAMS.alpha, until)));
      ctx.stroke();
    }
  }
}
