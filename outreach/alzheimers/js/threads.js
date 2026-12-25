/* A run of the model as 83 lines, one for each region: how much protein it has had at every moment. Each line comes out
   of its region of the brain: the finger that goes to the right takes every moment of the region from its place
   in the brain to its place on the drawing, and to the left it goes back. The bead of a line is the region: on the
   drawing it stays at the moment when the region got to half of what it has when it is ill. */
import { concColour, css, GROWTH, INK, mix } from "./colour.js";
import { lessMotion, tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { ILL, lightOf } from "./region.js";
import { prepare, text } from "./vessel.js";

const MOMENTS = 150;               // of a run, that are drawn
const ACROSS = 0.6;                // of the width: the way of the finger from the brain to the lines
const TAP = 6;                     // px: less than this is a tap, which goes the whole way
const ease = (s) => s * s * (3 - 2 * s);

export class Threads {
  /* brain: the Brain whose view the regions keep; onChange(open): the lines are all out for the first time, or not. */
  constructor(canvas, brain, onChange) {
    Object.assign(this, { canvas, brain, onChange, share: 0, goal: null, seen: false, ready: false });
    this.loop = createLoop((seconds) => {
      const way = this.goal - this.share;
      this.set(lessMotion() || Math.abs(way) < 0.004 ? this.goal : this.share + way * (1 - Math.exp(-seconds * 4)));
      return this.share !== this.goal;
    });
    this.bind();
  }

  /* The run: [the concentrations of every step]. */
  take(history) {
    const last = history.length - 1;
    const kept = Math.min(MOMENTS, last);
    const moments = Array.from({ length: kept + 1 }, (_, k) => history[Math.round((k * last) / kept)]);
    this.top = Math.max(ILL.c, ...moments.map((c) => Math.max(...c))) * 1.04;
    this.lines = this.brain.regions.map((_, i) => {
      const levels = moments.map((c) => c[i]);
      const half = levels.findIndex((c) => c >= ILL.c / 2);
      return { levels, half: half < 0 ? kept : half };
    });
    Object.assign(this, { ready: true, seen: false, share: 0, goal: null });
  }

  /* The run is no longer the one that was taken. */
  forget() {
    this.ready = false;
  }

  set(share) {
    this.share = Math.max(0, Math.min(1, share));
    if (this.share > 0.9 && !this.seen) { this.seen = true; this.onChange(true); }
    this.draw();
  }

  go(goal) {
    this.goal = goal;
    this.loop.start();
  }

  bind() {
    const { canvas } = this;
    let held = null;               // { id, x, share, moved }
    canvas.addEventListener("pointerdown", (event) => {
      if (held) return;
      canvas.setPointerCapture(event.pointerId);
      this.loop.stop();
      held = { id: event.pointerId, x: event.clientX, share: this.share, moved: false };
    });
    canvas.addEventListener("pointermove", (event) => {
      if (!held || event.pointerId !== held.id) return;
      const by = event.clientX - held.x;
      if (Math.abs(by) > TAP) held.moved = true;
      if (held.moved) this.set(held.share + by / (ACROSS * canvas.clientWidth));
    });
    for (const name of ["pointerup", "pointercancel"]) {
      canvas.addEventListener(name, (event) => {
        if (!held || event.pointerId !== held.id) return;
        const { moved, share } = held;
        held = null;
        if (!moved) { if (name === "pointerup") this.go(share < 0.5 ? 1 : 0); return; }
        // let go near one of the ends, it gets there
        if (this.share > 0.75) this.go(1); else if (this.share < 0.12) this.go(0);
      });
    }
    canvas.addEventListener("keydown", (event) => {
      const by = { ArrowRight: 0.1, ArrowLeft: -0.1 }[event.key];
      if (by) { this.loop.stop(); this.set(this.share + by); }
      else if (event.key === "Enter" || event.key === " ") this.go(this.share < 0.5 ? 1 : 0);
      else return;
      event.preventDefault();
    });
  }

  pause() { this.loop.stop(); }

  resume() { this.draw(); }

  draw() {
    if (!this.ready) return;
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const { brain, share } = this;
    if (!brain.turn) brain.project();
    const box = { x: 14, y: 34, w: w - 28, h: h - 68 };
    // the brain as it was left, in the room that there is here
    const size = Math.min((w * 0.48) / 43, (h * 0.47) / 31);
    const place = (pos) => {
      const p = pos.map((v, k) => v - brain.centre[k]);
      const [x, y, z] = brain.turn.map((row) => row[0] * p[0] + row[1] * p[1] + row[2] * p[2]);
      return [w / 2 + x * size, h / 2 - y * size, z];
    };
    const at = brain.regions.map((r) => place(r.pos));
    const out = brain.turnOf.map((turn) => ease(Math.max(0, Math.min(1, share * 1.5 - 0.5 * turn))));

    const left = Math.max(0, 1 - share * 2.2);           // how much of the brain is still there
    if (left > 0 && brain.cortex && brain.cortex.ready) {
      const lit = Float32Array.from(this.lines, ({ levels }) => lightOf(levels[levels.length - 1]));
      const surface = brain.cortex.draw({
        width: w, height: h, dpr: this.canvas.width / w, turn: brain.turn, centre: brain.centre, scale: size, shiftX: 0, shiftY: 0,
        values: lit, conc: lit, lens: null, focus: null, phase: brain.phase, fibres: true,
      });
      ctx.globalAlpha = left;
      ctx.drawImage(surface, 0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    if (share > 0.4) {
      const seen = Math.min(1, (share - 0.4) / 0.5);
      ctx.strokeStyle = css(INK, 0.4 * seen);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(box.x, box.y);
      ctx.lineTo(box.x, box.y + box.h);
      ctx.lineTo(box.x + box.w, box.y + box.h);
      ctx.stroke();
      ctx.globalAlpha = seen;
      text(ctx, tr("mapUp"), box.x, box.y - 16, { size: 16, colour: GROWTH, align: "left" });
      text(ctx, `${tr("growthTimeAxis")} →`, box.x + box.w, box.y + box.h + 17, { size: 16, colour: INK, align: "right" });
      ctx.globalAlpha = 1;
    }

    const kept = this.lines[0].levels.length - 1;
    const order = at.map((_, i) => i).sort((a, b) => at[a][2] - at[b][2]);
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "lighter";
    const beads = [];
    for (const i of order) {
      const { levels, half } = this.lines[i];
      const s = out[i];
      const [x0, y0, z] = at[i];
      const xOf = (k) => x0 + (box.x + (box.w * k) / kept - x0) * s;
      const yOf = (c) => y0 + (box.y + box.h * (1 - c / this.top) - y0) * s;
      beads.push([xOf(half), yOf(levels[half]), z, i, s]);
      if (s < 0.01) continue;
      // its colour is that of the level: from the foot of the line to the level of a region that is ill
      const paint = ctx.createLinearGradient(0, yOf(0), 0, yOf(ILL.c) - 0.01);
      for (const stop of [0, 0.35, 1]) paint.addColorStop(stop, css(concColour(stop), 0.3 + 0.35 * stop));
      ctx.strokeStyle = paint;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = 0; k <= kept; k += 1) ctx.lineTo(xOf(k), yOf(levels[k]));
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    const wide = Math.max(3.2, Math.min(w, h) / 90);
    for (const [x, y, z, i, s] of beads) {
      const near = 0.5 + 0.5 * Math.max(-1, Math.min(1, z / 36));
      const end = this.lines[i].levels[kept];
      const r = wide * (0.7 + 0.5 * near * (1 - s)) * brain.sizes[i];
      ctx.fillStyle = css(concColour(lightOf(end)), 0.16);
      ctx.beginPath();
      ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = css(mix(concColour(lightOf(end)), INK, 0.35), 0.55 + 0.45 * Math.max(near, s));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
