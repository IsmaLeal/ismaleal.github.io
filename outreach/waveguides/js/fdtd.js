/* The simulation of the page: Maxwell's equations on a grid, by the Finite-Difference Time-Domain method
   (FDTD) with Yee's staggered cells, as in the report (section 2.3.3, equations 2.11). Two dimensions; the
   fields are Ex, Ey and Hz (the magnetic field points out of the screen, the electric one lies in it).

   Units: the side of a cell is 1, the speed of light in vacuum is 1, and ε₀ = μ₀ = 1. A material is its
   relative permittivity εr (μr = 1 everywhere, as in the report), so its refractive index is n = √εr.
   Places: cell (i, j) covers x from i to i + 1 (to the right) and y from j to j + 1 (downwards on the
   screen). Hz sits at its centre, Ex in the middle of its top edge and Ey in the middle of its left edge.

   One step of time (equations 2.11 of the report, with Δs = 1):
     Hz ← Hz + Δt/μ · [ (Ex(i, j+1) − Ex(i, j)) − (Ey(i+1, j) − Ey(i, j)) ]
     Ex ← Ex + Δt/ε · [ Hz(i, j) − Hz(i, j−1) ]
     Ey ← Ey − Δt/ε · [ Hz(i, j) − Hz(i−1, j) ]
   so at any moment the electric field is half a step ahead of the magnetic one.

   The edges: the report damps the outgoing waves with a weighted average at the border (2.3.3.2). Here a
   band of cells along the border weakens every field a little more at each cell towards the edge (an
   absorbing "sponge").

   Three things make it fast enough for a phone. The sums run four cells at a time where the browser can
   (kernel.js). Only the rectangle where there is light is computed (box):
   nothing moves by more than one cell in one step, so the rectangle grows a cell per step, and every few
   steps it is cut back to where the fields are not zero. And the step of time is as long as the slowest
   light of the scene allows (see dt below). */

import { kernel } from "./kernel.js";

export const N_CORE = Math.sqrt(2.4);      // GeO₂ core, εr = 2.4 (n = 1.55), the report's value
export const N_CLAD = Math.sqrt(1.8);      // FEP cladding, εr = 1.8 (n = 1.34)

const SILENCE = 2e-5;                      // a field below this counts as zero (a pulse is about 1 high)
const TRIM = 12;                           // steps between two cuts of the box

export class Grid {
  /* nx × ny cells of permittivity eps. dt: the step of time. The scheme is stable while light moves less
     than 1/√2 of a cell per step (Taflove and Hagness, 2005, Computational Electrodynamics, 3rd ed.,
     section 4.7). Light in a material of index n moves at 1/n, so without vacuum in the scene dt may be n
     times longer: with nothing faster than the cladding, 1.34/√2 = 0.95.
     sponge: the width of the absorbing band, in cells. */
  constructor(nx, ny, { dt = 0.9, sponge = 24, eps = 1 } = {}) {
    this.nx = nx;
    this.ny = ny;
    this.dt = dt;
    const size = nx * ny;
    this.fast = kernel(5, size);
    // the fields, and Δt/εr where Ex sits (cx) and where Ey sits (cy)
    [this.Hz, this.Ex, this.Ey, this.cx, this.cy] = this.fast
      ? this.fast.lists
      : Array.from({ length: 5 }, () => new Float32Array(size));
    this.eps = new Float32Array(size).fill(eps);   // εr at the centre of each cell
    this.time = 0;
    this.steps = 0;
    this.sponge = sponge;
    const band = (n) => Float32Array.from({ length: n }, (_, i) => {
      const inside = Math.max(0, sponge - Math.min(i, n - 1 - i)) / sponge;   // 0 away from the edge, 1 at it
      return Math.exp(-0.42 * dt * inside ** 3);
    });
    this.keepX = band(nx);                         // what is kept of each field at every step (1 = all)
    this.keepY = band(ny);
    this.box = null;                               // { i0, j0, i1, j1 }: where there is light; null: nowhere
    this.materials = 0;                            // counts the changes of the materials (for view.js)
    this.update();
  }

  /* After eps changes: the coefficients of the electric fields. On an edge between two cells the material
     is the average of both. */
  update() {
    const { nx, eps, cx, cy, dt } = this;
    for (let k = 0; k < eps.length; k += 1) {
      cx[k] = (2 * dt) / (eps[k] + (k >= nx ? eps[k - nx] : eps[k]));
      cy[k] = (2 * dt) / (eps[k] + (k > 0 ? eps[k - 1] : eps[k]));
    }
    this.materials += 1;
  }

  clear() {
    this.Hz.fill(0);
    this.Ex.fill(0);
    this.Ey.fill(0);
    this.time = 0;
    this.steps = 0;
    this.box = null;
  }

