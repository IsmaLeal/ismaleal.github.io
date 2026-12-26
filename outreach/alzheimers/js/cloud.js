/* Stage 2 · how long it takes to get far, from one collision to the next: a drop of misfolded proteins let go in the
   middle of a room, drawn as in the first step (crowd.js). Every one goes straight until it hits a wall or one of the
   well folded ones, which here do not move (collide.js); that alone makes the crowd of them follow the diffusion
   equation. They do not hit each other: all at one point, they would burst. The green circle holds half of them, and
   says so on a red label under it, which goes down with it as it grows. A clock runs over the room, and
   when the circle gets to each of the two rings, the second one twice as far, the time stays written on the ring.
   Then the room becomes a piece of the brain: three regions, one in the middle and one on each ring, and the two
   fibres that join them. Twice as far, four times as slow: the fibre to the far one is four times as thin, which is
   how the model weighs a connection (its number of fibres over its length squared).
   The reader gets to the room from the dish of the step before, by coming closer to it (comecloser.js). */
import { hit } from "./collide.js";
import { CHANGE, css, INK, SPREAD } from "./colour.js";
import { Closer } from "./comecloser.js";
import { cornerOf, lessMotion, numberText } from "./dom.js";
import { createLoop } from "./loop.js";
import { drawTurned, turnedPictures } from "./misfold.js";
import { atMost, prepare, sharpness, text, wordSize } from "./vessel.js";

const DOTS = 1000;
const RINGS = 2;
// lengths are in radii of the first ring
const HALF = 3;                                // from the middle of the room to its nearest walls
const WIDEST = 1.5;                            // the room is at most this many times as wide as it is high, or the reverse
const SIZE = 0.08;                             // the radius of the drawing of a protein
const TOUCH = 1.1 * SIZE;                      // two hit each other when their middles are this near, as in crowd.js
const APART = 2 * TOUCH + 0.01;                // between two well folded ones, at least: another fits, and is never caught
const DROP = APART - TOUCH;                    // the misfolded ones are let go inside this circle, where they touch no other
const PER_SQUARE = 17.5;                       // well folded ones in a square of side 1: from one hit to the next, about 0.3
const PACE = 2.8;                              // the speed of the misfolded ones, per second: the second ring takes some 8 s
const CELL = APART + 0.01;                     // the well folded ones are looked up in squares of about this side
const READ = 0.8;                              // seconds between the arrival and the fibres: the key idea is read first (.lesson in alzheimers.css)
const GROW = 1.2;                              // seconds that the fibres take to come out
const THICK = 0.24;                            // the width of the near fibre, on the same scale as the lengths
const REGION = 0.17;                           // the radius of a region
const TRAIL = 70;                              // how many of its last places the followed one shows, as in crowd.js
const UNDER = 10;                              // px from the green circle to the label under it
const CALM = 0.15;                             // seconds in which the label catches up with the circle, which shakes from one frame to the next: words that shook with it could not be read

