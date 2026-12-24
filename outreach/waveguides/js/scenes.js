/* The worlds that the simulation runs on (fdtd.js): the thread, the border and the pond, each with its light.
   Lengths are counted in cells; LAMBDA cells make one wavelength of the light inside the core. The report
   uses a wavelength of 3.00 µm in the core (section 4.3), so 1 µm here is LAMBDA / 3 cells.
   Every world is made for the shape (aspect = width / height) of the canvas that shows it. What the picture
   shows is its crop: the sponge at the edges, and the place where a pulse is put, stay out of sight. */
import { coreHeight, frequencyFor, Grid, groupIndex, guidedModes, N_CLAD, N_CORE } from "./fdtd.js";
import { onComputer } from "./draw.js";
import { at, evenly, lengths, spline, tightest } from "./paths.js";

export const LAMBDA = 12;                 // cells per wavelength in the core (the report uses 30, S in 2.3.2)
export const MICRON = LAMBDA / 3;         // cells per micrometre
export const W = frequencyFor(LAMBDA);
export const PERIOD = (2 * Math.PI) / W;
const EPS_CORE = N_CORE ** 2;
const EPS_CLAD = N_CLAD ** 2;
const SPONGE = 24;
export const PULSE = 15;                  // the width of a pulse along the thread: of its bell, in cells
export const THIN = coreHeight(LAMBDA, 1);   // the height of a core with one mode: 3.00 µm in the report

/* The shape of a guided mode across the core (section 4.1.1 of the report), at a distance q from its middle:
   inside, a standing wave with ky (equation 4.1); outside, a tail that fades. h: the height of the core. */
export function modeShape(q, h, mode) {
  const inside = (u) => (mode.m % 2 ? Math.sin(mode.ky * u) : Math.cos(mode.ky * u));
  if (Math.abs(q) <= h / 2) return inside(q);
  return inside(Math.sign(q) * (h / 2)) * Math.exp(-mode.gamma * (Math.abs(q) - h / 2));
}

/* Puts in the grid a pulse of light already on its way: Hz = across(q) · bell(s) · cos(k s), with s the
   distance ahead of (x, y) in the direction (tx, ty) and q the distance to the side. The electric field that
   goes with it follows from Maxwell's equations: along the way −across'(q) sin(k s) / (ε ω), and to the side
   k across(q) cos(k s) / (ε ω), taken half a step of time later (fdtd.js). Put this way, and not with a source
   that shines, the light goes only forwards. It is added to the light that is there. */
function putPulse(grid, { x, y, tx, ty }, sigma, reach, k, across) {
  const { nx, eps } = grid;
  const slope = (q) => (across(q + 0.05) - across(q - 0.05)) / 0.1;
  const ahead = (0.5 * grid.dt * W) / k;
  const long = 4 * sigma;
  const ex = Math.abs(tx) * long + Math.abs(ty) * reach;
  const ey = Math.abs(ty) * long + Math.abs(tx) * reach;
  const [i0, i1] = [Math.max(1, Math.floor(x - ex)), Math.min(grid.nx - 1, Math.ceil(x + ex))];
  const [j0, j1] = [Math.max(1, Math.floor(y - ey)), Math.min(grid.ny - 1, Math.ceil(y + ey))];
  const place = (px, py) => [(px - x) * tx + (py - y) * ty, -(px - x) * ty + (py - y) * tx];
  const bell = (s) => Math.exp(-0.5 * (s / sigma) ** 2);
  for (let j = j0; j < j1; j += 1) {
    for (let i = i0; i < i1; i += 1) {
      const n = j * nx + i;
      let [s, q] = place(i + 0.5, j + 0.5);
      if (Math.abs(s) > long || Math.abs(q) > reach) continue;
      grid.Hz[n] += across(q) * bell(s) * Math.cos(k * s);
      [s, q] = place(i + 0.5, j);
      s -= ahead;
      let e = 0.5 * (eps[n] + eps[n - nx]) * W;
      grid.Ex[n] += (bell(s) * (-slope(q) * Math.sin(k * s) * tx - k * across(q) * Math.cos(k * s) * ty)) / e;
      [s, q] = place(i, j + 0.5);
      s -= ahead;
      e = 0.5 * (eps[n] + eps[n - 1]) * W;
      grid.Ey[n] += (bell(s) * (-slope(q) * Math.sin(k * s) * ty + k * across(q) * Math.cos(k * s) * tx)) / e;
    }
  }
  grid.touch(i0, j0, i1, j1);
}