  /* Something has written light in this rectangle: the box has to hold it. */
  touch(i0, j0, i1, j1) {
    const b = this.box || { i0: this.nx, j0: this.ny, i1: 0, j1: 0 };
    this.box = {
      i0: Math.max(1, Math.min(b.i0, Math.floor(i0))),
      j0: Math.max(1, Math.min(b.j0, Math.floor(j0))),
      i1: Math.min(this.nx - 1, Math.max(b.i1, Math.ceil(i1))),
      j1: Math.min(this.ny - 1, Math.max(b.j1, Math.ceil(j1))),
    };
  }

  step() {
    this.stepMagnetic();
    this.stepElectric();
  }

  /* The first half of a step: every Hz from the four electric fields around it. */
  stepMagnetic() {
    if (!this.box) return;
    if (this.steps % TRIM === 0) this.trim();
    if (!this.box) return;
    const { i0, j0, i1, j1 } = this.box;
    this.touch(i0 - 1, j0 - 1, i1 + 1, j1 + 1);
    const { nx, Hz, Ex, Ey, dt, box, fast } = this;
    const fours = fast ? (box.i1 - box.i0) & ~3 : 0;             // the cells of a row that go in fours
    for (let j = box.j0; j < box.j1; j += 1) {
      const start = j * nx + box.i0;
      const end = j * nx + box.i1;
      if (fours) {
        const at = 4 * start;
        fast.magnetic(Hz.byteOffset + at, Ex.byteOffset + at, Ey.byteOffset + at, 4 * nx, Hz.byteOffset + at + 4 * fours, dt);
      }
      for (let k = start + fours; k < end; k += 1) {
        Hz[k] += dt * (Ex[k + nx] - Ex[k] - Ey[k + 1] + Ey[k]);
      }
    }
    this.absorb(Hz);
  }

  /* The second half: every electric field from the two Hz beside it. */
  stepElectric() {
    this.time += this.dt;
    this.steps += 1;
    if (!this.box) return;
    const { nx, Hz, Ex, Ey, cx, cy, box, fast } = this;
    const fours = fast ? (box.i1 - box.i0) & ~3 : 0;
    for (let j = box.j0; j < box.j1; j += 1) {
      const start = j * nx + box.i0;
      const end = j * nx + box.i1;
      if (fours) {
        const at = 4 * start;
        fast.electric(Hz.byteOffset + at, Ex.byteOffset + at, Ey.byteOffset + at, cx.byteOffset + at, cy.byteOffset + at, 4 * nx, Hz.byteOffset + at + 4 * fours);
      }
      for (let k = start + fours; k < end; k += 1) {
        const here = Hz[k];
        Ex[k] += cx[k] * (here - Hz[k - nx]);
        Ey[k] -= cy[k] * (here - Hz[k - 1]);
      }
    }
    this.absorb(Ex);
    this.absorb(Ey);
  }

  /* The sponge: only the part of the box that lies in the band along the border. */
  absorb(F) {
    const { nx, ny, sponge, keepX, keepY } = this;
    const { i0, j0, i1, j1 } = this.box;
    for (let j = j0; j < j1; j += 1) {
      const row = j * nx;
      if (j < sponge || j >= ny - sponge) {
        const keep = keepY[j];
        for (let i = i0; i < i1; i += 1) F[row + i] *= keep;
      }
      for (let i = i0; i < Math.min(sponge, i1); i += 1) F[row + i] *= keepX[i];
      for (let i = Math.max(nx - sponge, i0); i < i1; i += 1) F[row + i] *= keepX[i];
    }
  }

  /* Cuts the box back to the cells where there is light; what is left out is set to zero. */
  trim() {
    const { nx, Hz, Ex, Ey } = this;
    let { i0, j0, i1, j1 } = this.box;
    const lit = (k) => Math.abs(Hz[k]) > SILENCE || Math.abs(Ex[k]) > SILENCE || Math.abs(Ey[k]) > SILENCE;
    const row = (j) => { for (let i = i0; i < i1; i += 1) if (lit(j * nx + i)) return true; return false; };
    const column = (i) => { for (let j = j0; j < j1; j += 1) if (lit(j * nx + i)) return true; return false; };
    const clean = (k) => { Hz[k] = 0; Ex[k] = 0; Ey[k] = 0; };
    while (j0 < j1 && !row(j0)) { for (let i = i0; i < i1; i += 1) clean(j0 * nx + i); j0 += 1; }
    while (j1 > j0 && !row(j1 - 1)) { j1 -= 1; for (let i = i0; i < i1; i += 1) clean(j1 * nx + i); }
    while (i0 < i1 && !column(i0)) { for (let j = j0; j < j1; j += 1) clean(j * nx + i0); i0 += 1; }
    while (i1 > i0 && !column(i1 - 1)) { i1 -= 1; for (let j = j0; j < j1; j += 1) clean(j * nx + i1); }
    this.box = i0 < i1 && j0 < j1 ? { i0, j0, i1, j1 } : null;
  }

