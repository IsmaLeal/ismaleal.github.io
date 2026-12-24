/* Stage 2, the first step · why anything spreads at all: two rooms joined by a gap, and molecules in them.
   A molecule goes straight until it hits a wall or another molecule, as a billiard ball: alone, only the walls
   turn it. Nothing in the sum compares the two rooms: that more dots cross from
   the fuller one comes out by itself. A tap on a room lets a handful of dots fall there. */
import { hit } from "./collide.js";
import { concColour, CHANGE, css, INK, SPREAD } from "./colour.js";
import { lessMotion } from "./dom.js";
import { createLoop } from "./loop.js";
import { atMost, arrow, onComputer, prepare, text, wordSize } from "./vessel.js";

const SPEED = 1;             // room widths per second (each room is 1 wide, and this.tall high)
const SIZE = 1 / 70;         // the radius of a dot, in room widths; they hit each other where they are seen to touch
const FOLLOWED = 1.7;        // the dot that is followed is this much larger
const GAP = 0.6;             // of the height of the wall
const TALLEST = 1.7;         // a room on a computer: up to this much taller than wide, to fill the height
const HANDFUL = 100;
const MOST = 401;            // four handfuls and the dot that was alone
const LOPSIDED = 0.3;        // the rooms differ by more than this part of the dots: they are uneven
const EVEN = 0.1;            // and by less than this: as good as even
const TRAIL = 70;            // how many of its last places the followed dot shows

