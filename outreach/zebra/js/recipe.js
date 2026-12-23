/* The recipe: the numbers of the model, shared by the two engines (engine-gpu.js, engine-cpu.js).

   Two substances live on a grid. U is everywhere at first; V, the golden one of the page, makes more
   of itself out of U. At every step, in every cell:
     U  spreads to its neighbours · is used up by V · comes back by itself    (FEED)
     V  spreads to its neighbours · grows with the U it uses up · fades away  (FEED + kill)
   This is the Gray–Scott model, with the numbers of Ismael's script pattern_formation.py:
   spread of U 0.15, spread of V 0.08, feed 0.035, kill 0.060. The stages move them: stage 2 moves
   `kill`, and on the whole screen also the feed, the spread of V and the size of the drawing (`scale` in skin.js).

   Both engines store 1 − U (`eaten`: how much of U is used up) in place of U: it is 0 where
   nothing has happened yet, and numbers near 0 keep their precision. The graphics card works in
   32-bit floats, the processor in 64-bit floats. */

export const SPREAD_U = 0.15;
export const SPREAD_V = 0.08;
export const FEED = 0.035;
export const KILL = 0.060;

/* How much of each neighbour spreads into a cell in one step: the cells beside it, and those
   touching it by a corner. The cell itself counts −1. */
export const BESIDE = 0.2;
export const CORNER = 0.05;

/* A drop, as in the script: half of U gone, and this much V. */
export const DROP_EATEN = 0.5;
export const DROP_V = 0.25;

/* Where nothing may grow (behind the text, around a silhouette) this much of U is held used
   up: about what is used up between two stripes (0.2) and far less than under one (0.67),
   so that the stripes reach the edge and end there. */
export const HOLE_EATEN = 0.3;
