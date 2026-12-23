/* Stage 2, the first step · why anything spreads at all: two rooms joined by a gap, and dots that wander
   with no aim. A dot goes straight for a moment, forgets where it was going, and starts again in any
   direction; the walls send it back. Nothing in the sum compares the two rooms: that more dots cross from
   the fuller one comes out by itself. A tap on a room lets a handful of dots fall there. */
import { concColour, CHANGE, css, INK, SPREAD } from "./colour.js";
import { lessMotion } from "./dom.js";
import { createLoop } from "./loop.js";
import { atMost, arrow, prepare, text, wordSize } from "./vessel.js";

const SPEED = 1;             // room widths per second (each room is 1 x 1)
const FORGETS = 3;           // times per second that a dot takes a new direction
const GAP = 0.6;             // of the height of the wall
const HANDFUL = 60;
const MOST = 240;
const LOPSIDED = 0.3;        // the rooms differ by more than this part of the dots: they are uneven
const EVEN = 0.1;            // and by less than this: as good as even
const TRAIL = 70;            // how many of its last places the followed dot shows

export class Crowd {
  /* onChange(state): "idle" (one dot alone), "flow" (one room has more) or "even". */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.rooms = { x: 0, y: 0, side: 1 };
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
    this.dots = [{ x: 0.5, y: 0.5, way: 0.6 }];
    this.trail = [];
    this.lead = 0;             // how many more there are on the left, smoothed: the green arrow
    this.state = "idle";
  }

  pour(room) {
    const count = Math.min(HANDFUL, MOST - this.dots.length);
    for (let k = 0; k < count; k += 1) {
      const far = 0.3 * Math.sqrt(Math.random());
      const angle = Math.random() * 2 * Math.PI;
      this.dots.push({
        x: room + 0.5 + far * Math.cos(angle),
        y: 0.5 + far * Math.sin(angle),
        way: Math.random() * 2 * Math.PI,
      });
    }
    this.judge();
    this.onChange(this.state);
    this.draw();
    this.loop.start();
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
    for (const dot of this.dots) {
      if (Math.random() < FORGETS * seconds) dot.way = Math.random() * 2 * Math.PI;
      const x = dot.x + SPEED * seconds * Math.cos(dot.way);
      const y = dot.y + SPEED * seconds * Math.sin(dot.way);
      const crosses = (x < 1) !== (dot.x < 1);
      if (y < 0 || y > 1) dot.way = -dot.way;
      else dot.y = y;
      if (x < 0 || x > 2 || (crosses && Math.abs(dot.y - 0.5) > GAP / 2)) dot.way = Math.PI - dot.way;
      else dot.x = x;
    }
    const [left, right] = this.counts();
    this.lead += (left - right - this.lead) * Math.min(1, 6 * seconds);
    this.trail.push([this.dots[0].x, this.dots[0].y]);
    if (this.trail.length > TRAIL) this.trail.shift();
    this.judge();
    this.draw();
    this.onChange(this.state);
    return true;
  }

  pause() {
    this.loop.stop();
  }

  /* The dot alone wanders by itself, unless the reader has asked for less motion. */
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
    const y = head + Math.max(0, (h - head - foot - side) / 2);
    this.rooms = { x, y, side };
    const counts = this.counts();
    const alone = this.state === "idle";

    counts.forEach((count, k) => {
      const share = count / (HANDFUL * 2);
      ctx.fillStyle = css(concColour(share), alone ? 0.06 : 0.08 + 0.2 * Math.min(1, share));
      ctx.fillRect(x + k * side, y, side, side);
      if (!alone) text(ctx, String(count), x + (k + 0.5) * side, y - 15, { size: 21 });
    });
    ctx.strokeStyle = css(INK, 0.6);
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x, y, 2 * side, side);
    const wall = (side * (1 - GAP)) / 2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + side, y);
    ctx.lineTo(x + side, y + wall);
    ctx.moveTo(x + side, y + side - wall);
    ctx.lineTo(x + side, y + side);
    ctx.stroke();

    const size = Math.max(2.4, side / 90);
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
    ctx.arc(x + this.dots[0].x * side, y + this.dots[0].y * side, size * 1.7, 0, Math.PI * 2);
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
