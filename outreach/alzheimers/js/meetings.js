/* Stage 3, the first step · where c (1 - c) comes from: a box of proteins that go about at random, well folded
   (blue rings) and misfolded (pink). When one of each meet, the well folded one misfolds too; any other
   meeting changes nothing. Beside it, how many are misfolded over time, and the rectangle whose sides are
   the share of each kind: its area is c (1 - c), the part of all the meetings that count (one half of it:
   the pair may come in either order).
   At the end, the dashed line is the equation dc/dt = r c (1 - c), with the r of the box: how many others a
   protein meets in a second (2 x TOUCH x the mean speed of one against another, 4/pi x SPEED, x COUNT). */
import { css, GROWTH, INK, ROOM } from "./colour.js";
import { numberText, tr } from "./dom.js";
import { logistic } from "./line.js";
import { createLoop } from "./loop.js";
import { atMost, prepare, text } from "./vessel.js";

const COUNT = 140;
const TOUCH = 0.012;               // two proteins this close, in box widths, have met
const SPEED = 0.26;                // box widths per second
const RATE = 2 * TOUCH * (4 / Math.PI) * SPEED * COUNT;
const LONGEST_STEP = 0.01;         // seconds: shorter than it takes to pass by another without touching it
const FLASH = 0.5;                 // seconds that a new one shines
const SPAN = 12;                   // seconds that the drawing over time holds

