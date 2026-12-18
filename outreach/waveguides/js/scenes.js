/* The worlds that the simulation runs on (fdtd.js), each with its light source and the lines drawn over it.
   Lengths are counted in cells; LAMBDA cells make one wavelength of the light inside the core. The report
   uses a wavelength of 3.00 µm in the core (section 4.3), so 1 µm here is LAMBDA / 3 cells. */
import { coreHeight, frequencyFor, Grid, N_CLAD, N_CORE, pulse } from "./fdtd.js";

export const LAMBDA = 10;                 // cells per wavelength in the core (the report uses 30, S in 2.3.2)
export const MICRON = LAMBDA / 3;         // cells per micrometre
const EPS_CORE = N_CORE ** 2;
const EPS_CLAD = N_CLAD ** 2;
const SPONGE = 22;
const W = frequencyFor(LAMBDA);
const PERIOD = (2 * Math.PI) / W;

/* A pulse of a few oscillations: shorter than the report's (σ_ω = ω₀/40, equation 4.13), so that it is seen
   as one packet travelling on the screen. */
function shortPulse(t, cycles = 3) {
  const sigma = cycles * PERIOD;
  return pulse(t, W, sigma, 3.2 * sigma);
}
const PULSE_LENGTH = 6.4 * 3 * PERIOD;    // after this time the source is silent
const PULSE_WIDTH = LAMBDA;               // of a pulse put in a core: the width of its bell, in cells
const LAUNCH = SPONGE + 4 * PULSE_WIDTH;  // where it starts: its whole bell inside the picture

/* The shape of a guided mode across the core (section 4.1.1 of the report): inside, a standing wave with
   ky = k₀ n_core cos θ (equation 4.1); outside, a tail that fades as exp(−γ d), γ = k₀ √(n_eff² − n_clad²),
   with n_eff = n_core sin θ (equation 4.9). s: the distance from the middle of the core; h: its height;
   angle: the angle θ of the mode, from the report (degrees); odd: the second mode, which changes sign. */
function modeShape(s, h, angle, odd = false) {
  const a = (angle * Math.PI) / 180;
  const ky = W * N_CORE * Math.cos(a);
  const gamma = W * Math.sqrt((N_CORE * Math.sin(a)) ** 2 - N_CLAD ** 2);
  const inside = (u) => (odd ? Math.sin(ky * u) : Math.cos(ky * u));
  if (Math.abs(s) <= h / 2) return inside(s);
  const edge = inside(Math.sign(s) * (h / 2));
  return edge * Math.exp(-gamma * (Math.abs(s) - h / 2));
}

/* Puts a pulse of light already in the core, moving to the right (+x): a bell of width sigma (cells) centred
   at x0, made of the given modes ({ angle, odd, amp }), in a horizontal core between y0 and y0 + h. Started
   this way, and not from a source that shines, the pulse sends no light backwards or out of the core.
   Each mode moves along x with kx = k₀ n_eff (equation 4.8); for such a wave Ey = kx Hz / (ω ε). */
function launch(grid, x0, sigma, y0, h, modes) {
  const { nx, eps } = grid;
  const middle = y0 + h / 2;
  for (const { angle, odd = false, amp = 1 } of modes) {
    const kx = W * N_CORE * Math.sin((angle * Math.PI) / 180);
    for (let j = Math.max(1, Math.floor(y0 - 2 * h)); j <= Math.ceil(y0 + 3 * h); j += 1) {
      const across = amp * modeShape(j + 0.5 - middle, h, angle, odd);
      for (let i = Math.max(1, Math.floor(x0 - 4 * sigma)); i <= Math.ceil(x0 + 4 * sigma); i += 1) {
        const k = j * nx + i;
        const bell = (x) => Math.exp(-0.5 * ((x - x0) / sigma) ** 2);
        grid.Hz[k] += across * bell(i + 0.5) * Math.cos(kx * (i + 0.5 - x0));
        // Ey sits half a cell to the left of Hz, and half a step of time later
        const x = i - 0.5 * grid.dt * (kx / W) / N_CORE;
        grid.Ey[k] += ((kx / (W * eps[k])) * across * bell(x) * Math.cos(kx * (i - x0) - W * 0.5 * grid.dt));
      }
    }
  }
}

