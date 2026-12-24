/* Heat: the temperature u of a plate that covers the screen obeys the heat equation with a little
   cooling, u_t = D (u_xx + u_yy) − k u, stepped with the explicit method. A hot point wanders
   over the plate and what it leaves behind spreads and fades; the reader's finger is another
   hot point. */
import { clamp, mix } from '../math.js';
import { TICK } from './time.js';

const CELLS_ALONG = 170;       // cells along the longer side of the screen
const SPREAD = 0.11;           // D · tick / cell²; the method is stable up to 0.25
const COOLING = 0.003;         // the fraction of its heat a cell loses in a tick
const POINT = { heat: 0.2, radius: 1.3 };      // what a hot point gives in a tick; radius in cells
const TOUCH = { heat: 1.2, radius: 3 };        // what the finger gives as it lands
const WARM_UP = 3;             // seconds run before the scene shows
/* The colour of each temperature, from cold, which lets the page through, to white-hot:
   [temperature, red, green, blue, opacity]. */
const GLOW = [
  [0, 254, 172, 158, 0],
  [0.12, 254, 172, 158, 0.2],
  [0.45, 254, 172, 158, 0.9],
  [0.75, 205, 200, 122, 1],
  [1, 244, 239, 230, 1],
];

function glowColors() {
  const colors = new Uint8ClampedArray(4 * 256);
  for (let i = 0; i < 256; i++) {
    const heat = i / 255;
    const above = GLOW.findIndex((stop) => stop[0] >= heat);
    const [to, from] = [GLOW[Math.max(1, above)], GLOW[Math.max(1, above) - 1]];
    const along = (heat - from[0]) / (to[0] - from[0]);
    for (let channel = 0; channel < 3; channel++) colors[4 * i + channel] = mix(from[channel + 1], to[channel + 1], along);
    colors[4 * i + 3] = 255 * mix(from[4], to[4], along);
  }
  return colors;
}

export function createHeat() {
  const colors = glowColors();
  let frame = null;
  let columns = 0;
  let rows = 0;
  let now = null;            // the temperature of each cell
  let next = null;
  let sheet = null;          // a canvas of one pixel per cell
  let image = null;
  let seconds = 0;
  let finger = null;         // the cell under the finger, while it is down

  function warm(column, row, { heat, radius }) {
    const reach = Math.ceil(3 * radius);
    for (let j = Math.max(0, Math.floor(row - reach)); j <= Math.min(rows - 1, row + reach); j++) {
      for (let i = Math.max(0, Math.floor(column - reach)); i <= Math.min(columns - 1, column + reach); i++) {
        now[j * columns + i] += heat * Math.exp(-((i - column) ** 2 + (j - row) ** 2) / radius ** 2);
      }
    }
  }

  const cellAt = (px, py) => [px / frame.width * columns, py / frame.height * rows];

  /* Where the wandering point is: a slow curve inside the part of the screen that the words leave free. */
  function wanderer() {
    return cellAt(
      frame.x + 0.8 * frame.radius * Math.sin(0.83 * seconds + 0.4),
      frame.y + 0.75 * frame.radius * Math.sin(1.31 * seconds),
    );
  }

  function tick() {
    seconds += TICK;
    warm(...wanderer(), POINT);
    if (finger) warm(...finger, POINT);
    for (let j = 0; j < rows; j++) {
      // beyond an edge the plate is as hot as at the edge: no heat leaves through it
      const up = j > 0 ? -columns : 0;
      const down = j < rows - 1 ? columns : 0;
      for (let i = j * columns; i < (j + 1) * columns; i++) {
        const left = i > j * columns ? -1 : 0;
        const right = i < (j + 1) * columns - 1 ? 1 : 0;
        const around = now[i + left] + now[i + right] + now[i + up] + now[i + down] - 4 * now[i];
        next[i] = (1 - COOLING) * now[i] + SPREAD * around;
      }
    }
    [now, next] = [next, now];
  }

  return {
    name: 'heat',

    start(newFrame) {
      frame = newFrame;
      const cell = Math.max(frame.width, frame.height) / CELLS_ALONG;
      columns = Math.max(3, Math.round(frame.width / cell));
      rows = Math.max(3, Math.round(frame.height / cell));
      now = new Float32Array(columns * rows);
      next = new Float32Array(columns * rows);
      sheet = document.createElement('canvas');
      sheet.width = columns;
      sheet.height = rows;
      image = sheet.getContext('2d').createImageData(columns, rows);
      finger = null;
      for (let i = 0; i < WARM_UP / TICK; i++) tick();
    },

    tick,

    draw(ctx) {
      const pixels = image.data;
      for (let i = 0; i < columns * rows; i++) {
        const color = 4 * Math.round(255 * clamp(now[i], 0, 1));
        pixels[4 * i] = colors[color];
        pixels[4 * i + 1] = colors[color + 1];
        pixels[4 * i + 2] = colors[color + 2];
        pixels[4 * i + 3] = colors[color + 3];
      }
      sheet.getContext('2d').putImageData(image, 0, 0);
      ctx.drawImage(sheet, 0, 0, frame.width, frame.height);
    },

    press(px, py) {
      finger = cellAt(px, py);
      warm(...finger, TOUCH);
    },

    drag(px, py) {
      finger = cellAt(px, py);
    },

    release() {
      finger = null;
    },
  };
}
