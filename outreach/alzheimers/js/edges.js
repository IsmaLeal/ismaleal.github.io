/* Which connections every brain of the page draws: "all", each connection of the data as a straight line,
   or "simple", the main ones as curves (fibres.js). One choice for the whole page: the switch over each
   brain changes it for all of them. The page opens with all of them. */
const listeners = new Set();

export const edges = { mode: "all" };

export function setEdges(mode) {
  if (mode === edges.mode) return;
  edges.mode = mode;
  for (const listener of listeners) listener(mode);
}

/* listener(mode), after every change. */
export function onEdges(listener) {
  listeners.add(listener);
}