function crop(nx, ny) {
  return { i0: SPONGE - 6, j0: SPONGE - 6, i1: nx - SPONGE + 6, j1: ny - SPONGE + 6 };
}

/* The edge of a core: a thin ink line along the points of a path. */
function strokeLines(ctx, view, lines) {
  ctx.strokeStyle = "rgba(244, 239, 230, 0.55)";
  ctx.lineWidth = 1;
  for (const points of lines) {
    ctx.beginPath();
    points.forEach(([x, y], n) => (n ? ctx.lineTo(view.x(x), view.y(y)) : ctx.moveTo(view.x(x), view.y(y))));
    ctx.stroke();
  }
}

/* An empty world of the core glass, where a tap drops a short burst of light. */
export function pond(nx = 220, ny = 150, dt = 0.5) {
  const grid = new Grid(nx + 2 * SPONGE, ny + 2 * SPONGE, { sponge: SPONGE, dt });
  grid.paint(() => true, EPS_CORE);
  const drops = [];
  return {
    grid,
    crop: { i0: SPONGE, j0: SPONGE, i1: nx + SPONGE, j1: ny + SPONGE },
    drop(x, y) { drops.push({ i: Math.round(x), j: Math.round(y), t0: grid.time }); },
    source() {
      for (let n = drops.length - 1; n >= 0; n -= 1) {
        const d = drops[n];
        const t = grid.time - d.t0;
        if (t > 2.2 * PERIOD) { drops.splice(n, 1); continue; }
        // one ring: a single oscillation, softly switched on and off
        const a = Math.sin(W * t) * Math.sin((Math.PI * t) / (2.2 * PERIOD)) ** 2;
        for (let dj = -1; dj <= 1; dj += 1) {
          for (let di = -1; di <= 1; di += 1) grid.Hz[(d.j + dj) * grid.nx + d.i + di] += 0.6 * a;
        }
      }
    },
    outline() {},
  };
}

/* The test of the report (chapter 3): a straight wave front in the core material meets a tilted border with
   the cladding material, at angle (degrees) from the perpendicular to the border. */
export function border(angle) {
  const nx = 270 + 2 * SPONGE;
  const ny = 180 + 2 * SPONGE;
  const grid = new Grid(nx, ny, { sponge: SPONGE });
  const a = (angle * Math.PI) / 180;
  const x0 = SPONGE + 4;                                      // where the front starts
  const half = 32;                                            // half the height of the front, in cells
  const cy = ny * 0.64;                                       // the height of its middle
  // where its middle meets the border: far enough that the whole front starts in the core material
  // (the report's "triple boundary" problem, section 3.2); this is why the angle stays below 76°
  const cx = x0 + Math.max(70, (half + 10) * Math.tan(a));
  const across = [Math.cos(a), Math.sin(a)];                  // from the core material to the other one
  grid.paint(() => true, EPS_CORE);
  grid.paint((x, y) => (x - cx) * across[0] + (y - cy) * across[1] > 0, EPS_CLAD);
  const far = Math.max(nx, ny);
  return {
    grid,
    crop: crop(nx, ny),
    source() {
      if (grid.time > PULSE_LENGTH) return;
      const s = shortPulse(grid.time, 1.6);
      for (let j = Math.round(cy - half); j <= Math.round(cy + half); j += 1) {
        const u = (j - cy) / half;
        grid.Hz[j * nx + x0] += s * Math.cos((Math.PI * u) / 2) ** 2;  // the front fades at its two ends
      }
    },
    outline(ctx, view) {
      const along = [-across[1], across[0]];
      strokeLines(ctx, view, [[[cx - far * along[0], cy - far * along[1]], [cx + far * along[0], cy + far * along[1]]]]);
    },
    done: () => grid.time > (cx - x0 + 170) * N_CORE + PULSE_LENGTH,
  };
}

