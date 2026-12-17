/* The brain on a canvas: regions as points at their real positions, connections as lines.
   Turned by dragging; zoomed by the wheel, by pinch, or by the buttons (zoomBy, resetZoom); moved
   with two fingers. Orthographic projection, drawn with the 2D canvas API over the surface of the
   cortex (cortex.js). Until that surface is loaded, or where there is no WebGL, a faint outline,
   the smoothed hull of the points in the current view, takes its place. */

// Colour of a concentration c, from 0 (cold blue) through the curve yellow to the salmon of
// the outreach palette (see --curve and --a1 in ../../outreach.css). Scale 0..1 absolute.
const COLD = [58, 95, 138];
const MID = [205, 200, 122];
const HOT = [254, 172, 158];
const ZOOM_MIN = 0.7;
const ZOOM_MAX = 6;
const YAW = -2.15;         // the first view: the left side, a little from the front
const PITCH = 0.2;
const HALF_LENGTH = 43;    // half the length and half the height of the cortex, in units of the data
const HALF_HEIGHT = 29;
// A finger covers what it touches: it may move further than a mouse within a tap, and reach further.
const TAP_MOVE = { mouse: 5, touch: 12 };
const TAP_REACH = { mouse: 22, touch: 34 };

function mix(a, b, s) {
  return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
}

export function concColour(c) {
  const v = Math.max(0, Math.min(1, c));
  if (v < 0.35) return mix(COLD, MID, v / 0.35);
  return mix(MID, HOT, Math.min(1, (v - 0.35) / 0.65));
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
  /* canvas: the element; regions: array with pos [x,y,z]; links: array of [i, j, weight].
     options: {
       onTap(index | null, clientX, clientY, touch)  a tap on a region, or on empty space (null)
       onHover(index | null, clientX, clientY)  the mouse moves onto a region, or off it
       onTurn()                                 a drag or a pinch begins
       zoomable (default true)                  wheel and pinch zoom
     } */
  constructor(canvas, regions, links, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.regions = regions;
    this.links = links;
    this.onTap = options.onTap || null;
    this.onHover = options.onHover || null;
    this.onTurn = options.onTurn || null;
    this.cortex = null;     // the Cortex that draws the surface, once loaded
    this.zoomable = options.zoomable !== false;
    this.yaw = YAW;
    this.pitch = PITCH;
    this.zoom = 1;
    this.panX = 0;          // pan, in CSS pixels from the centre of the canvas
    this.panY = 0;
    this.conc = null;       // Float64Array of concentrations, or null
    this.selected = null;   // index of a region to ring, or null
    this.hover = null;      // index of the region under the mouse, or null
    this.width = 0;
    this.height = 0;
    this.maxWeight = Math.max(...links.map((e) => e[2]));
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

  /* Back to the first view: the turn, the zoom and the position. */
  resetZoom() {
    this.yaw = YAW;
    this.pitch = PITCH;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.draw();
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
    this.scale = Math.min((this.width * 0.48) / HALF_LENGTH, (this.height * 0.48) / tall) * this.zoom;
    const cx = this.width / 2 + this.panX;
    const cyScreen = this.height / 2 + this.panY;
    this.regions.forEach((r, i) => {
      const p = [0, 1, 2].map((k) => r.pos[k] - this.centre[k]);
      const [x, y, z] = this.turn.map((row) => row[0] * p[0] + row[1] * p[1] + row[2] * p[2]);
      this.screen[i] = [cx + x * this.scale, cyScreen - y * this.scale, z];
    });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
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

  draw() {
    this.resize();
    this.project();
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    const base = Math.max(3, Math.min(this.width, this.height) / 60);
    if (this.cortex && this.cortex.ready) {
      const surface = this.cortex.draw({
        width: this.width, height: this.height, dpr: this.dpr, turn: this.turn, centre: this.centre,
        scale: this.scale, shiftX: this.panX, shiftY: this.panY,
      });
      ctx.drawImage(surface, 0, 0, this.width, this.height);
    } else {
      this.drawOutline(base);
    }
    // connections: faint lines; lit when the two regions carry tau
    for (const [i, j, w] of this.links) {
      const a = this.screen[i];
      const b = this.screen[j];
      let lit = 0;
      if (this.conc) lit = (this.conc[i] + this.conc[j]) / 2;
      const strength = w / this.maxWeight;
      const alpha = 0.1 + 0.25 * strength + 0.6 * Math.min(1, lit);
      const col = this.conc ? concColour(lit) : [244, 239, 230];
      ctx.strokeStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${Math.min(0.9, alpha).toFixed(3)})`;
      ctx.lineWidth = 0.6 + 1.6 * strength;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    // regions, back to front
    const order = this.screen.map((p, i) => i).sort((p, q) => this.screen[p][2] - this.screen[q][2]);
    for (const i of order) {
      const [x, y] = this.screen[i];
      const c = this.conc ? this.conc[i] : 0;
      const col = this.conc ? concColour(c) : [244, 239, 230];
      ctx.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
      ctx.beginPath();
      ctx.arc(x, y, base, 0, Math.PI * 2);
      ctx.fill();
      // a dark rim, so that a point stands out from the surface whatever its colour
      ctx.strokeStyle = "rgba(0,20,45,0.75)";
      ctx.lineWidth = 1;
      ctx.stroke();
      if (i === this.selected) {
        ctx.strokeStyle = "rgba(244,239,230,0.95)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, base * 2.2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (i === this.hover) {
        ctx.strokeStyle = "rgba(244,239,230,0.7)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, base * 1.9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}