/* A world with one or more threads in the cladding.
   width, height: of the picture, in cells; left: how much more world there is, out of sight, before it (where
   a pulse is put); h: the height of the core.
   setPaths(paths) lays the threads: each one is a line of points (paths.js), in the cells of the grid. Light
   enters the first one. From the lines come:
     near   which cells are in a thread or beside it, up to the detector (1 + the number of the thread)
     ends   the detector of each thread: a short line across it, near its end (figure 4.4 of the report) */
export function thread({ width, height, left = 0, h = THIN, modes = null, endGap = 1.5 * LAMBDA }) {
  const nx = Math.round(width + left) + 2 * SPONGE;
  const ny = Math.round(height) + 2 * SPONGE;
  const grid = new Grid(nx, ny, { sponge: SPONGE, eps: EPS_CLAD });
  const guided = guidedModes(h, W);
  const used = modes || [{ mode: guided[0], amp: 1 }];
  const reach = h / 2 + 7 / Math.min(...used.map(({ mode }) => mode.gamma));
  const distance = new Float32Array(nx * ny);
  const near = new Uint8Array(nx * ny);
  const scene = {
    grid, h, near, ends: [], paths: [], width, height,
    fixedLevel: 1,                                              // light that has faded is drawn faded
    slowness: groupIndex(h, W, used[0].mode.m),                 // cells of vacuum per cell of thread
    crop: { i0: SPONGE + Math.round(left), j0: SPONGE, i1: nx - SPONGE, j1: ny - SPONGE },
    setPaths(paths) {
      scene.paths = paths.map((p) => evenly(p, 2));
      distance.fill(1e3);
      near.fill(0);
      const wide = 1.7 * h;
      scene.ends = scene.paths.map((points) => {
        const total = lengths(points).at(-1);
        return { ...at(points, Math.max(0, total - scene.gap(points))), length: Math.max(0, total - scene.gap(points)), half: wide };
      });
      scene.paths.forEach((points, p) => {
        const s = lengths(points);
        for (let n = 1; n < points.length; n += 1) {
          const [ax, ay] = points[n - 1];
          const [bx, by] = points[n];
          const d2 = (bx - ax) ** 2 + (by - ay) ** 2;
          for (let j = Math.max(0, Math.floor(Math.min(ay, by) - wide)); j < Math.min(ny, Math.max(ay, by) + wide); j += 1) {
            for (let i = Math.max(0, Math.floor(Math.min(ax, bx) - wide)); i < Math.min(nx, Math.max(ax, bx) + wide); i += 1) {
              const u = Math.max(0, Math.min(1, ((i + 0.5 - ax) * (bx - ax) + (j + 0.5 - ay) * (by - ay)) / d2));
              const d = Math.hypot(i + 0.5 - ax - u * (bx - ax), j + 0.5 - ay - u * (by - ay));
              const k = j * nx + i;
              if (d >= distance[k]) continue;
              distance[k] = d;
              near[k] = s[n - 1] + u * (s[n] - s[n - 1]) <= scene.ends[p].length ? 1 + p : 0;
            }
          }
        }
      });
      // a cell on the edge of the core is partly of each material
      for (let k = 0; k < distance.length; k += 1) {
        const inside = Math.max(0, Math.min(1, h / 2 - distance[k] + 0.5));
        grid.eps[k] = EPS_CLAD + inside * (EPS_CORE - EPS_CLAD);
      }
      grid.update();
    },
    /* How far before the end of a line its detector is: past the picture's edge if the line leaves it. */
    gap(points) {
      const [x, y] = points.at(-1);
      const { i0, j0, i1, j1 } = scene.crop;
      const out = Math.max(i0 - x, x - i1, j0 - y, y - j1, 0);
      return out + endGap;
    },
    /* A pulse at a length d along the first thread. */
    launch({ amp = 1, d = 4 * PULSE, sigma = PULSE } = {}) {
      for (const { mode, amp: own } of used) {
        putPulse(grid, at(scene.paths[0], d), sigma, reach, mode.k, (q) => amp * own * modeShape(q, h, mode));
      }
    },
    source() {},
  };
  return scene;
}

/* How the light of one pulse is shared out, followed step by step: what has gone through the detector at the
   end of each thread, and what is still inside. scene.measure() goes after every step; left() is the part of
   the pulse that is in the thread or has come out at its end. */
