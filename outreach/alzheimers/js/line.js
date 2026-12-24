/* The model of one region alone (growth.js). No DOM, so the same file runs in the page and in node for the checks. */

/* The exact level at time t of dc/dt = alpha c (1 - c) from c0: the S-shaped curve. */
export function logistic(c0, alpha, t) {
  return c0 / (c0 + (1 - c0) * Math.exp(-alpha * t));
}
