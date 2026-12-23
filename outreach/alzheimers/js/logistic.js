/* The growth term of the model, dc/dt = alpha c (1 - c), looked at in four ways (`scene`), one for each of
   the first steps of the optional maths of stage 3. All of them use the model's own growth rate.
     "slope"     the level in time, and the line that touches the curve where the reader puts the point:
                 its slope is dc/dt;
     "compare"   from the level that the reader chooses, the level in time with room (1 - c) and without it;
     "product"   how fast it grows at every level: the curve alpha c (1 - c), and the two factors as the two
                 pieces of a bar;
     "balance"   a ball on the line of the levels, which moves as the equation says when it is let go: the
                 levels where it stays, and which of them it comes back to.
   The curves are Euler steps (growthCurve of line.js), as in the model. */
import { CHANGE, css, GROWTH, INK, ROOM } from "./colour.js";
import { numberText, tr } from "./dom.js";
import { growthCurve } from "./line.js";
import { PARAMS } from "./model.js";
import { atMost, arrow, FONT, prepare, text, wordSize } from "./vessel.js";

const { alpha } = PARAMS;
const DT = 0.01;                   // of the model's time: one step of a curve
const SPAN = { slope: 6, compare: 5 };   // how much time each drawing holds
const START = 0.02;                // where the curve of "slope" begins
const TOP = 1.5;                   // the highest level that "compare" draws: without room it goes past it
const MOST = 1.3;                  // the highest level of "balance": above 1 there is no room, and it comes down
const UNITS_PER_SECOND = 0.7;      // of the model's time, when the ball moves
const SWEEP_SECONDS = 2.4;         // the two curves of "compare" are drawn in this long
const LONGEST_STEP = 0.04;
const NEAR = 0.004;                // a level this close to 0 or to 1 is there
const KEYS = { slope: 0.1, compare: 0.02, product: 0.05, balance: 0.05 };   // what an arrow key moves

const DRAWS = { slope: "drawSlope", compare: "drawCompare", product: "drawProduct", balance: "drawBalance" };

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const rate = (c) => alpha * c * (1 - c);

/* Words over a line of the drawing: with a rim of the colour of the page. */
function label(ctx, words, x, y, options) {
  ctx.font = `${wordSize(options.size)}px ${FONT}`;
  ctx.textAlign = options.align || "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0,33,71,0.85)";
  ctx.lineWidth = 5;
  ctx.strokeText(words, x, y);
  text(ctx, words, x, y, options);
}

