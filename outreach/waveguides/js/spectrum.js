/* Stage 3, optional maths: which modes there are in a thread, counted as in the report (section 4.1.1). The
   field along the core is compared with waves of every length: its Fourier transform, written against the
   effective index n = k / k₀ (equation 4.8). A mode is a peak at its own n_eff. */
import { A3, bigger, CURVE, INK, label, text } from "./draw.js";
import { W } from "./scenes.js";

const RANGE = [1.3, 1.6];
const POINTS = 121;

/* The size of the transform at every n of RANGE, the largest being 1; and the places of its peaks. */
export function spectrum(scene) {
  const { grid, crop, middle, h } = scene;
  const row = Math.floor(middle + 0.22 * h) * grid.nx;             // off the middle: there the second mode is zero
  const from = crop.i0 + 8;
  const count = crop.i1 - from;
  const sizes = Array.from({ length: POINTS }, (_, q) => {
    const k = (RANGE[0] + ((RANGE[1] - RANGE[0]) * q) / (POINTS - 1)) * W;
    let a = 0;
    let b = 0;
    for (let i = 0; i < count; i += 1) {
      // the ends of the piece of wave are softened, or they would count as waves themselves
      const v = grid.Hz[row + from + i] * Math.sin((Math.PI * i) / count) ** 2;
      a += v * Math.cos(k * i);
      b += v * Math.sin(k * i);
    }
    return Math.hypot(a, b);
  });
  const largest = Math.max(...sizes, 1e-9);
  const line = sizes.map((v) => v / largest);
  const peaks = [];
  for (let q = 1; q < POINTS - 1; q += 1) {
    if (line[q] < 0.15 || line[q] <= line[q - 1] || line[q] < line[q + 1]) continue;
    // the top between three points, by the parabola through them
    const shift = (line[q - 1] - line[q + 1]) / (2 * (line[q - 1] - 2 * line[q] + line[q + 1]));
    peaks.push({ n: RANGE[0] + ((RANGE[1] - RANGE[0]) * (q + shift)) / (POINTS - 1), size: line[q] });
  }
  return { line, peaks };
}

/* The chart of it, between top and the bottom of a canvas w wide. theory: the n_eff of each mode. */
export function drawSpectrum(ctx, w, top, bottom, found, theory, words) {
  const big = bigger();
  const [x0, x1] = [20, w - 20];
  const floor = bottom - 42 * big;
  const roof = top + Math.min(30 * big, 0.18 * (bottom - top));      // less over the peaks where there is little room
  const X = (n) => x0 + ((n - RANGE[0]) / (RANGE[1] - RANGE[0])) * (x1 - x0);
  const Y = (v) => floor - v * (floor - roof);
  ctx.strokeStyle = "rgba(244, 239, 230, 0.7)";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x0, floor); ctx.lineTo(x1, floor); ctx.stroke();
  for (const n of [1.35, 1.4, 1.45, 1.5, 1.55]) text(ctx, words.number(n), X(n), floor + 12 * big, { size: 14, align: "center" });
  text(ctx, words.axis, (x0 + x1) / 2, floor + 31 * big, { size: 15, align: "center" });
  ctx.strokeStyle = A3;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 3, 1.5, 3]);
  for (const n of theory) { ctx.beginPath(); ctx.moveTo(X(n), floor); ctx.lineTo(X(n), roof - 6); ctx.stroke(); }
  ctx.setLineDash([]);
  if (!found) { label(ctx, words.wait, w / 2, (roof + floor) / 2, { size: 16, align: "center", colour: INK }); return; }
  ctx.strokeStyle = CURVE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  found.line.forEach((v, q) => ctx.lineTo(x0 + ((x1 - x0) * q) / (POINTS - 1), Y(v)));
  ctx.stroke();
  for (const p of found.peaks) label(ctx, words.number(p.n), X(p.n), Y(p.size) - 13 * big, { size: 17, align: "center", colour: CURVE });
}
