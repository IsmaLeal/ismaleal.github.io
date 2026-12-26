/* The map, the last step of s4 and the stage s5: every point is a region, its height the protein and its place from
   left to right the cleaning. Its scenes: the point beside the glass that it stands for, taken to three marked places
   one after another and then anywhere, and let go: the glass lives its time while its point draws the trail; hundreds at once, whose trails take the colour of where they end, until the border between the
   two colours is seen; two points almost together, one on each side of the border; and the same small drop again and
   again, with the glass that it falls into beside the map. The trails are those of the model for one region (region.js), run beforehand; the points go along them at
   about the same pace everywhere, not at the pace of the model. */
import { CHANGE, css, GROWTH, INK, ROOM } from "./colour.js";
import { lessMotion, tr } from "./dom.js";
import { drawDrain, drawDropAt } from "./drain.js";
import { Mixed } from "./liquid.js";
import { createLoop } from "./loop.js";
import { BEST, borderAt, endOf, ILL, LCRIT, openingOf, stepRegion } from "./region.js";
import { atMost, drawGlass, glassWidth, prepare, sharpness, text } from "./vessel.js";

export const [TRAILS, RAIN, TWINS, STAIRS, BRAIN] = [1, 2, 3, 4, 5];
const TOP = 0.7;                   // the most protein on the map
const PIECE = 0.006;               // of the map, between two places of a trail
const PACE = 0.3;                  // of the map, per second
const MANY = 280;                  // points of the rain
const FALL = 1.4;                  // seconds that the rain lasts
const DRAW = 1.6;                  // seconds that the border takes to be drawn
const APART = 0.014;               // each twin from the border
const DROP = 0.1;
const SLOWER = 0.6;                // of that pace, while the glass is seen beside its point
const ARRIVE = 0.9;                // seconds that the glass of the scene before takes to its place beside the map
const JUMP = 0.45;                 // seconds that a drop takes to fall into the glass, and then to lift the point
/* The places of the map where the reader lets the point go first, one after another. From each to the next only one
   thing changes: first the cleaning, then the protein. They end ill, clean and ill. */
export const PLACES = [{ c: 0.15 * TOP, l: 0.27 * BEST }, { c: 0.15 * TOP, l: 0.88 * BEST }, { c: 0.85 * TOP, l: 0.88 * BEST }];
const RING = 20;                   // radius of the mark of a place
const NEAR = 34;                   // a point let go as near as this to a place is in it
const colourOf = (ill) => (ill ? GROWTH : ROOM);

/* The way of a region from its start to its end: { points: [[c, l]…], ill }, evenly along the map. */
function trailOf(c, l) {
  const points = [[c, l]];
  let now = [c, l];
  let last = now;
  for (let k = 0; k < 90000 && !endOf(now); k += 1) {
    now = stepRegion(now, 0.02);
    if (Math.hypot((now[0] - last[0]) / TOP, (now[1] - last[1]) / BEST) < PIECE) continue;
    points.push(now);
    last = now;
  }
  const ill = endOf(now) !== "clean";
  points.push(ill ? [ILL.c, ILL.l] : [0, now[1]]);
  return { points, ill };
}

