/* An electric spark that branches as it grows: the dielectric breakdown model of Niemeyer,
   Pietronero & Wiesmann (Phys. Rev. Lett. 52, 1033, 1984).

   The cells are squares, inside a circle. The spark is at 0 and the rim of the circle at 1; every
   other cell holds the mean of its four neighbours (Laplace's equation), the electric potential.
   At each step one cell beside the spark joins it, drawn by lot: a cell with potential φ has
   φ^eta tickets. eta = 1 is the main case of the paper; eta = 0 gives a round blot, and a larger
   eta thinner branches.

   The paper solves Laplace's equation anew after every step. Here the potential of the last step
   is the start of the next, and a few sweeps of over-relaxation (RELAX, SWEEPS) bring it back to
   the mean of the neighbours: a new cell changes it mostly near itself.

   first: 1 in the spark · second: the tickets of the cells beside it, from 0 to 1 (1 = the most).
   This file knows nothing of the page. */

const RELAX = 1.85;          // over-relaxation: each sweep moves a cell this many times the way to the mean
const SWEEPS = 2;            // after each new cell
const FIRST_SWEEPS = 150;    // after the first cell, from a potential of 1 everywhere
const FULL = 2;              // cells from the rim: there the spark stops

export function createLightning() {
  let size = 0;              // cells on a side of the grid; odd
  let middle = 0;
  let potential = null;
  let spark = null;          // 1 in the spark
  let inside = null;         // 1 inside the circle, where the potential is free
  let seen = null;           // first: the spark as it is drawn
  let tickets = null;        // second
  let candidates = new Int32Array(0);

  const lightning = {
    hex: false,
    eta: 1,
    cells: 0,                // in the spark
    isFull: false,
    get columns() { return size; },
    get rows() { return size; },
    get middle() { return middle; },
    get first() { return seen; },
    get second() { return tickets; },

    /* A circle of this many cells from the middle to the rim, with no spark. */
    start(radius) {
      middle = radius;
      size = 2 * radius + 3;
      potential = new Float32Array(size * size).fill(1);
      spark = new Uint8Array(size * size);
      inside = new Uint8Array(size * size);
      seen = new Float32Array(size * size);
      tickets = new Float32Array(size * size);
      candidates = new Int32Array(size * size);
      for (let r = 0; r < size; r++) {
        for (let q = 0; q < size; q++) {
          inside[r * size + q] = Math.hypot(q - middle - 1, r - middle - 1) < radius ? 1 : 0;
        }
      }
      lightning.cells = 0;
      lightning.isFull = false;
    },

    /* A new spark at cell (q, r), counted from the middle; false if it is not inside the circle. */
    spark(q, r) {
      const i = (Math.round(r) + middle + 1) * size + Math.round(q) + middle + 1;
      if (!(i >= 0 && i < size * size && inside[i])) return false;
      potential.fill(1);
      spark.fill(0);
      seen.fill(0);
      lightning.cells = 0;
      lightning.isFull = false;
      join(i);
      relax(FIRST_SWEEPS);
      lightning.findTickets();
      return true;
    },

    /* The spark as it is, and that spark again (../undo.js). */
    keep: () => ({
      size, middle, inside, potential: potential.slice(), spark: spark.slice(), seen: seen.slice(), tickets: tickets.slice(),
      eta: lightning.eta, cells: lightning.cells, isFull: lightning.isFull,
    }),
    putBack(kept) {
      ({ size, middle, inside, potential, spark, seen, tickets } = kept);
      ({ eta: lightning.eta, cells: lightning.cells, isFull: lightning.isFull } = kept);
      candidates = new Int32Array(size * size);
    },

    /* `times` more cells, one by one. */
    grow(times) {
      for (let n = 0; n < times && lightning.cells > 0 && !lightning.isFull; n++) {
        const count = lightning.findTickets();
        if (count === 0) break;
        let lot = 0;
        for (let k = 0; k < count; k++) lot += tickets[candidates[k]];
        lot *= Math.random();
        let k = 0;
        while (k < count - 1 && lot >= tickets[candidates[k]]) lot -= tickets[candidates[k++]];
        join(candidates[k]);
        relax(SWEEPS);
      }
      lightning.findTickets();
    },

    /* Writes the tickets of the cells beside the spark (largest = 1) and returns how many they are. */
    findTickets() {
      tickets.fill(0);
      let count = 0;
      let most = 0;
      for (let i = size; i < size * size - size; i++) {
        if (!inside[i] || spark[i]) continue;
        if (!(spark[i - 1] || spark[i + 1] || spark[i - size] || spark[i + size])) continue;
        tickets[i] = Math.max(potential[i], 0) ** lightning.eta;
        most = Math.max(most, tickets[i]);
        candidates[count++] = i;
      }
      if (most > 0) for (let k = 0; k < count; k++) tickets[candidates[k]] /= most;
      return count;
    },
  };

  function join(i) {
    spark[i] = 1;
    seen[i] = 1;
    potential[i] = 0;
    lightning.cells += 1;
    const q = (i % size) - middle - 1;
    const r = Math.floor(i / size) - middle - 1;
    if (Math.hypot(q, r) >= middle - FULL) lightning.isFull = true;
  }

  function relax(sweeps) {
    for (let n = 0; n < sweeps; n++) {
      for (let r = 1; r < size - 1; r++) {
        for (let i = r * size + 1, end = i + size - 2; i < end; i++) {
          if (!inside[i] || spark[i]) continue;
          const mean = (potential[i - 1] + potential[i + 1] + potential[i - size] + potential[i + size]) / 4;
          potential[i] += RELAX * (mean - potential[i]);
        }
      }
    }
  }

  return lightning;
}
