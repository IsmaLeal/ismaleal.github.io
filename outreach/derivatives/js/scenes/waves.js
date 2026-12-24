/* Ripples on water: the height u of the surface obeys the wave equation, u_tt = c² (u_xx + u_yy),
   on a grid that covers the screen, stepped with the leapfrog method. A drop falls now and then;
   the reader's finger makes one where it touches, and a wake where it moves. */
import { clamp } from '../math.js';
import { TICK } from './time.js';

const CELLS_ALONG = 300;       // cells along the longer side of the screen
const COURANT = 0.06;          // (c · tick / cell)²; the method is stable below 0.5
const CALMING = 0.003;         // the fraction of its speed the surface loses in a tick
const SHORE = { cells: 18, calming: 0.12 };  // near an edge it loses more, up to this: no ripple comes back
const DROP = { depth: 1, radius: 2.6 };      // radius in cells
const WAKE = { depth: 0.3, radius: 2.2 };
const WAKE_EVERY = 2;          // cells the finger moves between two dips of its wake
const RAIN_EVERY = 2.8;        // seconds
const RAIN_TICKS = Math.round(RAIN_EVERY / TICK);
const SHINE = 7;               // how much light a slope of the surface catches
const LIGHT = [244, 239, 230];
const DARK = [0, 14, 34];

export function createWaves() {
  let frame = null;
  let columns = 0;
  let rows = 0;
  let now = null;            // the height of each cell
  let before = null;         // and one tick ago
  let kept = null;           // the fraction of its speed that each cell keeps in a tick
  let sheet = null;          // a canvas of one pixel per cell
  let image = null;
  let ticks = 0;
  let wakeAt = null;         // the cell of the last dip of the wake

  function dip(column, row, { depth, radius }) {
    const reach = Math.ceil(3 * radius);
    for (let j = Math.max(1, Math.floor(row - reach)); j <= Math.min(rows - 2, row + reach); j++) {
      for (let i = Math.max(1, Math.floor(column - reach)); i <= Math.min(columns - 2, column + reach); i++) {
        const fall = depth * Math.exp(-((i - column) ** 2 + (j - row) ** 2) / radius ** 2);
        now[j * columns + i] -= fall;
        before[j * columns + i] -= fall;
      }
    }
  }

  function cellAt(px, py) {
    return [px / frame.width * columns, py / frame.height * rows];
  }
  function tick() {
    if (ticks % RAIN_TICKS === 0) dip(...rainSpot(), DROP);
    ticks++;
    const next = before;
    for (let j = 1; j < rows - 1; j++) {
      for (let i = j * columns + 1; i < (j + 1) * columns - 1; i++) {
        // the sum of the second derivatives, from the eight cells around: the same in every direction
        const beside = now[i - 1] + now[i + 1] + now[i - columns] + now[i + columns];
        const corners = now[i - columns - 1] + now[i - columns + 1] + now[i + columns - 1] + now[i + columns + 1];
        const around = (4 * beside + corners - 20 * now[i]) / 6;
        next[i] = now[i] + kept[i] * (now[i] - before[i]) + COURANT * around;
      }
    }
    // the edges are walls: the water there is as high as beside them
    for (let i = 1; i < columns - 1; i++) {
      next[i] = next[i + columns];
      next[(rows - 1) * columns + i] = next[(rows - 2) * columns + i];
    }
    for (let j = 0; j < rows; j++) {
      next[j * columns] = next[j * columns + 1];
      next[(j + 1) * columns - 1] = next[(j + 1) * columns - 2];
    }
    before = now;
    now = next;
  }

  /* A place for a drop, somewhere in the part of the screen that the words leave free. */
  function rainSpot() {
    const angle = 2 * Math.PI * Math.random();
    const distance = 0.8 * Math.sqrt(Math.random()) * frame.radius;
    return cellAt(frame.x + distance * Math.cos(angle), frame.y + distance * Math.sin(angle));
  }

  return {
    name: 'waves',

    start(newFrame) {
      frame = newFrame;
      const cell = Math.max(frame.width, frame.height) / CELLS_ALONG;
      columns = Math.max(3, Math.round(frame.width / cell));
      rows = Math.max(3, Math.round(frame.height / cell));
      now = new Float32Array(columns * rows);
      before = new Float32Array(columns * rows);
      kept = new Float32Array(columns * rows);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < columns; i++) {
          const inShore = Math.max(0, 1 - Math.min(i, j, columns - 1 - i, rows - 1 - j) / SHORE.cells);
          kept[j * columns + i] = 1 - CALMING - SHORE.calming * inShore ** 2;
        }
      }
      sheet = document.createElement('canvas');
      sheet.width = columns;
      sheet.height = rows;
      image = sheet.getContext('2d').createImageData(columns, rows);
      ticks = 0;
      wakeAt = null;
    },

    tick,

    /* The surface lit from the top left: a slope that faces the light is pale, one that faces
       away is dark, and flat water lets the page through. */
    draw(ctx) {
      const pixels = image.data;
      for (let j = 1; j < rows - 1; j++) {
        for (let i = j * columns + 1; i < (j + 1) * columns - 1; i++) {
          const slope = clamp(SHINE * (now[i + 1] - now[i - 1] + now[i + columns] - now[i - columns]), -1, 1);
          const tone = slope > 0 ? LIGHT : DARK;
          pixels[4 * i] = tone[0];
          pixels[4 * i + 1] = tone[1];
          pixels[4 * i + 2] = tone[2];
          pixels[4 * i + 3] = 255 * (slope > 0 ? 0.7 * slope : -0.8 * slope);
        }
      }
      sheet.getContext('2d').putImageData(image, 0, 0);
      // the cells of the edge are not painted: they stay outside the screen
      ctx.drawImage(sheet, 1, 1, columns - 2, rows - 2, 0, 0, frame.width, frame.height);
    },

    press(px, py) {
      wakeAt = cellAt(px, py);
      dip(...wakeAt, DROP);
    },

    drag(px, py) {
      const cell = cellAt(px, py);
      if (Math.hypot(cell[0] - wakeAt[0], cell[1] - wakeAt[1]) < WAKE_EVERY) return;
      wakeAt = cell;
      dip(...cell, WAKE);
    },

    release() {},
  };
}
