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

/* One Euler step of length dt of the model without clearance (Fisher-KPP, eq. 7): the concentrations
   after `prev`. The first term spreads, the second multiplies; rho = 0 or alpha = 0 switches one off.
   The spreading term keeps the sum of volumes[i] * c[i], the amount of protein, as it is. */
export function fisherStep(L, volumes, prev, params = PARAMS, dt = DT) {
  const { rho, alpha } = params;
  const n = volumes.length;
  const next = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    let lp = 0;
    const row = L[i];
    for (let j = 0; j < n; j += 1) lp += row[j] * prev[j];
    next[i] = prev[i] + dt * (-rho * lp / volumes[i] + alpha * prev[i] * (1 - prev[i]));
  }
  return next;
}

/* The two terms of eq. 7 for concentrations c, apart: { spread, growth }, one number per region. */
export function fisherTerms(L, volumes, c, params = PARAMS) {
  const still = { ...params, alpha: 0 };
  const spread = fisherStep(L, volumes, c, still, 1).map((v, i) => v - c[i]);
  const growth = Float64Array.from(c, (v) => params.alpha * v * (1 - v));
  return { spread, growth };
}

/* One Euler step of length DT of the model with clearance (eq. 10), in place: state.c and state.l, the concentration
   and the clearance of each region. */
export function fullStep(L, volumes, state, params = PARAMS) {
  const { rho, alpha, lcrit, linf, beta } = params;
  const { c, l } = state;
  const n = volumes.length;
  const next = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    let lp = 0;
    const row = L[i];
    for (let j = 0; j < n; j += 1) lp += row[j] * c[j];
    next[i] = c[i] + DT * (-rho * lp / volumes[i] + (lcrit - l[i]) * c[i] - alpha * c[i] * c[i]);
  }
  for (let i = 0; i < n; i += 1) l[i] += DT * (beta * c[i] * (linf - l[i]));
  state.c = next;
}

/* How large each term of eq. 10 is now, whatever its sign, on average over the regions. change = spread + growth - brake,
   and clear = wear, before the average. */
export function fullTerms(L, volumes, { c, l }, params = PARAMS) {
  const { rho, alpha, lcrit, linf, beta } = params;
  const n = volumes.length;
  const sum = { change: 0, spread: 0, growth: 0, brake: 0, clear: 0, wear: 0 };
  for (let i = 0; i < n; i += 1) {
    let lp = 0;
    const row = L[i];
    for (let j = 0; j < n; j += 1) lp += row[j] * c[j];
    const spread = -rho * lp / volumes[i];
    const growth = (lcrit - l[i]) * c[i];
    const brake = alpha * c[i] * c[i];
    const wear = Math.abs(beta * c[i] * (linf - l[i])) / n;
    sum.change += Math.abs(spread + growth - brake) / n;
    sum.spread += Math.abs(spread) / n;
    sum.growth += Math.abs(growth) / n;
    sum.brake += brake / n;
    sum.clear += wear;
    sum.wear += wear;
  }
  return sum;
}

/* Runs the model from the seeded regions. Returns { t, c, l } with c[k] a Float64Array per step k, and
   l[k] the clearance of each region (l is empty without clearance).
   withClearance = true: the coupled model (eq. 10); false: Fisher-KPP (eq. 7). */
export function simulate(L, volumes, seeds, withClearance, params = PARAMS) {
  const n = volumes.length;
  const steps = stepCount();
  const { c0, l0 } = params;
  const t = new Float64Array(steps);
  const c = [];
  const clearance = [];
  const cur = new Float64Array(n);
  for (const s of seeds) cur[s] += c0;
  c.push(cur);
  t[0] = 0;
  let l = new Float64Array(n).fill(l0);
  if (withClearance) clearance.push(l);
  for (let k = 1; k < steps; k += 1) {
    t[k] = k * DT;
    const prev = c[k - 1];
    if (!withClearance) {
      c.push(fisherStep(L, volumes, prev, params));
      continue;
    }
    const state = { c: prev, l: Float64Array.from(l) };
    fullStep(L, volumes, state, params);
    l = state.l;
    clearance.push(l);
    c.push(state.c);
  }
  return { t, c, l: clearance };
}
