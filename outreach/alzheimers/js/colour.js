/* Colours: one scale for every concentration of the page, and one colour for each idea of the maths. */

// A concentration c, from 0 (cold blue) through the curve yellow to the salmon of the outreach palette
// (see --curve and --a1 in ../../outreach.css). The scale is absolute, 0 to 1. cortex.js holds a copy
// for the shaders, and css/alzheimers.css one for the legend (.scale).
const COLD = [70, 112, 160];
const MID = [205, 200, 122];
const HOT = [254, 172, 158];
const MID_AT = 0.35;

export const INK = [244, 239, 230];
export const SPREAD = [155, 214, 156];      // --a2: what spreads
export const GROWTH = [254, 172, 158];      // --a1: what multiplies
export const CHANGE = [205, 200, 122];      // --curve: the change of every moment
export const POINTED = [96, 220, 255];     // --pointed: the number the arrow is on, and its fibre
export const ROW = [140, 224, 142];         // --a2, a little stronger: a region that is a row of the matrix, and that row
export const COLUMN = [218, 152, 240];      // --a3, the same: the region at the other end of a fibre, and its column
export const ROOM = [143, 184, 222];        // the room that is left

export function mix(a, b, s) {
  return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
}

export function concColour(c) {
  const v = Math.max(0, Math.min(1, c));
  if (v < MID_AT) return mix(COLD, MID, v / MID_AT);
  return mix(MID, HOT, (v - MID_AT) / (1 - MID_AT));
}

export function css(colour, alpha = 1) {
  return `rgba(${colour[0] | 0},${colour[1] | 0},${colour[2] | 0},${alpha})`;
}
