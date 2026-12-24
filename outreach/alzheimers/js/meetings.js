/* Stage 3, the first step · why the misfolded ones multiply: a box of proteins that go straight until they hit
   a wall or each other (collide.js, as in crowd.js), well folded (blue rings) and misfolded (pink). A well
   folded one that hits a misfolded one misfolds too. Beside the box, how many are misfolded over time.
   It begins with what the film about folding shows (misfold.js): the same seven proteins, as large
   and in the same places, but none is wrong yet. The reader spoils one, and then the camera goes back in one
   movement: the strings of beads get smaller until each one is a dot, and the seven are a corner of the box. */
import { hit } from "./collide.js";
import { CHANGE, css, GROWTH, INK, ROOM } from "./colour.js";
import { lessMotion, tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { drawFoldWords, drawString, ringOf, spoiledString } from "./misfold.js";
import { arrow, atMost, onComputer, prepare, text, wordSize } from "./vessel.js";

const COUNT = 140;
const RADIUS = 0.012;              // of a protein, in box widths; they hit each other where they are seen to touch
const SPEED = 0.18;                // box widths per second
const FLASH = 0.5;                 // seconds that a new one shines
const TURNS = 1.5;                 // seconds that the first one takes to misfold, seen from near; the others half
const BACK = 3.6;                  // seconds that the camera takes to go back
const AROUND = 0.085;              // of the box: nobody else is this near the seven at the beginning
const [STRING, DOT] = [16, 7];     // from this size on a string of beads is seen whole; up to this one, a dot
const SPAN = 12;                   // seconds that the drawing over time holds
const OPENS = 1;                   // seconds that the finished curve takes to open out

export class Meetings {
  /* onChange(state, share): "idle", "run" or "full". */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.box = { x: 0, y: 0, side: 1 };
    this.loop = createLoop((seconds) => this.move(seconds));
    this.clear();
    this.near = 1;                 // how near the camera is: 1, on the seven; 0, all the box
    this.sway = 0;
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
      const seven = this.proteins.length < 7;          // they get their places in draw(), while the camera is on them
      const turn = (this.proteins.length * Math.PI) / 3 - Math.PI / 2;
      const out = this.proteins.length < 6 ? 0.035 : 0;
      const [x, y] = seven ? [0.5 + out * Math.cos(turn), 0.5 + out * Math.sin(turn)]
        : [0, 0].map(() => RADIUS + Math.random() * (1 - 2 * RADIUS));
      if (!seven && Math.hypot(x - 0.5, y - 0.5) < AROUND) continue;
      if (this.proteins.some((p) => Math.hypot(p.x - x, p.y - y) < 2 * RADIUS)) continue;
      const way = Math.random() * 2 * Math.PI;
      this.proteins.push({ x, y, vx: SPEED * Math.cos(way), vy: SPEED * Math.sin(way), bad: false, since: -1, done: 0, angle: turn });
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
    if (lessMotion()) this.near = 0;
    this.draw();
    this.onChange(this.state, this.share());
    this.loop.start();
  }

  move(seconds) {
    this.sway += seconds;
    for (const p of this.proteins) if (p.bad) p.done = Math.min(1, p.done + (seconds / TURNS) * (this.near === 1 ? 1 : 2));
    if (this.near === 1 && !this.proteins.some((p) => p.done === 1)) { this.draw(); return true; }
    if (this.near > 0) this.near = Math.max(0, this.near - seconds / BACK);
    // from near, all goes slower: on the screen the proteins move at about the same pace all the time
    seconds *= this.pace;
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
    // canvas always beside: it must not change places when the canvas gets lower (the yellow box, .lesson); but on a
    // computer, where nothing makes it lower, where the box comes out larger
    const large = Math.min(h - 8, w * 0.52, w - 206, atMost(480));                     // the box, beside the curve
    const low = onComputer() ? Math.max(150, h * 0.24) : Math.min(150, h * 0.36);      // the height of the curve under it
    const beside = onComputer() ? large >= h - low - 34 : w > 560 || (w > 1.25 * h && w > 320);
    const under = beside ? 0 : low;
    const side = beside ? large : Math.min(w - 8, h - under - 34);
    const across = beside ? Math.min(w - side - 60, atMost(400)) : 0;
    const x = beside ? (w - side - across - 48) / 2 : (w - side) / 2;
    const y = beside ? (h - side) / 2 : 4;
    this.look(w, h, { x, y, side });
    this.drawBox(ctx, w, h);
    const shown = Math.max(0, 1 - 2.5 * this.near);    // the drawing over time comes when the box is nearly whole
    if (this.near === 1 || this.words > 0) {
      ctx.globalAlpha = this.words;
      drawFoldWords(ctx, w / 2, ringOf(w, h).words);
    }
    ctx.globalAlpha = shown;
    if (shown === 0) { ctx.globalAlpha = 1; return; }
    if (beside) {
      const tall = Math.min(side - 56, across * 0.8);
      this.drawTime(ctx, { x: x + side + 48, y: y + (side - tall) / 2, w: across, h: tall });
    } else {
      const top = y + side + 30;
      this.drawTime(ctx, { x: 12, y: top, w: w - 24, h: h - top - 24 });
    }
    ctx.globalAlpha = 1;
  }

  /* Where the box is on the canvas: whole, or as large as the camera sees it on its way back. */
  look(w, h, whole) {
    this.words = Math.max(0, 4 * this.near - 3);
    if (this.near === 0) { this.box = whole; this.pace = 1; return; }
    const { places, size } = ringOf(w, h);
    const close = size / RADIUS;
    if (this.near === 1) {                              // the seven are where the film has them
      places.forEach(([px, py], i) => {
        const p = this.proteins[(i + 6) % 7];
        [p.x, p.y] = [0.5 + (px - places[0][0]) / close, 0.5 + (py - places[0][1]) / close];
      });
    }
    const s = this.near * this.near * (3 - 2 * this.near);
    const side = close ** s * whole.side ** (1 - s);
    const share = (side - whole.side) / (close - whole.side);
    const middle = [whole.x + whole.side / 2, whole.y + whole.side / 2]
      .map((far, k) => far + (places[0][k] - far) * share);
    this.box = { x: middle[0] - side / 2, y: middle[1] - side / 2, side };
    this.pace = whole.side / side;
  }

  drawBox(ctx, w, h) {
    const { x, y, side } = this.box;
    ctx.fillStyle = css(INK, 0.035 * (1 - this.near));
    ctx.fillRect(x, y, side, side);
    ctx.strokeStyle = css(INK, 0.55);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, y, side, side);
    const size = side * RADIUS;
    const beads = Math.max(0, Math.min(1, (size - DOT) / (STRING - DOT)));       // how much of the strings is seen
    this.proteins.forEach((p, i) => {
      const [px, py] = [x + p.x * side, y + p.y * side];
      if (px < -size || py < -size || px > w + size || py > h + size) return;
      // while the box is larger than the canvas, nobody is cut by its edge
      const inside = this.near > 0 ? Math.max(0, Math.min(1, (Math.min(px, py, w - px, h - py) - 0.4 * size) / (0.6 * size))) : 1;
      if (beads > 0) {
        ctx.globalAlpha = beads * inside;
        const angle = p.angle + 0.1 * Math.sin(1.3 * this.sway + i);
        drawString(ctx, spoiledString(p.done), p.done, { x: px, y: py, angle }, size);
      }
      ctx.globalAlpha = (1 - beads) * inside;
      if (beads < 1) this.drawDot(ctx, p, px, py, size);
      ctx.globalAlpha = inside;
      this.drawFlash(ctx, p, px, py, size);
    });
    ctx.globalAlpha = 1;
  }

  drawDot(ctx, p, x, y, size) {
    ctx.beginPath();
    ctx.arc(x, y, p.bad ? size : size - 0.8, 0, Math.PI * 2);
    if (p.bad) {
      ctx.fillStyle = css(GROWTH);
      ctx.fill();
      return;
    }
    ctx.strokeStyle = css(ROOM, 0.9);
    ctx.lineWidth = 1.7;
    ctx.stroke();
  }

  /* A ring around one that has just misfolded. */
  drawFlash(ctx, p, x, y, size) {
    const age = (this.time - p.since) / FLASH;
    if (!p.bad || age > 1 || this.near > 0.25) return;
    ctx.strokeStyle = css(GROWTH, 1 - age);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, size * (1.5 + 4 * age), 0, Math.PI * 2);
    ctx.stroke();
  }

  /* The share of misfolded ones over time. */
  drawTime(ctx, { x, y, w, h }) {
    const end = this.past[this.past.length - 1][0];
    // once the box is full, the curve opens out to the whole width, and then come the words on it
    const open = this.state === "full" ? Math.min(1, (this.time - end) / OPENS) : 0;
    const span = Math.max(SPAN, end) + (1.03 * end - Math.max(SPAN, end)) * open * open * (3 - 2 * open);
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
    if (open === 1) this.drawPaces(ctx, at, up, x + w);
  }

  /* On the finished curve, a word with an arrow to each of its three parts: slow, fast and slow again. */
  drawPaces(ctx, at, up, right) {
    const end = this.past[this.past.length - 1][0];
    const when = (share) => this.past.find(([, c]) => c >= share)[0];
    const line = wordSize(17);
    // where the curve is steep and near, it passes behind the word
    const write = (key, x, y, align = "center") => {
      ctx.save();
      text(ctx, "", x, y, { size: 17, align });          // the letters and their place, for the edge of the word
      ctx.strokeStyle = "rgb(0,33,71)";
      ctx.lineWidth = 7;
      ctx.lineJoin = "round";
      ctx.strokeText(tr(key), x, y);
      ctx.restore();
      text(ctx, tr(key), x, y, { size: 17, colour: CHANGE, align });
    };
    ctx.globalAlpha = Math.min(1, (this.time - end - OPENS) / FLASH);
    const slow = 0.6 * when(0.1);                      // in the middle of the slow beginning
    const word = Math.max(at(0) + 2.2 * line, Math.min(at(slow), at(when(0.6)) - 2.8 * line));      // clear of the curve
    write("paceSlow", word, up(0.72));
    arrow(ctx, word, up(0.72) + 0.8 * line, at(slow), up(0.06) - 6, CHANGE);
    const fast = at(when(0.4)) + 5;
    arrow(ctx, fast + 1.3 * line, up(0.3), fast, up(0.4), CHANGE);
    write("paceFast", fast + 1.5 * line, up(0.3), "left");
    const last = at((when(0.93) + end) / 2);
    const there = this.past.filter(([t]) => at(t) <= last).pop()[1];
    write("paceSlow", Math.min(last, right - 2.2 * line), up(0.62));
    arrow(ctx, last, up(0.62) - 0.8 * line, last, up(there) + 6, CHANGE);
    ctx.globalAlpha = 1;
  }
}