export function follow(scene) {
  const passed = scene.paths.map(() => 0);
  let whole = scene.grid.energy(scene.near);
  return {
    measure() {
      scene.ends.forEach((e, n) => { passed[n] += scene.grid.dt * scene.grid.flux(e.x, e.y, e.tx, e.ty, e.half); });
    },
    more() { whole = scene.grid.energy(scene.near) + passed.reduce((a, b) => a + b, 0); },
    left: () => clamp((scene.grid.energy(scene.near) + passed.reduce((a, b) => a + b, 0)) / whole),
    inside: () => scene.grid.energy(scene.near) / whole,
    end: (n = 0) => clamp(passed[n] / whole),
  };
}

const clamp = (x) => Math.max(0, Math.min(1, x || 0));

/* The picture of a thread that turns 90° with a radius r (cells, of its outer edge, as in figure 4.4). */
export function bend(r, aspect) {
  const margin = 5 * LAMBDA;
  const lead = 3 * LAMBDA;
  const tail = 7 * LAMBDA;                                      // the straight parts on each side of the turn
  const height = Math.max(margin + r + tail, (lead + r + margin) / aspect);
  const width = Math.max(height * aspect, lead + r + margin);
  const left = 8 * PULSE;
  const scene = thread({ width, height, left });
  const { i0, j0, i1 } = scene.crop;
  const middle = r - THIN / 2;                                  // the radius of the middle of the core
  const spare = (width - lead - r - margin) / 2;                // a wide picture: the turn in its centre
  const cx = i1 - margin - spare - r;
  const cy = j0 + margin + r;
  scene.setPaths([[
    [0, cy - middle], [i0, cy - middle],
    ...arcDown(cx, cy, middle),
    [cx + middle, scene.grid.ny],
  ]]);
  scene.radius = r;
  return scene;
}

function arcDown(cx, cy, r) {
  const n = Math.max(12, Math.ceil(r / 2));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * (Math.PI / 2);
    return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  });
}

/* A straight thread, for a canvas of any shape; count: how many modes its core has room for (equation 4.5:
   3.00 µm for one, 5.97 µm for two). The pulse is made of all of them. */
export function straight(count, aspect) {
  const h = coreHeight(LAMBDA, count);
  const width = (onComputer() ? 20 : 30) * LAMBDA;              // a figure as high as it is wide: seen from closer
  const height = Math.max(h + 5 * LAMBDA, Math.min(24 * LAMBDA, width / aspect));
  // the core for m modes is, to the letter, the limit where one more would begin: a hair less, and it does not
  const modes = guidedModes(h * 0.999, W).slice(0, count).map((mode, n) => ({ mode, amp: [1, 0.9, 0.8][n] }));
  const scene = thread({ width, height, left: 8 * PULSE, h, modes });
  const y = scene.grid.ny / 2;
  scene.setPaths([[[0, y], [scene.grid.nx, y]]]);
  scene.modes = modes.map(({ mode }) => mode);
  scene.middle = y;
  return scene;
}

/* The same straight thread with a source that shines at one place and does not stop, as in the report (section
   4.2), to measure what the wave is like once it goes along the thread (stage 3, the maths). */
export function lamp(count, aspect) {
  const h = coreHeight(LAMBDA, count);
  const width = 60 * LAMBDA;
  const height = Math.max(h + 5 * LAMBDA, Math.min(14 * LAMBDA, width / aspect));
  const scene = thread({ width, height, left: 2 * LAMBDA, h });
  const { grid } = scene;
  const y = grid.ny / 2;
  scene.setPaths([[[0, y], [grid.nx, y]]]);
  const x0 = SPONGE + 6;
  scene.middle = y;
  scene.source = () => {
    // it lights more one side of the core than the other, so that it wakes every mode
    const wave = Math.sin(W * grid.time) * Math.min(1, grid.time / (6 * PERIOD));
    for (let j = Math.round(y - h / 2); j < Math.round(y + h / 2); j += 1) {
      const u = (j + 0.5 - y) / h;
      grid.Hz[j * grid.nx + x0] += 0.28 * wave * (0.55 + u);
    }
    grid.touch(x0 - 1, y - h, x0 + 2, y + h);
  };
  return scene;
}

