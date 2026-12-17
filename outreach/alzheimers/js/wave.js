/* The two halves of the model together on a line: du/dt = D d²u/dx² + alpha u (1 - u), the Fisher-KPP
   equation, by lineStep() of line.js on CELLS points. The last steps of the optional maths of stage 3.
   Two ways (`mode`):
     "free"  the reader lets a drop fall where the finger is, with a switch for each half (`on`);
     "race"  a drop at the left end, and two flags: the time that the front takes from one to the other is
             its speed, to compare with 2 sqrt(D alpha).
   The level is drawn as a curve and, under it, as a row of regions in the colours of the brain. */
import { concColour, css, INK } from "./colour.js";
import { numberText, tr } from "./dom.js";
import { frontPosition, lineStep } from "./line.js";
import { PARAMS } from "./model.js";
import { prepare, text } from "./vessel.js";

export const LENGTH = 100;         // of the line, in its own units
const CELLS = 400;
const DX = LENGTH / CELLS;
export const FLAGS = [30, 80];     // where the two flags stand
const DROP = { level: 0.5, reach: 3 };     // a drop: a bump this high, and nothing further than this from it
const UNITS_PER_SECOND = { free: 2.2, race: 3 };   // of the model's time
const LONGEST_STEP = 0.04;
const DT = 0.01;                   // the longest step of the sum, in the model's time
const SAFE = 0.2;                  // and the largest D x dt / dx² of one step
const STILL = 2e-4;                // a level that changes less than this in a unit of time is at rest
const FULL = 0.99;

/* The level of a drop at a distance `far` from its middle. */
export function dropLevel(far) {
  const s = Math.abs(far) / DROP.reach;
  return s >= 1 ? 0 : DROP.level * Math.cos((Math.PI / 2) * s) ** 2;
}

