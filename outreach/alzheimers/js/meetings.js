/* Stage 3, the first step · why the misfolded ones multiply: a box of proteins that go straight until they hit
   a wall or each other (collide.js, as in crowd.js), well folded (blue rings) and misfolded (pink). A well
   folded one that hits a misfolded one misfolds too. Beside the box, how many are misfolded over time. */
import { hit } from "./collide.js";
import { css, GROWTH, INK, ROOM } from "./colour.js";
import { tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { atMost, prepare, text } from "./vessel.js";

const COUNT = 140;
const RADIUS = 0.012;              // of a protein, in box widths; they hit each other where they are seen to touch
const SPEED = 0.18;                // box widths per second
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
    this.proteins = [];
    while (this.proteins.length < COUNT) {
      const [x, y] = [0, 0].map(() => RADIUS + Math.random() * (1 - 2 * RADIUS));
      if (this.proteins.some((p) => Math.hypot(p.x - x, p.y - y) < 2 * RADIUS)) continue;
      const way = Math.random() * 2 * Math.PI;
      this.proteins.push({ x, y, vx: SPEED * Math.cos(way), vy: SPEED * Math.sin(way), bad: false, since: -1 });
    }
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
    // pieces of time so short that no protein goes further than half its radius in one: none jumps over another
    const fastest = Math.max(...this.proteins.map((p) => Math.hypot(p.vx, p.vy)));
    const pieces = Math.max(1, Math.ceil((fastest * seconds) / (RADIUS / 2)));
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
      if (p.x < RADIUS) p.vx = Math.abs(p.vx); else if (p.x > 1 - RADIUS) p.vx = -Math.abs(p.vx);
      if (p.y < RADIUS) p.vy = Math.abs(p.vy); else if (p.y > 1 - RADIUS) p.vy = -Math.abs(p.vy);
    }
    // from left to right, each one is compared only with those near it
    const row = [...this.proteins].sort((a, b) => a.x - b.x);
    for (let i = 0; i < row.length; i += 1) {
      const a = row[i];
      for (let j = i + 1; j < row.length && row[j].x - a.x < 2 * RADIUS; j += 1) {
        const b = row[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (dx * dx + dy * dy >= 4 * RADIUS * RADIUS) continue;
        const given = hit(dx, dy, a.vx - b.vx, a.vy - b.vy);
        a.vx -= given * dx;
        a.vy -= given * dy;
        b.vx += given * dx;
        b.vy += given * dy;
        if (a.bad === b.bad) continue;
        const spoiled = a.bad ? b : a;
        spoiled.bad = true;
        spoiled.since = this.time;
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
    // the curve goes beside the box, or under it, also where beside it the box would be tiny. On a wide
    // canvas always beside: it must not change places when the canvas gets lower (the yellow box, .lesson)
    const beside = w > 560 || (w > 1.25 * h && w > 320);
    const under = beside ? 0 : Math.min(150, h * 0.36);
    const side = beside ? Math.min(h - 8, w * 0.52, w - 206, atMost(480)) : Math.min(w - 8, h - under - 34);
    const across = beside ? Math.min(w - side - 60, atMost(400)) : 0;
    const x = beside ? (w - side - across - 48) / 2 : (w - side) / 2;
    const y = beside ? (h - side) / 2 : 4;
    this.box = { x, y, side };
    this.drawBox(ctx);
    if (beside) {
      const tall = Math.min(side - 56, across * 0.8);
      this.drawTime(ctx, { x: x + side + 48, y: y + (side - tall) / 2, w: across, h: tall });
    } else {
      const top = y + side + 30;
      this.drawTime(ctx, { x: 12, y: top, w: w - 24, h: h - top - 24 });
    }
  }

  drawBox(ctx) {
    const { x, y, side } = this.box;
    ctx.fillStyle = css(INK, 0.035);
    ctx.fillRect(x, y, side, side);
    ctx.strokeStyle = css(INK, 0.55);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, y, side, side);
    const size = side * RADIUS;
    for (const p of this.proteins) {
      const [px, py] = [x + p.x * side, y + p.y * side];
      ctx.beginPath();
      ctx.arc(px, py, p.bad ? size : size - 0.8, 0, Math.PI * 2);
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

  /* The share of misfolded ones over time. */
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
  }
}
