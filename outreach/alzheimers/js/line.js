/* The model in one dimension: points in a row, each one joined to the two beside it. The same two terms as
   model.js (what spreads, what multiplies), for the optional maths of the stages 2 and 3: the profile that
   evens out (profile.js), the growth of one level (logistic.js) and the wave on a line (wave.js).
   Pure functions: no DOM, so the same file runs in the page and in node for the checks. */

/* How a point compares with its two neighbours: u[i-1] - 2 u[i] + u[i+1], the second derivative for points
   one step apart. At an end of the row the missing neighbour counts as the point itself: nothing crosses
   the wall (the end glass of a row of glasses, which has one pipe only). */
export function secondDifference(u, i) {
  const left = i > 0 ? u[i - 1] : u[i];
  const right = i < u.length - 1 ? u[i + 1] : u[i];
  return left - 2 * u[i] + right;
}

/* One Euler step of length dt of du/dt = D d²u/dx² + alpha u (1 - u) on points dx apart: the levels after
   u. D = 0 or alpha = 0 switches a term off. With dx = 1 it is fisherStep() of model.js on a chain of
   regions of volume 1 joined by fibres of weight 1, with rho = D. Stable while D dt <= dx² / 2. */
export function lineStep(u, { D, alpha }, dx, dt) {
  const next = new Float64Array(u.length);
  const spread = D / (dx * dx);
  for (let i = 0; i < u.length; i += 1) {
    next[i] = u[i] + dt * (spread * secondDifference(u, i) + alpha * u[i] * (1 - u[i]));
  }
  return next;
}

/* Where the front of a wave that travels to the right stands: the last place, from the left, where the
   level comes down through `level` (between two points, on the straight line that joins them). null if it
   never does. */
export function frontPosition(u, dx, level = 0.5) {
  for (let i = u.length - 2; i >= 0; i -= 1) {
    if (u[i] >= level && u[i + 1] < level) return (i + (u[i] - level) / (u[i] - u[i + 1])) * dx;
  }
  return null;
}

/* One level in time, from c0, by Euler steps of length dt: dc/dt = alpha c (1 - c) with room, or
   dc/dt = alpha c without it (which never stops). Returns the levels at 0, dt, 2 dt... (steps + 1 of them). */
export function growthCurve(c0, alpha, dt, steps, room) {
  const c = new Float64Array(steps + 1);
  c[0] = c0;
  for (let k = 0; k < steps; k += 1) c[k + 1] = c[k] + dt * alpha * c[k] * (room ? 1 - c[k] : 1);
  return c;
}

/* The exact level at time t of dc/dt = alpha c (1 - c) from c0: the S-shaped curve. */
export function logistic(c0, alpha, t) {
  return c0 / (c0 + (1 - c0) * Math.exp(-alpha * t));
}
