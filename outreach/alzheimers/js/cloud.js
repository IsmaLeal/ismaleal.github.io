/* Stage 2 · how far wandering takes you: a drop of dots let go at one point of a plane. In each frame every dot
   takes a step in a direction of its own, drawn at random (the steps of a random walk whose crowd follows the
   diffusion equation). The green circle holds half of the dots; three rings, 1, 2 and 3 steps of the ruler
   away, tell when it gets there; and the drawing beside it is its radius over time. */
import { CHANGE, css, INK, SPREAD } from "./colour.js";
import { numberText, tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { atMost, arrow, FONT, prepare, text, wordSize } from "./vessel.js";

const DOTS = 900;
const RINGS = 3;
const FIRST = 0.9;                             // seconds that half of the dots need, on average, to be past ring 1
const D = 1 / (4 * Math.LN2 * FIRST);          // in a plane, half of the dots are within sqrt(4 ln 2 D t)
const SPAN = 9.6;                              // seconds that the drawing over time holds
const TRAIL = 500;

/* A number at random from the bell curve, with spread 1 (Box and Muller). */
function bell() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

export class Cloud {
  /* onChange(state): "idle", "run" or "rest" (the circle has reached the last ring). */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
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
    this.dots = Array.from({ length: DOTS }, () => ({ x: 0, y: 0 }));
    this.trail = [[0, 0]];
    this.past = [[0, 0]];          // [time, radius of the circle]
    this.reached = [];             // when it got to each ring
    this.time = 0;
    this.state = "idle";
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
    const step = Math.sqrt(2 * D * seconds);
    for (const dot of this.dots) {
      dot.x += step * bell();
      dot.y += step * bell();
    }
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
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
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
      for (const dot of this.dots) ctx.fillRect(cx + dot.x * unit - 1.2, cy + dot.y * unit - 1.2, 2.4, 2.4);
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
