/* Stage 4 · the glass that fills by itself, with a drain. Three scenes on one canvas, and the glass goes from each one
   to the next: the reader opens the drain; the protein blocks it; and the same small drop again and again. The numbers are those of region.js. */
import { css, GROWTH, INK, ROOM } from "./colour.js";
import { lessMotion, tr } from "./dom.js";
import { Mixed, picturesFor } from "./liquid.js";
import { createLoop } from "./loop.js";
import { drawProtein } from "./misfold.js";
import { BASE, BEST, endOf, openingOf, stepRegion } from "./region.js";
import { arrow, atMost, bindLevels, drawGlass, glassWidth, halves, prepare, text } from "./vessel.js";

export const [OPEN, BLOCK, DROPS] = [0, 1, 2];
const PACE = 2.2;                  // of the model's time, per second
const SLOW = 0.07;                 // when all changes more slowly than this, the time goes faster
const FASTEST = 7;                 // this many times, at most
const DT = 0.02;
const DROP = 0.1;                  // the protein of a drop
const FALL = 0.55;                 // seconds that it takes to fall
const CHANGEOVER = 0.8;            // seconds that the glass takes to be as the next scene begins
const SPAN = 22;                   // of the model's time, in the drawing over time
const STILL = 0.03;                // with the drain in the hand: when the level changes by less than this part of it, it is where it ends
const LEAST = 0.002;               // with the drain in the hand the glass is never quite empty: it can fill again
const [CENTRE, ASIDE] = [0.5, 0.26];       // where the middle of the glass is, in widths of the drawing: alone, and with little room for words
const BESIDE = 200;                // px that the words beside the glass need: with fewer, the glass makes room for them
const CLOG = [126, 134, 146];      // what blocks the drain: grey, so that it is not taken for the proteins that go through it
const RUNS = 0.25;                 // glasses that would run through the open drain per second, if all were misfolded: slower than in the
                                   // sum, to be seen; as many misfold meanwhile, so that the level is that of the sum
// where the reader lets the level go in the scene BLOCK, first and then: around borderAt(1.4) = 0.33 (region.js), under which
// the region gets clean and over which it falls ill
const LOW = [0.2, 0.3];
const HIGH = [0.4, 1];
const START = { [OPEN]: [1, -BASE], [BLOCK]: [0.15, 1.4], [DROPS]: [0, 1.4] };

/* The drain under a glass. opening, best: from 0 to 1, how open it is and how open it has been; flow: how much runs. */
export function drawDrain(ctx, glass, { opening, best, level, travel, long = 48 }) {
  const middle = glass.x + glass.w / 2;
  const wide = Math.min(glass.w * 0.62, 70);
  const [y0, y1] = [glass.y + glass.h, glass.y + glass.h + long];
  const half = (wide / 2) * opening;
  // what blocks it, or the lid that the reader opens
  for (const side of [-1, 1]) {
    const inner = middle + side * half;
    const was = middle + side * (wide / 2) * best;
    ctx.fillStyle = css(INK, 0.16);
    ctx.fillRect(Math.min(was, middle + side * (wide / 2)), y0, Math.abs(wide / 2 - (wide / 2) * best), long);
    if (Math.abs(was - inner) < 0.5) continue;
    ctx.fillStyle = css(CLOG);
    ctx.beginPath();
    ctx.moveTo(was, y0);
    for (let k = 0; k <= 8; k += 1) {
      const lump = 1 + 0.22 * Math.sin(k * 2.3 + side) * Math.min(1, Math.abs(was - inner) / 6);
      ctx.lineTo(was + (inner - was) * lump, y0 + (long * k) / 8);
    }
    ctx.lineTo(was, y1);
    ctx.closePath();
    ctx.fill();
  }
  if (half > 0.5) {
    ctx.fillStyle = "rgb(0,33,71)";                      // the foot of the glass is open there
    ctx.fillRect(middle - half, y0 - 2, 2 * half, 4);
    if (level > 0.003) {
      if (!lessMotion()) {
        const size = Math.max(2, Math.min(7, half * 0.8));
        const pictures = picturesFor(size);
        const every = 2.2 * size;
        const beside = Math.max(1, Math.floor(half / size));      // how many go through side by side
        const much = Math.min(1, 0.35 + 3 * level);
        const seen = ctx.globalAlpha;
        for (let y = y0 + (travel % every); y < y1 + 26; y += every) {
          ctx.globalAlpha = seen * much * Math.max(0, Math.min(1, (y1 + 26 - y) / 26));
          for (let k = 0; k < beside; k += 1) {
            const at = ((2 * k + 1) / beside - 1) * half;
            drawProtein(ctx, pictures, true, middle + at, y + (k % 2 ? every / 2 : 0), 1.7 * k + travel / 60, size);
          }
        }
        ctx.globalAlpha = seen;
      }
    }
  }
  ctx.strokeStyle = css(ROOM, 0.9);
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(middle + (side * wide) / 2, y0 + 1);
    ctx.lineTo(middle + (side * wide) / 2, y1);
    ctx.stroke();
  }
}

