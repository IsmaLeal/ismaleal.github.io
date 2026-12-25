/* The brain on a canvas: regions as points of light at their real positions, over the surface of the cortex
   and the fibres that join them (cortex.js, fibres.js).
   Turned by dragging; zoomed by the wheel, by pinch, or by the buttons (zoomBy, resetZoom); moved
   with two fingers. Orthographic projection. Until the surface is loaded, or where there is no WebGL,
   a faint outline, the smoothed hull of the points in the current view, takes its place, and the
   fibres are drawn with the 2D canvas.
   It draws when something changes: show() for the protein, draw() or requestDraw() for the rest. Only
   the short transitions (a change of data, the way back to the first view) ask for more frames. */
import { COLUMN, concColour, css, GROWTH, INK, ROW } from "./colour.js";
import { lessMotion } from "./dom.js";
import { edges } from "./edges.js";

const ZOOM_MIN = 0.7;
const ZOOM_MAX = 6;
const YAW = -2.15;         // the first view: the left side, a little from the front
const PITCH = 0.2;
const HALF_LENGTH = 43;    // half the length and half the height of the cortex, in units of the data
const HALF_HEIGHT = 29;
const MEAN_VOLUME = 7600;  // of a region, in the units of regions.json: a point of the usual size
const FADE_MS = 380;       // a change of data
const FLIGHT_MS = 600;     // the way to another view
const LEAVE_MS = 3700;     // the way back from a few regions seen from close
const RING = 2.9;          // the ring of a marked region, in radii of a usual point
const CLOSE = 3;           // and how much larger they are seen, at most
// A finger covers what it touches: it may move further than a mouse within a tap, and reach further.
const TAP_MOVE = { mouse: 5, touch: 12 };
const TAP_REACH = { mouse: 22, touch: 34 };

const ease = (s) => s * s * (3 - 2 * s);

/* A ball lit from above and its halo, painted once for each colour and kept. */
const LIT = [250, 230, 128];       // the fibres of the chosen region, when it has its colour: the yellow of ring.js
const NOBODY = 999;                // in the place of the focus, for the fibres of the surface: no region, so none of them stands out
const SWELL = 1.5;                 // a region that has its colour is this much larger
const balls = new Map();
const SPRITE = 64;

function ball(colour) {
  const key = colour.map((v) => Math.round(v / 6)).join();
  if (!balls.has(key)) {
    const paint = (stops, x, y) => {
      const canvas = document.createElement("canvas");
      canvas.width = SPRITE;
      canvas.height = SPRITE;
      const ctx = canvas.getContext("2d");
      const r = SPRITE / 2;
      const fill = ctx.createRadialGradient(x * r, y * r, 0, r, r, r);
      for (const [at, stop] of stops) fill.addColorStop(at, stop);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(r, r, r, 0, Math.PI * 2);
      ctx.fill();
      return canvas;
    };
    const light = colour.map((v) => v + (255 - v) * 0.65);
    const dark = colour.map((v) => v * 0.5);
    balls.set(key, {
      body: paint([[0, css(light)], [0.35, css(colour)], [0.8, css(colour)], [0.93, css(dark)], [1, css(dark, 0)]], 0.7, 0.62),
      halo: paint([[0, css(colour, 0.75)], [0.3, css(colour, 0.32)], [0.65, css(colour, 0.08)], [1, css(colour, 0)]], 1, 1),
    });
  }
  return balls.get(key);
}

/* Convex hull of 2D points [x, y] (monotone chain), in counter-clockwise order. */
function convexHull(points) {
  const pts = points.slice().sort((p, q) => (p[0] - q[0]) || (p[1] - q[1]));
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let k = pts.length - 1; k >= 0; k -= 1) {
    const p = pts[k];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/* Chaikin's corner cutting on a closed polygon: each pass replaces every corner by two points. */
function smoothClosed(poly, passes) {
  let pts = poly;
  for (let pass = 0; pass < passes; pass += 1) {
    const out = [];
    for (let i = 0; i < pts.length; i += 1) {
      const p = pts[i];
      const q = pts[(i + 1) % pts.length];
      out.push([0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]]);
      out.push([0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]);
    }
    pts = out;
  }
  return pts;
}

