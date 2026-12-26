/* A slime mould looking for food: thousands of small walkers and the trail they leave.

   Each walker smells ahead, to the left and to the right, turns towards the strongest smell, takes
   a step if no other is there already, and leaves a drop of trail, which spreads and fades. A path that many use stays; one that
   nobody uses vanishes. The food smells too, from afar. This is Jones's model of Physarum
   (Artificial Life 16, 127, 2010); the smell of the food from afar is simplified for this page.
   This file knows nothing of the page: js/worlds/view.js draws it.

   On a relief (setGround), the same model with every length measured over the ground: from one
   point to another, √(dx² + dy² + dz²), dz being how much the ground rises between them. A walker's
   step, the distance at which it smells and the distance to the food are that long over the ground,
   so on a slope they are shorter on the map; the trail is an amount per area of ground, and it
   spreads between two cells the more slowly the longer the ground between them is. The angles are
   still those of the map. On flat ground all of it is what it was. */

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
/* On a relief, the distance to the food goes from cell to cell, to these 16 neighbours: along
   them it is never more than 3 % longer than a straight line on flat ground. */
const ROUTES = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
  [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2], [1, -2], [2, -1]];
const LEAVE = 12;                // walkers that may give up at every step, once there is food
const ASKED = 4;                 // of this many, the one with the faintest trail gives up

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
  let ground = null;             // on a relief: the height of the middle of each cell, in cells; null when flat
  let slopeX = null;             // how much the ground rises per cell to the east and to the south
  let slopeY = null;
  let area = null;               // the area of ground under each cell, in cells
  let spreadTo = null;           // how readily the trail goes from a cell to the one east of it, south,
                                 // south-east and south-west (1 on flat ground)
  let nearest = null;            // on a relief: the distance over the ground to the nearest food

  const isOpen = (px, py) => px >= 1 && py >= 1 && px < columns - 1 && py < rows - 1
    && !closed[Math.floor(py) * columns + Math.floor(px)];

  const cellOf = (px, py) => Math.floor(py) * columns + Math.floor(px);

  /* The height of the ground at a point, between the middles of the four cells around it. */
  function heightAt(px, py) {
    const fx = Math.min(columns - 1.001, Math.max(0, px - 0.5));
    const fy = Math.min(rows - 1.001, Math.max(0, py - 0.5));
    const column = Math.floor(fx);
    const row = Math.floor(fy);
    const i = row * columns + column;
    const u = fx - column;
    const v = fy - row;
    return (1 - v) * ((1 - u) * ground[i] + u * ground[i + 1]) + v * ((1 - u) * ground[i + columns] + u * ground[i + columns + 1]);
  }

  /* How far to go on the map from (px, py), whose ground is `here` high, along (cos, sin), for the
     line over the ground to be `length` long: first with the slope where the walker stands, then
     once more with the height at the end. On flat ground, `length`. */
  function onMap(px, py, here, cos, sin, length) {
    if (!ground) return length;
    const i = cellOf(px, py);
    const rise = slopeX[i] * cos + slopeY[i] * sin;
    const far = length / Math.sqrt(1 + rise * rise);
    const dz = heightAt(px + far * cos, py + far * sin) - here;
    return (far * length) / Math.sqrt(far * far + dz * dz);
  }

  function smellAt(px, py) {
    if (!isOpen(px, py)) return -1;
    const i = Math.floor(py) * columns + Math.floor(px);
    return Math.min(trail[i], STRONGEST) + smell[i];
  }

  /* What walker n, whose ground is `here` high, smells looking `towards` this angle. */
  function sniff(n, here, towards) {
    const cos = Math.cos(towards);
    const sin = Math.sin(towards);
    const far = onMap(x[n], y[n], here, cos, sin, SMELL_AT);
    return smellAt(x[n] + far * cos, y[n] + far * sin);
  }

  const mould = {
    hex: false,
    foods: [],                   // { x, y } in cells
    stay: 1,                     // the share of the walkers that stays once there is food: the web thins out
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
      ground = null;
    },

    /* The mould as it is, and that mould again (../undo.js). What the ground is made of never changes once laid: it is
       kept without a copy. */
    keep: () => ({
      columns, rows, closed, count, ground, slopeX, slopeY, area, spreadTo,
      trail: trail.slice(), smell: smell.slice(), taken: taken.slice(), x: x.slice(), y: y.slice(), heading: heading.slice(),
      nearest: ground && nearest.slice(), foods: mould.foods.slice(), stay: mould.stay,
    }),
    putBack(kept) {
      ({ columns, rows, closed, count, ground, slopeX, slopeY, area, spreadTo } = kept);
      ({ trail, smell, taken, x, y, heading, nearest } = kept);
      ({ foods: mould.foods, stay: mould.stay } = kept);
      nextTrail = new Float32Array(columns * rows);
    },

    /* The ground under the grid: `heights` of the middle of each cell, in cells, row by row (as
       many as cells); null for flat ground. Before scatter() and feed(). */
    setGround(heights) {
      ground = heights;
      if (!ground) return;
      const size = columns * rows;
      [slopeX, slopeY, area] = [0, 1, 2].map(() => new Float32Array(size));
      nearest = new Float64Array(size);    // as `further` below: a distance rounded to 32 bits is not the same distance
      spreadTo = [0, 1, 2, 3].map(() => new Float32Array(size));
      nearest.fill(Infinity);
      const at = (column, row) => ground[Math.min(rows - 1, Math.max(0, row)) * columns + Math.min(columns - 1, Math.max(0, column))];
      for (let row = 0, i = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++, i++) {
          slopeX[i] = (at(column + 1, row) - at(column - 1, row)) / 2;
          slopeY[i] = (at(column, row + 1) - at(column, row - 1)) / 2;
          area[i] = Math.sqrt(1 + slopeX[i] * slopeX[i] + slopeY[i] * slopeY[i]);
        }
      }
      // Between two cells the trail goes as on flat ground, times (length on the map / length over
      // the ground)², as heat along a bar: a bar twice as long takes four times as long to even out.
      // It goes across the smaller of the two areas, so that no cell can give away more than it has.
      const neighbours = [[1, 0], [0, 1], [1, 1], [-1, 1]];
      for (let row = 0, i = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++, i++) {
          neighbours.forEach(([dx, dy], k) => {
            const [toColumn, toRow] = [column + dx, row + dy];
            if (toColumn < 0 || toColumn >= columns || toRow >= rows) return;
            const j = toRow * columns + toColumn;
            const flat = dx * dx + dy * dy;
            const dz = ground[j] - ground[i];
            spreadTo[k][i] = (Math.min(area[i], area[j]) * flat) / (flat + dz * dz);
          });
        }
      }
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
      if (ground) {
        smellOverGround(atX, atY, reach);
        return;
      }
      for (let row = 0, i = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++, i++) {
          const pull = FOOD_PULL * Math.exp(-Math.hypot(column - atX, row - atY) / reach);
          smell[i] = Math.max(smell[i], pull);
        }
      }
    },

    step(times) {
      for (let n = 0; n < times; n++) {
        if (mould.foods.length > 1) mould.thinOut();
        mould.oneStep();
      }
    },

    /* The body gathers where it is of use: a few of the walkers on the faintest trails disappear. */
    thinOut() {
      const most = Math.round(mould.stay * x.length);
      for (let n = 0; n < LEAVE && count > most; n++) {
        let faintest = Math.floor(Math.random() * count);
        for (let k = 1; k < ASKED; k++) {
          const other = Math.floor(Math.random() * count);
          if (trail[cellOf(x[other], y[other])] < trail[cellOf(x[faintest], y[faintest])]) faintest = other;
        }
        taken[cellOf(x[faintest], y[faintest])] = 0;
        count -= 1;
        x[faintest] = x[count];
        y[faintest] = y[count];
        heading[faintest] = heading[count];
      }
    },

    oneStep() {
      for (let n = 0; n < count; n++) {
        let angle = heading[n];
        const here = ground ? heightAt(x[n], y[n]) : 0;
        const ahead = sniff(n, here, angle);
        const left = sniff(n, here, angle - SMELL_ANGLE);
        const right = sniff(n, here, angle + SMELL_ANGLE);
        if (ahead < left && ahead < right) angle += Math.random() < 0.5 ? TURN : -TURN;
        else if (left > ahead && left > right) angle -= TURN;
        else if (right > ahead && right > left) angle += TURN;
        const stride = onMap(x[n], y[n], here, Math.cos(angle), Math.sin(angle), 1);
        const toX = x[n] + stride * Math.cos(angle);
        const toY = y[n] + stride * Math.sin(angle);
        const from = cellOf(x[n], y[n]);
        const to = cellOf(toX, toY);
        if (isOpen(toX, toY) && (to === from || !taken[to])) {
          taken[from] = 0;
          taken[to] = 1;
          x[n] = toX;
          y[n] = toY;
          trail[to] += ground ? DROP / area[to] : DROP;    // the same drop, over more ground on a slope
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
      if (ground) {
        mould.spreadOverGround();
        return;
      }
      const share = KEEPS / 9;
      for (let row = 1; row < rows - 1; row++) {
        for (let i = row * columns + 1, end = i + columns - 2; i < end; i++) {
          nextTrail[i] = closed[i] ? 0 : share * (trail[i - columns - 1] + trail[i - columns] + trail[i - columns + 1]
            + trail[i - 1] + trail[i] + trail[i + 1] + trail[i + columns - 1] + trail[i + columns] + trail[i + columns + 1]);
        }
      }
      [trail, nextTrail] = [nextTrail, trail];
    },

    /* The same on a relief: the mean of the nine is the trail of the cell plus a ninth of what
       it differs from each of its eight neighbours; here each difference is weighted by spreadTo
       and shared over the area of ground of the cell. With every weight 1, it is the mean again. */
    spreadOverGround() {
      const [east, south, southEast, southWest] = spreadTo;
      for (let row = 1; row < rows - 1; row++) {
        for (let i = row * columns + 1, end = i + columns - 2; i < end; i++) {
          if (closed[i]) {
            nextTrail[i] = 0;
            continue;
          }
          const here = trail[i];
          const flow = east[i] * (trail[i + 1] - here) + east[i - 1] * (trail[i - 1] - here)
            + south[i] * (trail[i + columns] - here) + south[i - columns] * (trail[i - columns] - here)
            + southEast[i] * (trail[i + columns + 1] - here) + southEast[i - columns - 1] * (trail[i - columns - 1] - here)
            + southWest[i] * (trail[i + columns - 1] - here) + southWest[i - columns + 1] * (trail[i - columns + 1] - here);
          nextTrail[i] = KEEPS * (here + flow / (9 * area[i]));
        }
      }
      [trail, nextTrail] = [nextTrail, trail];
    },
  };

  /* On a relief, the smell of a food: the distance to it over the ground, from cell to cell along
     ROUTES (Dijkstra's way), through the land and the sea alike, as on flat ground. Only the cells
     to which this food is nearer than any other are reached: the smell is that of the nearest. */
  function smellOverGround(atX, atY, reach) {
    const start = Math.min(rows - 1, Math.max(0, Math.round(atY - 0.5))) * columns
      + Math.min(columns - 1, Math.max(0, Math.round(atX - 0.5)));
    const distance = new Float64Array(columns * rows).fill(Infinity);
    // a binary heap of cells, the nearest first; a cell may be in it more than once
    let keys = new Float64Array(1024);
    let cells = new Int32Array(1024);
    let size = 0;
    const swap = (a, b) => {
      [keys[a], keys[b], cells[a], cells[b]] = [keys[b], keys[a], cells[b], cells[a]];
    };
    const push = (d, i) => {
      if (size === keys.length) {
        [keys, cells] = [keys, cells].map((old) => {
          const grown = new old.constructor(2 * old.length);
          grown.set(old);
          return grown;
        });
      }
      keys[size] = d;
      cells[size] = i;
      for (let k = size++; k > 0 && keys[(k - 1) >> 1] > keys[k]; k = (k - 1) >> 1) swap(k, (k - 1) >> 1);
    };
    const pop = () => {
      size--;
      swap(0, size);
      for (let k = 0; ;) {
        let least = k;
        if (2 * k + 1 < size && keys[2 * k + 1] < keys[least]) least = 2 * k + 1;
        if (2 * k + 2 < size && keys[2 * k + 2] < keys[least]) least = 2 * k + 2;
        if (least === k) break;
        swap(k, least);
        k = least;
      }
      return size;
    };
    distance[start] = 0;
    push(0, start);
    while (size > 0) {
      const last = pop();
      const [d, i] = [keys[last], cells[last]];
      if (d > distance[i] || d >= nearest[i]) continue;
      nearest[i] = d;
      smell[i] = FOOD_PULL * Math.exp(-d / reach);
      const [column, row] = [i % columns, Math.floor(i / columns)];
      for (const [dx, dy] of ROUTES) {
        const [toColumn, toRow] = [column + dx, row + dy];
        if (toColumn < 0 || toRow < 0 || toColumn >= columns || toRow >= rows) continue;
        const j = toRow * columns + toColumn;
        const dz = ground[j] - ground[i];
        const further = d + Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (further < distance[j] && further < nearest[j]) {
          distance[j] = further;
          push(further, j);
        }
      }
    }
  }
  return mould;
}