/* A drop with its middle there; lit: "touch me", with a light of that radius around it. */
export function drawDropAt(ctx, x, y, lit = 0) {
  if (lit) {
    ctx.fillStyle = css(GROWTH, 0.25);
    ctx.beginPath();
    ctx.arc(x, y, lit, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = css(GROWTH);
  ctx.beginPath();
  ctx.moveTo(x, y - 13);
  ctx.bezierCurveTo(x + 3, y - 6, x + 8, y - 1, x + 8, y + 4);
  ctx.arc(x, y + 4, 8, 0, Math.PI);
  ctx.bezierCurveTo(x - 8, y - 1, x - 3, y - 6, x, y - 13);
  ctx.fill();
}

export class DrainGlasses {
  /* tag: the words beside the glass, from the first time that the reader moves the drain until the scene changes.
     onChange(state), after every change: "idle", "held", "run"; then "clean" or "ill"; with the drain in the hand "open" or "empty". */
  constructor(canvas, tag, onChange) {
    this.canvas = canvas;
    this.tag = tag;
    this.tagged = false;
    this.tight = false;            // there is little room beside the glass
    this.onChange = onChange;
    this.place = { x: 0, y: 0, w: 1, h: 1 };
    this.mixed = new Mixed();
    this.view = null;              // where everything is now, on its way to where the scene wants it
    this.loop = createLoop((seconds) => this.move(seconds));
    this.use(OPEN);
    bindLevels(canvas, {
      glasses: () => [this.place],
      level: () => this.glass.c,
      onTake: () => {
        if (this.scene === DROPS) this.letFall();
        if (this.scene === BLOCK) this.begin("held");
      },
      onLevel: (_, level) => {
        if (this.scene !== BLOCK) return;
        // the first time the level does not leave its marks
        this.glass.c = this.aim === LOW ? Math.max(LOW[0], Math.min(LOW[1], level)) : level;
        this.draw();
        this.onChange(this.state);
      },
      onDrop: () => {
        if (this.state !== "held") return;
        this.state = "run";
        this.onChange(this.state);
        this.loop.start();
      },
    });
    canvas.addEventListener("keydown", (event) => {
      if (this.scene !== DROPS || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      this.letFall();
    });
  }

  use(scene) {
    const { glass } = this;
    this.scene = scene;
    this.tagged = false;
    this.tag.classList.remove("on");
    this.begin("idle");
    this.aim = scene === BLOCK ? LOW : null;     // the levels marked on the glass: LOW, then HIGH, then none
    this.drops = 0;                // that have fallen
    this.falling = null;           // seconds since the drop in the air was let go
    this.before = glass && !lessMotion() ? { ...glass, share: 0 } : null;       // the glass of the scene before
  }

  /* The glass as the scene begins, but with the protein that it has if the hand is on it. */
  begin(state) {
    const [c, l] = START[this.scene];
    this.glass = { c: state === "held" ? this.glass.c : c, l, best: openingOf(l), travel: 0, end: null };
    this.before = null;
    this.past = [];
    this.time = 0;
    this.state = state;
  }

  /* The drain in the hand of the reader: from 0 to 1. */
  open(share) {
    this.glass.l = share * (BASE + BEST) - BASE;
    this.glass.best = openingOf(this.glass.l);
    this.before = null;
    this.still = false;            // the level has got to where it ends, with the drain as it is
    this.state = "open";
    this.tagged = true;
    this.tag.classList.add("on");
    this.onChange(this.state);
    this.loop.start();
  }

  letFall() {
    if (this.falling !== null || this.state === "run") return;
    if (this.state === "ill") { this.use(DROPS); }
    this.before = null;
    this.falling = 0;
    this.state = "run";
    this.onChange(this.state);
    this.loop.start();
  }

  move(seconds) {
    const settled = this.follow(seconds);
    let going = false;
    if (this.before) {
      this.before.share += seconds / CHANGEOVER;
      if (this.before.share >= 1) this.before = null;
    }
    if (this.falling !== null) {
      this.falling += seconds;
      going = true;
      if (this.falling >= FALL) {
        this.falling = null;
        this.drops += 1;
        this.glass.c += DROP;
        this.glass.end = null;
      }
    } else if (this.state === "run" || this.state === "open" || this.state === "empty") going = this.flow(seconds);
    this.draw();
    return going || !settled || this.before !== null || !lessMotion();       // what is in the glass never stands quite still
  }

  flow(seconds) {
    const hand = this.scene === OPEN;
    const { glass } = this;
    const [c1, l1] = stepRegion([glass.c, glass.l], 1, !hand);
    const change = Math.max(1e-9, Math.abs(c1 - glass.c), Math.abs(l1 - glass.l));
    const faster = hand ? 1 : Math.max(1, Math.min(FASTEST, SLOW / change));
    const units = seconds * PACE * faster;
    const pieces = Math.max(1, Math.ceil(units / DT));
    for (let p = 0; p < pieces && !glass.end; p += 1) {
      [glass.c, glass.l] = stepRegion([glass.c, glass.l], units / pieces, !hand);
      if (hand) glass.c = Math.max(LEAST, glass.c);
      else glass.end = endOf([glass.c, glass.l]);
    }
    if (glass.end === "clean") glass.c = 0;
    this.mixed.drain(seconds * RUNS * openingOf(glass.l) * glass.c);
    glass.travel += seconds * 130 * Math.min(1, 0.25 + 2.2 * glass.c);
    if (hand) {
      const state = glass.c < 0.02 ? "empty" : "open";
      const still = state === "open" && Math.abs(c1 - glass.c) < STILL * glass.c;
      if (state !== this.state || still !== this.still) { Object.assign(this, { state, still }); this.onChange(state); }
      return true;
    }
    this.time += units;
    this.past.push([this.time, glass.c, openingOf(glass.l)]);
    if (!glass.end) return true;
    this.state = glass.end;
    if (this.scene === BLOCK) this.aim = this.aim && glass.end === "clean" ? HIGH : null;
    this.onChange(this.state);
    return false;
  }

  /* Everything goes to its place in the scene. Returns whether it is there. */
  follow(seconds) {
    const goal = this.goal();
    if (!this.view || lessMotion()) { this.view = goal; return true; }
    const s = 1 - Math.exp(-seconds * 6);
    let far = 0;
    for (const key of Object.keys(goal)) {
      this.view[key] += (goal[key] - this.view[key]) * s;
      far = Math.max(far, Math.abs(goal[key] - this.view[key]));
    }
    if (far > 0.002) return false;
    this.view = goal;
    return true;
  }

  /* Where the middle of the glass is, in widths of the drawing; and how much the drawing over time is there. */
  goal() {
    return this.scene === OPEN ? { middle: this.tagged && this.tight ? ASIDE : CENTRE, graph: 0 } : { middle: 0.16, graph: 1 };
  }

  /* The glass, for the drawing that takes it on: plane.js, comeFrom. */
  get now() {
    const { c, l } = this.glass;
    return { c, l, place: this.place, long: this.long, mixed: this.mixed };
  }

  pause() {
    this.loop.stop();
  }

  /* What is not in this object, after it has been put back as it was (../../undo.js). */
  restored() {
    this.tag.classList.toggle("on", this.tagged);
  }

  resume() {
    this.draw();
    this.loop.start();
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    if (!this.view) this.view = this.goal();
    const { view } = this;
    const across = Math.min(w - 12, atMost(720));
    const left = (w - across) / 2;
    const long = Math.min(48, h * 0.13);
    this.long = long;
    const top = 40;
    const high = Math.max(50, Math.min(h - top - long - 30, atMost(400)));
    const y = top + Math.max(0, (h - top - long - 30 - high) / 2);
    const wide = Math.min(glassWidth(140, high), across * 0.29);
    this.tight = (w - wide) / 2 < BESIDE;
    this.place = { x: left + view.middle * across - wide / 2, y, w: wide, h: high };
    if (this.scene === OPEN) this.placeTag(w);
    if (view.graph > 0.01) {
      ctx.save();
      ctx.globalAlpha = view.graph;
      this.drawTimes(ctx, { x: left + across * 0.4, y, w: across * 0.6, h: high });
      ctx.restore();
    }
    const { glass, before, place } = this;
    const s = before ? before.share * before.share * (3 - 2 * before.share) : 1;
    const seen = (key) => (before ? before[key] + (glass[key] - before[key]) * s : glass[key]);
    drawGlass(ctx, place, seen("c"), this.scene === BLOCK ? (this.state === "idle" ? 2 : 1) : 0, { mixed: this.mixed });
    if (this.aim && this.state !== "run") this.drawAim(ctx, place);
    drawDrain(ctx, place, { opening: openingOf(seen("l")), best: seen("best"), level: seen("c"), travel: glass.travel, long });
    if (this.scene === DROPS && this.state !== "run") this.drawDrop(ctx, place, 0, true);
    if (this.falling !== null) this.drawDrop(ctx, place, this.falling / FALL, false);
  }

  /* The words, where they will be when the glass is in its place: they do not move with it. */
  placeTag(w) {
    const { y, w: wide, h: high } = this.place;
    const across = Math.min(w - 12, atMost(720));
    const from = (w - across) / 2 + (this.tight ? ASIDE : CENTRE) * across + wide / 2 + 14;
    this.tag.style.left = `${this.canvas.offsetLeft + from}px`;
    this.tag.style.top = `${this.canvas.offsetTop + y + high / 2}px`;
    this.tag.style.maxWidth = `${w - from}px`;
  }

  /* On the glass, the levels to let go from: a band, or all from a line up. The words go while the hand is on the glass. */
  drawAim(ctx, { x, y, w, h }) {
    const [from, to] = this.aim.map((level) => y + h * (1 - level));
    const up = this.aim === HIGH;
    const fill = ctx.createLinearGradient(0, from, 0, to);
    fill.addColorStop(0, css(GROWTH, 0.34));
    fill.addColorStop(1, css(GROWTH, up ? 0 : 0.34));
    ctx.fillStyle = fill;
    ctx.fillRect(x + 1, to, w - 2, from - to);
    ctx.strokeStyle = css(GROWTH);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    for (const line of up ? [from] : [from, to]) { ctx.moveTo(x + 1, line); ctx.lineTo(x + w - 1, line); }
    ctx.stroke();
    ctx.setLineDash([]);
    if (this.state === "held") return;
    // the words on a small label, over the proteins, and with the line up an arrow
    const words = tr(up ? "aimHigh" : "aimLow");
    const [mx, my] = [x + w / 2, (up ? from : to) - 20];
    text(ctx, words, mx, my, { size: 16, alpha: 0 });              // sets the font, to measure them
    const wide = ctx.measureText(words).width + 14;
    ctx.fillStyle = "rgba(0,33,71,0.93)";
    ctx.strokeStyle = css(GROWTH);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx - wide / 2, my - 13, wide, 26, 7);
    ctx.fill();
    ctx.stroke();
    text(ctx, words, mx, my, { size: 16, colour: GROWTH });
    if (up) arrow(ctx, mx, my - 18, mx, my - 54, GROWTH, 4);
  }

  /* The drop: waiting over the glass, or on its way to the level. */
  drawDrop(ctx, place, share, waiting) {
    const x = place.x + place.w / 2;
    const from = place.y - 22;
    const y = from + (place.y + place.h * (1 - this.glass.c) - from) * share * share;
    drawDropAt(ctx, x, y, waiting ? 20 : 0);
  }

  /* The protein and the drain over time. */
  drawTimes(ctx, { x, y, w, h }) {
    const span = Math.max(SPAN, this.time);
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
    text(ctx, tr("growthTimeAxis"), x + w, y + h + 16, { size: 16, alpha: 0.7, align: "right" });
    text(ctx, tr("drainProtein"), x, y - 26, { size: 16, colour: GROWTH, align: "left" });
    // in two lines where the two names do not fit in one
    const power = tr("drainPower");
    const fits = ctx.measureText(tr("drainProtein")).width + 16 + ctx.measureText(power).width < w;
    const lines = fits ? [power] : halves(power);
    lines.forEach((words, i) => text(ctx, words, x + w, y - 26 + (i - (lines.length - 1) / 2) * 18, { size: 16, colour: ROOM, align: "right" }));
    const past = this.past.length ? this.past : [[0, this.glass.c, openingOf(this.glass.l)]];
    for (const [k, colour] of [[2, ROOM], [1, GROWTH]]) {
      const at = (p) => [x + (p[0] / span) * w, y + h * (1 - p[k])];
      ctx.beginPath();
      for (const p of past) ctx.lineTo(...at(p));
      ctx.strokeStyle = css(colour);
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.fillStyle = css(colour);
      ctx.beginPath();
      ctx.arc(...at(past[past.length - 1]), 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