export class Logistic {
  /* onChange(what): "held" (the hand moves something), "drop" (it lets go), "tick" (a moment of a run) or
     "rest" (the run has nothing left to do). */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.scene = "slope";
    this.time = 1.2;           // "slope": where the point is on the curve
    this.start = 0.02;         // "compare": the level at time 0
    this.shown = SPAN.compare; // "compare": how much of the two curves is drawn
    this.level = 0.25;         // "product" and "balance": the level
    this.from = null;          // "balance": the level at which the ball was let go
    this.touched = false;
    this.running = false;
    this.held = null;
    this.curve = growthCurve(START, alpha, DT, SPAN.slope / DT, true);
    this.plot = { x: 0, y: 0, w: 1, h: 1 };
    this.bind();
  }

  use(scene) {
    this.scene = scene;
    this.running = false;
    this.touched = false;
    this.from = null;
    this.shown = SPAN.compare;
    if (scene === "balance") this.level = 0.5;
  }

  /* "slope": the level at the point, the slope of the curve there (from one stored level to the next) and
     what the equation gives for that level. */
  reading() {
    const k = Math.min(this.curve.length - 2, Math.round(this.time / DT));
    const c = this.curve[k];
    return { t: k * DT, c, slope: (this.curve[k + 1] - c) / DT, rate: rate(c) };
  }

  /* "compare": the two curves from the chosen level, and their last levels. */
  pair() {
    const steps = SPAN.compare / DT;
    const room = growthCurve(this.start, alpha, DT, steps, true);
    const free = growthCurve(this.start, alpha, DT, steps, false);
    return { room, free };
  }

  rate(c = this.level) {
    return rate(c);
  }

  bind() {
    const c = this.canvas;
    const move = (event) => {
      const box = c.getBoundingClientRect();
      const fx = (event.clientX - box.left - this.plot.x) / this.plot.w;
      const fy = 1 - (event.clientY - box.top - this.plot.y) / this.plot.h;
      this.set(fx, fy);
    };
    c.addEventListener("pointerdown", (event) => {
      if (this.held !== null) return;
      c.setPointerCapture(event.pointerId);
      this.held = event.pointerId;
      this.running = false;
      move(event);
    });
    c.addEventListener("pointermove", (event) => { if (event.pointerId === this.held) move(event); });
    const release = (event) => {
      if (event.pointerId !== this.held) return;
      this.held = null;
      this.drop();
    };
    c.addEventListener("pointerup", release);
    c.addEventListener("pointercancel", release);
    c.addEventListener("keydown", (event) => {
      const way = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[event.key];
      if (!way) return;
      event.preventDefault();
      const step = way * KEYS[this.scene];
      this.running = false;
      if (this.scene === "slope") this.set((this.time + step) / SPAN.slope, 0);
      else if (this.scene === "compare") this.set(0, (this.start + step) / TOP);
      else this.set((this.level + step) / (this.scene === "balance" ? MOST : 1), 0);
      this.drop();
    });
  }

  /* The hand is at the fractions fx, fy of the drawing (from its left, from its floor). */
  set(fx, fy) {
    this.touched = true;
    if (this.scene === "slope") this.time = clamp(fx, 0, 1) * (SPAN.slope - 2 * DT);
    else if (this.scene === "compare") { this.start = clamp(fy * TOP, 0.005, 0.6); this.shown = 0; }
    else if (this.scene === "product") this.level = clamp(fx, 0, 1);
    else this.level = clamp(fx * MOST, 0, MOST);
    this.draw();
    this.onChange("held");
  }

  drop() {
    if (this.scene === "balance") {
      if (this.level < NEAR) this.level = 0;
      this.from = this.level;
    }
    this.onChange("drop");
    if (this.scene === "compare" || (this.scene === "balance" && this.level > 0)) this.run();
    this.draw();
  }

  pause() {
    this.running = false;
  }

  /* Back on screen: a run that was cut short goes on. */
  resume() {
    this.draw();
    if (this.scene === "compare" && this.shown < SPAN.compare) this.run();
  }

  run() {
    if (this.running) return;
    this.running = true;
    let before = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const seconds = Math.min(LONGEST_STEP, Math.max(0, (now - before) / 1000));
      before = now;
      let rest = false;
      if (this.scene === "compare") {
        this.shown = Math.min(SPAN.compare, this.shown + (seconds / SWEEP_SECONDS) * SPAN.compare);
        rest = this.shown === SPAN.compare;
      } else {
        this.level += seconds * UNITS_PER_SECOND * rate(this.level);
        rest = Math.abs(this.level - 1) < NEAR;
        if (rest) this.level = 1;
      }
      if (rest) this.running = false;
      this.draw();
      this.onChange(rest ? "rest" : "tick");
      if (this.running) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const across = Math.min(w - 50, atMost(700));
    const top = 30;
    const high = Math.max(60, Math.min(h - top - 36, atMost(400)));
    this.plot = { x: (w - across) / 2 + 12, y: top + Math.max(0, (h - top - 36 - high) / 2), w: across, h: high };
    this.size = 16;
    this[DRAWS[this.scene]](ctx);
  }

  /* The two axes of a drawing, and what they measure. */
  axes(ctx, upWords, alongWords, floor = this.plot.y + this.plot.h) {
    const { x, y, w, h } = this.plot;
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x, y + h);
    ctx.moveTo(x, floor);
    ctx.lineTo(x + w + 6, floor);
    ctx.stroke();
    text(ctx, upWords, x - 10, y - 18, { size: this.size, alpha: 0.75, align: "left" });
    text(ctx, alongWords, x + w + 6, floor + 17, { size: this.size, alpha: 0.75, align: "right" });
  }

  /* A level across the drawing, with its name at the left. */
  mark(ctx, y, words) {
    const { x, w } = this.plot;
    ctx.strokeStyle = css(INK, 0.3);
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, words, x - 6, y, { size: this.size * 0.9, alpha: 0.7, align: "right" });
  }

  grip(ctx, x, y, colour) {
    if (!this.touched) {
      ctx.fillStyle = css([254, 172, 158], 0.3);
      ctx.beginPath();
      ctx.arc(x, y, 21, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = css(colour);
    ctx.strokeStyle = css(INK);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  drawSlope(ctx) {
    const { x, y, w, h } = this.plot;
    const top = 1.12;
    const at = (t) => x + (t / SPAN.slope) * w;
    const up = (c) => y + h * (1 - c / top);
    this.axes(ctx, tr("mathC"), tr("mathT"));
    this.mark(ctx, up(1), "1");
    ctx.beginPath();
    this.curve.forEach((c, k) => ctx.lineTo(at(k * DT), up(c)));
    ctx.strokeStyle = css(GROWTH, 0.2);
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = css(GROWTH);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // the line that touches the curve at the point, and what it rises in one unit of time
    const { t, c, slope } = this.reading();
    const reach = 1.3 / Math.hypot(1, slope * 2.4);
    ctx.strokeStyle = css(CHANGE, 0.95);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(at(t - reach), up(c - slope * reach));
    ctx.lineTo(at(t + reach), up(c + slope * reach));
    ctx.stroke();
    const way = t < SPAN.slope - 1.6 ? 1 : -1;       // the triangle, to the side where it fits
    ctx.strokeStyle = css(INK, 0.6);
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(at(t), up(c));
    ctx.lineTo(at(t + way), up(c));
    ctx.stroke();
    ctx.setLineDash([]);
    arrow(ctx, at(t + way), up(c), at(t + way), up(c + way * slope), CHANGE, 2.5);
    label(ctx, "1", at(t + way / 2), up(c) + (way > 0 ? 13 : -13), { size: this.size, alpha: 0.9 });
    label(ctx, numberText(slope), at(t + way) + way * 8, up(c + (way * slope) / 2), { size: this.size, colour: CHANGE, align: way > 0 ? "left" : "right" });
    this.grip(ctx, at(t), up(c), GROWTH);
  }

  drawCompare(ctx) {
    const { x, y, w, h } = this.plot;
    const top = TOP;
    const at = (t) => x + (t / SPAN.compare) * w;
    const up = (c) => y + h * (1 - c / top);
    this.axes(ctx, tr("mathC"), tr("mathT"));
    this.mark(ctx, up(1), "1");
    const { room, free } = this.pair();
    const last = Math.round(this.shown / DT);
    const lines = [[free, GROWTH, "α c"], [room, ROOM, "α c (1 − c)"]];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 12, y - 24, w + 40, h + 24);
    ctx.clip();
    for (const [levels, colour, words] of lines) {
      ctx.beginPath();
      for (let k = 0; k <= last; k += 1) {
        ctx.lineTo(at(k * DT), up(levels[k]));
        if (levels[k] > top * 1.2) break;
      }
      ctx.strokeStyle = css(colour, 0.2);
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = css(colour);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // its name: where the one without room leaves the drawing, and at the end of the other
      if (this.shown < SPAN.compare) continue;
      if (levels === free) {
        const out = levels.findIndex((c) => c > top);
        if (out > 0) label(ctx, words, Math.min(at(out * DT) + 8, x + w - 30), y + 2, { size: this.size, colour, align: "left" });
      } else {
        label(ctx, words, x + w, up(levels[last]) + 16, { size: this.size, colour, align: "right" });
      }
    }
    ctx.restore();
    this.grip(ctx, x, up(this.start), INK);
  }

  drawProduct(ctx) {
    const { x, y, w, h } = this.plot;
    const bar = 16;                                  // the bar of the two factors, under the drawing
    const floor = y + h - bar - 26;
    const top = alpha / 4 / 0.82;
    const at = (c) => x + c * w;
    const up = (r) => floor - (r / top) * (floor - y);
    const c = this.level;
    this.axes(ctx, tr("mathRate"), "", floor);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y - 8, w + 2, floor - y + 8);
    ctx.clip();
    // without room: the straight line alpha c, which leaves the drawing
    ctx.strokeStyle = css(GROWTH, 0.6);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(at(0), up(0));
    ctx.lineTo(at(1), up(alpha));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    label(ctx, "α c", at(top / alpha) - 8, y + 4, { size: this.size, colour: GROWTH, alpha: 0.85, align: "right" });
    ctx.beginPath();
    for (let k = 0; k <= 50; k += 1) ctx.lineTo(at(k / 50), up(rate(k / 50)));
    const fill = ctx.createLinearGradient(0, y, 0, floor);
    fill.addColorStop(0, css(GROWTH, 0.3));
    fill.addColorStop(1, css(GROWTH, 0.03));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = css(GROWTH);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    label(ctx, "α c (1 − c)", at(0.5), up(alpha / 4) - 13, { size: this.size, colour: GROWTH });
    // the level, as the two pieces of one bar: what there is, and the room that is left
    const low = floor + 8;
    ctx.fillStyle = css(GROWTH, 0.85);
    ctx.fillRect(at(0), low, at(c) - at(0), bar);
    ctx.fillStyle = css(ROOM, 0.85);
    ctx.fillRect(at(c), low, at(1) - at(c), bar);
    if (c > 0.08) text(ctx, "c", at(c / 2), low + bar + 12, { size: this.size, colour: GROWTH });
    if (c < 0.8) text(ctx, "1 − c", at((1 + c) / 2), low + bar + 12, { size: this.size, colour: ROOM });
    ctx.strokeStyle = css(INK, 0.5);
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(at(c), low);
    ctx.lineTo(at(c), up(rate(c)));
    ctx.stroke();
    ctx.setLineDash([]);
    arrow(ctx, at(c), floor, at(c), up(rate(c)), GROWTH, 4);
    this.grip(ctx, at(c), up(rate(c)), GROWTH);
  }

  drawBalance(ctx) {
    const { x, y, w, h } = this.plot;
    const lowest = rate(MOST);                       // the growth is negative above 1
    const top = alpha / 4 / 0.8;
    const floor = y + h * (top / (top - lowest));    // where the growth is zero: the line of the levels
    const at = (c) => x + (c / MOST) * w;
    const up = (r) => floor - (r / top) * (floor - y);
    const c = this.level;
    this.axes(ctx, tr("mathRate"), tr("mathLevel"), floor);
    ctx.beginPath();
    for (let k = 0; k <= 65; k += 1) ctx.lineTo(at((k / 65) * MOST), up(rate((k / 65) * MOST)));
    ctx.strokeStyle = css(GROWTH, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
    // where it goes from each level, and how fast
    for (let k = 1; k < 26; k += 1) {
      const level = k * 0.05;
      const push = rate(level);
      if (Math.abs(level - 1) < 0.01) continue;
      const reach = Math.sign(push) * (5 + 13 * Math.min(1, Math.abs(push) / (alpha / 4)));
      arrow(ctx, at(level) - reach / 2, floor, at(level) + reach / 2, floor, push > 0 ? GROWTH : ROOM, 2);
    }
    // the two levels where nothing changes: 0, which it leaves (hollow), and 1, to which it comes back (full)
    for (const [level, full] of [[0, false], [1, true]]) {
      ctx.fillStyle = full ? css(INK) : "rgb(0,33,71)";
      ctx.strokeStyle = css(INK);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(at(level), floor, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      text(ctx, String(level), at(level), floor + 19, { size: this.size, alpha: 0.9 });
    }
    ctx.strokeStyle = css(INK, 0.4);
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(at(c), floor);
    ctx.lineTo(at(c), up(rate(c)));
    ctx.stroke();
    ctx.setLineDash([]);
    this.grip(ctx, at(c), floor, c > 1 ? ROOM : GROWTH);
  }
}
