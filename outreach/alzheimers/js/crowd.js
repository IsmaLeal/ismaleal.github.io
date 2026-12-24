/* Stage 2, the first step · why anything spreads at all: two rooms joined by a gap, and proteins in them, drawn as
   in the film about folding (misfold.js). The well folded ones are there from the start, and go straight until they
   hit a wall or another protein, as billiard balls. A tap on a room lets a hundred misfolded ones fall there: they
   are the ones that are counted. Nothing in the sum compares the two rooms: that more of them cross from the fuller
   one comes out by itself. Here nobody misfolds anybody: that is the next stage. */
import { hit } from "./collide.js";
import { concColour, css, CHANGE, INK, SPREAD } from "./colour.js";
import { lessMotion, tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { drawString, spoiledString } from "./misfold.js";
import { atMost, arrow, FONT, onComputer, prepare, text, wordSize } from "./vessel.js";

const SPEED = 1.3;           // room widths per second (each room is 1 wide, and this.tall high)
const SIZE = 1 / 30;         // the radius of the drawing of a protein, in room widths: it turns at a wall when it touches it
const TOUCH = 1.1 * SIZE;    // two hit each other when their middles are this near: a misfolded one is narrow
const NORMAL = 80;           // well folded ones, in the two rooms together
const GAP = 0.6;             // of the height of the wall
const TALLEST = 1.7;         // a room on a computer: up to this much taller than wide, to fill the height
const EDGE = 1.3;            // the edge of the drawing of one, from its middle, in radii
const HANDFUL = 100;
const MOST = 300;            // misfolded ones: three handfuls; with more, there is no room to move on a phone
const LOPSIDED = 0.3;        // the rooms differ by more than this part of the misfolded ones: they are uneven
const EVEN = 0.1;            // and by less than this: as good as even

export class Crowd {
  /* onChange(state): "idle" (no misfolded protein yet), "flow" (one room has more) or "even". */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.rooms = { x: 0, y: 0, side: 1 };
    this.tall = 1;
    this.reminds = false;      // the words under the rooms are there (js/stages/s2-spread.js)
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

  /* Only the well folded ones, all over the two rooms. */
  clear() {
    this.dots = [];
    this.bad = 0;
    for (let k = 0; k < NORMAL; k += 1) {
      this.add(() => [SIZE + Math.random() * (2 - 2 * SIZE), SIZE + Math.random() * (this.tall - 2 * SIZE)], false);
    }
    this.lead = 0;             // how many more misfolded ones there are on the left, smoothed: the green arrow
    this.state = "idle";
  }

  pour(room) {
    const count = Math.min(HANDFUL, MOST - this.bad);
    for (let k = 0; k < count; k += 1) {
      this.add((tries) => {    // near the middle of the room; further out if there is no place
        const far = Math.min(0.47, 0.3 + tries / 1000) * Math.sqrt(Math.random());
        const angle = Math.random() * 2 * Math.PI;
        return [room + 0.5 + far * Math.cos(angle), this.tall / 2 + this.tall * far * Math.sin(angle)];
      }, true);
    }
    this.bad += count;
    this.judge();
    this.onChange(this.state);
    this.draw();
    this.loop.start();
  }

  /* One more protein, in the first of the places that place(tries) gives where it is on no other one. */
  add(place, bad) {
    let [x, y] = place(0);
    for (let tries = 1; tries < 2000 && this.dots.some((dot) => Math.hypot(dot.x - x, dot.y - y) < TOUCH); tries += 1) [x, y] = place(tries);
    const way = Math.random() * 2 * Math.PI;
    this.dots.push({ x, y, vx: SPEED * Math.cos(way), vy: SPEED * Math.sin(way), bad, angle: Math.random() * 2 * Math.PI });
  }

  /* The two drawings, well folded and misfolded, made once for each size: hundreds of strings of beads would be too
     many to draw bead by bead at every frame. */
  pictures(size) {
    if (this.drawn && this.drawn.size === size) return this.drawn.pictures;
    const pictures = [0, 1].map((done) => {
      const picture = document.createElement("canvas");
      const scale = 2 * (window.devicePixelRatio || 1);
      picture.width = Math.ceil(2 * EDGE * size * scale);
      picture.height = picture.width;
      const ctx = picture.getContext("2d");
      ctx.scale(scale, scale);
      drawString(ctx, spoiledString(done), done, { x: EDGE * size, y: EDGE * size, angle: 0 }, size);
      return picture;
    });
    this.drawn = { size, pictures };
    return pictures;
  }

  /* How many misfolded ones there are in each room. */
  counts() {
    const left = this.dots.filter((dot) => dot.bad && dot.x < 1).length;
    return [left, this.bad - left];
  }

  judge() {
    if (!this.bad) return;
    const [left, right] = this.counts();
    const uneven = Math.abs(left - right) / this.bad;
    if (uneven > LOPSIDED) this.state = "flow";
    else if (uneven < EVEN || this.state === "idle") this.state = "even";
  }

  move(seconds) {
    // pieces of time so short that no dot goes further than a quarter of TOUCH in one: none jumps over another
    const fastest = Math.max(...this.dots.map((dot) => Math.hypot(dot.vx, dot.vy)));
    const pieces = Math.max(1, Math.ceil((fastest * seconds) / (TOUCH / 4)));
    for (let k = 0; k < pieces; k += 1) this.step(seconds / pieces);
    const [left, right] = this.counts();
    this.lead += (left - right - this.lead) * Math.min(1, 6 * seconds);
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
      if (dot.x < SIZE) dot.vx = Math.abs(dot.vx); else if (dot.x > 2 - SIZE) dot.vx = -Math.abs(dot.vx);
      if (dot.y < SIZE) dot.vy = Math.abs(dot.vy); else if (dot.y > tall - SIZE) dot.vy = -Math.abs(dot.vy);
      // the wall between the rooms, from both sides, and its two ends at the gap
      const half = (GAP * tall) / 2;
      const middle = tall / 2;
      const nearest = Math.abs(dot.y - middle) >= half ? dot.y : middle + (dot.y < middle ? -half : half);
      const [dx, dy] = [1 - dot.x, nearest - dot.y];
      if (dx * dx + dy * dy < SIZE * SIZE) {
        const back = 2 * hit(dx, dy, dot.vx, dot.vy);
        dot.vx -= back * dx;
        dot.vy -= back * dy;
      }
    }
    // from left to right, each one is compared only with those near it
    const row = [...dots].sort((a, b) => a.x - b.x);
    for (let i = 0; i < row.length; i += 1) {
      const a = row[i];
      for (let j = i + 1; j < row.length && row[j].x - a.x < TOUCH; j += 1) {
        const b = row[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (dx * dx + dy * dy >= TOUCH * TOUCH) continue;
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
    for (const dot of this.dots) dot.y = Math.min(tall - SIZE, Math.max(SIZE, (dot.y * tall) / this.tall));
    this.tall = tall;
  }

  /* The proteins move by themselves, unless the reader has asked for less motion. */
  resume() {
    this.draw();
    if (this.bad || !lessMotion()) this.loop.start();
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const line = wordSize(18);
    const head = 28 + 2.2 * line;                      // over the rooms: the counts, and their subtraction
    // under the rooms, in one line or two: here the proteins do not multiply
    ctx.font = `${wordSize(21)}px ${FONT}`;
    const whole = tr("crowdOnly");
    const words = ctx.measureText(whole).width <= w - 8 ? [whole] : whole.split(/(?<=:) /);
    const foot = 8 + words.length * 1.3 * wordSize(21);
    const side = Math.max(60, Math.min((w - 12) / 2, h - head - foot, atMost(330)));
    const x = w / 2 - side;
    this.stretch(onComputer() ? Math.min(TALLEST, Math.max(1, (h - head - foot) / side)) : 1);
    const high = side * this.tall;
    const y = head + Math.max(0, (h - head - foot - high) / 2);
    this.rooms = { x, y, side };
    const counts = this.counts();
    const alone = this.state === "idle";

    if (this.reminds) {
      words.forEach((line, k) => text(ctx, line, w / 2, y + high + 6 + (k + 0.6) * 1.3 * wordSize(21), { size: 21, colour: CHANGE }));
    }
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
    const pictures = this.pictures(size);
    for (const dot of this.dots) {
      const picture = pictures[dot.bad ? 1 : 0];
      ctx.save();
      ctx.translate(x + dot.x * side, y + dot.y * side);
      ctx.rotate(dot.angle);
      ctx.drawImage(picture, -EDGE * size, -EDGE * size, 2 * EDGE * size, 2 * EDGE * size);
      ctx.restore();
    }
    if (alone) return;

    // between the two counts, their subtraction, and an arrow as long as what is left of it
    const [more, less] = [Math.max(...counts), Math.min(...counts)];
    const middle = x + side;
    text(ctx, `${more} − ${less} = ${more - less}`, middle, y - 15 - 1.5 * line, { size: 18, colour: SPREAD });
    const half = (this.lead / this.bad) * (side / 2 - 1.6 * line);
    arrow(ctx, middle - half, y - 15, middle + half, y - 15, SPREAD, 5);
  }
}