export class Plane {
  /* onChange(state, info), after every change. The states: "idle", "held" (the
     point is in the hand), "run", "low" (the twins
     have next to nothing left), "rest". onBrain(c, begins): in the scene of the brain, the protein of the point that
     is in the hand or travels now, on every frame; begins: it has just been taken or let go. */
  constructor(canvas, onChange, onBrain = null) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.onBrain = onBrain;
    this.layer = document.createElement("canvas");       // the trails that are already there
    this.mixed = new Mixed();                            // what is in the glass
    this.beside = 1;                                     // how much of the glass is there, beside the map
    this.loop = createLoop((seconds) => this.move(seconds));
    this.use(TRAILS);
    this.bind();
  }

  use(scene) {
    const painted = this.scene > RAIN && scene > RAIN && Boolean(this.layerBox);        // the picture of the trails is the same
    this.scene = scene;
    this.state = "idle";
    // the one that the hand moves; it stays where it is when the glass goes into it
    if ((scene !== TRAILS && scene !== RAIN && scene !== TWINS) || !this.point || (scene === TRAILS && this.point.c < 0.02)) this.point = { c: 0.42, l: 0.55 };
    this.from = null;                                    // the glass that comes from another drawing: see comeFrom
    this.placed = 0;                                     // how many of the PLACES have been seen to their end
    this.clock = 0;                                      // seconds that the glass has lived
    this.runs = [];                                      // { trail, at, wait, plain }: at, how far along it
    this.time = 0;
    this.travel = 0;
    this.border = scene > RAIN ? 1 : 0;                  // how much of it is drawn
    this.stairs = { c: 0, l: 1.4, drops: 0, jump: null };          // jump: from -1, the drop falls; from 0 to 1, the point goes up
    if (scene === STAIRS) this.point = { c: this.stairs.c, l: this.stairs.l };
    if (scene > RAIN) this.runs = this.rain().map((run) => ({ ...run, at: Infinity, wait: 0, told: painted }));
    this.old = this.runs.length;                         // the runs of the rain, which stay behind the rest
    this.fresh = !painted;                               // the layer has to be painted again
  }

  /* The glass of another drawing on a canvas of the same size, { c, l, place, long }, becomes the one beside the map. */
  comeFrom(glass) {
    if (lessMotion()) return;
    this.point = { c: Math.min(TOP, glass.c), l: Math.max(0.02, glass.l) };
    this.from = { ...glass, share: 0 };
    this.mixed.goOnFrom(glass.mixed);
  }

  /* The same rain every time: one point in every cell of a net, not quite in its middle. */
  rain() {
    if (!this.drops) {
      const columns = 20;
      const rows = MANY / columns;
      let seed = 7;
      const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      this.drops = Array.from({ length: MANY }, (_, k) => {
        const l = (((k % columns) + 0.1 + 0.8 * chance()) / columns) * BEST;
        // more of them near the bottom, where the ways part
        const c = Math.max(0.006, ((Math.floor(k / columns) + 0.1 + 0.8 * chance()) / rows) ** 1.4 * TOP);
        return { trail: trailOf(c, Math.max(0.02, l)), at: 0, wait: chance() * FALL };
      });
    }
    return this.drops;
  }

  bind() {
    let held = null;
    const place = (event) => {
      const frame = this.canvas.getBoundingClientRect();
      const { x, y, w, h } = this.box;
      return {
        l: Math.max(0.02, Math.min(BEST, ((event.clientX - frame.left - x) / w) * BEST)),
        c: Math.max(0, Math.min(TOP, (1 - (event.clientY - frame.top - y) / h) * TOP)),
      };
    };
    this.canvas.addEventListener("pointerdown", (event) => {
      if (!this.box || held !== null) return;
      this.canvas.setPointerCapture(event.pointerId);
      held = event.pointerId;
      if (this.carried) this.hold(place(event)); else this.touch(place(event));
    });
    this.canvas.addEventListener("pointermove", (event) => {
      if (event.pointerId !== held) return;
      if (this.carried && this.state === "held") this.hold(place(event));
    });
    for (const name of ["pointerup", "pointercancel"]) {
      this.canvas.addEventListener(name, (event) => {
        if (event.pointerId !== held) return;
        held = null;
        if (this.carried && this.state === "held") this.touch(this.point);
      });
    }
    this.canvas.addEventListener("keydown", (event) => {
      const by = { ArrowLeft: [0, -0.05], ArrowRight: [0, 0.05], ArrowUp: [0.03, 0], ArrowDown: [-0.03, 0] }[event.key];
      if (by) {
        const c = Math.max(0, Math.min(TOP, this.point.c + by[0]));
        const l = Math.max(0.02, Math.min(BEST, this.point.l + by[1]));
        if (this.scene === TRAILS) this.hold({ c, l });
        else { this.point = { c, l }; this.aimed = true; this.draw(); }
      } else if (event.key === "Enter" || event.key === " ") this.touch(this.point);
      else return;
      event.preventDefault();
    });
  }

  /* The scenes where the point goes with the hand, and its time begins when it is let go. */
  get carried() {
    return this.scene === TRAILS || this.scene === BRAIN;
  }

  /* The place where the point is to be let go now, if there is one left. */
  get goal() {
    return this.scene === TRAILS ? PLACES[this.placed] : undefined;
  }

  isNear({ c, l }, place) {
    return Math.hypot(((l - place.l) / BEST) * this.box.w, ((c - place.c) / TOP) * this.box.h) < NEAR;
  }

  /* The point is in the hand: the time stands still for its glass. Taken on its way from a place, it goes back to it.
     There is one brain: a point still on its way gives it up to the one in the hand. */
  hold({ c, l }) {
    if ((this.goal || this.scene === BRAIN) && this.state === "run") this.runs.pop();
    this.point = { c, l };
    if (this.scene === BRAIN) this.onBrain(c, this.state !== "held");
    if (this.state !== "held") this.change("held");
    this.loop.start();
  }

  /* The reader touches the map there. */
  touch({ c, l }) {
    if (this.scene === TRAILS) {
      const { goal } = this;
      if (goal && this.state === "run") return;
      if (goal && !this.isNear({ c, l }, goal)) this.change("idle");            // let go on the way: it waits there
      else {
        const from = goal || { c: Math.max(0.006, c), l };
        this.runs.push({ trail: trailOf(from.c, from.l), at: 0, wait: 0 });
        this.change("run");
      }
    } else if (this.scene === RAIN) {
      if (this.state !== "idle") return;
      this.runs = this.rain().map((run) => ({ ...run }));
      this.change("run");
    } else if (this.scene === TWINS) {
      if (this.state === "run" || this.state === "low") return;
      const at = Math.max(1.05, Math.min(1.42, this.state === "idle" ? 1.35 : l));
      this.runs.length = this.old;
      for (const side of [1, -1]) this.runs.push({ trail: trailOf(borderAt(at) + side * APART, at), at: 0, wait: 0.5 });
      this.change("run");
    } else if (this.scene === STAIRS) {
      if (this.state === "run") return;
      if (this.state === "rest") { this.use(STAIRS); }
      this.stairs.jump = -1;
      this.change("run");
    } else {
      // there is one brain: a point still on its way gives it up to the new one
      if (this.state === "run") this.runs.pop();
      const trail = trailOf(Math.max(0.006, c), l);
      this.runs.push({ trail, at: 0, wait: 0 });
      this.change("run");
      this.onBrain(trail.points[0][0], true);
    }
    this.loop.start();
  }

  change(state) {
    this.state = state;
    this.onChange(state);
  }

  /* How this last point ends. */
  get lastIll() {
    return this.runs[this.runs.length - 1].trail.ill;
  }

  move(seconds) {
    const goal = this.scene === TRAILS || this.scene === STAIRS ? 1 : 0;
    this.beside += (goal - this.beside) * (lessMotion() ? 1 : 1 - Math.exp(-seconds * 5));
    const moving = Math.abs(goal - this.beside) > 0.002;
    if (!moving) this.beside = goal;
    else this.fresh = true;
    const flows = (this.scene === TRAILS && this.state !== "held") || (this.scene === STAIRS && this.point.c > 0.003);
    if (flows) {
      this.travel += seconds * 90 * (0.25 + this.point.c);
      this.mixed.drain(seconds * 0.25 * openingOf(this.point.l) * this.point.c);
    }
    if (this.from) {
      this.from.share += seconds / ARRIVE;
      if (this.from.share >= 1) this.from = null;
    }
    let going = false;
    const pace = (PACE / PIECE) * seconds * (this.scene === TRAILS ? SLOWER : 1);
    this.time += seconds;
    for (const run of this.runs) {
      const end = run.trail.points.length - 1;
      if (run.at >= end) continue;
      going = true;
      if (run.wait > 0) { run.wait -= seconds; continue; }
      // it slows down when it gets to its end
      run.at = lessMotion() ? end : Math.min(end, run.at + Math.max(0.15 * pace, pace * Math.min(1, (end - run.at) / 14)));
    }
    if (this.scene === TRAILS && this.state === "run") {          // the glass goes with the last one let go
      if (going) this.clock += seconds;
      const [c, l] = placeOn(this.runs[this.runs.length - 1]);
      this.point = { c, l };
    }
    if (this.scene === BRAIN && this.state === "run") this.onBrain(placeOn(this.runs[this.runs.length - 1])[0], false);
    if (this.scene === STAIRS && this.stairs.jump !== null) going = this.climb(seconds);
    if (this.scene === STAIRS) this.point = this.onStairs;                      // and its glass goes with it
    if (this.scene === RAIN && this.state === "run" && !going) {
      this.border = lessMotion() ? 1 : Math.min(1, this.border + seconds / DRAW);
      going = this.border < 1;
    }
    if (this.scene === TWINS && this.state === "run") {
      const twins = this.runs.slice(this.old);
      if (twins.every(({ trail, at }) => trail.points[Math.floor(at)][0] < 0.02)) this.change("low");
    }
    if (!going && (this.state === "run" || this.state === "low")) {
      if (this.goal) this.placed += 1;
      const { drops, c } = this.stairs;
      this.change(this.scene === STAIRS && c < 0.05 ? `clean${Math.min(2, drops)}` : "rest");
    }
    this.draw();
    return going || moving || (flows && !lessMotion());
  }

  /* Where the point of the drops is now. */
  get onStairs() {
    const { c, l, jump } = this.stairs;
    if (jump === null) return { c, l };
    if (jump < 1) return { c: c + DROP * Math.max(0, jump), l };
    const [c1, l1] = placeOn(this.runs[this.runs.length - 1]);
    return { c: c1, l: l1 };
  }

  /* A drop falls into the glass and lifts the point, and from there it goes along its trail. */
  climb(seconds) {
    const { stairs } = this;
    if (stairs.jump < 1) {
      stairs.jump = Math.min(1, stairs.jump + seconds / JUMP);
      if (stairs.jump === 1) {
        stairs.drops += 1;
        this.lifts = [...(stairs.drops > 1 ? this.lifts : []), { l: stairs.l, c: stairs.c }];
        this.runs.push({ trail: trailOf(stairs.c + DROP, stairs.l), at: 0, wait: 0 });
      }
      return true;
    }
    const { trail, at } = this.runs[this.runs.length - 1];
    if (at < trail.points.length - 1) return true;
    [stairs.c, stairs.l] = trail.points[trail.points.length - 1];
    stairs.jump = null;
    return false;
  }

  pause() {
    this.loop.stop();
  }

  /* What is not in this object, after it has been put back as it was (../../undo.js). */
  restored() {
    this.fresh = true;             // the picture of the trails is painted again
  }

  resume() {
    this.draw();
    this.loop.start();
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const across = Math.min(w - 10, atMost(820));
    const left = (w - across) / 2;
    const aside = across * 0.27 * this.beside;           // the room of the glass
    const long = 40;
    const foot = 26 + (long + 6) * this.beside;
    const box = { x: left + aside + 8, y: 30, w: across - aside - 14, h: Math.max(60, Math.min(h - 30 - foot, atMost(520))) };
    this.changing = Boolean(this.box) && ["x", "w", "h"].some((side) => Math.abs(this.box[side] - box[side]) > 0.1);
    if (!this.box || this.changing) this.fresh = true;
    this.box = box;
    const at = ([c, l]) => [box.x + (l / BEST) * box.w, box.y + box.h * (1 - c / TOP)];

    ctx.save();
    if (this.from) ctx.globalAlpha = this.from.share;
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.x, box.y);
    ctx.lineTo(box.x, box.y + box.h);
    ctx.lineTo(box.x + box.w, box.y + box.h);
    ctx.stroke();
    text(ctx, tr("mapUp"), box.x, box.y - 15, { size: 16, colour: GROWTH, align: "left" });
    text(ctx, tr("mapRight"), box.x + box.w, box.y + box.h + 15, { size: 16, colour: ROOM, align: "right" });
    ctx.restore();

    this.drawLayer(ctx, w, h, at);
    if (this.border > 0) this.drawBorder(ctx, at);
    if (this.goal) drawPlace(ctx, at([this.goal.c, this.goal.l]), this.state === "run");
    if (this.beside > 0.01) this.drawGlass(ctx, at, left, aside, long);
    if (this.scene === TRAILS || this.scene === TWINS || this.scene === STAIRS || this.scene === BRAIN) {
      for (const run of this.runs.slice(this.old)) this.drawRun(ctx, run, at);
    }
    if (this.scene === TWINS && this.state === "idle") {
      for (const side of [1, -1]) dot(ctx, at([borderAt(1.35) + side * APART, 1.35]), 5.5, INK, true);
    }
    if (this.scene === STAIRS) this.drawStairs(ctx, at);
    if (this.scene === RAIN && this.state === "idle") dot(ctx, at([this.point.c, this.point.l]), 9, INK, true);
    if (this.scene === BRAIN && this.state === "idle") dot(ctx, at([0.2, 0.1]), 7, INK, true);
    if (this.scene === BRAIN && this.state === "held") dot(ctx, at([this.point.c, this.point.l]), 7, INK, true);
    if (this.aimed && this.canvas.matches(":focus-visible")) dot(ctx, at([this.point.c, this.point.l]), 5, CHANGE);
  }

  /* The trails of the rain, kept in a picture: only what is new is added to it. */
  drawLayer(ctx, w, h, at) {
    const many = this.scene === RAIN ? this.runs : this.runs.slice(0, this.old);
    if (!many.length) return;
    const dpr = sharpness();
    const { layer, box } = this;
    // the glass comes or goes, or the words over the map take more or less room: the picture is stretched meanwhile,
    // because to paint all the trails again at every frame is too slow
    if (this.scene > RAIN && this.layerBox && ((this.beside > 0 && this.beside < 1) || this.changing)) {
      const { box: was, w: wide, h: tall } = this.layerBox;
      const [sx, sy] = [box.w / was.w, box.h / was.h];
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.drawImage(layer, box.x - was.x * sx, box.y - was.y * sy, wide * sx, tall * sy);
      ctx.restore();
      if (!this.loop.running) requestAnimationFrame(() => this.draw());       // and sharp again as soon as it is still
      return;
    }
    if (this.fresh || layer.width !== Math.round(w * dpr) || layer.height !== Math.round(h * dpr)) {
      layer.width = Math.round(w * dpr);
      layer.height = Math.round(h * dpr);
      for (const run of many) { run.drawn = 0; run.told = false; }
      this.fresh = false;
      this.layerBox = { box, w, h };
    }
    const paint = layer.getContext("2d");
    paint.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint.lineJoin = "round";
    const line = ({ points }, from, to, style, width) => {
      paint.beginPath();
      for (let k = from; k <= to; k += 1) paint.lineTo(...at(points[k]));
      paint.strokeStyle = style;
      paint.lineWidth = width;
      paint.stroke();
    };
    for (const run of many) {
      const end = run.trail.points.length - 1;
      const now = Math.min(end, Math.floor(run.at));
      if (now > run.drawn && now < end) {
        line(run.trail, run.drawn, now, css(INK, 0.22), 1);
        run.drawn = now;
      }
      if (now === end && !run.told) {
        line(run.trail, 0, end, css(colourOf(run.trail.ill), 0.5), 1.3);
        run.told = true;
      }
    }
    ctx.save();
    ctx.globalAlpha = this.scene === RAIN ? 1 : 0.55;
    ctx.drawImage(layer, 0, 0, w, h);
    ctx.restore();
    if (this.scene !== RAIN || this.state !== "run") return;
    for (const { trail, at: k, wait } of many) {
      if (wait > 0 || k >= trail.points.length - 1) continue;
      ctx.fillStyle = css(INK, 0.9);
      ctx.beginPath();
      ctx.arc(...at(trail.points[Math.floor(k)]), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBorder(ctx, at) {
    const to = LCRIT + (BEST - LCRIT) * this.border;
    ctx.save();
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let k = 0; k <= 60; k += 1) {
      const l = LCRIT + ((to - LCRIT) * k) / 60;
      ctx.lineTo(...at([borderAt(l), l]));
    }
    for (const [wide, alpha] of [[13, 0.1], [8, 0.2], [3, 1]]) {          // the light around it in wider lines: a shadow is slow
      ctx.strokeStyle = css(CHANGE, alpha);
      ctx.lineWidth = wide;
      ctx.stroke();
    }
    ctx.restore();
  }

  /* One point and the way it has come. Its colour is known when it gets to its end. */
  drawRun(ctx, { trail, at: k, wait }, at) {
    const { points, ill } = trail;
    const now = Math.min(points.length - 1, k);
    const colour = now === points.length - 1 ? colourOf(ill) : INK;
    const whole = Math.floor(now);
    ctx.beginPath();
    for (let i = 0; i <= whole; i += 1) ctx.lineTo(...at(points[i]));
    const [a, b] = [points[whole], points[Math.min(points.length - 1, whole + 1)]];
    const head = at([0, 1].map((n) => a[n] + (b[n] - a[n]) * (now - whole)));
    ctx.lineTo(...head);
    ctx.strokeStyle = css(colour, 0.85);
    ctx.lineWidth = 2.4;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fillStyle = css(colour, 0.6);
    ctx.beginPath();
    ctx.arc(...at(points[0]), 3, 0, Math.PI * 2);
    ctx.fill();
    dot(ctx, head, 5.5, colour, wait > 0);
  }

  drawStairs(ctx, at) {
    const { c, l, drops, jump } = this.stairs;
    ctx.strokeStyle = css(GROWTH);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 5]);
    const lifts = drops ? this.lifts : [];
    const now = jump !== null && jump >= 0 && jump < 1 ? [{ c, l, share: jump }] : [];
    for (const lift of [...lifts, ...now]) {
      ctx.beginPath();
      ctx.moveTo(...at([lift.c, lift.l]));
      ctx.lineTo(...at([lift.c + DROP * (lift.share === undefined ? 1 : lift.share), lift.l]));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (now.length) dot(ctx, at([c + DROP * jump, l]), 5.5, INK);
    else if (jump === null ? this.state !== "rest" : jump < 0) dot(ctx, at([c, l]), 6.5, INK, jump === null);
  }

  /* The glass that the point stands for: its level is as high as the point. When the reader goes on, the glass gets
     smaller and smaller on its way into the point. */
  drawGlass(ctx, at, left, aside, long) {
    const { box } = this;
    const { c, l } = this.point;
    const there = at([c, l]);
    const own = this.beside;
    const full = { x: left + 4, y: box.y, w: Math.min(glassWidth(110, box.h), atMost(820) * 0.19, (box.w + aside) * 0.19), h: box.h };
    const size = 0.04 + 0.96 * own;
    const glass = { w: full.w * size, h: full.h * size };
    glass.x = there[0] + (full.x - there[0]) * own - (glass.w / 2) * (1 - own);
    glass.y = there[1] + (full.y - there[1]) * own - glass.h * (1 - c / TOP) * (1 - own);
    let [top, drain, seen] = [TOP, long * size, 1];
    if (this.from) {
      const { place, share } = this.from;
      const s = share * share * (3 - 2 * share);
      for (const side of ["x", "y", "w", "h"]) glass[side] = place[side] + (glass[side] - place[side]) * s;
      [top, drain, seen] = [1 + (TOP - 1) * s, this.from.long + (drain - this.from.long) * s, share * share];
    }
    ctx.save();
    ctx.globalAlpha = Math.min(1, own * 5) * seen;
    ctx.strokeStyle = css(INK, 0.5 * own);
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(glass.x + glass.w, there[1]);
    ctx.lineTo(...there);
    ctx.lineTo(there[0], box.y + box.h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = Math.min(1, own * 5);
    drawGlass(ctx, glass, c / top, 0, { time: this.travel / 45, mixed: this.mixed });
    drawDrain(ctx, glass, { opening: openingOf(l), best: 1, level: c, travel: this.travel, long: drain });
    ctx.globalAlpha = seen;
    if (this.scene === STAIRS) this.drawDrop(ctx, glass, own);
    else if (this.scene !== TWINS) dot(ctx, there, 9, INK, this.state !== "run");
    if (this.scene === TRAILS) drawClock(ctx, glass.x + glass.w / 2, box.y - 16, this.clock);
    ctx.restore();
  }

  /* The drop: waiting over the glass, or on its way to the level. */
  drawDrop(ctx, glass, own) {
    const { jump } = this.stairs;
    if (jump !== null && jump >= 0) return;
    const share = jump === null ? 0 : 1 + jump;
    const from = glass.y - 11;
    const y = from + (glass.y + glass.h * (1 - this.point.c / TOP) - from) * share * share;
    ctx.globalAlpha = own ** 4;
    drawDropAt(ctx, glass.x + glass.w / 2, y, jump === null ? 18 : 0);
  }
}

/* Where a run is now, between two places of its trail. */
function placeOn({ trail: { points }, at }) {
  const k = Math.min(points.length - 1, Math.floor(at));
  const next = points[Math.min(points.length - 1, k + 1)];
  return points[k].map((v, n) => v + (next[n] - v) * Math.min(1, at - k));
}

/* The clock over the glass: it goes only while the glass lives. */
function drawClock(ctx, x, y, seconds) {
  ctx.strokeStyle = css(INK, 0.9);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineCap = "round";
  for (const [turns, long] of [[seconds / 1.2, 8], [seconds / 14.4, 5]]) {
    const angle = turns * 2 * Math.PI - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + long * Math.cos(angle), y + long * Math.sin(angle));
    ctx.stroke();
  }
  ctx.lineCap = "butt";
}

/* The mark of a place where the point is to be let go; taken: the point has begun there. */
function drawPlace(ctx, [x, y], taken) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, RING, 0, Math.PI * 2);
  if (!taken) {
    ctx.fillStyle = css(CHANGE, 0.16);
    ctx.fill();
  }
  ctx.strokeStyle = css(CHANGE, taken ? 0.4 : 1);
  ctx.lineWidth = 2.4;
  ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.restore();
}

/* A point; lit: "touch me". */
function dot(ctx, [x, y], r, colour, lit = false) {
  if (lit) {
    ctx.fillStyle = css(GROWTH, 0.3);
    ctx.beginPath();
    ctx.arc(x, y, r + 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = css(colour);
  ctx.strokeStyle = "rgb(0,33,71)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