export class Cloud {
  /* tag: the words under the green circle, while it grows.
     onChange(state): "idle", "run" or "rest" (the circle has got to the last ring). */
  constructor(canvas, tag, onChange) {
    this.canvas = canvas;
    this.tag = tag;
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
      const [way, from, angle] = Array.from({ length: 3 }, () => Math.random() * 2 * Math.PI);
      const far = DROP * Math.sqrt(Math.random());
      return { x: far * Math.cos(from), y: far * Math.sin(from), vx: PACE * Math.cos(way), vy: PACE * Math.sin(way), angle };
    });
    this.fill();
    this.trail = [];
    this.radius = 0;               // of the green circle
    this.eased = 0;                // the same, as its label follows it: a little behind, and without its shaking
    this.tag.classList.remove("on");
    this.reached = [];             // when it got to each ring
    this.time = 0;
    this.after = 0;                // seconds since the circle got to the last ring
    this.state = "idle";
    this.from = null;              // the eye on its way from the dish: see comeFrom
  }

  /* The dish of many.js (its leave()) becomes the room. */
  comeFrom(dish) {
    if (dish && !lessMotion()) this.from = new Closer(dish);
  }

  /* The well folded ones, all over the room but in its middle, where the others are let go. */
  fill() {
    const [wide, high] = this.room;
    this.columns = Math.floor(wide / CELL);
    this.rows = Math.floor(high / CELL);
    this.cells = Array.from({ length: this.columns * this.rows }, () => []);
    this.others = [];
    const count = Math.round(wide * high * PER_SQUARE);
    for (let tries = 0; this.others.length < count && tries < 60 * count; tries += 1) {
      const x = (Math.random() - 0.5) * (wide - 2 * SIZE);
      const y = (Math.random() - 0.5) * (high - 2 * SIZE);
      if (Math.hypot(x, y) < APART || this.near(x, y, APART)) continue;
      this.others.push({ x, y, angle: Math.random() * 2 * Math.PI });
      this.cells[this.column(x) + this.columns * this.row(y)].push({ x, y });
    }
    // for each cell, the places [x, y, x, y, …] of all those in it and in the cells around it: step() asks very often
    this.around = this.cells.map((_, n) => {
      const [i, j] = [n % this.columns, Math.floor(n / this.columns)];
      const all = this.cells.filter((own, m) => Math.abs((m % this.columns) - i) < 2 && Math.abs(Math.floor(m / this.columns) - j) < 2).flat();
      return Float64Array.from(all.flatMap(({ x, y }) => [x, y]));
    });
  }

  column(x) {
    return Math.min(this.columns - 1, Math.max(0, Math.floor((x / this.room[0] + 0.5) * this.columns)));
  }

  row(y) {
    return Math.min(this.rows - 1, Math.max(0, Math.floor((y / this.room[1] + 0.5) * this.rows)));
  }

  /* The way [dx, dy] from (x, y) to a well folded one nearer than `reach`, or null. */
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

  /* The misfolded ones go on for dt seconds. */
  step(dt) {
    const right = this.room[0] / 2 - SIZE;
    const bottom = this.room[1] / 2 - SIZE;
    for (const dot of this.dots) {
      dot.x += dot.vx * dt;
      dot.y += dot.vy * dt;
      if (Math.abs(dot.x) > right) dot.vx = -Math.sign(dot.x) * Math.abs(dot.vx);
      if (Math.abs(dot.y) > bottom) dot.vy = -Math.sign(dot.y) * Math.abs(dot.vy);
      const places = this.around[this.column(dot.x) + this.columns * this.row(dot.y)];
      for (let k = 0; k < places.length; k += 2) {
        const dx = places[k] - dot.x;
        const dy = places[k + 1] - dot.y;
        if (dx * dx + dy * dy >= TOUCH * TOUCH) continue;
        const back = 2 * hit(dx, dy, dot.vx, dot.vy);      // twice: what it hits does not move, and sends all of it back
        dot.vx -= back * dx;
        dot.vy -= back * dy;
        break;
      }
    }
  }

  /* The well folded ones, which do not move, all in one picture at this scale: drawn once, not at every frame. */
  background(scale) {
    if (this.still && this.still.scale === scale && this.still.others === this.others) return this.still.canvas;
    const canvas = document.createElement("canvas");
    const sharp = 1.27 * sharpness();       // it is seen that much closer at the end (draw)
    canvas.width = Math.round(this.room[0] * scale * sharp);
    canvas.height = Math.round(this.room[1] * scale * sharp);
    const ctx = canvas.getContext("2d");
    ctx.scale(scale * sharp, scale * sharp);
    ctx.translate(this.room[0] / 2, this.room[1] / 2);
    for (const { x, y, angle } of this.others) drawTurned(ctx, this.drawn, false, x, y, angle, SIZE);
    this.still = { scale, others: this.others, canvas };
    return canvas;
  }

  /* The room on the way to it, with its middle at (x, y): as large as `size`, with the same proteins again all around it
     while its walls are not there yet. */
  drawComing(ctx, whole, x, y, { size, grains, walls }, clip) {
    const [wide, high] = this.room.map((side) => side * whole * size);
    let picture = this.background(whole);
    if (this.still.half === undefined) {                // smaller copies, each one half of the last: few pixels do not flicker
      this.still.half = [picture];
      for (let k = 0; k < 4; k += 1) {
        const last = this.still.half[k];
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(last.width / 2));
        canvas.height = Math.max(1, Math.round(last.height / 2));
        canvas.getContext("2d").drawImage(last, 0, 0, canvas.width, canvas.height);
        this.still.half.push(canvas);
      }
    }
    picture = this.still.half[Math.min(4, Math.max(0, Math.floor(-Math.log2(size))))];
    const { width, height } = ctx.canvas.getBoundingClientRect();
    ctx.save();
    clip();
    const [i0, i1] = [Math.floor(-x / wide - 0.5), Math.ceil((width - x) / wide + 0.5)];
    const [j0, j1] = [Math.floor(-y / high - 0.5), Math.ceil((height - y) / high + 0.5)];
    for (let j = j0; j <= j1; j += 1) {
      for (let i = i0; i <= i1; i += 1) {
        ctx.globalAlpha = i || j ? grains * (1 - walls) : grains;
        if (ctx.globalAlpha > 0) ctx.drawImage(picture, x + (i - 0.5) * wide, y + (j - 0.5) * high, wide, high);
      }
    }
    ctx.globalAlpha = grains;
    const unit = whole * size;
    for (const dot of this.dots) drawTurned(ctx, this.drawn, true, x + dot.x * unit, y + dot.y * unit, dot.angle, SIZE * unit);
    ctx.globalAlpha = walls;
    ctx.strokeStyle = css(INK, 0.6);
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x - wide / 2, y - high / 2, wide, high);
    ctx.strokeStyle = css(INK, 0.7);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 6]);
    for (let k = 1; k <= RINGS; k += 1) {
      ctx.beginPath();
      ctx.arc(x, y, k * unit, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  release() {
    this.clear();
    this.state = "run";
    this.tag.classList.add("on");
    this.onChange(this.state);
    this.loop.start();
  }

  move(seconds) {
    if (this.from) {
      this.from.move(seconds);
      if (this.from.over) this.from = null;
      this.draw();
      return this.from !== null;
    }
    if (this.state === "idle") return false;
    if (this.state === "rest") {
      this.after += seconds;
      this.draw();
      return this.after < READ + GROW;
    }
    this.time += seconds;
    const pieces = Math.max(1, Math.ceil((PACE * seconds) / (TOUCH / 4)));      // short: none jumps over another
    for (let k = 0; k < pieces; k += 1) this.step(seconds / pieces);
    this.trail.push([this.dots[0].x, this.dots[0].y]);
    if (this.trail.length > TRAIL) this.trail.shift();
    this.radius = this.dots.map((dot) => Math.hypot(dot.x, dot.y)).sort((a, b) => a - b)[DOTS / 2];
    this.eased += (this.radius - this.eased) * Math.min(1, seconds / CALM);
    if (this.radius >= this.reached.length + 1) this.reached.push(this.time);
    if (this.reached.length === RINGS) { this.state = "rest"; this.tag.classList.remove("on"); }
    this.draw();
    this.onChange(this.state);
    return true;
  }

  pause() {
    this.loop.stop();
  }

  /* What is not in this object, after it has been put back as it was (../../undo.js). */
  restored() {
    this.tag.classList.toggle("on", this.state === "run");
  }

  resume() {
    this.draw();
    if (this.from || this.state === "run" || (this.state === "rest" && this.after < READ + GROW)) this.loop.start();
  }

  /* The label under the lowest point (x, y) of the green circle, in the middle: it goes down with the circle, as far as
     the wall of the room at `floor`. It is moved as a layer (alzheimers.css), on whole pixels of the screen, so that
     its words stay sharp. */
  placeTag(x, y, floor) {
    const { canvas, tag } = this;
    const pixel = window.devicePixelRatio || 1;
    const [left, top] = [canvas.offsetLeft + x - tag.offsetWidth / 2, canvas.offsetTop + Math.min(y + UNDER, floor - tag.offsetHeight - 4)]
      .map((place) => Math.round(place * pixel) / pixel);
    tag.style.transform = `translate(${left}px, ${top}px)`;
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
    // how far the fibres have come out: 0, only proteins; 1, whole, and the proteins faint behind them
    let out = Math.min(1, Math.max(0, (this.after - READ) / GROW));
    if (lessMotion()) out = Math.ceil(out);
    const faint = 1 - 0.75 * out;
    const whole = Math.min(right / wide, bottom / high, atMost(560) / high);      // the scale that shows the whole room
    const unit = whole * (1 + 0.27 * out);                                        // and closer, for the fibres
    const cx = w / 2;
    const cy = head + bottom / 2;
    const top = cy - (high * whole) / 2;
    const seconds = (time) => `${numberText(time, 1)} s`;
    if (this.from) {
      this.drawn = turnedPictures(SIZE * whole, this.drawn);
      this.from.draw(ctx, cornerOf(this.canvas), cx, cy, (x, y, view, clip) => this.drawComing(ctx, whole, x, y, view, clip));
      return;
    }
    const disc = (x, y, r) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); };

    this.placeTag(cx, cy + this.eased * unit, top + high * whole);
    ctx.strokeStyle = css(INK, 0.6);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.rect(cx - (wide * whole) / 2, top, wide * whole, high * whole);
    ctx.stroke();
    if (this.state === "run") text(ctx, seconds(this.time), cx, top - 16, { size: 21, colour: SPREAD });
    ctx.save();
    ctx.clip();
    const size = SIZE * unit;
    this.drawn = turnedPictures(SIZE * whole, this.drawn);
    ctx.globalAlpha = faint;
    const [across, down] = [wide * unit, high * unit];
    ctx.drawImage(this.background(whole), cx - across / 2, cy - down / 2, across, down);
    ctx.globalAlpha = 1;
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
    ctx.globalAlpha = faint;
    for (const dot of this.dots) drawTurned(ctx, this.drawn, true, cx + dot.x * unit, cy + dot.y * unit, dot.angle, size);
    ctx.globalAlpha = 1;
    if (this.state === "idle") {
      rings();
      ctx.restore();
      return;
    }
    // the one that is followed, in a white circle, and where it has been
    ctx.lineWidth = 1.6;
    ctx.lineJoin = "round";
    for (let k = 1; k < this.trail.length; k += 1) {
      ctx.strokeStyle = css(INK, ((0.75 * k) / this.trail.length) * (1 - out));
      ctx.beginPath();
      ctx.moveTo(cx + this.trail[k - 1][0] * unit, cy + this.trail[k - 1][1] * unit);
      ctx.lineTo(cx + this.trail[k][0] * unit, cy + this.trail[k][1] * unit);
      ctx.stroke();
    }
    ctx.strokeStyle = css(INK, 1 - out);
    ctx.lineWidth = 2;
    ctx.beginPath();
    disc(cx + this.dots[0].x * unit, cy + this.dots[0].y * unit, size * 1.3);
    ctx.stroke();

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
