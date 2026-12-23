/* Stage 3, the optional maths · the wave of wave.js seen from one place of the line. The level there is the
   sum of what each term of du/dt = D d²u/dx² + alpha u (1 - u) has given it since the beginning: what has come
   by spreading (green) and what has grown right there (pink). The reader moves the place.
   Above, the wave and the mark; below, the two sums over time at that place.
   The run is kept, so that the mark can move without starting again: `came` is the sum of the spreading
   term, step by step, and what has grown is the rest of the level (there is no third thing in the sum). */
import { concColour, css, GROWTH, INK, SPREAD } from "./colour.js";
import { signedText, tr } from "./dom.js";
import { lineStep, secondDifference } from "./line.js";
import { createLoop } from "./loop.js";
import { PARAMS } from "./model.js";
import { atMost, prepare, text } from "./vessel.js";
import { dropLevel } from "./wave.js";

const LENGTH = 100;
const CELLS = 400;
const DX = LENGTH / CELLS;
const D = 1;
const DT = 0.0125;                 // of the model's time
const KEEP = 8;                    // one moment of every so many is kept
const UNITS_PER_SECOND = 3;
const END = 37;                    // of the model's time: by then the line is full
const WINDOW = 9;                  // how much time the lower drawing holds
const AFTER = 5;                   // and how much of it comes after the middle of the front
const KEY_STEP = 5;

