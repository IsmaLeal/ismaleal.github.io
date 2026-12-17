/* What several stages share: the pace of the runs, the seeds of the disease, and how many regions the
   protein has reached. */
import { tr } from "../dom.js";

export const RUN_SECONDS = 12;             // one full run of the model, as watched
export const DROPS_PER_STEP = 0.016;       // how far a drop travels along its fibre in one step of the model
export const SEED_BRAAK_I = [26, 67];      // regions 27 and 68 of his data (transentorhinal)
const REACHED = 0.1;

export function reached(conc) {
  return conc.filter((c) => c >= REACHED).length;
}

export function reachedText(conc) {
  return `${tr("reached")}: ${tr("ofAll", { n: reached(conc) })}`;
}

export function mean(values) {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}
