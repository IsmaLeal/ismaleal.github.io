/* One region with the cleaning of the brain: the model of the report without its spreading term, equation (12).
     dc/dt = (LCRIT - l) c - alpha c²        dl/dt = -beta c (l - LINF)
   c is the protein and l the cleaning, which the protein wears down. The first one can also be written as
   alpha c (1 - c) - (BASE + l) c: the glass that fills by itself (growth.js) with a drain, whose opening is BASE + l. */
import { PARAMS } from "./model.js";

const { alpha, lcrit, linf, beta } = PARAMS;
export const LCRIT = lcrit;
export const BASE = alpha - lcrit;             // the part of the drain that is never blocked
export const BEST = 1.5;                       // the best cleaning that is drawn
export const ILL = { c: (lcrit - linf) / alpha, l: linf };       // where a region that falls ill ends

export function stepRegion([c, l], dt, wears = true) {
  return [c + dt * ((lcrit - l) * c - alpha * c * c), wears ? l + dt * beta * c * (linf - l) : l];
}

/* How open the drain is, from 0 to 1. */
export const openingOf = (l) => (BASE + l) / (BASE + BEST);

/* The most protein that a region with this cleaning gets rid of: equation (16) of the report. */
export function borderAt(l) {
  if (l <= lcrit) return 0;
  const p = alpha / beta;
  return (alpha * (lcrit - l) + beta * (linf - lcrit) + beta * (l - linf) ** p * (lcrit - linf) ** (1 - p)) / (alpha * (alpha - beta));
}

export const fallsIll = (c, l) => c > 0 && c > borderAt(l);

/* How bright a region of the brain is, from 0 to 1: 1 for a region that is ill, which has only about a third of the
   most protein there can be, and the same step down for every ten times less, so that the little that gets to a region
   first is seen. With less than about 0.0001 it is dark. */
const TENS = 3.5;
export const lightOf = (c) => (c > 0 ? Math.max(0, Math.min(1, 1 + Math.log10(c / ILL.c) / TENS)) : 0);

/* Whether nothing more is to be seen: "clean", "ill", or null while it goes on. */
export function endOf([c, l]) {
  if (c < 0.004 && !fallsIll(c, l)) return "clean";
  return l < 0.03 && Math.abs(c - ILL.c) < 0.01 ? "ill" : null;
}
