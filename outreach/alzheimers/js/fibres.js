/* The fibres: which connections are drawn, and the curve of each one. The data say which regions a bundle
   of fibres joins, and how strong it is; they do not say by which way it goes. So the curves are a drawing:
   each one bends towards the white matter of its side, as real bundles do, and those that cross from one
   side to the other rise over the middle of the brain.
   Drawn by cortex.js with WebGL, or by drawFlat() here where there is none. */
import { concColour, css, INK } from "./colour.js";

const STRONGEST = 300;             // how many connections are always drawn, the strongest first
const AT_LEAST = 3;                // and at least this many of every region
const SEGMENTS = 14;               // pieces of one curve
const CORES = { left: [58, 54, 46], right: [31.5, 54, 46] };  // the white matter of each side, in the data
const BRIDGE = [44.8, 54, 55];     // where the fibres from side to side cross
export const FLOATS = 14;          // numbers per vertex: three points, t, side, strength, the two regions

function towards(a, b, s) {
  return a.map((v, k) => v + (b[k] - v) * s);
}

export class Fibres {
  /* regions: array with pos and hemi; links: array of [i, j, weight]. */
  constructor(regions, links) {
    const sorted = links.slice().sort((p, q) => q[2] - p[2]);
    const heaviest = sorted[0][2];
    this.heaviest = heaviest;
    const times = new Map();
    const main = [];
    const rest = [];
    for (const link of sorted) {
      const seen = [link[0], link[1]].map((i) => times.get(i) || 0);
      const chosen = main.length < STRONGEST || Math.min(...seen) < AT_LEAST;
      (chosen ? main : rest).push(link);
      if (chosen) [link[0], link[1]].forEach((i, e) => times.set(i, seen[e] + 1));
    }
    // the main ones first: the others are drawn only for the region that the reader points at
    this.mainCount = main.length;
    this.curves = main.concat(rest).map(([i, j, weight]) => {
      const a = regions[i].pos;
      const b = regions[j].pos;
      const middle = a.map((v, k) => (v + b[k]) / 2);
      const length = Math.hypot(...a.map((v, k) => v - b[k]));
      const same = regions[i].hemi === regions[j].hemi;
      const goal = same ? CORES[regions[i].hemi] : BRIDGE;
      const bend = Math.min(same ? 0.75 : 1, length / 45);
      return { i, j, a, b, weight, bend: towards(middle, goal, bend), strength: (weight / heaviest) ** 0.4 };
    });
  }

  /* The ribbons for WebGL: { vertices, index, mainIndex }, where the first mainIndex entries of the
     index draw the main fibres. Every vertex holds the whole curve, and cortex.js bends it. */
  mesh() {
    const across = 2 * (SEGMENTS + 1);
    const vertices = new Float32Array(this.curves.length * across * FLOATS);
    const index = new Uint16Array(this.curves.length * SEGMENTS * 6);
    let v = 0;
    let x = 0;
    this.curves.forEach(({ i, j, a, b, bend, strength }, curve) => {
      for (let s = 0; s <= SEGMENTS; s += 1) {
        for (const side of [-1, 1]) {
          vertices.set([...a, ...bend, ...b, s / SEGMENTS, side, strength, i, j], v);
          v += FLOATS;
        }
        if (s === SEGMENTS) continue;
        const at = curve * across + 2 * s;
        index.set([at, at + 1, at + 2, at + 2, at + 1, at + 3], x);
        x += 6;
      }
    });
    return { vertices, index, mainIndex: this.mainCount * SEGMENTS * 6 };
  }

  /* The regions at the other end of the fibres of region i, and i itself. */
  around(i) {
    const found = new Set([i]);
    for (const curve of this.curves) {
      if (curve.i === i) found.add(curve.j);
      if (curve.j === i) found.add(curve.i);
    }
    return found;
  }

  /* The same curves with the 2D canvas. project(point) gives [x, y] on the screen; conc, the concentration
     of each region, or null; focus, the region whose fibres are shown alone, or null. */
  drawFlat(ctx, project, conc, focus) {
    this.curves.forEach(({ i, j, a, b, bend, strength }, curve) => {
      if (focus === null ? curve >= this.mainCount : (i !== focus && j !== focus)) return;
      const c = conc ? (conc[i] + conc[j]) / 2 : 0;
      const alpha = (focus === null ? 0.06 : 0.25) + 0.22 * strength + 0.4 * Math.min(1, c * 2);
      ctx.strokeStyle = css(conc ? concColour(c) : INK, Math.min(0.9, alpha).toFixed(3));
      ctx.lineWidth = 0.6 + 1.8 * strength;
      ctx.beginPath();
      ctx.moveTo(...project(a));
      ctx.quadraticCurveTo(...project(bend), ...project(b));
      ctx.stroke();
    });
  }
}
