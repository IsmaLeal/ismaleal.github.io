/* How much light a bend lets out, worked out and not simulated (stage 6, at real size: a board of
   centimetres around a core of 3 µm would need some 10¹¹ cells, a million times those of this page).

   The thread is the one of the page: a flat core of height h = THIN between two claddings, light with the
   magnetic field out of the screen, its first mode (fdtd.js, guidedModes: k along the core, ky across it,
   gamma the fading of its tail outside). Bent with a radius R (to the middle of the core), the tail on the
   outside of the bend would have to go faster than light in the cladding beyond the radius r_t = k R / (w n₂),
   and from there on it leaves. What leaves per unit of length (Marcuse, 1971, "Bending losses of the asymmetric
   slab waveguide", Bell Syst. Tech. J. 50, 2551, done here for this polarisation and with the fading of the
   tail around a circle kept whole, not to first order):

     α(R) = γ cos²(ky h/2) e^(−2Φ) / ( n₂² k [ (h/2 + sin(ky h)/(2 ky)) / n₁² + cos²(ky h/2) / (γ n₂²) ] )
     Φ = ν artanh(s/ν) − s,   ν = k R,   s = √(ν² − (w n₂ (R + h/2))²)

   Φ is what the tail fades between the wall of the core and r_t. Checked against the simulation of this page
   (a pulse with a bell of 12 µm going round half a turn, the light that crosses the thread every 10° of it, the
   loss per length from 40° on; node, December 2026): between 20 and 80 µm of radius the simulation gives 0.76
   to 1.11 times this α with 12 cells per wavelength, and 0.81 to 1.14 with 24; with the short pulse of the
   page, 0.76 to 1.25. From 100 µm up the loss is too small for the simulation to measure. A quarter turn with
   an outer radius of 50 µm keeps 70.8 % by this formula and 70.7 % in the simulation of stage 4.
   Not in it: the light lost where the curvature changes at once, what the glass absorbs, its roughness. */
import { guidedModes, N_CLAD, N_CORE } from "./fdtd.js";
import { evenly, smooth } from "./paths.js";
import { MICRON, THIN, W } from "./scenes.js";

const MODE = guidedModes(THIN, W)[0];
const HALF = THIN / 2;
const WALL = Math.cos(MODE.ky * HALF) ** 2;            // the field at the wall of the core, squared (1 in its middle)
const FRONT = (MODE.gamma * WALL)
  / (N_CLAD ** 2 * MODE.k * ((HALF + Math.sin(MODE.ky * THIN) / (2 * MODE.ky)) / N_CORE ** 2 + WALL / (MODE.gamma * N_CLAD ** 2)));

/* The part of the light lost per micrometre of thread bent with a radius r (µm, to the middle of the core). */
export function lossPerMicron(r) {
  const nu = MODE.k * r * MICRON;
  const wall = W * N_CLAD * (r * MICRON + HALF);
  if (wall >= nu) return FRONT * MICRON;                // so tight that the tail leaves from the wall itself
  const s = Math.sqrt(nu * nu - wall * wall);
  return FRONT * MICRON * Math.exp(-2 * (nu * Math.atanh(s / nu) - s));
}

/* The radius (µm) at which a quarter of a turn lets out this part of the light. */
export function radiusThatLoses(part) {
  let [low, high] = [10, 1000];
  for (let n = 0; n < 50; n += 1) {
    const r = (low + high) / 2;
    if (1 - Math.exp(-lossPerMicron(r) * (Math.PI / 2) * r) > part) low = r; else high = r;
  }
  return low;
}

const STEP = 3;                           // between two points of a line drawn by hand, in its own units (pixels)
const CALM = 32;                          // times that every point becomes the average of its neighbours
const SPAN = 5;                           // the bend at a point: the circle through it and the points SPAN away

/* A line drawn by hand, as the thread that it stands for: its points every STEP, without the trembling of the
   hand (paths.js, smooth: a bell some 4 points, 12 pixels, wide). What that does to a drawing, checked with node
   on lines made for it: a square corner comes out round, with a radius of 15 pixels; a circle of 40 pixels of
   radius keeps it, one of 10 comes out with 6; and on a straight line, a pointer that jumps from pixel to
   pixel leaves bends like those of a circle of 440 pixels or more, a tremble of 1 pixel like those of one of
   90. So a radius over a hundred pixels is not told apart from the trembling: the page says "more than". */
export function calm(points) {
  return smooth(evenly(points, STEP), CALM);
}

/* The light along a calm line whose units are microns micrometres each. Returns:
     kept      the part of the light that is still in the thread at every point (1 at the first)
     radius    the radius of the tightest bend, in the units of the line (Infinity if it is straight)
     centre    of the circle of that bend, [x, y], and at, the point where it is */
export function along(points, microns) {
  const kept = [1];
  let tight = { radius: Infinity, centre: null, at: null };
  for (let n = 1; n < points.length; n += 1) {
    let loss = 0;
    if (n >= SPAN && n < points.length - SPAN) {
      const [ax, ay] = points[n - SPAN];
      const [bx, by] = points[n];
      const [cx, cy] = points[n + SPAN];
      const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      if (Math.abs(d) > 1e-9) {
        const [a2, b2, c2] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
        const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
        const y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
        const radius = Math.hypot(bx - x, by - y);
        if (radius < tight.radius) tight = { radius, centre: [x, y], at: points[n] };
        loss = lossPerMicron(radius * microns);
      }
    }
    const step = Math.hypot(points[n][0] - points[n - 1][0], points[n][1] - points[n - 1][1]) * microns;
    kept.push(kept[n - 1] * Math.exp(-loss * step));
  }
  return { kept, ...tight };
}