/* The thread of the title: it comes in at the top left, goes down in an S and out at the bottom right. */
export function winding(aspect) {
  const height = Math.sqrt(170000 / aspect);
  const width = height * aspect;
  const left = 8 * PULSE;
  const scene = thread({ width, height, left });
  const { i0, j0, i1, j1 } = scene.crop;
  const [top, bottom] = [j0 + 0.2 * height, j1 - 0.2 * height];
  scene.setPaths([[[0, top], ...spline([[i0 + 0.05 * width, top], [i1 - 0.05 * width, bottom]], [1.35, 0], [1.35, 0]), [scene.grid.nx, bottom]]]);
  return scene;
}

/* A thread held at both sides of the picture, with beads that the reader pulls to bend it (stages 4 and 5).
   beads: where they are, as fractions of the picture; the scene changes them in place.
   shape() lays the thread again; bent: its tightest place (paths.js). */
export function rig(aspect, beads) {
  const height = Math.sqrt(125000 / aspect);
  const width = height * aspect;
  const scene = thread({ width, height, left: 8 * PULSE });
  const { i0, j0, i1 } = scene.crop;
  const y = j0 + (onComputer() ? 0.34 : 0.26) * height;         // a high figure: the thread is nearer to its middle
  scene.beads = beads;
  scene.bead = (n) => [i0 + beads[n][0] * width, j0 + beads[n][1] * height];
  scene.shape = () => {
    const knots = [[i0 + 0.04 * width, y], ...beads.map((_, n) => scene.bead(n)), [i1 - 0.04 * width, y]];
    const line = spline(knots, [1, 0], [1, 0]);
    scene.setPaths([[[0, y], ...line, [scene.grid.nx, y]]]);
    scene.bent = tightest(scene.paths[0]);
  };
  /* Puts bead n at a place of the grid, inside the picture and not on top of another one. */
  scene.pull = (n, x, py) => {
    const low = n ? beads[n - 1][0] + 0.12 : 0.16;
    const high = n < beads.length - 1 ? beads[n + 1][0] - 0.12 : 0.84;
    beads[n] = [Math.max(low, Math.min(high, (x - i0) / width)), Math.max(0.08, Math.min(0.8, (py - j0) / height))];
  };
  scene.shape();
  return scene;
}

const PAIR_GAP = 3;                       // between the two threads side by side, in cells
const PAIR_LONG = 40;                     // how long they go together

/* The reader's own threads (stage 6): an empty picture where they are drawn, or one of three examples:
   two threads side by side, a thread that splits, two that cross. */
export function lab(aspect) {
  const height = Math.sqrt(125000 / aspect);
  const width = height * aspect;
  const scene = thread({ width, height, endGap: LAMBDA });
  const { i0, j0, i1, j1 } = scene.crop;
  const middle = (j0 + j1) / 2;
  const [out0, out1] = [0, scene.grid.nx];
  const apart = Math.min(0.3 * height, 0.22 * width);
  const sway = (x0, y0, x1, y1) => spline([[x0, y0], [x1, y1]], [1.1, 0], [1.1, 0]);
  const examples = {
    pair() {
      const y = middle - 0.12 * height;
      const near = y + THIN + PAIR_GAP;
      const [a, b] = [i0 + 0.5 * width - PAIR_LONG / 2, i0 + 0.5 * width + PAIR_LONG / 2];
      return [
        [[out0, y], [out1, y]],
        [[out0, near + apart], ...sway(i0 - 10, near + apart, a, near), ...sway(b, near, i1 + 10, near + apart), [out1, near + apart]],
      ];
    },
    split() {
      const x = i0 + 0.3 * width;
      return [-1, 1].map((side) => [[out0, middle], ...sway(x, middle, i1 - 0.08 * width, middle + side * apart), [out1, middle + side * apart]]);
    },
    cross() {
      const x = i0 + 0.5 * width;
      return [[[out0, middle], [out1, middle]], [[x, 0], [x, scene.grid.ny]]];
    },
  };
  scene.example = (name) => scene.setPaths(examples[name]());
  return scene;
}

/* An empty world of one material, where a tap drops a short burst of light. n: its index. The pond where the
   step of time can be broken (stage 2, the maths) is vacuum, n = 1, so that its limit is 1/√2. */