export class Brain {
  /* canvas: the element; regions: array with pos [x,y,z] and volume; fibres: a Fibres (fibres.js).
     options: {
       onTap(index | null, clientX, clientY, touch)  a tap on a region, or on empty space (null)
       onHover(index | null, clientX, clientY)  the mouse moves onto a region, or off it
       onTurn()                                 a drag or a pinch begins
       zoomable (default true)                  wheel and pinch zoom
       curved (default false)                   always the main fibres as curves, whatever edges.js says
       ringed (default true)                   the region under the mouse has a ring
       wider (default 1)                        how much larger it is where the width of the canvas is what limits it
     } */
  constructor(canvas, regions, fibres, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.regions = regions;
    this.fibres = fibres;
    this.onTap = options.onTap || null;
    this.onHover = options.onHover || null;
    this.onTurn = options.onTurn || null;
    this.curved = Boolean(options.curved);
    this.glows = null;      // the light of each region, for a surface in many colours (cortex.js), or null
    this.cortex = null;     // the Cortex that draws the surface, once loaded
    this.zoomable = options.zoomable !== false;
    this.ringed = options.ringed !== false;
    this.wider = options.wider || 1;
    this.yaw = YAW;
    this.pitch = PITCH;
    this.zoom = 1;
    this.panX = 0;          // pan, in CSS pixels from the centre of the canvas
    this.panY = 0;
    this.conc = null;       // the concentrations, or null: they light the fibres
    this.lens = null;       // { colour, flow }: show() explains it
    this.values = null;     // what colours each region now (Float32Array), or null
    this.target = null;     // what colours them once the transition is over
    this.fade = null;       // the transition of the values: { from, start }
    this.flight = null;     // the transition of the view: { from, to, start, ms }
    this.reveal = 1;        // how much of the regions and the connections has come out, from the front to the back
    this.growth = null;     // while they come out: { start, ms }
    this.phase = 0;         // how far the drops on the fibres have travelled
    this.focus = null;      // the region whose fibres stand out, or null
    this.partner = null;    // with a focus: the region at the other end of the only fibre that is lit
    this.tinted = false;    // the focus and its partner in the colours they have in the ring (ROW, COLUMN), and their fibres in its yellow
    this.marked = [];       // the regions with a ring of their own, in the colour of the protein
    this.selected = null;   // index of a region to ring, or null
    this.hover = null;      // index of the region under the mouse, or null
    this.width = 0;
    this.height = 0;
    this.sizes = regions.map((r) => Math.max(0.72, Math.min(1.4, Math.cbrt(r.volume / MEAN_VOLUME))));
    const front = regions.map((r) => r.pos[1]);
    const [least, most] = [Math.min(...front), Math.max(...front)];
    this.turnOf = front.map((y) => (most - y) / (most - least));     // when each one comes out, from 0 to 1
    // the centre of the box that holds the cortex
    this.centre = [44.8, 55.7, 42];
    this.screen = regions.map(() => [0, 0, 0]);
    this.pointers = new Map();  // pointer id -> { x, y } in client pixels
    this.drag = null;           // one pointer: where it was, where it began, and whether it is a turn
    this.pinch = null;          // two pointers: their distance and their middle at the last move
    this.bindPointer();
  }

  /* Position of a pointer event relative to the canvas, in CSS pixels. */
  local(event) {
    const rect = this.canvas.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  }