/* A straight fibre along x whose core carries m modes (equation 4.5): m = 1, 3.00 µm; m = 2, 5.97 µm. */
export function straight(m) {
  const h = coreHeight(LAMBDA, m);
  const nx = 300 + 2 * SPONGE;
  const ny = Math.round(4 * h + 40) + 2 * SPONGE;
  const grid = new Grid(nx, ny, { sponge: SPONGE });
  const y0 = ny / 2 - h / 2;
  grid.paint(() => true, EPS_CLAD);
  grid.paint((x, y) => y >= y0 && y <= y0 + h, EPS_CORE);
  // the one mode; with two modes, both of them together
  const modes = m === 1 ? [{ angle: 71.26 }] : [{ angle: 78.48 }, { angle: 67.44, odd: true, amp: 0.9 }];
  return {
    grid,
    h,
    y0,
    crop: { i0: SPONGE, j0: SPONGE, i1: nx - SPONGE, j1: ny - SPONGE },
    start() { launch(grid, LAUNCH, PULSE_WIDTH, y0, h, modes); },
    source() {},
    outline(ctx, view) {
      strokeLines(ctx, view, [[[0, y0], [nx, y0]], [[0, y0 + h], [nx, y0 + h]]]);
    },
    done: () => grid.time > (nx - SPONGE) * N_CORE * 1.05,
  };
}

/* A single-mode fibre that turns 90°: the outer edge of the turn has radius r (cells), as in figure 4.4. */
export function bend(r) {
  const h = coreHeight(LAMBDA, 1);
  const lead = 8 * PULSE_WIDTH + 3 * LAMBDA;               // the straight part before the turn
  const side = Math.ceil(SPONGE + lead + r + 3 * LAMBDA + SPONGE);
  const grid = new Grid(side, side, { sponge: SPONGE });
  const yTop = SPONGE + 3 * LAMBDA;                           // the horizontal core lies between yTop and yTop + h
  const xRight = side - SPONGE - 3 * LAMBDA;                  // the vertical one between xRight − h and xRight
  const cx = xRight - r;                                      // the centre of the turn
  const cy = yTop + r;
  grid.paint(() => true, EPS_CLAD);
  grid.paint((x, y) => {
    if (x <= cx) return y >= yTop && y <= yTop + h;
    if (y >= cy) return x >= xRight - h && x <= xRight;
    const d = Math.hypot(x - cx, y - cy);
    return d <= r && d >= r - h;
  }, EPS_CORE);
  // the two detectors of figure 4.4: across the core before the turn, and after it
  const before = { i: Math.round(LAUNCH + 4 * PULSE_WIDTH + 5), j0: Math.floor(yTop - LAMBDA), j1: Math.ceil(yTop + h + LAMBDA) };
  const after = { j: Math.round(cy + 1.5 * LAMBDA), i0: Math.floor(xRight - h - LAMBDA), i1: Math.ceil(xRight + LAMBDA) };
  const arc = (radius) => Array.from({ length: 41 }, (_, n) => {
    const t = (n / 40) * (Math.PI / 2);
    return [cx + radius * Math.sin(t), cy - radius * Math.cos(t)];
  });
  return {
    grid,
    crop: crop(side, side),
    before,
    after,
    start() { launch(grid, LAUNCH, PULSE_WIDTH, yTop, h, [{ angle: 71.26 }]); },
    source() {},
    outline(ctx, view) {
      strokeLines(ctx, view, [
        [[0, yTop], [cx, yTop], ...arc(r), [xRight, cy], [xRight, side]],
        [[0, yTop + h], [cx, yTop + h], ...arc(r - h), [xRight - h, cy], [xRight - h, side]],
      ]);
    },
    // the pulse has gone through the turn and out of the picture
    done: () => grid.time > (lead + (Math.PI / 2) * r + 4 * LAMBDA) * N_CORE * 1.2 + 120,
  };
}
