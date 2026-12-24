/* Stage 2 · how long it takes to get far, from one collision to the next: a drop of particles let go in the middle
   of a room. Every one goes straight until it hits a wall or one of the molecules in grey, much heavier, which do
   not move (collide.js); that alone makes the crowd of them follow the diffusion equation. They do not hit each
   other: all at one point, they would burst. The green circle holds half of them. A clock runs over the room, and
   when the circle gets to each of the two rings, the second one twice as far, the time stays written on the ring.
   Then the room becomes a piece of the brain: three regions, one in the middle and one on each ring, and the two
   fibres that join them. Twice as far, four times as slow: the fibre to the far one is four times as thin, which is
   how the model weighs a connection (its number of fibres over its length squared). */
import { hit } from "./collide.js";
import { CHANGE, css, INK, SPREAD } from "./colour.js";
import { lessMotion, numberText } from "./dom.js";
import { createLoop } from "./loop.js";
import { atMost, prepare, text, wordSize } from "./vessel.js";

const DOTS = 1000;
const RINGS = 2;
// lengths are in radii of the first ring
const HALF = 3;                                // from the middle of the room to its nearest walls
const WIDEST = 1.5;                            // the room is at most this many times as wide as it is high, or the reverse
const HEAVY = 0.05;                            // the radius of a grey molecule
const LIGHT = 0.022;                           // that of a particle
const APART = 2 * (HEAVY + LIGHT) + 0.01;      // between two grey ones, at least: a particle fits, and is never caught
const PER_SQUARE = 22;                         // grey ones in a square of side 1: from one hit to the next, about 0.3
const PACE = 2.8;                              // the speed of the particles, per second: the second ring takes some 8 s
const CELL = APART + 0.01;                     // the grey ones are looked up in squares of about this side
const READ = 2.5;                              // seconds between the arrival and the fibres: the key idea is read first (.lesson in alzheimers.css)
const GROW = 1.2;                              // seconds that the fibres take to come out
const THICK = 0.24;                            // the width of the near fibre, on the same scale as the lengths
const REGION = 0.17;                           // the radius of a region
const TRAIL = 70;                              // how many of its last places the followed one shows, as in crowd.js