export function pond(aspect, { cells = 34000, dt = 0.9, n = N_CORE } = {}) {
  const ny = Math.round(Math.sqrt(cells / aspect));
  const nx = Math.round(ny * aspect);
  const grid = new Grid(nx + 2 * SPONGE, ny + 2 * SPONGE, { sponge: SPONGE, dt, eps: n * n });
  const drops = [];
  const w = (2 * Math.PI) / (LAMBDA * n);
  const long = 2.2 * ((2 * Math.PI) / w);
  return {
    grid,
    plain: n > 1,                                              // drawn as glass all over, without edges
    crop: { i0: SPONGE, j0: SPONGE, i1: nx + SPONGE, j1: ny + SPONGE },
    drop(x, y) { drops.push({ x, y, t0: grid.time }); },
    source() {
      for (let d = drops.length - 1; d >= 0; d -= 1) {
        const { x, y, t0 } = drops[d];
        const t = grid.time - t0;
        if (t > long) { drops.splice(d, 1); continue; }
        // one ring: a single oscillation, softly switched on and off, in a spot without sharp edges
        const a = 0.16 * dt * Math.sin(w * t) * Math.sin((Math.PI * t) / long) ** 2;
        for (let j = Math.floor(y) - 6; j <= y + 6; j += 1) {
          for (let i = Math.floor(x) - 6; i <= x + 6; i += 1) {
            if (i < 1 || j < 1 || i >= grid.nx - 1 || j >= grid.ny - 1) continue;
            grid.Hz[j * grid.nx + i] += a * Math.exp(-((i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2) / 8);
          }
        }
        grid.touch(x - 7, y - 7, x + 8, y + 8);
      }
    },
  };
}

/* The test of the report (chapter 3): a wave front in the core glass meets a flat border with the cladding.
   The report kept the wave upright and tilted the border, because a tilted wave is hard to switch on; here the
   wave is put already on its way (putPulse), so the border lies flat, as in the drawing of the rays.
   aim(angle) sends one, tilted by angle degrees from the perpendicular. */
export function border(aspect) {
  const height = 21 * LAMBDA;
  const width = Math.max(height * aspect, 21 * LAMBDA);
  const pad = 9 * LAMBDA;                                       // the front starts whole, partly out of sight
  const nx = Math.round(width + 2 * pad) + 2 * SPONGE;
  const ny = Math.round(height + pad) + 2 * SPONGE;
  const grid = new Grid(nx, ny, { sponge: SPONGE, eps: EPS_CORE });
  const crop = { i0: SPONGE + pad, j0: SPONGE + pad, i1: nx - SPONGE - pad, j1: ny - SPONGE };
  const y0 = Math.round(crop.j0 + height * 0.52);
  const x0 = nx / 2;
  for (let k = y0 * nx; k < nx * ny; k += 1) grid.eps[k] = EPS_CLAD;
  grid.update();
  const wide = 2.1 * LAMBDA;                                    // the width of the front: of its bell
  const far = Math.min(8.6 * LAMBDA, height * 0.46);            // how far from the border it starts
  const before = new Float32Array(nx);                          // Ex in the row of measure(), a step ago
  const scene = {
    grid, crop, fixedLevel: 1, x0, y0, passes: 0, whole: 1,
    aim(angle) {
      grid.clear();
      before.fill(0);
      const a = (angle * Math.PI) / 180;
      // at least its own half height above the border, or its foot would start in the plastic
      const d = Math.max(far, (2.6 * wide * Math.sin(a)) / Math.max(0.2, Math.cos(a)));
      scene.passes = 0;
      scene.finish = (d + 7.5 * LAMBDA) * N_CORE;
      putPulse(grid, { x: x0 - d * Math.sin(a), y: y0 - d * Math.cos(a), tx: Math.sin(a), ty: Math.cos(a) },
        1.25 * LAMBDA, 3.2 * wide, W * N_CORE, (q) => Math.exp(-0.5 * (q / wide) ** 2));
      scene.whole = grid.energy();
    },
    source() {},
    /* What goes down through the border, added up (equation 3.3 of the report). Light that peeks out and goes
       back subtracts itself, but only if E and H are taken at the same moment: hence the average of Ex now and
       a step ago, with the Hz that lies between them (without it, 16 % seems to pass at 70°). */
    measure() {
      let sum = 0;
      const j = y0 + 1;
      for (let i = SPONGE; i < nx - SPONGE; i += 1) {
        const k = j * nx + i;
        const now = 0.5 * (grid.Ex[k] + grid.Ex[k + nx]);
        sum -= 0.5 * (now + before[i]) * grid.Hz[k];
        before[i] = now;
      }
      scene.passes += (sum * grid.dt) / scene.whole;
    },
    done: () => grid.time > scene.finish,
  };
  return scene;
}