export class Meetings {
  /* onChange(state, share): "idle", "run" or "full". */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.box = { x: 0, y: 0, side: 1 };
    this.loop = createLoop((seconds) => this.move(seconds));
    this.clear();
    canvas.addEventListener("pointerdown", (event) => {
      const frame = canvas.getBoundingClientRect();
      const x = (event.clientX - frame.left - this.box.x) / this.box.side;
      const y = (event.clientY - frame.top - this.box.y) / this.box.side;
      this.spoil(x, y);
    });
    canvas.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      this.spoil(0.5, 0.5);
    });
  }

  clear() {
    this.proteins = Array.from({ length: COUNT }, () => {
      const way = Math.random() * 2 * Math.PI;
      return { x: Math.random(), y: Math.random(), vx: SPEED * Math.cos(way), vy: SPEED * Math.sin(way), bad: false, since: -1 };
    });
    this.time = 0;
    this.past = [[0, 0]];
    this.state = "idle";
  }

  share() {
    return this.proteins.filter((p) => p.bad).length / COUNT;
  }

  /* The reader misfolds the protein nearest to (x, y). After a full box, everything begins again. */
  spoil(x, y) {
    if (this.state === "full") this.clear();
    const far = (p) => (p.bad ? Infinity : Math.hypot(p.x - x, p.y - y));
    const nearest = this.proteins.reduce((a, b) => (far(b) < far(a) ? b : a));
    nearest.bad = true;
    nearest.since = this.time;
    if (this.state === "idle") { this.time = 0; nearest.since = 0; this.past = []; }
    this.past.push([this.time, this.share()]);
    this.state = "run";
    this.draw();
    this.onChange(this.state, this.share());
    this.loop.start();
  }

  move(seconds) {
    const pieces = Math.max(1, Math.ceil(seconds / LONGEST_STEP));
    for (let k = 0; k < pieces; k += 1) this.step(seconds / pieces);
    if (this.state === "run") {
      this.past.push([this.time, this.share()]);
      if (this.share() === 1) this.state = "full";
    }
    this.draw();
    this.onChange(this.state, this.share());
    return true;
  }

  step(dt) {
    this.time += dt;
    for (const p of this.proteins) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 0) p.vx = Math.abs(p.vx); else if (p.x > 1) p.vx = -Math.abs(p.vx);
      if (p.y < 0) p.vy = Math.abs(p.vy); else if (p.y > 1) p.vy = -Math.abs(p.vy);
    }
    const well = this.proteins.filter((p) => !p.bad);
    const bad = this.proteins.filter((p) => p.bad);
    for (const p of well) {
      if (bad.some((q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2 < TOUCH * TOUCH)) {
        p.bad = true;
        p.since = this.time;
      }
    }
  }

  pause() {
    this.loop.stop();
  }

  /* `quiet`: the reader has asked for less motion, and nothing moves until the first tap. */
  resume(quiet = false) {
    this.draw();
    if (!quiet || this.state !== "idle") this.loop.start();
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    // the two small drawings go beside the box, or under it, also where beside it the box would be tiny
    const beside = w > 1.25 * h && w > 320;
    const under = beside ? 0 : Math.min(150, h * 0.36);
    const side = beside ? Math.min(h - 8, w * 0.52, w - 206, atMost(480)) : Math.min(w - 8, h - under - 34);
    const across = beside ? Math.min(w - side - 60, atMost(330)) : 0;
    const x = beside ? (w - side - across - 48) / 2 : (w - side) / 2;
    const y = beside ? (h - side) / 2 : 4;
    this.box = { x, y, side };
    this.drawBox(ctx);
    if (beside) {
      const tall = (side - 78) / 2;
      this.drawTime(ctx, { x: x + side + 48, y: y + 26, w: across, h: tall });
      this.drawArea(ctx, { x: x + side + 48, y: y + tall + 74, side: Math.min(tall, across) });
    } else {
      const top = y + side + 30;
      const tall = h - top - 24;
      this.drawArea(ctx, { x: 16, y: top, side: tall });
      this.drawTime(ctx, { x: tall + 126, y: top, w: w - tall - 136, h: tall });
    }
  }

  drawBox(ctx) {
    const { x, y, side } = this.box;
    ctx.fillStyle = css(INK, 0.035);
    ctx.fillRect(x, y, side, side);
    ctx.strokeStyle = css(INK, 0.55);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, y, side, side);
    const size = Math.max(3.2, side * 0.0105);
    for (const p of this.proteins) {
      const [px, py] = [x + p.x * side, y + p.y * side];
      ctx.beginPath();
      ctx.arc(px, py, p.bad ? size * 1.15 : size, 0, Math.PI * 2);
      if (!p.bad) {
        ctx.strokeStyle = css(ROOM, 0.9);
        ctx.lineWidth = 1.7;
        ctx.stroke();
        continue;
      }
      ctx.fillStyle = css(GROWTH);
      ctx.fill();
      const age = (this.time - p.since) / FLASH;
      if (age > 1) continue;
      ctx.strokeStyle = css(GROWTH, 1 - age);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, size * (1.5 + 4 * age), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  /* The share of misfolded ones over time, and at the end the equation, through the same half-way point. */
  drawTime(ctx, { x, y, w, h }) {
    const span = Math.max(SPAN, this.past[this.past.length - 1][0]);
    const at = (t) => x + (t / span) * w;
    const up = (c) => y + h * (1 - c);
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
    text(ctx, tr("meetBad"), x - 2, y - 15, { size: 16, colour: GROWTH, align: "left" });
    text(ctx, tr("growthTimeAxis"), x + w, y + h + 14, { size: 16, alpha: 0.75, align: "right" });
    if (this.state === "idle") return;
    ctx.beginPath();
    for (const [t, c] of this.past) ctx.lineTo(at(t), up(c));
    ctx.strokeStyle = css(GROWTH);
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.stroke();
    if (this.state !== "full") return;
    const [half, level] = this.past.find(([, c]) => c >= 0.5);
    ctx.beginPath();
    for (let k = 0; k <= 80; k += 1) ctx.lineTo(at((k / 80) * span), up(logistic(level, RATE, (k / 80) * span - half)));
    ctx.strokeStyle = css(INK, 0.9);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /* As wide as there are misfolded ones, as high as there are well folded: a square when they are half and
     half, and that is when it is largest. */
  drawArea(ctx, { x, y, side }) {
    const c = this.share();
    ctx.fillStyle = css(INK, 0.04);
    ctx.fillRect(x, y, side, side);
    // the largest one there can be: half and half
    ctx.strokeStyle = css(INK, 0.45);
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.strokeRect(x, y + side / 2, side / 2, side / 2);
    ctx.setLineDash([]);
    ctx.fillStyle = css(GROWTH, 0.5);
    ctx.fillRect(x, y + side * c, side * c, side * (1 - c));
    ctx.lineCap = "round";
    ctx.lineWidth = 5;
    ctx.strokeStyle = css(ROOM);
    ctx.beginPath();
    ctx.moveTo(x, y + side);
    ctx.lineTo(x, y + side * c);
    ctx.stroke();
    ctx.strokeStyle = css(GROWTH);
    ctx.beginPath();
    ctx.moveTo(x, y + side);
    ctx.lineTo(x + side * c, y + side);
    if (c > 0) ctx.stroke();
    ctx.lineCap = "butt";
    text(ctx, side < 90 ? "c × (1 − c)" : tr("meetArea"), x - 2, y - 15, { size: 16, align: "left" });
    // the two numbers, a line apart at least: on a low canvas the square is lower than two lines
    const apart = Math.max(side * 0.225, 9);
    text(ctx, `${tr("meetWell")} ${numberText(1 - c)}`, x + side + 9, y + side * 0.525 - apart, { size: 16, colour: ROOM, align: "left" });
    text(ctx, `${tr("meetBadShort")} ${numberText(c)}`, x + side + 9, y + side * 0.525 + apart, { size: 16, colour: GROWTH, align: "left" });
  }
}
