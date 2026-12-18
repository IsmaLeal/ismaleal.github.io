/* A slime mould looking for food: thousands of small walkers and the trail they leave.

   Each walker smells ahead, to the left and to the right, turns towards the strongest smell, takes
   a step if no other is there already, and leaves a drop of trail, which spreads and fades. A path that many use stays; one that
   nobody uses vanishes. The food smells too, from afar. This is Jones's model of Physarum
   (Artificial Life 16, 127, 2010); the smell of the food from afar is simplified for this page.
   This file knows nothing of the page: js/worlds/view.js draws it. */

const SMELL_AT = 9;              // cells from a walker to where it smells
const SMELL_ANGLE = Math.PI / 8;
const TURN = Math.PI / 4;
const DROP = 0.2;                // of trail, at every step
const STRONGEST = 1.5;           // a trail smells no stronger than this
const KEEPS = 0.93;              // of the trail, after every step
const FOOD_REACH = 0.1;          // of the longer side: how far the food is smelt
const FOOD_PULL = 0.13;
const FOOD_TRAIL = 0.9;          // the trail around the food itself
const FOOD_RADIUS = 4;

export function createMould() {
  let columns = 0;
  let rows = 0;
  let trail = null;
  let nextTrail = null;
  let smell = null;              // of the food
  let closed = null;
  let taken = null;              // 1 where a walker stands: one to a cell
  let count = 0;
  let x = null;
  let y = null;
  let heading = null;

  const isOpen = (px, py) => px >= 1 && py >= 1 && px < columns - 1 && py < rows - 1
    && !closed[Math.floor(py) * columns + Math.floor(px)];

  const cellOf = (px, py) => Math.floor(py) * columns + Math.floor(px);

  function smellAt(px, py) {
    if (!isOpen(px, py)) return -1;
    const i = Math.floor(py) * columns + Math.floor(px);
    return Math.min(trail[i], STRONGEST) + smell[i];
  }

  const mould = {
    hex: false,
    foods: [],                   // { x, y } in cells
    get columns() { return columns; },
    get rows() { return rows; },
    get first() { return trail; },
    get second() { return smell; },

    resize(newColumns, newRows, walkers) {
      columns = newColumns;
      rows = newRows;
      [trail, nextTrail, smell] = [0, 1, 2].map(() => new Float32Array(columns * rows));
      closed = new Uint8Array(columns * rows);
      taken = new Uint8Array(columns * rows);
      [x, y, heading] = [0, 1, 2].map(() => new Float32Array(walkers));
      count = 0;
      mould.foods = [];
    },

    setHoles(bytes) {
      closed = bytes;
    },

    /* All the walkers, anywhere open, each looking its own way. */
    scatter() {
      count = x.length;
      taken.fill(0);
      for (let n = 0; n < count; n++) {
        let tries = 0;
        do {
          x[n] = 1 + Math.random() * (columns - 2);
          y[n] = 1 + Math.random() * (rows - 2);
        } while (!isOpen(x[n], y[n]) && ++tries < 1000);
        if (!isOpen(x[n], y[n])) {      // hardly any room left open: fewer walkers
          count = n;
          break;
        }
        heading[n] = Math.random() * 2 * Math.PI;
        taken[cellOf(x[n], y[n])] = 1;
      }
    },

    feed(atX, atY) {
      mould.foods.push({ x: atX, y: atY });
      const reach = FOOD_REACH * Math.max(columns, rows);
      for (let row = 0, i = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++, i++) {
          const pull = FOOD_PULL * Math.exp(-Math.hypot(column - atX, row - atY) / reach);
          smell[i] = Math.max(smell[i], pull);
        }
      }
    },

    step(times) {
      for (let n = 0; n < times; n++) mould.oneStep();
    },

    oneStep() {
      for (let n = 0; n < count; n++) {
        let angle = heading[n];
        const ahead = smellAt(x[n] + SMELL_AT * Math.cos(angle), y[n] + SMELL_AT * Math.sin(angle));
        const left = smellAt(x[n] + SMELL_AT * Math.cos(angle - SMELL_ANGLE), y[n] + SMELL_AT * Math.sin(angle - SMELL_ANGLE));
        const right = smellAt(x[n] + SMELL_AT * Math.cos(angle + SMELL_ANGLE), y[n] + SMELL_AT * Math.sin(angle + SMELL_ANGLE));
        if (ahead < left && ahead < right) angle += Math.random() < 0.5 ? TURN : -TURN;
        else if (left > ahead && left > right) angle -= TURN;
        else if (right > ahead && right > left) angle += TURN;
        const toX = x[n] + Math.cos(angle);
        const toY = y[n] + Math.sin(angle);
        const from = cellOf(x[n], y[n]);
        const to = cellOf(toX, toY);
        if (isOpen(toX, toY) && (to === from || !taken[to])) {
          taken[from] = 0;
          taken[to] = 1;
          x[n] = toX;
          y[n] = toY;
          trail[to] += DROP;
        } else {
          angle = Math.random() * 2 * Math.PI;
          // words that have just come to rest on a walker push it out
          if (!isOpen(x[n], y[n])) {
            taken[from] = 0;
            x[n] = Math.min(columns - 2, Math.max(1, toX));
            y[n] = Math.min(rows - 2, Math.max(1, toY));
          }
        }
        heading[n] = angle;
      }
      for (const food of mould.foods) {
        for (let dy = -FOOD_RADIUS; dy <= FOOD_RADIUS; dy++) {
          for (let dx = -FOOD_RADIUS; dx <= FOOD_RADIUS; dx++) {
            const px = Math.round(food.x) + dx;
            const py = Math.round(food.y) + dy;
            if (dx * dx + dy * dy > FOOD_RADIUS * FOOD_RADIUS || !isOpen(px, py)) continue;
            trail[py * columns + px] = Math.max(trail[py * columns + px], FOOD_TRAIL);
          }
        }
      }
      mould.spread();
    },

    /* The trail of each cell becomes the mean of the nine around it, a little faded. */
    spread() {
      const share = KEEPS / 9;
      for (let row = 1; row < rows - 1; row++) {
        for (let i = row * columns + 1, end = i + columns - 2; i < end; i++) {
          nextTrail[i] = closed[i] ? 0 : share * (trail[i - columns - 1] + trail[i - columns] + trail[i - columns + 1]
            + trail[i - 1] + trail[i] + trail[i + 1] + trail[i + columns - 1] + trail[i + columns] + trail[i + columns + 1]);
        }
      }
      [trail, nextTrail] = [nextTrail, trail];
    },
  };
  return mould;
}
