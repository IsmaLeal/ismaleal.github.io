/* The simulation of the page: Maxwell's equations on a grid, by the Finite-Difference Time-Domain method
   (FDTD) with Yee's staggered cells, as in the report (section 2.3.3, equations 2.11). Two dimensions; the
   fields are Ex, Ey and Hz (the magnetic field points out of the screen, the electric one lies in it).

   Units: the side of a cell is 1, the speed of light in vacuum is 1, and ε₀ = μ₀ = 1. A material is its
   relative permittivity εr (μr = 1 everywhere, as in the report), so its refractive index is n = √εr.
   Places: Hz(i, j) sits at the centre of cell (i, j), Ex(i, j) on its top edge and Ey(i, j) on its left
   edge; i counts columns (x, to the right), j counts rows (y, downwards on the screen).

   One step of time (equations 2.11 of the report, with Δs = 1):
     Hz ← Hz + Δt/μ · [ (Ex(i, j+1) − Ex(i, j)) − (Ey(i+1, j) − Ey(i, j)) ]
     Ex ← Ex + Δt/ε · [ Hz(i, j) − Hz(i, j−1) ]
     Ey ← Ey − Δt/ε · [ Hz(i, j) − Hz(i−1, j) ]

   The edges: the report damps the outgoing waves with a weighted average at the border (2.3.3.2). Here a
   band of cells along the border slows every field down a little more at each cell towards the edge (an
   absorbing "sponge"): simpler to see on a screen, and it reflects less. Everything else is as in the report. */

export const N_CORE = Math.sqrt(2.4);      // GeO₂ core, εr = 2.4 (n = 1.55), the report's value
export const N_CLAD = Math.sqrt(1.8);      // FEP cladding, εr = 1.8 (n = 1.34)

export class Grid {
  /* nx × ny cells. dt: the step of time, below the stability limit 1/√2 for Δs = 1 (Taflove and Hagness,
     2005, Computational Electrodynamics, 3rd ed., section 4.7). sponge: the width of the absorbing band. */
  constructor(nx, ny, { dt = 0.5, sponge = 24 } = {}) {
    this.nx = nx;
    this.ny = ny;
    this.dt = dt;
    const size = nx * ny;
    this.Hz = new Float32Array(size);
    this.Ex = new Float32Array(size);
    this.Ey = new Float32Array(size);
    this.eps = new Float32Array(size).fill(1);   // εr of each cell
    this.ce = new Float32Array(size);            // Δt/εr: the step of the electric fields
    this.keep = new Float32Array(size).fill(1);  // what is kept of each field at every step (1 = all)
    this.wall = new Uint8Array(size);            // 1: perfect metal (the fields are zero there)
    this.time = 0;
    this.setSponge(sponge);
    this.update();
  }

  /* After the materials change: the coefficients of the electric fields. */
  update() {
    for (let k = 0; k < this.eps.length; k += 1) this.ce[k] = this.dt / this.eps[k];
  }

  setSponge(width) {
    const { nx, ny } = this;
    for (let j = 0; j < ny; j += 1) {
      for (let i = 0; i < nx; i += 1) {
        const d = Math.min(i, j, nx - 1 - i, ny - 1 - j);
        const inside = Math.max(0, width - d) / width;        // 0 away from the edge, 1 at it
        this.keep[j * nx + i] = 1 - 0.09 * inside * inside;
      }
    }
  }

  /* Every cell where inside(x, y) is true gets the permittivity eps; x, y are the centre of the cell. */
  paint(inside, eps) {
    const { nx, ny } = this;
    for (let j = 0; j < ny; j += 1) {
      for (let i = 0; i < nx; i += 1) {
        if (inside(i + 0.5, j + 0.5)) this.eps[j * nx + i] = eps;
      }
    }
    this.update();
  }

  clear() {
    this.Hz.fill(0);
    this.Ex.fill(0);
    this.Ey.fill(0);
    this.time = 0;
  }

  step() {
    const { nx, ny, Hz, Ex, Ey, ce, keep, wall } = this;
    const dt = this.dt;              // μr = 1: Δt/μ = Δt
    for (let j = 0; j < ny - 1; j += 1) {
      let k = j * nx;
      for (let i = 0; i < nx - 1; i += 1, k += 1) {
        Hz[k] = (Hz[k] + dt * ((Ex[k + nx] - Ex[k]) - (Ey[k + 1] - Ey[k]))) * keep[k];
      }
    }
    for (let j = 1; j < ny; j += 1) {
      let k = j * nx + 1;
      for (let i = 1; i < nx; i += 1, k += 1) {
        Ex[k] = (Ex[k] + ce[k] * (Hz[k] - Hz[k - nx])) * keep[k];
        Ey[k] = (Ey[k] - ce[k] * (Hz[k] - Hz[k - 1])) * keep[k];
        if (wall[k]) { Ex[k] = 0; Ey[k] = 0; Hz[k] = 0; }
      }
    }
    this.time += dt;
  }

  /* The power that crosses a vertical segment (column i, rows j0 to j1) towards +x: the sum of Ey · Hz, the
     x-component of the Poynting vector, as in equation 3.3 of the report. */
  fluxX(i, j0, j1) {
    let sum = 0;
    for (let j = j0; j <= j1; j += 1) {
      const k = j * this.nx + i;
      sum += 0.5 * (this.Ey[k] + this.Ey[k + 1]) * this.Hz[k];
    }
    return sum;
  }

  /* The power that crosses a horizontal segment (row j, columns i0 to i1) towards +y (down the screen):
     −Ex · Hz, the y-component of the Poynting vector. */
  fluxY(j, i0, i1) {
    let sum = 0;
    for (let i = i0; i <= i1; i += 1) {
      const k = j * this.nx + i;
      sum -= 0.5 * (this.Ex[k] + this.Ex[k + this.nx]) * this.Hz[k];
    }
    return sum;
  }
}

/* The pulse of the report (equation 4.10): an oscillation of angular frequency w inside a Gaussian bell
   of width sigma (in time) centred at t0. */
export function pulse(t, w, sigma, t0) {
  const s = (t - t0) / sigma;
  return Math.cos(w * (t - t0)) * Math.exp(-0.5 * s * s);
}

/* The angular frequency whose wavelength inside the core is lambda cells (c = 1). */
export function frequencyFor(lambda) {
  return (2 * Math.PI) / (N_CORE * lambda);
}

/* The height of a core that carries m modes, equation 4.5 of the report, with λ₀ = n_core λ_core. */
export function coreHeight(lambda, m) {
  return (N_CORE * lambda * m) / (2 * Math.sqrt(N_CORE ** 2 - N_CLAD ** 2));
}
