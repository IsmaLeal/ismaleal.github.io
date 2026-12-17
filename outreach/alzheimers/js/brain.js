/* The brain on a canvas: regions as points at their real positions, connections as lines.
   Turned by dragging; zoomed by the wheel, by pinch, or by the buttons (zoomBy, resetZoom).
   Orthographic projection, drawn with the 2D canvas API. A faint outline, the smoothed hull of the
   points in the current view, sits behind them so that the shape reads as a brain. */

// Colour of a concentration c, from 0 (cold blue) through the curve yellow to the salmon of
// the outreach palette (see --curve and --a1 in ../../outreach.css). Scale 0..1 absolute.
const COLD = [58, 95, 138];
const MID = [205, 200, 122];
const HOT = [254, 172, 158];
const ZOOM_MIN = 0.7;
const ZOOM_MAX = 6;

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
       onTap(index | null, clientX, clientY)    a tap on a region, or on empty space (null)
       onHover(index | null, clientX, clientY)  the mouse moves onto a region, or off it
       zoomable (default true)                  wheel and pinch zoom
     } */
  constructor(canvas, regions, links, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.regions = regions;
    this.links = links;
    this.onTap = options.onTap || null;
    this.onHover = options.onHover || null;
    this.zoomable = options.zoomable !== false;
    this.yaw = -0.6;
    this.pitch = 0.25;
    this.zoom = 1;
    this.panX = 0;          // pan, in CSS pixels from the centre of the canvas
    this.panY = 0;
    this.conc = null;       // Float64Array of concentrations, or null
    this.selected = null;   // index of a region to ring, or null
    this.hover = null;      // index of the region under the mouse, or null
    this.width = 0;
    this.height = 0;
    this.maxWeight = Math.max(...links.map((e) => e[2]));
    // centre and scale of the cloud of points
    const n = regions.length;
    this.centre = [0, 0, 0];
    for (const r of regions) for (let k = 0; k < 3; k += 1) this.centre[k] += r.pos[k] / n;
    this.radius = 0;
    for (const r of regions) {
      const d = Math.hypot(r.pos[0] - this.centre[0], r.pos[1] - this.centre[1], r.pos[2] - this.centre[2]);
      this.radius = Math.max(this.radius, d);
    }
    this.screen = regions.map(() => [0, 0, 0]);
    this.pointers = new Map();  // pointer id -> { x, y } in client pixels
    this.drag = null;           // one pointer: where it was, and how far it moved
    this.pinch = 0;             // distance between two pointers at the last move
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
        this.drag = { x: event.clientX, y: event.clientY, moved: 0 };
        c.classList.add("grab");
      } else {
        // a second finger: a pinch, not a turn and not a tap
        this.drag = null;
        this.pinch = this.pointerGap();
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
        if (this.zoomable && this.pinch > 0) {
          const gap = this.pointerGap();
          const [mx, my] = this.pointerMiddle();
          this.zoomAt(mx, my, gap / this.pinch);
          this.pinch = gap;
        }
        return;
      }
      if (this.drag && this.pointers.size === 1) {
        const dx = event.clientX - this.drag.x;
        const dy = event.clientY - this.drag.y;
        this.drag.x = event.clientX;
        this.drag.y = event.clientY;
        this.drag.moved += Math.abs(dx) + Math.abs(dy);
        this.yaw += dx * 0.01;
        this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch + dy * 0.01));
        this.draw();
      }
    });

    // a finger or the mouse lets go: a tap if it did not move, on a region or on empty space
    const release = (event) => {
      if (!this.pointers.has(event.pointerId)) return;
      const drag = this.drag;
      this.pointers.delete(event.pointerId);
      if (this.pointers.size < 2) this.pinch = 0;
      if (this.pointers.size === 0) {
        c.classList.remove("grab");
        if (event.type === "pointerup" && drag && drag.moved < 8 && this.onTap) {
          const [px, py] = this.local(event);
          this.onTap(this.nearest(px, py, 22), event.clientX, event.clientY);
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
    this.draw();
  }

  /* Zoom by `factor` about the centre of the canvas (the + and − buttons). */
  zoomBy(factor) {
    this.zoomAt(this.width / 2, this.height / 2, factor);
  }

  resetZoom() {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.draw();
  }

  /* Index of the region whose point is nearest to (px, py) within `reach` CSS pixels, or null. */
  nearest(px, py, reach) {
    let best = null;
    let bestD = reach;
    for (let i = 0; i < this.screen.length; i += 1) {
      const d = Math.hypot(this.screen[i][0] - px, this.screen[i][1] - py);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  project() {
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const scale = (Math.min(this.width, this.height) * 0.46 / this.radius) * this.zoom;
    const cx = this.width / 2 + this.panX;
    const cyScreen = this.height / 2 + this.panY;
    this.regions.forEach((r, i) => {
      const x = r.pos[0] - this.centre[0];
      const y = r.pos[1] - this.centre[1];
      const z = r.pos[2] - this.centre[2];
      // turn around the vertical axis (yaw), then tilt (pitch)
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      this.screen[i] = [cx + x1 * scale, cyScreen - y2 * scale, z2];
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
    this.drawOutline(base);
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