export class Cloud {
  /* onChange(state): "idle", "run" or "rest" (the circle has got to the last ring). */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.room = [2 * HALF, 2 * HALF];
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
    this.dots = Array.from({ length: DOTS }, () => {
      const way = Math.random() * 2 * Math.PI;
      return { x: 0, y: 0, vx: PACE * Math.cos(way), vy: PACE * Math.sin(way) };
    });
    this.fill();
    this.trail = [];
    this.radius = 0;               // of the green circle
    this.reached = [];             // when it got to each ring
    this.time = 0;
    this.after = 0;                // seconds since the circle got to the last ring
    this.state = "idle";
  }

  /* The grey molecules, all over the room but in its middle, where the particles are let go. */
  fill() {
    const [wide, high] = this.room;
    this.columns = Math.floor(wide / CELL);
    this.rows = Math.floor(high / CELL);
    this.cells = Array.from({ length: this.columns * this.rows }, () => []);
    this.others = [];
    const count = Math.round(wide * high * PER_SQUARE);
    for (let tries = 0; this.others.length < count && tries < 60 * count; tries += 1) {
      const x = (Math.random() - 0.5) * (wide - 2 * HEAVY);
      const y = (Math.random() - 0.5) * (high - 2 * HEAVY);
      if (Math.hypot(x, y) < APART || this.near(x, y, APART)) continue;
      this.others.push({ x, y });
      this.cells[this.column(x) + this.columns * this.row(y)].push({ x, y });
    }
  }

  column(x) {
    return Math.min(this.columns - 1, Math.max(0, Math.floor((x / this.room[0] + 0.5) * this.columns)));
  }

  row(y) {
    return Math.min(this.rows - 1, Math.max(0, Math.floor((y / this.room[1] + 0.5) * this.rows)));
  }

  /* The way [dx, dy] from (x, y) to a grey one nearer than `reach`, or null. */
  near(x, y, reach) {
    const [i, j] = [this.column(x), this.row(y)];
    for (let row = Math.max(0, j - 1); row <= Math.min(this.rows - 1, j + 1); row += 1) {
      for (let column = Math.max(0, i - 1); column <= Math.min(this.columns - 1, i + 1); column += 1) {
        for (const other of this.cells[column + this.columns * row]) {
          const dx = other.x - x;
          const dy = other.y - y;
          if (dx * dx + dy * dy < reach * reach) return [dx, dy];
        }
      }
    }
    return null;
  }

  /* The particles go on for dt seconds. */
  step(dt) {
    const right = this.room[0] / 2 - LIGHT;
    const bottom = this.room[1] / 2 - LIGHT;
    for (const dot of this.dots) {
      dot.x += dot.vx * dt;
      dot.y += dot.vy * dt;
      if (Math.abs(dot.x) > right) dot.vx = -Math.sign(dot.x) * Math.abs(dot.vx);
      if (Math.abs(dot.y) > bottom) dot.vy = -Math.sign(dot.y) * Math.abs(dot.vy);
      const met = this.near(dot.x, dot.y, HEAVY + LIGHT);
      if (!met) continue;
      const back = 2 * hit(...met, dot.vx, dot.vy);        // twice: what it hits is so heavy that it sends all of it back
      dot.vx -= back * met[0];
      dot.vy -= back * met[1];
    }
  }

  release() {
    this.clear();
    this.state = "run";
    this.onChange(this.state);
    this.loop.start();
  }

  move(seconds) {
    if (this.state === "idle") return false;
    if (this.state === "rest") {
      this.after += seconds;
      this.draw();
      return this.after < READ + GROW;
    }
    this.time += seconds;
    const pieces = Math.max(1, Math.ceil((PACE * seconds) / LIGHT));      // short: none jumps over a grey one
    for (let k = 0; k < pieces; k += 1) this.step(seconds / pieces);
    this.trail.push([this.dots[0].x, this.dots[0].y]);
    if (this.trail.length > TRAIL) this.trail.shift();
    this.radius = this.dots.map((dot) => Math.hypot(dot.x, dot.y)).sort((a, b) => a - b)[DOTS / 2];
    if (this.radius >= this.reached.length + 1) this.reached.push(this.time);
    if (this.reached.length === RINGS) this.state = "rest";
    this.draw();
    this.onChange(this.state);
    return true;
  }

  pause() {
    this.loop.stop();
  }

  resume() {
    this.draw();
    if (this.state === "run" || (this.state === "rest" && this.after < READ + GROW)) this.loop.start();
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const head = 12 + 1.5 * wordSize(21);              // over the room: the clock
    const [right, bottom] = [w - 6, h - head - 6];
    if (this.state === "idle") {                       // the room takes the shape of the place it has
      const shape = Math.min(WIDEST, Math.max(1 / WIDEST, right / bottom));
      const room = [2 * HALF * Math.max(1, shape), 2 * HALF * Math.max(1, 1 / shape)];
      if (room.some((side, k) => Math.abs(side - this.room[k]) > 0.01)) {
        this.room = room;
        this.fill();
      }
    }
    const [wide, high] = this.room;
    // how far the fibres have come out: 0, only particles; 1, whole, and the particles faint behind them
    let out = Math.min(1, Math.max(0, (this.after - READ) / GROW));
    if (lessMotion()) out = Math.ceil(out);
    const faint = 1 - 0.75 * out;
    const whole = Math.min(right / wide, bottom / high, atMost(560) / high);      // the scale that shows the whole room
    const unit = whole * (1 + 0.27 * out);                                        // and closer, for the fibres
    const cx = w / 2;
    const cy = head + bottom / 2;
    const top = cy - (high * whole) / 2;
    const seconds = (time) => `${numberText(time, 1)} s`;
    const disc = (x, y, r) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); };

    ctx.strokeStyle = css(INK, 0.6);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.rect(cx - (wide * whole) / 2, top, wide * whole, high * whole);
    ctx.stroke();
    if (this.state === "run") text(ctx, seconds(this.time), cx, top - 16, { size: 21, colour: SPREAD });
    ctx.save();
    ctx.clip();
    ctx.fillStyle = css(INK, 0.17 * faint);
    ctx.beginPath();
    for (const other of this.others) disc(cx + other.x * unit, cy + other.y * unit, HEAVY * unit);
    ctx.fill();
    // the two rings: dashed until the circle gets to them
    const rings = () => {
      for (let k = 1; k <= RINGS; k += 1) {
        const there = this.reached.length >= k;
        ctx.strokeStyle = css(INK, there ? 0.95 : 0.7);
        ctx.lineWidth = there ? 2 : 1.6;
        ctx.setLineDash(there ? [] : [5, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, k * unit, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    };
    const size = Math.max(1.5, LIGHT * unit);
    if (this.state === "idle") {
      rings();
      ctx.fillStyle = css(CHANGE, 0.9);
      ctx.beginPath();
      disc(cx, cy, size * 3.5);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.fillStyle = css(CHANGE, 0.9 * faint);
    ctx.beginPath();
    for (const dot of this.dots) disc(cx + dot.x * unit, cy + dot.y * unit, size);
    ctx.fill();
    // the one that is followed, and where it has been
    ctx.lineWidth = 1.6;
    ctx.lineJoin = "round";
    for (let k = 1; k < this.trail.length; k += 1) {
      ctx.strokeStyle = css(INK, ((0.75 * k) / this.trail.length) * (1 - out));
      ctx.beginPath();
      ctx.moveTo(cx + this.trail[k - 1][0] * unit, cy + this.trail[k - 1][1] * unit);
      ctx.lineTo(cx + this.trail[k][0] * unit, cy + this.trail[k][1] * unit);
      ctx.stroke();
    }
    ctx.fillStyle = css(INK, 1 - out);
    ctx.beginPath();
    disc(cx + this.dots[0].x * unit, cy + this.dots[0].y * unit, size * 1.7);
    ctx.fill();

    rings();
    ctx.strokeStyle = css(SPREAD);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, this.radius * unit, 0, Math.PI * 2);
    ctx.stroke();
    if (out > 0) {
      [[-1, THICK], [2, THICK / 4]].forEach(([end, width]) => {      // the near one to the left, the far one to the right
        ctx.strokeStyle = css(INK);
        ctx.lineWidth = width * unit;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + end * out * unit, cy);
        ctx.stroke();
      });
      ctx.fillStyle = css(CHANGE);
      ctx.beginPath();
      disc(cx, cy, REGION * unit);
      if (out === 1) for (const end of [-1, 2]) disc(cx + end * unit, cy, REGION * unit);
      ctx.fill();
    }
    this.reached.forEach((time, k) => {
      const [y, half, tall] = [cy - (k + 1) * unit, 1.25 * wordSize(19), 0.62 * wordSize(19)];
      ctx.fillStyle = "rgb(0,33,71)";
      ctx.beginPath();
      ctx.roundRect(cx - half, y - tall, 2 * half, 2 * tall, tall);
      ctx.fill();
      text(ctx, seconds(time), cx, y + 1, { size: 19, colour: SPREAD });
    });
    ctx.restore();
  }
}
