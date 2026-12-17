/* The model of tau spread, as in Ismael's code (src/models/tau_concentration_models.py, c_curves)
   and the report, equations (7) and (10). Explicit Euler, dt = 0.1, same order of operations.
   Pure functions: no DOM, so the same file runs in the page and in node for the checks. */

export const DT = 0.1;
export const TMAX = 100;               // the model's own time unit (his code's default tmax)
export const PARAMS = {
  rho: 0.01,        // effective diffusion coefficient (report, Table 1)
  alpha: 2.1,       // growth rate
  lcrit: 0.72,      // critical clearance
  linf: 0.01,       // minimum clearance (lambda_min)
  beta: 1,          // vulnerability of each node
  c0: 0.2,          // starting concentration at the seeded regions (report, section 4)
  l0: 0.1,          // starting clearance (report, section 4)
};

/* Number of stored steps: his loop runs while i * dt < tmax, starting at i = 0. */
export function stepCount() {
  let n = 0;
  while (n * DT < TMAX) n += 1;
  return n;
}

/* Laplacian L = D - A, with D the diagonal of row sums of A (his preprocessing.py). */
export function laplacian(A) {
  const n = A.length;
  const L = [];
  for (let i = 0; i < n; i += 1) {
    const row = new Float64Array(n);
    let degree = 0;
    for (let j = 0; j < n; j += 1) degree += A[i][j];
    for (let j = 0; j < n; j += 1) row[j] = -A[i][j];
    row[i] += degree;
    L.push(row);
  }
  return L;
}

/* Runs the model from the seeded regions. Returns { t, c } with c[k] a Float64Array per step k.
   withClearance = true: the coupled model (eq. 10); false: Fisher-KPP (eq. 7). */
export function simulate(L, volumes, seeds, withClearance, params = PARAMS) {
  const n = volumes.length;
  const steps = stepCount();
  const { rho, alpha, lcrit, linf, beta, c0, l0 } = params;
  const t = new Float64Array(steps);
  const c = [];
  const cur = new Float64Array(n);
  for (const s of seeds) cur[s] += c0;
  c.push(cur);
  t[0] = 0;
  let l = new Float64Array(n).fill(l0);
  for (let k = 1; k < steps; k += 1) {
    const prev = c[k - 1];
    const next = new Float64Array(n);
    const nextL = new Float64Array(n);
    for (let i = 0; i < n; i += 1) {
      let lp = 0;
      const row = L[i];
      for (let j = 0; j < n; j += 1) lp += row[j] * prev[j];
      if (withClearance) {
        next[i] = prev[i] + DT * (-rho * lp / volumes[i] + (lcrit - l[i]) * prev[i] - alpha * prev[i] * prev[i]);
        nextL[i] = l[i] + DT * (beta * prev[i] * (linf - l[i]));
      } else {
        next[i] = prev[i] + DT * (-rho * lp / volumes[i] + alpha * prev[i] * (1 - prev[i]));
      }
    }
    if (withClearance) l = nextL;
    c.push(next);
    t[k] = k * DT;
  }
  return { t, c };
}
