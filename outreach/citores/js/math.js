/* Numbers: small helpers. */

export const TAU = 2 * Math.PI;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/* Goes from 0 to 1 as u goes from 0 to 1, starting and ending gently. Used to animate. */
export function smoothStep(u) {
  u = clamp(u, 0, 1);
  return u * u * (3 - 2 * u);
}

/* The value `u` of the way from `from` to `to`. */
export function mix(from, to, u) {
  return from + (to - from) * u;
}

/* Has the reader asked the system for less motion? Then journeys are cuts and nothing sways. */
export const CALM = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
