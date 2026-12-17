/* Numbers: small helpers. */

export const TAU = 2 * Math.PI;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/* The value `amount` of the way from a to b. */
export function mix(a, b, amount) {
  return a + (b - a) * amount;
}
