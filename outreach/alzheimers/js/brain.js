/* The brain on a canvas: regions as points at their real positions, connections as lines,
   turned by dragging. Orthographic projection, drawn with the 2D canvas API. */

// Colour of a concentration c, from 0 (cold blue) through the curve yellow to the salmon of
// the outreach palette (see --curve and --a1 in ../../outreach.css). Scale 0..1 absolute.
const COLD = [58, 95, 138];
const MID = [205, 200, 122];
const HOT = [254, 172, 158];

function mix(a, b, s) {
  return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
}

export function concColour(c) {
  const v = Math.max(0, Math.min(1, c));
  if (v < 0.35) return mix(COLD, MID, v / 0.35);
  return mix(MID, HOT, Math.min(1, (v - 0.35) / 0.65));
}

export class Brain {
  /* canvas: the element; regions: array with pos [x,y,z]; links: array of [i, j, weight];
     options: { onTap(index), autoTurn (bool) } */
  constructor(canvas, regions, links, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.regions = regions;
    this.links = links;
    this.onTap = options.onTap || null;
    this.autoTurn = Boolean(options.autoTurn);
    this.yaw = -0.6;
    this.pitch = 0.25;
    this.conc = null;        // Float64Array of concentrations, or null
    this.selected = null;    // index of a region to ring, or null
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
    this.bindPointer();
  }

  bindPointer() {
    let start = null;
    this.canvas.addEventListener("pointerdown", (event) => {
      start = { x: event.clientX, y: event.clientY, moved: 0 };
      this.canvas.setPointerCapture(event.pointerId);
      this.canvas.classList.add("grab");
    });
    this.canvas.addEventListener("pointermove", (event) => {
      if (!start) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      start.x = event.clientX;
      start.y = event.clientY;
      start.moved += Math.abs(dx) + Math.abs(dy);
      this.yaw += dx * 0.01;
      this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch + dy * 0.01));
      this.draw();
    });
    const end = (event) => {
      if (!start) return;
      const tapped = start.moved < 8;
      const rect = this.canvas.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      start = null;
      this.canvas.classList.remove("grab");
      if (tapped && this.onTap) {
        const hit = this.nearest(px, py, 22);
        if (hit !== null) this.onTap(hit);
      }
    };
    this.canvas.addEventListener("pointerup", end);
    this.canvas.addEventListener("pointercancel", () => { start = null; this.canvas.classList.remove("grab"); });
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
    const scale = (Math.min(this.width, this.height) * 0.46) / this.radius;
    const cx = this.width / 2;
    const cyScreen = this.height / 2;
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

  draw() {
    this.resize();
    this.project();
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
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
    const base = Math.max(3, Math.min(this.width, this.height) / 60);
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
      }
    }
  }
}
