/* Two pieces of the model on their own: how a point of a row compares with the two beside it (toygraph.js), and
   the level of one region over time (growth.js).
   Pure functions: no DOM, so the same file runs in the page and in node for the checks. */

/* How a point compares with its two neighbours: u[i-1] - 2 u[i] + u[i+1], the second derivative for points
   one step apart. At an end of the row the missing neighbour counts as the point itself: nothing crosses
   the wall (the end glass of a row of glasses, which has one pipe only). */
export function secondDifference(u, i) {
  const left = i > 0 ? u[i - 1] : u[i];
  const right = i < u.length - 1 ? u[i + 1] : u[i];
  return left - 2 * u[i] + right;
}

/* The exact level at time t of dc/dt = alpha c (1 - c) from c0: the S-shaped curve. */
export function logistic(c0, alpha, t) {
  return c0 / (c0 + (1 - c0) * Math.exp(-alpha * t));
}
