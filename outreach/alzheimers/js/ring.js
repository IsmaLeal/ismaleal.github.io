/* From the brain to a graph: the regions leave their places in the brain and stand in a ring, and every
   fibre goes with its two regions. Drawn on a canvas that lies over the brain of the first stage: it
   begins exactly where the brain draws its regions (Brain.screen) and its fibres, bent or straight
   (edges.js), so that nothing jumps. In the ring every fibre is a straight line. A tap on a node of the
   ring lights its fibres (focus); with a partner, only the fibre between the two is lit. */
import { COLUMN, css, INK, mix, ROW } from "./colour.js";
import { lessMotion } from "./dom.js";
import { edges } from "./edges.js";
import { prepare } from "./vessel.js";

const FLIGHT_MS = 1300;
const LIT = [250, 230, 128];       // the fibres of the chosen node (the yellow of cortex.js)
const SHADES = 8;                  // the strengths of the fibres are drawn in this many shades
const REACH = 26;                  // how near a finger must be to a node, in CSS pixels
const REACH_ONLY = 44;             // and to the only node that answers (this.only): its neighbours do not compete

const ease = (s) => s * s * (3 - 2 * s);
const between = (a, b, s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];

/* Where node i of n stands on a ring of radius r around (cx, cy): the first one on top, clockwise. */
export function ringPlace(i, n, cx, cy, r) {
  const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
}

export class Ring {
  /* brain: the Brain under this canvas; onTap(index | null, clientX, clientY, touch): a tap on a node of
     the ring, or beside them all; onArrive(): the regions have got to the ring, or back to the brain. */
  constructor(canvas, brain, { onTap, onArrive }) {
    this.canvas = canvas;
    this.brain = brain;
    this.onTap = onTap;
    this.onArrive = onArrive;
    this.s = 0;                // 0: in the brain; 1: in the ring
    this.goal = 0;
    this.flight = 0;           // counts the flights: one that is overtaken stops
    this.focus = null;
    this.partner = null;       // with a focus: the node at the other end of the only fibre that is lit
    this.tints = [0, 0];       // how much of their own colours (ROW, COLUMN) the focus and the partner have, 0 to 1
    this.only = null;          // the only node that answers a tap (none does if it is negative), or null: all do
    this.nodes = [];
    canvas.addEventListener("pointerdown", (event) => {
      const box = canvas.getBoundingClientRect();
      const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      if (this.only !== null) {
        const node = this.nodes[this.only];
        if (!node || Math.hypot(node[0] - x, node[1] - y) > REACH_ONLY) return;
        this.focus = this.only;
        this.partner = null;
        this.draw();
        this.onTap(this.focus, event.clientX, event.clientY, event.pointerType !== "mouse");
        return;
      }
      const far = this.nodes.map(([nx, ny]) => Math.hypot(nx - x, ny - y));
      const i = far.indexOf(Math.min(...far));
      this.focus = far[i] < REACH ? i : null;
      this.partner = null;
      this.draw();
      this.onTap(this.focus, event.clientX, event.clientY, event.pointerType !== "mouse");
    });
  }

  /* To the ring (true) or back to the brain (false); with `keep`, what is lit stays lit. */
  go(loose, keep = false) {
    this.goal = loose ? 1 : 0;
    if (!keep) this.focus = null;
    this.partner = null;
    this.flight += 1;
    const flight = this.flight;
    if (lessMotion()) { this.s = this.goal; this.draw(); this.onArrive(); return; }
    const from = this.s;
    if (from === this.goal) { this.draw(); this.onArrive(); return; }      // there already
    const start = performance.now();
    const tick = (now) => {
      if (flight !== this.flight) return;
      const f = Math.max(0, Math.min(1, (now - start) / FLIGHT_MS));   // a busy page may give a time before the start
      this.s = from + (this.goal - from) * ease(f);
      this.draw();
      if (f < 1) requestAnimationFrame(tick); else this.onArrive();
    };
    requestAnimationFrame(tick);
  }

  /* Back in the brain at once, whatever was on its way. */
  reset() {
    this.flight += 1;
    this.s = 0;
    this.goal = 0;
    this.focus = null;
    this.partner = null;
    this.draw();
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    if (this.s === 0) return;      // the brain itself is what shows
    const { ctx, w, h } = page;
    const { brain, s } = this;
    const { regions, fibres } = brain;
    const n = regions.length;
    const radius = Math.min(w, h) * 0.44;
    const place = brain.place || (() => [w / 2, h / 2]);
    const ring = regions.map((r, i) => ringPlace(i, n, w / 2, h / 2, radius));
    this.nodes = regions.map((r, i) => between(brain.screen[i], ring[i], s));
    // In the ring a fibre is a straight line: on the way, the bend that the brain gave it flattens.
    // The fibres of about the same strength are drawn in one stroke: 1654 strokes a frame are too many
    // for a phone.
    // A brain of main fibres only (fibres.js, edges.js) gets the others in the second half of the way.
    ctx.lineCap = "round";
    const simple = edges.mode === "simple";
    const late = simple ? Math.max(0, 2 * s - 1) : 1;
    const draw = (lit, main) => {
      if (!main && late === 0) return;
      for (let shade = 0; shade < SHADES; shade += 1) {
        const strength = (shade + 0.5) / SHADES;
        ctx.beginPath();
        fibres.curves.forEach((curve, k) => {
          const { i, j } = curve;
          const mine = this.focus !== null && (this.partner === null
            ? i === this.focus || j === this.focus
            : (i === this.focus && j === this.partner) || (j === this.focus && i === this.partner));
          if (mine !== lit || Math.min(SHADES - 1, Math.floor(curve.strength * SHADES)) !== shade) return;
          if ((k < fibres.mainCount) !== main) return;
          const bend = simple ? place(curve.bend) : between(brain.screen[i], brain.screen[j], 0.5);
          const control = between(bend, between(ring[i], ring[j], 0.5), s);
          ctx.moveTo(...this.nodes[i]);
          ctx.quadraticCurveTo(...control, ...this.nodes[j]);
        });
        const faint = this.focus !== null && !lit;
        const alone = lit && this.partner !== null;      // the only fibre lit: seen however weak it is
        ctx.strokeStyle = css(lit ? LIT : INK, alone ? 0.95 : ((0.05 + 0.34 * strength) * (faint ? 0.3 : 1) + (lit ? 0.35 : 0)) * (main ? 1 : late));
        ctx.lineWidth = alone ? 2 + 1.7 * strength : 0.5 + 1.7 * strength;
        ctx.stroke();
      }
    };
    draw(false, false);
    draw(false, true);
    if (this.focus !== null) { draw(true, false); draw(true, true); }
    const lit = this.focus === null ? null : this.partner === null ? fibres.around(this.focus) : new Set([this.focus, this.partner]);
    const size = Math.max(2.6, Math.min(5.5, radius / 34));
    this.nodes.forEach(([x, y], i) => {
      const r = size * (1 + (1 - s) * (brain.sizes[i] - 1));
      const end = this.focus === null ? -1 : [this.focus, this.partner].indexOf(i);
      const tint = end < 0 ? 0 : this.tints[end];
      ctx.fillStyle = css(tint ? mix(INK, [ROW, COLUMN][end], tint) : INK, lit && !lit.has(i) ? 0.35 : 0.95);
      ctx.beginPath();
      // a point that takes its colour swells, and stays a little larger
      ctx.arc(x, y, end < 0 ? r : r * (1.6 + 0.7 * tint + 1.6 * Math.sin(Math.PI * tint)), 0, Math.PI * 2);
      ctx.fill();
    });
  }
}
