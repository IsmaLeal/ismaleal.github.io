/* A snow crystal that grows from one frozen cell: Reiter's model
   (Chaos, Solitons and Fractals 23, 1111, 2005).

   The cells are hexagons, because the water molecules of ice sit in hexagons. Each one holds some
   water: 1 or more is ice. The vapour of the cells away from the ice spreads; the cells that touch
   the ice keep what reaches them, and catch a little more (`catches`). All the arms meet the same
   vapour at the same time, so they grow alike.

   Cell (q, r) is drawn at x = q + r / 2, y = r √3 / 2 (hex: true, see js/worlds/view.js).
   This file knows nothing of the page. */

const VAPOUR = 0.4;          // in every cell at the start, and at the rim for ever
const SPREADS = 0.5;         // of the difference with the neighbours, at every step
const FULL = 0.86;           // of the way to the rim: there the crystal stops

export function createFlake() {
  let size = 0;              // cells on a side of the (slanted) grid; odd
  let middle = 0;
  let water = null;
  let nextWater = null;
  let loose = null;          // the water that is free to move
  let colour = null;         // of the air when each cell froze, or of the air now beside the ice: 0 dry, 1 damp
  let keeps = null;          // 1 in the ice and beside it

  const flake = {
    hex: true,
    catches: 0.001,
    reach: 0,                // how far the ice has come, in cells
    get columns() { return size; },
    get rows() { return size; },
    get middle() { return middle; },
    get first() { return water; },
    air: 0,                  // 0 dry, 1 damp: only for the colour; what the ice does with it is in `catches`
    get second() { return colour; },
    get isFull() { return flake.reach >= FULL * middle; },

    /* An empty sky of this many cells from the middle to the rim, with one cell of ice. */
    start(radius) {
      middle = radius;
      size = 2 * radius + 1;
      [water, nextWater, loose] = [0, 1, 2].map(() => new Float32Array(size * size).fill(VAPOUR));
      keeps = new Uint8Array(size * size);
      colour = new Float32Array(size * size).fill(flake.air);
      water[middle * size + middle] = 1;
      flake.reach = 0;
    },

    /* The crystal as it is, and that crystal again (../undo.js). */
    keep: () => ({ size, middle, water: water.slice(), colour: colour.slice(), air: flake.air, reach: flake.reach }),
    putBack(kept) {
      ({ size, middle, water, colour } = kept);
      ({ air: flake.air, reach: flake.reach } = kept);
      [nextWater, loose] = [0, 1].map(() => new Float32Array(size * size).fill(VAPOUR));
      keeps = new Uint8Array(size * size);
    },

    step(times) {
      for (let n = 0; n < times && !flake.isFull; n++) flake.oneStep();
    },

    oneStep() {
      for (let r = 1; r < size - 1; r++) {
        for (let i = r * size + 1, end = i + size - 2; i < end; i++) {
          keeps[i] = water[i] >= 1 || water[i - 1] >= 1 || water[i + 1] >= 1 || water[i - size] >= 1
            || water[i + size] >= 1 || water[i + size - 1] >= 1 || water[i - size + 1] >= 1 ? 1 : 0;
          loose[i] = keeps[i] ? 0 : water[i];
          if (water[i] < 1) colour[i] = flake.air;
        }
      }
      for (let r = 1; r < size - 1; r++) {
        for (let q = 1, i = r * size + 1; q < size - 1; q++, i++) {
          const fromMiddle = Math.max(Math.abs(q - middle), Math.abs(r - middle), Math.abs(q + r - 2 * middle));
          if (fromMiddle >= middle - 1) continue;      // the rim stays full of vapour
          const around = (loose[i - 1] + loose[i + 1] + loose[i - size] + loose[i + size]
            + loose[i + size - 1] + loose[i - size + 1]) / 6;
          nextWater[i] = loose[i] + SPREADS * (around - loose[i]) + (keeps[i] ? water[i] + flake.catches : 0);
          if (nextWater[i] >= 1 && fromMiddle > flake.reach) flake.reach = fromMiddle;
        }
      }
      [water, nextWater] = [nextWater, water];
    },
  };
  return flake;
}