  /* The energy in cell k: half of ε E² + H². */
  energyAt(k) {
    const { nx, Hz, Ex, Ey, eps } = this;
    const ex = 0.5 * (Ex[k] + Ex[k + nx]);
    const ey = 0.5 * (Ey[k] + Ey[k + 1]);
    return 0.5 * (eps[k] * (ex * ex + ey * ey) + Hz[k] * Hz[k]);
  }

  /* The energy of the cells where mask is not 0 (of all of them without a mask). */
  energy(mask = null) {
    if (!this.box) return 0;
    const { i0, j0, i1, j1 } = this.box;
    let sum = 0;
    for (let j = j0; j < j1; j += 1) {
      for (let k = j * this.nx + i0; k < j * this.nx + i1; k += 1) if (!mask || mask[k]) sum += this.energyAt(k);
    }
    return sum;
  }

  /* The power that crosses a short straight line (a "detector", figure 4.4 of the report) centred at (x, y),
     half cells long to each side, towards the direction (tx, ty): the sum along the line of the Poynting
     vector E × H, as in equation 3.3 of the report. Its parts are (Ey Hz, −Ex Hz). */
  flux(x, y, tx, ty, half) {
    let sum = 0;
    for (let s = -half + 0.5; s < half; s += 1) {
      const px = x - ty * s;
      const py = y + tx * s;
      const h = this.sample(this.Hz, px - 0.5, py - 0.5);
      sum += h * (this.sample(this.Ey, px, py - 0.5) * tx - this.sample(this.Ex, px - 0.5, py) * ty);
    }
    return sum;
  }

  /* The value of a field between four of its places. */
  sample(F, x, y) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    if (i < 0 || j < 0 || i >= this.nx - 1 || j >= this.ny - 1) return 0;
    const u = x - i;
    const v = y - j;
    const k = j * this.nx + i;
    return (1 - v) * ((1 - u) * F[k] + u * F[k + 1]) + v * ((1 - u) * F[k + this.nx] + u * F[k + this.nx + 1]);
  }
}

/* The angular frequency whose wavelength inside the core is lambda cells (c = 1). */
export function frequencyFor(lambda) {
  return (2 * Math.PI) / (N_CORE * lambda);
}

/* The height of a core that carries m modes, equation 4.5 of the report, with λ₀ = n_core λ_core. */
export function coreHeight(lambda, m) {
  return (N_CORE * lambda * m) / (2 * Math.sqrt(N_CORE ** 2 - N_CLAD ** 2));
}

/* The guided modes of a flat core of height h for light of angular frequency w: every angle θ that solves
   equation 4.3 of the report, 2 h ky + 2 Φ = 2 m π, with Φ from equation 4.2. The left side falls as θ grows
   from the critical angle to 90°, so each m has at most one solution, found by halving.
   Each mode: m, its angle (degrees), k along the core, ky across it, and gamma, how fast its tail fades
   outside (exp(−gamma d)). For h of 3.00 and 5.97 µm these are the angles of the report: 71.26°; 78.48° and
   67.44° (checked with node). */
export function guidedModes(h, w) {
  const critical = Math.asin(N_CLAD / N_CORE);
  const parts = (a) => {
    const along = w * N_CORE * Math.sin(a);
    return { k: along, ky: w * N_CORE * Math.cos(a), gamma: Math.sqrt(Math.max(0, along * along - (w * N_CLAD) ** 2)) };
  };
  const turns = (a) => {
    const { ky, gamma } = parts(a);
    return h * ky - 2 * Math.atan(((N_CORE / N_CLAD) ** 2 * gamma) / ky);
  };
  const modes = [];
  for (let m = 0; turns(critical + 1e-9) > m * Math.PI; m += 1) {
    let low = critical;
    let high = Math.PI / 2 - 1e-9;
    for (let n = 0; n < 60; n += 1) {
      const middle = (low + high) / 2;
      if (turns(middle) > m * Math.PI) low = middle; else high = middle;
    }
    modes.push({ m, angle: (low * 180) / Math.PI, ...parts(low) });
  }
  return modes;
}

/* How much slower than in vacuum a pulse of this mode moves along the core: dk/dω. */
export function groupIndex(h, w, m = 0) {
  const d = w * 1e-3;
  return (guidedModes(h, w + d)[m].k - guidedModes(h, w - d)[m].k) / (2 * d);
}