  bindPointer() {
    const c = this.canvas;

    c.addEventListener("pointerdown", (event) => {
      c.setPointerCapture(event.pointerId);
      this.flight = null;
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (this.pointers.size === 1) {
        this.drag = { x: event.clientX, y: event.clientY, x0: event.clientX, y0: event.clientY, turning: false };
        c.classList.add("grab");
      } else {
        // a second finger: a pinch, not a turn and not a tap
        this.drag = null;
        this.pinch = { gap: this.pointerGap(), middle: this.pointerMiddle() };
        if (this.onTurn) this.onTurn();
      }
    });

    c.addEventListener("pointermove", (event) => {
      const p = this.pointers.get(event.pointerId);
      if (p) {
        p.x = event.clientX;
        p.y = event.clientY;
      } else if (event.pointerType === "mouse") {
        if (!this.ringed) return;
        const [px, py] = this.local(event);
        this.setHover(this.nearest(px, py, 14), event);
        return;
      }
      if (this.pointers.size === 2) {
        if (this.zoomable && this.pinch) {
          const gap = this.pointerGap();
          const middle = this.pointerMiddle();
          // what was between the fingers stays between the fingers
          this.panX += middle[0] - this.pinch.middle[0];
          this.panY += middle[1] - this.pinch.middle[1];
          if (this.pinch.gap > 0) this.zoomAt(middle[0], middle[1], gap / this.pinch.gap);
          this.pinch = { gap, middle };
          this.keepInside();
          this.requestDraw();
        }
        return;
      }
      if (this.drag && this.pointers.size === 1) {
        const { drag } = this;
        if (!drag.turning) {
          const slack = TAP_MOVE[event.pointerType === "mouse" ? "mouse" : "touch"];
          if (Math.hypot(event.clientX - drag.x0, event.clientY - drag.y0) < slack) return;
          drag.turning = true;
          drag.x = event.clientX;
          drag.y = event.clientY;
          if (this.onTurn) this.onTurn();
          return;
        }
        // a drag across the whole canvas is half a turn, on a small screen as on a large one
        const rate = Math.PI / Math.max(200, Math.min(this.width, 600));
        this.yaw -= (event.clientX - drag.x) * rate;
        this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + (event.clientY - drag.y) * rate));
        drag.x = event.clientX;
        drag.y = event.clientY;
        this.requestDraw();
      }
    });

    // a finger or the mouse lets go: a tap if it did not move, on a region or on empty space
    const release = (event) => {
      if (!this.pointers.has(event.pointerId)) return;
      const { drag } = this;
      this.pointers.delete(event.pointerId);
      this.pinch = null;
      if (this.pointers.size === 1) {
        // one finger of a pinch is still down: it goes on turning
        const [p] = [...this.pointers.values()];
        this.drag = { x: p.x, y: p.y, x0: p.x, y0: p.y, turning: true };
      } else if (this.pointers.size === 0) {
        c.classList.remove("grab");
        if (event.type === "pointerup" && drag && !drag.turning && this.onTap) {
          const touch = event.pointerType !== "mouse";
          const [px, py] = this.local(event);
          this.onTap(this.nearest(px, py, TAP_REACH[touch ? "touch" : "mouse"]), event.clientX, event.clientY, touch);
        }
        this.drag = null;
      }
    };
    c.addEventListener("pointerup", release);
    c.addEventListener("pointercancel", release);

    c.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") this.setHover(null, event);
    });

    c.addEventListener("wheel", (event) => {
      if (!this.zoomable) return;
      event.preventDefault();
      const [px, py] = this.local(event);
      this.zoomAt(px, py, Math.exp(-event.deltaY * 0.0015));
    }, { passive: false });
  }

  /* The distance between the first two pointers, in client pixels. */
  pointerGap() {
    const [a, b] = [...this.pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /* The point halfway between the first two pointers, relative to the canvas. */
  pointerMiddle() {
    const rect = this.canvas.getBoundingClientRect();
    const [a, b] = [...this.pointers.values()];
    return [(a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top];
  }

  setHover(index, event) {
    if (index === this.hover) return;
    this.hover = index;
    if (this.onHover) this.onHover(index, event.clientX, event.clientY);
    this.draw();
  }

  /* Zoom by `factor` keeping the point (px, py) under the same spot on the canvas. */
  zoomAt(px, py, factor) {
    const z0 = this.zoom;
    const z1 = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z0 * factor));
    if (z1 === z0) return;
    const cx = this.width / 2;
    const cy = this.height / 2;
    // the point of the brain under (px, py), before and after the zoom
    const wx = (px - cx - this.panX) / z0;
    const wy = (py - cy - this.panY) / z0;
    this.zoom = z1;
    this.panX = px - cx - wx * z1;
    this.panY = py - cy - wy * z1;
    this.keepInside();
    this.requestDraw();
  }

  /* The centre of the brain may not leave the canvas by more than the brain is magnified. */
  keepInside() {
    const mx = (this.width / 2) * Math.max(0.5, this.zoom);
    const my = (this.height / 2) * Math.max(0.5, this.zoom);
    this.panX = Math.max(-mx, Math.min(mx, this.panX));
    this.panY = Math.max(-my, Math.min(my, this.panY));
  }

  /* Draw at the next frame, once, however many moves arrive before it. */
  requestDraw() {
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame(() => { this.pending = false; this.draw(); });
  }

  /* Zoom by `factor` about the centre of the canvas (the + and − buttons). */
  zoomBy(factor) {
    this.zoomAt(this.width / 2, this.height / 2, factor);
  }

  /* Back to the first view: the turn, the zoom and the position; and then after(). */
  resetZoom(after = null) {
    // the short way round
    const yaw = this.yaw + Math.atan2(Math.sin(YAW - this.yaw), Math.cos(YAW - this.yaw));
    this.flyTo({ yaw, pitch: PITCH, zoom: 1, panX: 0, panY: 0 }, FLIGHT_MS, () => {
      this.yaw = YAW;
      if (after) after();
    });
  }

  /* Come into the first view with a slow turn, once. */
  arrive() {
    Object.assign(this, { pitch: PITCH, zoom: 1, panX: 0, panY: 0 });
    if (lessMotion()) return;
    this.yaw = YAW - 1.5;
    this.flyTo({ yaw: YAW }, 2600);
  }

  /* The regions come out, one after another, and their connections behind them. */
  comeOut(ms) {
    if (lessMotion()) this.reveal = 1; else this.growth = { start: performance.now(), ms };
    this.requestDraw();
  }

  /* How much of a region, or of the connection of two, there is, from 0 to 1. */
  out(i, j = null) {
    if (this.reveal === 1) return 1;
    const from = j === null ? 0.5 * this.turnOf[i] : 0.2 + 0.5 * Math.max(this.turnOf[i], this.turnOf[j]);
    return ease(Math.max(0, Math.min(1, (this.reveal - from) / 0.3)));
  }

  /* The radius of the point of a usual region, at this zoom; a ring of its own (marked) is RING times that. */
  pointSize() { return Math.max(3.4, Math.min(this.width, this.height) / 62) * Math.min(1.5, Math.max(1, this.zoom ** 0.4)); }

  /* Close to these regions, with all of them in sight and `room` pixels free under their rings. It returns where that room
     begins: [x of the middle, y]. goAway() goes slowly from there back to the first view. */
  comeClose(indices, room) {
    if (this.canvas.clientWidth === 0) return [0, 0];
    this.flight = null;
    Object.assign(this, { yaw: YAW, pitch: PITCH, zoom: 1, panX: 0, panY: 0 });
    this.resize();
    this.project();
    const [xs, ys] = [0, 1].map((k) => indices.map((i) => this.screen[i][k]));
    const middle = (v) => (Math.min(...v) + Math.max(...v)) / 2;
    const wide = Math.max(...xs) - Math.min(...xs);
    const high = Math.max(...ys) - Math.min(...ys);
    this.zoom = Math.max(1, Math.min(CLOSE, (0.5 * this.width) / wide, (0.5 * this.height) / high));
    this.panX = (this.width / 2 - middle(xs)) * this.zoom;
    const reach = (high / 2) * this.zoom + 1.15 * RING * this.pointSize() + 6;       // from the middle of them to under their rings
    const y = Math.min(this.height / 2, this.height - room - reach);
    this.panY = (this.height / 2 - middle(ys)) * this.zoom + y - this.height / 2;
    this.draw();
    return [this.width / 2, y + reach];
  }

  goAway() {
    this.flyTo({ yaw: YAW, pitch: PITCH, zoom: 1, panX: 0, panY: 0 }, LEAVE_MS, null, ease);
  }

  flyTo(to, ms, after = null, pace = (s) => 1 - (1 - s) ** 3) {
    if (lessMotion()) {
      Object.assign(this, to);
      if (after) after();
      this.draw();
      return;
    }
    const from = Object.fromEntries(Object.keys(to).map((key) => [key, this[key]]));
    this.flight = { from, to, ms, after, pace, start: performance.now() };
    this.requestDraw();
  }

  /* What the regions and the fibres show from now on.
     conc: the concentration of each region, or null for a brain with no protein;
     smooth: fade into it (a jump), instead of showing it at once (the next frame of a run);
     phase: how far the drops on the fibres have travelled, in fibres;
     lens: null, to colour each region by its concentration; or { values, colour, flow } to light each one
     with another quantity, from 0 to 1, in one colour. flow: the drops on the fibres stay on. */
  show(conc, { smooth = false, phase = this.phase, lens = null } = {}) {
    const values = lens ? lens.values : conc;
    if (smooth && !lessMotion()) {
      const from = this.values && Boolean(this.lens) === Boolean(lens) ? this.values : new Float32Array(this.regions.length);
      this.fade = { from, start: performance.now() };
    }
    this.target = values ? Float32Array.from(values) : null;
    if (!this.target) this.fade = null;
    this.conc = conc ? Float32Array.from(conc) : null;
    this.lens = lens ? { colour: lens.colour, flow: Boolean(lens.flow) } : null;
    this.phase = lessMotion() ? 0 : phase;
    this.requestDraw();
  }

  /* Advance the transitions; they ask for another frame while they last. */
  animate() {
    const now = performance.now();
    this.values = this.target;
    if (this.fade) {
      const s = Math.min(1, (now - this.fade.start) / FADE_MS);
      const { from } = this.fade;
      this.values = this.target.map((v, i) => from[i] + (v - from[i]) * ease(s));
      if (s === 1) this.fade = null;
    }
    if (this.flight) {
      const { from, to, ms, after, pace, start } = this.flight;
      const s = Math.min(1, Math.max(0, (now - start) / ms));
      for (const key of Object.keys(to)) this[key] = from[key] + (to[key] - from[key]) * pace(s);
      if (s === 1) {
        this.flight = null;
        if (after) after();
      }
    }
    if (this.growth) {
      this.reveal = Math.min(1, Math.max(0, (now - this.growth.start) / this.growth.ms));
      if (this.reveal === 1) this.growth = null;
    }
    if (this.fade || this.flight || this.growth) this.requestDraw();
  }

  /* Index of the region whose point is nearest to (px, py) within `reach` CSS pixels, or null.
     Between points at about the same distance, the one closer to the viewer. */
  nearest(px, py, reach) {
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < this.screen.length; i += 1) {
      const d = Math.hypot(this.screen[i][0] - px, this.screen[i][1] - py);
      if (d >= reach) continue;
      const score = d - (this.screen[i][2] / HALF_LENGTH) * 5;
      if (score < bestD) { bestD = score; best = i; }
    }
    return best;
  }

  /* The regions on the screen: x, y in CSS pixels, and the depth (larger is closer to the viewer).
     In the data x grows to the left of the head, y to the front, z to the top. The brain turns around
     its vertical axis (yaw) and tilts (pitch); this.turn holds the rows of that rotation. */
  project() {
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    this.turn = [
      [-cy, sy, 0],             // screen right
      [sy * sp, cy * sp, cp],   // screen up
      [-sy * cp, -cy * cp, sp], // towards the viewer
    ];
    const tall = Math.hypot(HALF_HEIGHT * cp, HALF_LENGTH * sp);
    this.scale = Math.min((this.width * 0.48 * this.wider) / HALF_LENGTH, (this.height * 0.48) / tall) * this.zoom;
    const cx = this.width / 2 + this.panX;
    const cyScreen = this.height / 2 + this.panY;
    this.place = (pos) => {
      const p = [0, 1, 2].map((k) => pos[k] - this.centre[k]);
      const [x, y, z] = this.turn.map((row) => row[0] * p[0] + row[1] * p[1] + row[2] * p[2]);
      return [cx + x * this.scale, cyScreen - y * this.scale, z];
    };
    this.regions.forEach((r, i) => { this.screen[i] = this.place(r.pos); });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    // above 2 the eye sees no difference, and a phone pays for it
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(10, Math.round(rect.width));
    const h = Math.max(10, Math.round(rect.height));
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this.width = w;
    this.height = h;
    this.dpr = dpr;
  }

  /* The outline: the hull of the points on screen, pushed out a little, then smoothed. */
  drawOutline(base) {
    const ctx = this.ctx;
    const pts = this.screen.map((p) => [p[0], p[1]]);
    const hull = convexHull(pts);
    let mx = 0;
    let my = 0;
    for (const [x, y] of hull) { mx += x / hull.length; my += y / hull.length; }
    const push = base * 1.8;
    const grown = hull.map(([x, y]) => {
      const dx = x - mx;
      const dy = y - my;
      const d = Math.hypot(dx, dy) || 1;
      return [x + (dx / d) * push, y + (dy / d) * push];
    });
    const outline = smoothClosed(grown, 3);
    ctx.beginPath();
    outline.forEach(([x, y], k) => { if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.closePath();
    ctx.fillStyle = "rgba(244,239,230,0.035)";
    ctx.fill();
    ctx.strokeStyle = "rgba(244,239,230,0.16)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  /* Every connection of the data, as a straight line between its two regions: the thicker and brighter,
     the stronger. conc, the concentration of each region, or null, lights them; with a region in focus,
     its own connections stand out and the others fade; with a partner too, only the one between the two does. */
  drawLines(conc) {
    const ctx = this.ctx;
    const focus = this.focus;
    const partner = focus === null ? null : this.partner;
    for (const { i, j, weight } of this.fibres.curves) {
      const out = this.out(i, j);
      if (out === 0) continue;
      const mine = focus === null || (partner === null ? i === focus || j === focus : (i === focus && j === partner) || (j === focus && i === partner));
      const strength = weight / this.fibres.heaviest;
      const lit = conc ? (conc[i] + conc[j]) / 2 : 0;
      let alpha = 0.12 + 0.3 * strength + 0.6 * Math.min(1, lit);
      if (focus !== null) alpha = mine ? Math.max(0.45, alpha * 1.6) : alpha * 0.25;
      const alone = partner !== null && mine;      // the only one lit: seen however weak it is
      const yellow = focus !== null && mine && (this.tinted || alone);
      ctx.strokeStyle = css(conc ? concColour(lit) : yellow ? LIT : INK, alone ? 0.95 : Math.min(0.9, alpha).toFixed(3));
      ctx.lineWidth = (alone ? 2 : 0.9) + 2.2 * strength;
      ctx.beginPath();
      ctx.moveTo(this.screen[i][0], this.screen[i][1]);
      ctx.lineTo(...[0, 1].map((k) => this.screen[i][k] + out * (this.screen[j][k] - this.screen[i][k])));
      ctx.stroke();
    }
  }

  /* One fibre, between the regions i and j, bright over everything else. Nothing if there is none. */
  drawFibre(i, j, base) {
    const curve = this.fibres.curves.find((c) => (c.i === i && c.j === j) || (c.i === j && c.j === i));
    if (!curve) return;
    const { ctx } = this;
    const flat = (pos) => this.place(pos).slice(0, 2);
    ctx.save();
    ctx.lineCap = "round";
    ctx.shadowColor = "rgb(250,230,128)";
    ctx.shadowBlur = 10;
    ctx.strokeStyle = "rgb(255,244,190)";
    ctx.lineWidth = Math.max(2.5, base * 0.7);
    ctx.beginPath();
    ctx.moveTo(...flat(curve.a));
    ctx.quadraticCurveTo(...flat(curve.bend), ...flat(curve.b));
    ctx.stroke();
    ctx.restore();
  }

  draw() {
    if (this.canvas.clientWidth === 0) return;     // hidden: this step of the stage does not show it
    this.resize();
    this.animate();
    this.project();
    const { ctx, lens, values } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    const base = this.pointSize();
    const conc = lens && !lens.flow ? null : this.conc;
    const simple = this.curved || edges.mode === "simple";
    const one = this.focus !== null && this.partner !== null;      // only the fibre between the two is lit
    const focus = one ? NOBODY : this.focus;
    if (this.cortex && this.cortex.ready) {
      const surface = this.cortex.draw({
        width: this.width, height: this.height, dpr: this.dpr, turn: this.turn, centre: this.centre,
        scale: this.scale, shiftX: this.panX, shiftY: this.panY,
        values, conc, lens, glows: this.glows, focus, phase: this.phase, fibres: simple && this.reveal === 1,
      });
      ctx.drawImage(surface, 0, 0, this.width, this.height);
    } else {
      this.drawOutline(base);
      if (simple) this.fibres.drawFlat(ctx, (pos) => this.place(pos).slice(0, 2), conc, focus);
    }
    if (!simple) this.drawLines(conc);
    else if (one) this.drawFibre(this.focus, this.partner, base);
    // the regions, back to front: the near ones larger and brighter
    const order = this.screen.map((p, i) => i).sort((p, q) => this.screen[p][2] - this.screen[q][2]);
    const lit = this.focus === null ? null : one ? new Set([this.focus, this.partner]) : this.fibres.around(this.focus);
    for (const i of order) {
      const out = this.out(i);
      if (out === 0) continue;
      const [x, y, z] = this.screen[i];
      const near = 0.5 + 0.5 * Math.max(-1, Math.min(1, z / 36));
      const value = values ? Math.max(0, Math.min(1, values[i])) : 0;
      let colour = INK;
      if (lens) colour = lens.colour.map((v, k) => [70, 90, 125][k] * (1 - value) + v * value);
      else if (values) colour = concColour(value);
      // the chosen region and its partner, in the colours they have in the ring
      const end = this.tinted && this.focus !== null ? [this.focus, this.partner].indexOf(i) : -1;
      if (end >= 0) colour = [ROW, COLUMN][end];
      const { body, halo } = ball(colour);
      const r = base * this.sizes[i] * (0.62 + 0.5 * near) * out * (end >= 0 ? SWELL : 1);
      if (value > 0.01) {
        const reach = r * (2 + 2.6 * Math.sqrt(value));
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.min(1, value * 3) * (0.4 + 0.6 * near);
        ctx.drawImage(halo, x - reach, y - reach, 2 * reach, 2 * reach);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.globalAlpha = (0.42 + 0.58 * near) * (lit && !lit.has(i) ? 0.4 : 1);
      ctx.drawImage(body, x - r, y - r, 2 * r, 2 * r);
      ctx.globalAlpha = 1;
      if (i === this.selected || i === this.hover || (i === this.partner && this.focus !== null)) {
        ctx.strokeStyle = css(INK, i === this.selected ? 0.95 : 0.7);
        ctx.lineWidth = i === this.selected ? 2 : 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r + base * 0.9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // over all the rest, since they may be at the far side
    for (const i of this.marked) {
      const [x, y] = this.screen[i];
      ctx.strokeStyle = css(GROWTH);
      ctx.lineWidth = Math.max(2.5, base * 0.5);
      ctx.beginPath();
      ctx.arc(x, y, base * RING, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