export class Front {
  /* onChange(state): "idle", "before", "early", "late" or "rest": how the marked place is now. */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.place = 40;
    this.plot = { x: 0, w: 1 };
    this.loop = createLoop((seconds) => this.move(seconds));
    this.clear();
    this.bind();
  }

  clear() {
    this.u = Float64Array.from({ length: CELLS }, (v, i) => dropLevel((i + 0.5) * DX));
    this.came = new Float64Array(CELLS);
    this.kept = [{ u: this.u, came: this.came }];
    this.count = 0;                // steps done
    this.owed = 0;
    this.started = false;
  }

  bind() {
    const c = this.canvas;
    let held = null;
    const mark = (event) => {
      this.moveTo(((event.clientX - c.getBoundingClientRect().left - this.plot.x) / this.plot.w) * LENGTH);
    };
    c.addEventListener("pointerdown", (event) => {
      if (held !== null) return;
      held = event.pointerId;
      c.setPointerCapture(held);
      mark(event);
    });
    c.addEventListener("pointermove", (event) => { if (event.pointerId === held) mark(event); });
    const release = (event) => { if (event.pointerId === held) held = null; };
    c.addEventListener("pointerup", release);
    c.addEventListener("pointercancel", release);
    c.addEventListener("keydown", (event) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!way) return;
      event.preventDefault();
      this.moveTo(this.place + way * KEY_STEP);
    });
  }

  moveTo(x) {
    this.place = Math.max(10, Math.min(90, x));
    this.draw();
    this.onChange(this.state());
  }

  get time() {
    return this.count * DT;
  }

  get playing() {
    return this.loop.running;
  }

  play() {
    if (this.time >= END) this.clear();
    this.started = true;
    this.loop.start();
    this.onChange(this.state());
  }

  pause() {
    this.loop.stop();
  }

  move(seconds) {
    this.owed += seconds * UNITS_PER_SECOND;
    for (; this.owed >= DT; this.owed -= DT) {
      const { u } = this;
      this.came = this.came.map((sum, i) => sum + (DT * D * secondDifference(u, i)) / (DX * DX));
      this.u = lineStep(u, { D, alpha: PARAMS.alpha }, DX, DT);
      this.count += 1;
      if (this.count % KEEP === 0) this.kept.push({ u: this.u, came: this.came });
    }
    const over = this.time >= END;
    if (over) this.loop.stop();
    this.draw();
    this.onChange(this.state());
    return !over;
  }

  /* The marked place at a kept moment: its level, what has come and what has grown. */
  reading(k = this.kept.length - 1) {
    const i = Math.min(CELLS - 1, Math.floor(this.place / DX));
    const level = this.kept[k].u[i];
    const came = this.kept[k].came[i];
    return { level, came, grown: level - came };
  }

  state() {
    if (!this.started) return "idle";
    const { level, came, grown } = this.reading();
    if (level < 0.004) return "before";
    if (grown < came) return "early";
    return level < 0.99 ? "late" : "rest";
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const across = Math.min(w - 34, atMost(760));
    const x = (w - across) / 2 + 6;
    const free = Math.min(h - 104, atMost(460));               // what the words and the axes leave
    const y = 30 + Math.max(0, (h - 104 - free) / 2);
    this.plot = { x, w: across };
    this.drawWave(ctx, { x, y, w: across, h: free * 0.4 });
    this.drawHistory(ctx, { x, y: y + free * 0.4 + 52, w: across, h: free * 0.6 });
  }

  drawWave(ctx, { x, y, w, h }) {
    const at = (place) => x + (place / LENGTH) * w;
    const up = (level) => y + h * (1 - level);
    ctx.beginPath();
    ctx.moveTo(at(0), up(0));
    for (let i = 0; i < CELLS; i += 1) ctx.lineTo(at((i + 0.5) * DX), up(this.u[i]));
    ctx.lineTo(at(LENGTH), up(0));
    ctx.closePath();
    const curtain = ctx.createLinearGradient(0, up(1), 0, up(0));
    curtain.addColorStop(0, css(concColour(1), 0.5));
    curtain.addColorStop(0.65, css(concColour(0.35), 0.35));
    curtain.addColorStop(1, css(concColour(0), 0.15));
    ctx.fillStyle = curtain;
    ctx.fill();
    ctx.strokeStyle = css(INK, 0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < CELLS; i += 1) ctx.lineTo(at((i + 0.5) * DX), up(this.u[i]));
    ctx.stroke();
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(at(0), up(0));
    ctx.lineTo(at(LENGTH), up(0));
    ctx.stroke();
    text(ctx, tr("profX"), at(LENGTH), up(0) + 15, { size: 16, alpha: 0.75, align: "right" });
    // the mark, and the level at it
    const mx = at(this.place);
    ctx.strokeStyle = css(INK, 0.9);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(mx, y - 6);
    ctx.lineTo(mx, up(0));
    ctx.stroke();
    ctx.fillStyle = css(INK);
    ctx.beginPath();
    ctx.moveTo(mx, y - 2);
    ctx.lineTo(mx - 9, y - 18);
    ctx.lineTo(mx + 9, y - 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx, up(this.reading().level), 6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHistory(ctx, { x, y, w, h }) {
    const readings = this.kept.map((moment, k) => ({ t: k * KEEP * DT, ...this.reading(k) }));
    const now = readings[readings.length - 1].t;
    // the window follows the present until the front is well past the place, and stays there
    const half = readings.find(({ level }) => level >= 0.5);
    const end = Math.max(WINDOW, half ? Math.min(now, half.t + AFTER) : now);
    const from = end - WINDOW;
    const [high, low] = [1.05, -0.08];
    const at = (t) => x + ((t - from) / WINDOW) * w;
    const up = (v) => y + (h * (high - v)) / (high - low);
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y + h);
    ctx.moveTo(x, up(0));
    ctx.lineTo(x + w, up(0));
    ctx.stroke();
    text(ctx, tr("frontHistory"), x, y - 15, { size: 16, alpha: 0.9, align: "left" });
    text(ctx, tr("growthTimeAxis"), x + w, up(0) + 16, { size: 16, alpha: 0.75, align: "right" });
    if (!this.started) return;
    const seen = readings.filter(({ t }) => t >= from - 1e-9 && t <= end + 1e-9);
    const draw = (value, colour, width) => {
      ctx.beginPath();
      ctx.moveTo(at(seen[0].t), up(0));
      for (const r of seen) ctx.lineTo(at(r.t), up(value(r)));
      ctx.lineTo(at(seen[seen.length - 1].t), up(0));
      ctx.closePath();
      ctx.fillStyle = css(colour, 0.3);
      ctx.fill();
      ctx.beginPath();
      for (const r of seen) ctx.lineTo(at(r.t), up(value(r)));
      ctx.strokeStyle = css(colour);
      ctx.lineWidth = width;
      ctx.lineJoin = "round";
      ctx.stroke();
    };
    draw((r) => r.grown, GROWTH, 2.5);
    draw((r) => r.came, SPREAD, 3);
    const most = seen.reduce((a, b) => (b.came > a.came ? b : a));
    if (most.came < 0.03 || most.t > now - 0.6) return;
    text(ctx, signedText(most.came), at(most.t) - 6, up(most.came) - 14, { size: 17, colour: SPREAD, align: "right" });
  }
}
