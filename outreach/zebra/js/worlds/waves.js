/* Waves that turn into spirals: an excitable medium, as in the Belousov–Zhabotinsky reaction.

   Every cell is at rest, or fires, or recovers from having fired. A cell that fires sets off its
   neighbours at rest, so a spark becomes a ring; behind the ring the cells are tired for a while,
   and two rings that meet go out. Cut a ring, and its loose ends curl up into spirals.

   The model is Barkley's (Physica D 49, 61, 1991), with his a, b and ε:
     fired  ∂u/∂t = u (1 − u) (u − (v + b) / a) / ε + ∇²u
     tired  ∂v/∂t = u − v
   This file knows nothing of the page: js/worlds/view.js draws it. */

const A = 0.75;
const B = 0.02;
const EPSILON = 0.02;
const DT = 0.02;
const CELL = 0.5;                        // the side of a cell, in units of the model
const SPREAD = DT / (CELL * CELL * 6);   // of u, for the nine-cell stencil below
const REST = 1e-4;                       // a cell this calm stays at rest
const TIRED = 0.8;                       // what a cut leaves: cells that cannot fire for a while
const FIRES = 0.5;                       // u, from which a cell counts as firing
const TURNS = FIRES * A - B;             // v, from which a firing cell goes out instead of setting off its neighbours
const BY_THE_WORDS = 3;                  // cells: this near a closed one, a wave ends without being cut
const TOP = 0.9999;                      // u never quite reaches 1 (see oneStep)

export function createWaves() {
  let columns = 0;
  let rows = 0;
  let fired = null;
  let tired = null;
  let nextFired = null;
  let closed = null;      // 1 where nothing happens: under the words

  function isOpenAround(x, y) {
    for (let row = y - BY_THE_WORDS; row <= y + 1 + BY_THE_WORDS; row++) {
      for (let column = x - BY_THE_WORDS; column <= x + 1 + BY_THE_WORDS; column++) {
        if (closed[row * columns + column]) return false;
      }
    }
    return true;
  }

  const waves = {
    hex: false,
    get columns() { return columns; },
    get rows() { return rows; },
    get first() { return fired; },
    get second() { return tired; },

    resize(newColumns, newRows) {
      columns = newColumns;
      rows = newRows;
      [fired, tired, nextFired] = [0, 1, 2].map(() => new Float32Array(columns * rows));
      closed = new Uint8Array(columns * rows);
    },

    setHoles(bytes) {
      closed = bytes;
    },

    /* The waves as they are, and those waves again (../undo.js). */
    keep: () => ({ columns, rows, closed, fired: fired.slice(), tired: tired.slice() }),
    putBack(kept) {
      ({ columns, rows, closed, fired, tired } = kept);
      nextFired = new Float32Array(columns * rows);
    },

    /* A spark: a disc of fired cells. All places and lengths are in cells. */
    spark(x, y, radius) {
      waves.forDisc(x, y, x, y, radius, (i) => {
        fired[i] = 1;
        tired[i] = 0;
      });
    },

    /* A cut from a to b: cells that no wave can cross until they have rested. */
    cut(ax, ay, bx, by, radius) {
      waves.forDisc(ax, ay, bx, by, radius, (i) => {
        fired[i] = 0;
        tired[i] = TIRED;
      });
    },

    forDisc(ax, ay, bx, by, radius, act) {
      const alongX = bx - ax;
      const alongY = by - ay;
      const length2 = Math.max(alongX * alongX + alongY * alongY, 1e-6);
      const bottom = Math.min(rows - 1, Math.ceil(Math.max(ay, by) + radius));
      const right = Math.min(columns - 1, Math.ceil(Math.max(ax, bx) + radius));
      for (let y = Math.max(0, Math.floor(Math.min(ay, by) - radius)); y <= bottom; y++) {
        for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - radius)); x <= right; x++) {
          const t = Math.max(0, Math.min(1, ((x - ax) * alongX + (y - ay) * alongY) / length2));
          if (Math.hypot(x - ax - t * alongX, y - ay - t * alongY) <= radius) act(y * columns + x);
        }
      }
    },

    /* Does any cell fire between these two corners, in cells? */
    fires(left, top, right, bottom) {
      for (let y = Math.max(0, Math.floor(top)); y <= Math.min(rows - 1, bottom); y++) {
        for (let x = Math.max(0, Math.floor(left)); x <= Math.min(columns - 1, right); x++) {
          if (fired[y * columns + x] > FIRES) return true;
        }
      }
      return false;
    },

    /* Does any wave have a loose end between these two corners, in cells (anywhere, if left out)? In a whole ring,
       every cell of the front is rested and every cell of the back is tired; only at a loose end do they meet. */
    hasLooseEnd([left, top, right, bottom] = [0, 0, columns, rows]) {
      const crosses = (values, i, level) => {
        const four = [values[i], values[i + 1], values[i + columns], values[i + columns + 1]];
        return Math.min(...four) < level && Math.max(...four) > level;
      };
      const from = (edge) => Math.max(BY_THE_WORDS, Math.floor(edge));
      const to = (edge, last) => Math.min(last - 1 - BY_THE_WORDS, Math.ceil(edge));
      for (let y = from(top); y < to(bottom, rows); y++) {
        for (let x = from(left); x < to(right, columns); x++) {
          const i = y * columns + x;
          if ((fired[i] > FIRES) === (fired[i + 1] > FIRES) && (fired[i] > FIRES) === (fired[i + columns] > FIRES)) continue;
          if (crosses(fired, i, FIRES) && crosses(tired, i, TURNS) && isOpenAround(x, y)) return true;
        }
      }
      return false;
    },

    step(count) {
      for (let n = 0; n < count; n++) waves.oneStep();
    },

    oneStep() {
      for (let y = 0; y < rows; y++) {
        const up = y > 0 ? -columns : 0;
        const down = y < rows - 1 ? columns : 0;
        for (let x = 0, i = y * columns; x < columns; x++, i++) {
          if (closed[i]) {
            nextFired[i] = 0;
            tired[i] = 0;
            continue;
          }
          const left = x > 0 ? -1 : 0;
          const right = x < columns - 1 ? 1 : 0;
          const u = fired[i];
          const v = tired[i];
          const around = 4 * (fired[i + left] + fired[i + right] + fired[i + up] + fired[i + down])
            + fired[i + left + up] + fired[i + right + up] + fired[i + left + down] + fired[i + right + down] - 20 * u;
          if (u < REST && Math.abs(around) < REST) {
            nextFired[i] = 0;
            tired[i] = v - DT * v;
            continue;
          }
          // Barkley's way of taking this step, steady even though the firing is so quick
          const threshold = (v + B) / A;
          const kick = (DT / EPSILON) * (u - threshold);
          const reacted = u < threshold ? u / (1 - kick * (1 - u)) : (u + kick * u) / (1 + kick * u);
          // u = 1 is a state that the equation never leaves. A wave never sits on it, because its
          // neighbours pull it down; a shock (below) fires all at once, nothing pulls, and the rounding
          // of the numbers would land on it: so u stops just under it
          nextFired[i] = Math.min(reacted, TOP) + SPREAD * around;
          tired[i] = v + DT * (u - v);
        }
      }
      [fired, nextFired] = [nextFired, fired];
    },
  };
  return waves;
}