export class Crowd {
  /* onChange(state): "idle" (one dot alone), "flow" (one room has more) or "even". */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.rooms = { x: 0, y: 0, side: 1 };
    this.tall = 1;
    this.loop = createLoop((seconds) => this.move(seconds));
    this.clear();
    canvas.addEventListener("pointerdown", (event) => {
      const x = event.clientX - canvas.getBoundingClientRect().left;
      this.pour(x < this.rooms.x + this.rooms.side ? 0 : 1);
    });
    canvas.addEventListener("keydown", (event) => {
      const room = { ArrowLeft: 0, ArrowRight: 1 }[event.key];
      if (room === undefined) return;
      event.preventDefault();
      this.pour(room);
    });
  }

  /* Back to one dot alone: the first of the list, the one that is followed. */
  clear() {
    this.dots = [{ x: 0.5, y: this.tall / 2, vx: SPEED * Math.cos(0.6), vy: SPEED * Math.sin(0.6), r: SIZE * FOLLOWED }];
    this.trail = [];
    this.lead = 0;             // how many more there are on the left, smoothed: the green arrow
    this.state = "idle";
  }

  pour(room) {
    const count = Math.min(HANDFUL, MOST - this.dots.length);
    for (let k = 0; k < count; k += 1) {
      const way = Math.random() * 2 * Math.PI;
      this.dots.push({ ...this.freePlace(room), vx: SPEED * Math.cos(way), vy: SPEED * Math.sin(way), r: SIZE });
    }
    this.judge();
    this.onChange(this.state);
    this.draw();
    this.loop.start();
  }

  /* A place near the middle of a room where a new dot is on no other one; further out if there is none. */
  freePlace(room) {
    for (let tries = 0; ; tries += 1) {
      const far = Math.min(0.48, 0.3 + tries / 1000) * Math.sqrt(Math.random());
      const angle = Math.random() * 2 * Math.PI;
      const x = room + 0.5 + far * Math.cos(angle);
      const y = this.tall / 2 + far * Math.sin(angle);
      if (tries > 2000 || this.dots.every((dot) => Math.hypot(dot.x - x, dot.y - y) > dot.r + SIZE)) return { x, y };
    }
  }

  /* How many dots there are in each room. */
  counts() {
    const left = this.dots.filter((dot) => dot.x < 1).length;
    return [left, this.dots.length - left];
  }

  judge() {
    if (this.dots.length < HANDFUL) return;
    const [left, right] = this.counts();
    const uneven = Math.abs(left - right) / this.dots.length;
    if (uneven > LOPSIDED) this.state = "flow";
    else if (uneven < EVEN || this.state === "idle") this.state = "even";
  }

  move(seconds) {
    // pieces of time so short that no dot goes further than half its size in one: none jumps over another
    const fastest = Math.max(...this.dots.map((dot) => Math.hypot(dot.vx, dot.vy)));
    const pieces = Math.max(1, Math.ceil((fastest * seconds) / (SIZE / 2)));
    for (let k = 0; k < pieces; k += 1) this.step(seconds / pieces);
    const [left, right] = this.counts();
    this.lead += (left - right - this.lead) * Math.min(1, 6 * seconds);
    this.trail.push([this.dots[0].x, this.dots[0].y]);
    if (this.trail.length > TRAIL) this.trail.shift();
    this.judge();
    this.draw();
    this.onChange(this.state);
    return true;
  }

  step(dt) {
    const { dots, tall } = this;
    for (const dot of dots) {
      dot.x += dot.vx * dt;
      dot.y += dot.vy * dt;
      if (dot.x < dot.r) dot.vx = Math.abs(dot.vx); else if (dot.x > 2 - dot.r) dot.vx = -Math.abs(dot.vx);
      if (dot.y < dot.r) dot.vy = Math.abs(dot.vy); else if (dot.y > tall - dot.r) dot.vy = -Math.abs(dot.vy);
      // the wall between the rooms, from both sides, and its two ends at the gap
      const half = (GAP * tall) / 2;
      const middle = tall / 2;
      const nearest = Math.abs(dot.y - middle) >= half ? dot.y : middle + (dot.y < middle ? -half : half);
      const [dx, dy] = [1 - dot.x, nearest - dot.y];
      if (dx * dx + dy * dy < dot.r * dot.r) {
        const back = 2 * hit(dx, dy, dot.vx, dot.vy);
        dot.vx -= back * dx;
        dot.vy -= back * dy;
      }
    }
    // from left to right, each one is compared only with those near it
    const row = [...dots].sort((a, b) => a.x - b.x);
    const reach = SIZE * (1 + FOLLOWED);
    for (let i = 0; i < row.length; i += 1) {
      const a = row[i];
      for (let j = i + 1; j < row.length && row[j].x - a.x < reach; j += 1) {
        const b = row[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const touch = a.r + b.r;
        if (dx * dx + dy * dy >= touch * touch) continue;
        const given = hit(dx, dy, a.vx - b.vx, a.vy - b.vy);
        a.vx -= given * dx;
        a.vy -= given * dy;
        b.vx += given * dx;
        b.vy += given * dy;
      }
    }
  }

  pause() {
    this.loop.stop();
  }

  /* The rooms take another height: what is in them keeps its place in it. */
  stretch(tall) {
    if (Math.abs(tall - this.tall) < 0.001) return;
    for (const dot of this.dots) dot.y = Math.min(tall - dot.r, Math.max(dot.r, (dot.y * tall) / this.tall));
    this.trail = this.trail.map(([x, y]) => [x, (y * tall) / this.tall]);
    this.tall = tall;
  }

  /* The dot alone moves by itself, unless the reader has asked for less motion. */
  resume() {
    this.draw();
    if (this.dots.length > 1 || !lessMotion()) this.loop.start();
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const line = wordSize(18);
    const head = 28 + 2.2 * line;                      // over the rooms: the counts, and their subtraction
    const foot = 6;
    const side = Math.max(60, Math.min((w - 12) / 2, h - head - foot, atMost(330)));
    const x = w / 2 - side;
    this.stretch(onComputer() ? Math.min(TALLEST, Math.max(1, (h - head - foot) / side)) : 1);
    const high = side * this.tall;
    const y = head + Math.max(0, (h - head - foot - high) / 2);
    this.rooms = { x, y, side };
    const counts = this.counts();
    const alone = this.state === "idle";

    counts.forEach((count, k) => {
      const share = count / (HANDFUL * 2);
      ctx.fillStyle = css(concColour(share), alone ? 0.06 : 0.08 + 0.2 * Math.min(1, share));
      ctx.fillRect(x + k * side, y, side, high);
      if (!alone) text(ctx, String(count), x + (k + 0.5) * side, y - 15, { size: 21 });
    });
    ctx.strokeStyle = css(INK, 0.6);
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x, y, 2 * side, high);
    const wall = (high * (1 - GAP)) / 2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + side, y);
    ctx.lineTo(x + side, y + wall);
    ctx.moveTo(x + side, y + high - wall);
    ctx.lineTo(x + side, y + high);
    ctx.stroke();

    const size = side * SIZE;
    ctx.fillStyle = css(CHANGE, 0.9);
    for (const dot of this.dots.slice(1)) {
      ctx.beginPath();
      ctx.arc(x + dot.x * side, y + dot.y * side, size, 0, Math.PI * 2);
      ctx.fill();
    }
    // the dot that is followed, and where it has been
    ctx.lineWidth = 1.6;
    ctx.lineJoin = "round";
    for (let k = 1; k < this.trail.length; k += 1) {
      ctx.strokeStyle = css(INK, (0.75 * k) / this.trail.length);
      ctx.beginPath();
      ctx.moveTo(x + this.trail[k - 1][0] * side, y + this.trail[k - 1][1] * side);
      ctx.lineTo(x + this.trail[k][0] * side, y + this.trail[k][1] * side);
      ctx.stroke();
    }
    ctx.fillStyle = css(INK);
    ctx.beginPath();
    ctx.arc(x + this.dots[0].x * side, y + this.dots[0].y * side, size * FOLLOWED, 0, Math.PI * 2);
    ctx.fill();
    if (alone) return;

    // between the two counts, their subtraction, and an arrow as long as what is left of it
    const [more, less] = [Math.max(...counts), Math.min(...counts)];
    const middle = x + side;
    text(ctx, `${more} − ${less} = ${more - less}`, middle, y - 15 - 1.5 * line, { size: 18, colour: SPREAD });
    const half = (this.lead / this.dots.length) * (side / 2 - 1.6 * line);
    arrow(ctx, middle - half, y - 15, middle + half, y - 15, SPREAD, 5);
  }
}