export class Wave {
  /* onChange(what): "drop" (a drop falls), "tick" (a moment of a run), "flag" (the front passes a flag) or
     "rest" (nothing is left to change). */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.mode = "free";
    this.on = { spread: true, grow: true };
    this.D = 1;
    this.u = new Float64Array(CELLS);
    this.time = 0;
    this.passed = [null, null];    // "race": when the front passed each flag
    this.running = false;
    this.moving = false;           // there is something left to do, on screen or not
    this.active = false;           // on screen
    this.plot = { x: 0, y: 0, w: 1, h: 1 };
    this.bind();
  }

  use(mode) {
    this.mode = mode;
    this.clear();
  }

  clear() {
    this.u = new Float64Array(CELLS);
    this.time = 0;
    this.passed = [null, null];
    this.running = false;
    this.moving = false;
    this.draw();
  }

  /* A drop at the place x of the line: the levels there rise to a bump. Beyond its reach the drop adds
     exactly nothing: with the growth alone, what is zero stays zero. */
  drop(x) {
    for (let i = 0; i < CELLS; i += 1) this.u[i] = Math.max(this.u[i], dropLevel((i + 0.5) * DX - x));
    this.onChange("drop");
    this.run();
  }

  /* From the beginning: one drop at the left end. */
  race() {
    this.clear();
    this.drop(0);
  }

  /* The speed of the front between the two flags, or null until it has passed both. */
  speed() {
    const [first, second] = this.passed;
    return second === null ? null : (FLAGS[1] - FLAGS[0]) / (second - first);
  }

  bind() {
    const c = this.canvas;
    let held = null;
    const place = (event) => {
      const x = ((event.clientX - c.getBoundingClientRect().left - this.plot.x) / this.plot.w) * LENGTH;
      return Math.max(0, Math.min(LENGTH, x));
    };
    c.addEventListener("pointerdown", (event) => {
      if (held !== null) return;
      held = event.pointerId;
      c.setPointerCapture(held);
      if (this.mode === "race") this.race(); else this.drop(place(event));
    });
    const release = (event) => { if (event.pointerId === held) held = null; };
    c.addEventListener("pointerup", release);
    c.addEventListener("pointercancel", release);
    c.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (this.mode === "race") this.race(); else this.drop(LENGTH / 2);
    });
  }

  pause() {
    this.active = false;
    this.running = false;
  }

  resume() {
    this.active = true;
    this.draw();
    if (this.moving) this.run();
  }

  run() {
    this.moving = true;
    if (this.running || !this.active) { this.draw(); return; }
    this.running = true;
    let before = performance.now();
    let owed = 0;
    const tick = (now) => {
      if (!this.running) return;
      owed += Math.min(LONGEST_STEP, Math.max(0, (now - before) / 1000)) * UNITS_PER_SECOND[this.mode];
      before = now;
      const D = this.on.spread ? this.D : 0;
      const dt = Math.min(DT, (SAFE * DX * DX) / Math.max(D, 1e-9));
      let moved = 0;
      let what = "tick";
      for (; owed >= dt; owed -= dt) {
        const next = lineStep(this.u, { D, alpha: this.on.grow ? PARAMS.alpha : 0 }, DX, dt);
        for (let i = 0; i < CELLS; i += 8) moved = Math.max(moved, Math.abs(next[i] - this.u[i]) / dt);
        this.u = next;
        this.time += dt;
        if (this.mode === "race" && this.flag()) what = "flag";
      }
      if (moved > 0 && moved < STILL) {
        this.running = false;
        this.moving = false;
        what = "rest";
      }
      this.draw();
      this.onChange(what);
      if (this.running) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* Notes the time when the front passes a flag. True when it has just passed one. */
  flag() {
    const front = frontPosition(this.u, DX);
    if (front === null) return false;
    const k = this.passed[0] === null ? 0 : 1;
    if (this.passed[k] !== null || front < FLAGS[k]) return false;
    this.passed[k] = this.time;
    return true;
  }

  /* What the line looks like now: "empty", "thin" (a drop spread out until it cannot be seen), "full",
     or "some". */
  state() {
    const most = Math.max(...this.u);
    if (most === 0) return "empty";
    if (Math.min(...this.u) > FULL) return "full";
    return most < 0.05 ? "thin" : "some";
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const across = Math.min(w - 40, 760);
    const top = 30;
    const strip = 14;              // the row of regions under the curve
    const high = Math.max(50, Math.min(h - top - strip - 34, 340));
    const plot = { x: (w - across) / 2 + 8, y: top + Math.max(0, (h - top - strip - 34 - high) / 2), w: across, h: high };
    this.plot = plot;
    const size = Math.max(12.5, Math.min(15.5, across / 26));
    const at = (x) => plot.x + (x / LENGTH) * plot.w;
    const up = (level) => plot.y + plot.h * (1 - level / 1.08);
    const floor = up(0);

    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plot.x, plot.y - 6);
    ctx.lineTo(plot.x, floor);
    ctx.lineTo(plot.x + plot.w, floor);
    ctx.stroke();
    ctx.strokeStyle = css(INK, 0.25);
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.moveTo(plot.x, up(1));
    ctx.lineTo(plot.x + plot.w, up(1));
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, tr("profU"), plot.x - 10, plot.y - 18, { size, alpha: 0.75, align: "left" });
    text(ctx, "1", plot.x - 6, up(1), { size: size * 0.9, alpha: 0.7, align: "right" });
    text(ctx, tr("profX"), plot.x + plot.w, floor + strip + 22, { size, alpha: 0.75, align: "right" });

    // the level: a curtain in the colours of the scale, and its edge
    ctx.beginPath();
    ctx.moveTo(at(0), floor);
    for (let i = 0; i < CELLS; i += 1) ctx.lineTo(at((i + 0.5) * DX), up(this.u[i]));
    ctx.lineTo(at(LENGTH), floor);
    ctx.closePath();
    const curtain = ctx.createLinearGradient(0, up(1), 0, floor);
    curtain.addColorStop(0, css(concColour(1), 0.55));
    curtain.addColorStop(0.65, css(concColour(0.35), 0.4));
    curtain.addColorStop(1, css(concColour(0), 0.15));
    ctx.fillStyle = curtain;
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < CELLS; i += 1) ctx.lineTo(at((i + 0.5) * DX), up(this.u[i]));
    ctx.strokeStyle = css(INK, 0.9);
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.stroke();
    // the same levels as a row of regions
    const columns = Math.round(plot.w / 3);
    for (let k = 0; k < columns; k += 1) {
      const level = this.u[Math.min(CELLS - 1, Math.floor(((k + 0.5) / columns) * CELLS))];
      ctx.fillStyle = css(concColour(level));
      ctx.fillRect(plot.x + (k / columns) * plot.w, floor + 5, plot.w / columns + 0.5, strip);
    }

    if (this.mode !== "race") return;
    FLAGS.forEach((x, k) => {
      const passed = this.passed[k] !== null;
      ctx.strokeStyle = css(INK, passed ? 0.95 : 0.55);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(at(x), floor + strip + 5);
      ctx.lineTo(at(x), plot.y - 4);
      ctx.stroke();
      ctx.fillStyle = css(INK, passed ? 0.95 : 0.45);
      ctx.beginPath();
      ctx.moveTo(at(x), plot.y - 4);
      ctx.lineTo(at(x) + 13, plot.y + 2);
      ctx.lineTo(at(x), plot.y + 8);
      ctx.closePath();
      ctx.fill();
      const words = passed ? `t = ${numberText(this.passed[k], 1)}` : `x = ${x}`;
      text(ctx, words, at(x), plot.y - 17, { size, alpha: passed ? 1 : 0.7 });
    });
    const front = frontPosition(this.u, DX);
    if (front === null) return;
    ctx.fillStyle = css(INK);
    ctx.beginPath();
    ctx.arc(at(front), up(0.5), 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
