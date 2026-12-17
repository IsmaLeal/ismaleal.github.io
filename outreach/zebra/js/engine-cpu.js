/* The model on the processor, for the browsers where engine-gpu.js cannot work.
   The same numbers and the same methods; the skin gives it a coarser grid (see `coarse`),
   and the picture is simpler: one colour per cell, smoothed by the browser, with a light that
   does not move, no shadows and flat bodies. */
import {
  SPREAD_U, SPREAD_V, FEED, BESIDE, CORNER, DROP_EATEN, DROP_V, HOLE_EATEN,
} from './recipe.js';

const mix = (a, b, amount) => a + (b - a) * amount;
const ramp = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export function createCpuEngine(canvas) {
  const ctx = canvas.getContext('2d');
  const small = document.createElement('canvas');   // the picture, one pixel per cell
  const smallCtx = small.getContext('2d');
  const lensView = document.createElement('canvas');
  const lensCtx = lensView.getContext('2d');

  /* Every array has one more row and column on each side, so that the cells at the edge
     have neighbours too. */
  let columns = 0;
  let rows = 0;
  let wide = 0;          // columns + 2
  let eaten = null;      // 1 − U
  let v = null;
  let eatenNext = null;
  let vNext = null;
  let newness = null;
  let holes = null;
  let shape = null;

  const indexOf = (x, y) => (y + 1) * wide + x + 1;

  function fillBorder(array, outside) {
    for (let x = 0; x < wide; x++) {
      array[x] = outside ?? array[x + wide];
      array[(rows + 1) * wide + x] = outside ?? array[rows * wide + x];
    }
    for (let y = 0; y < rows + 2; y++) {
      array[y * wide] = outside ?? array[y * wide + 1];
      array[y * wide + columns + 1] = outside ?? array[y * wide + columns];
    }
  }

  function oneStep(kill, scale, openEdges) {
    fillBorder(eaten, openEdges ? 1 : undefined);
    fillBorder(v, openEdges ? 0 : undefined);
    const spreadU = scale * SPREAD_U;
    const spreadV = scale * SPREAD_V;
    for (let y = 1; y <= rows; y++) {
      for (let i = y * wide + 1, end = i + columns; i < end; i++) {
        const e = eaten[i];
        const here = v[i];
        const bite = (1 - e) * here * here;
        const aroundE = BESIDE * (eaten[i - 1] + eaten[i + 1] + eaten[i - wide] + eaten[i + wide])
          + CORNER * (eaten[i - wide - 1] + eaten[i - wide + 1] + eaten[i + wide - 1] + eaten[i + wide + 1]) - e;
        const aroundV = BESIDE * (v[i - 1] + v[i + 1] + v[i - wide] + v[i + wide])
          + CORNER * (v[i - wide - 1] + v[i - wide + 1] + v[i + wide - 1] + v[i + wide + 1]) - here;
        eatenNext[i] = e + spreadU * aroundE + bite - FEED * e;
        vNext[i] = here + spreadV * aroundV + bite - (FEED + kill) * here;
      }
    }
    [eaten, eatenNext] = [eatenNext, eaten];
    [v, vNext] = [vNext, v];
  }

  /* What happens slowly or only in some cells is done once per call, not at every step. */
  function finish(count) {
    const faded = 0.9995 ** count;
    const held = 1 - 0.85 ** count;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const i = indexOf(x, y);
        if (holes[i]) {
          eaten[i] = mix(eaten[i], HOLE_EATEN, held);
          v[i] = mix(v[i], 0, held);
        }
        newness[i] = v[i] > 0.1 ? newness[i] * faded : mix(1, newness[i], 0.98 ** count);
      }
    }
  }

  /* The colour of every cell, a simpler PICTURE of engine-gpu.js: enamel lit from the top left
     on the page or on a body; or, for the lens, the food, and of the substance only its outline. */
  function paint(look, asLens) {
    const image = smallCtx.createImageData(columns, rows);
    const { data } = image;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const i = indexOf(x, y);
        const there = ramp(0.055, 0.125, v[i]);
        const slopeX = 5.5 * (v[i + 1] - v[i - 1]);
        const slopeY = 5.5 * (v[i + wide] - v[i - wide]);
        const length = Math.hypot(slopeX, slopeY, 1);
        const lit = Math.max(0, (0.45 * slopeX + 0.6 * slopeY + 0.66) / length);
        const shine = Math.max(0, (0.3 * slopeX + 0.4 * slopeY + 0.87) / length) ** 26;
        const young = 0.85 * ramp(0.35, 0.95, newness[i]);
        const left = Math.max(0, 1 - eaten[i]) ** 2;
        const cover = asLens ? Math.max(4 * there * (1 - there), 0.16 * there) : there;
        const groundAlpha = asLens ? 1 : mix(0.55 * ramp(0.02, 0.45, eaten[i]), 1, look.bodyAlpha);
        const alpha = mix(groundAlpha, 1, cover);
        for (let c = 0; c < 3; c++) {
          const skin = mix(look.ink[c], look.fresh[c], young) * (0.5 + 0.62 * lit) + look.light[c] * 0.3 * shine;
          const ground = asLens ? mix([0, 0.04, 0.1][c], look.food[c], left)
            : mix(look.water[c], look.body[c], look.bodyAlpha);
          data[4 * (y * columns + x) + c] = 255 * mix(ground * groundAlpha, skin, cover) / Math.max(alpha, 0.001);
        }
        data[4 * (y * columns + x) + 3] = 255 * alpha;
      }
    }
    smallCtx.putImageData(image, 0, 0);
  }

  return {
    kind: 'cpu',
    coarse: 2,        // each cell this many times wider than on the graphics card: fewer cells, fewer steps

    resize(newColumns, newRows, ratio = 1) {
      if (newColumns === columns && newRows === rows && ratio === 1) return;
      const before = { columns, rows, wide, eaten, v, newness };
      columns = newColumns;
      rows = newRows;
      wide = columns + 2;
      const cells = wide * (rows + 2);
      [eaten, v, eatenNext, vNext] = [0, 1, 2, 3].map(() => new Float64Array(cells));
      newness = new Float64Array(cells).fill(1);
      holes = new Uint8Array(cells);
      small.width = columns;
      small.height = rows;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
          const oldX = Math.floor((x + 0.5) * ratio);
          const oldY = Math.floor((y + 0.5) * ratio);
          if (oldX >= before.columns || oldY >= before.rows) continue;
          const from = (oldY + 1) * before.wide + oldX + 1;
          const to = indexOf(x, y);
          eaten[to] = before.eaten[from];
          v[to] = before.v[from];
          newness[to] = before.newness[from];
        }
      }
    },

    setHoles(bytes) {
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) holes[indexOf(x, y)] = bytes[y * columns + x];
      }
    },

    setShape(drawing) {
      shape = drawing;
    },

    stroke({ ax, ay, bx, by, radius, wipe = false, seed = Math.random() * 100 }) {
      const reach = radius * 1.3;
      const top = Math.max(0, Math.floor(Math.min(ay, by) - reach));
      const bottom = Math.min(rows - 1, Math.ceil(Math.max(ay, by) + reach));
      const first = Math.max(0, Math.floor(Math.min(ax, bx) - reach));
      const last = Math.min(columns - 1, Math.ceil(Math.max(ax, bx) + reach));
      const alongX = bx - ax;
      const alongY = by - ay;
      const length2 = Math.max(alongX * alongX + alongY * alongY, 1e-6);
      for (let y = top; y <= bottom; y++) {
        for (let x = first; x <= last; x++) {
          const fromX = x + 0.5 - ax;
          const fromY = y + 0.5 - ay;
          const t = Math.max(0, Math.min(1, (fromX * alongX + fromY * alongY) / length2));
          const offX = fromX - t * alongX;
          const offY = fromY - t * alongY;
          const angle = Math.atan2(offY, offX);
          const edge = wipe ? radius
            : radius * (1 + 0.16 * Math.sin(2 * angle + seed) + 0.12 * Math.sin(3 * angle + 2.7 * seed));
          if (Math.hypot(offX, offY) > edge) continue;
          const i = indexOf(x, y);
          eaten[i] = wipe ? 0 : DROP_EATEN;
          v[i] = wipe ? 0 : DROP_V;
          newness[i] = 1;
        }
      }
    },

    step(count, { kill, scale, openEdges = false }) {
      for (let i = 0; i < count; i++) oneStep(kill, scale, openEdges);
      if (count > 0) finish(count);
    },

    draw(look, lens) {
      const { width, height } = canvas;
      fillBorder(v);
      paint(look, false);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(small, 0, 0, width, height);
      if (look.shapeAmount > 0.5) {
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(shape, 0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';
      }
      if (!lens) return;
      paint(look, true);
      const size = Math.ceil(2 * lens.radius);
      lensView.width = size;
      lensView.height = size;
      const part = size / lens.zoom;
      lensCtx.imageSmoothingQuality = 'high';
      lensCtx.drawImage(small,
        (lens.x - part / 2) * columns / width, (lens.y - part / 2) * rows / height,
        part * columns / width, part * rows / height, 0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, lens.radius, 0, 2 * Math.PI);
      ctx.clip();
      ctx.drawImage(lensView, lens.x - lens.radius, lens.y - lens.radius);
      ctx.restore();
    },

    read() {
      const numbers = new Float32Array(columns * rows * 4);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
          const i = indexOf(x, y);
          numbers.set([eaten[i], v[i], newness[i], 1], 4 * (y * columns + x));
        }
      }
      return numbers;
    },
  };
}
