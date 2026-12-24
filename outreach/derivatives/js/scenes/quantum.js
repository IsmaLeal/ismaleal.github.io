/* A quantum particle and a wall with two slits. The wave ψ of the particle obeys the Schrödinger
   equation, i ψ_t = −½ (ψ_xx + ψ_yy) + V ψ, on a grid that covers the screen; its real and its
   imaginary part are stepped in turn, half a step apart (the method of Visscher). The wall is a
   place where V is high. A particle sets off towards the wall now and then; the reader's finger
   sets one off from where it touches. Behind the two slits the wave meets itself, in stripes. */
import { clamp } from '../math.js';
import { TICK } from './time.js';

const CELLS_ALONG = 210;       // cells along the longer side of the screen
const STEP = 0.2;              // of time, in the units of the grid; the method is stable below about 0.28
const STEPS_PER_TICK = 2;
const WAVE = 0.8;              // how fast the phase of a particle turns from one cell to the next: its speed
const WIDE = 9;                // cells: the size of a particle that sets off
const WALL = { high: 3, thick: 3, slit: 5, apart: 18 };      // cells
const SHORE = { cells: 16, lost: 0.06 };     // near an edge the wave fades: none comes back
const EVERY = 3.4;             // seconds between two particles
const EVERY_TICKS = Math.round(EVERY / TICK);
const MOST = 3;                // how much wave the screen may hold, in particles: above it, none sets off
const BRIGHT = 900;            // how bright the wave is drawn; the faint parts more than in proportion
const CREST = [244, 239, 230];
const TROUGH = [205, 200, 122];

export function createQuantum() {
  let frame = null;
  let columns = 0;
  let rows = 0;
  let real = null;           // the real part of the wave in each cell
  let imaginary = null;      // and the imaginary part, half a step later
  let wall = null;           // V in each cell
  let kept = null;           // the fraction of the wave each cell keeps in a step
  let sheet = null;          // a canvas of one pixel per cell
  let image = null;
  let ticks = 0;
  let wallColumn = 0;

  const cellAt = (px, py) => [px / frame.width * columns, py / frame.height * rows];

  /* Adds a particle around a cell, moving towards the wall. */
  function setOff(column, row) {
    const way = column < wallColumn ? 1 : -1;
    const reach = Math.ceil(3 * WIDE);
    for (let j = Math.max(1, Math.floor(row - reach)); j <= Math.min(rows - 2, row + reach); j++) {
      for (let i = Math.max(1, Math.floor(column - reach)); i <= Math.min(columns - 2, column + reach); i++) {
        if (wall[j * columns + i] > 0) continue;
        const size = Math.exp(-((i - column) ** 2 + (j - row) ** 2) / (2 * WIDE ** 2)) / (WIDE * Math.sqrt(Math.PI));
        real[j * columns + i] += size * Math.cos(way * WAVE * (i - column));
        // the imaginary part is half a step later: its phase has turned by half a step of the energy
        imaginary[j * columns + i] += size * Math.sin(way * WAVE * (i - column) - WAVE * WAVE * STEP / 4);
      }
    }
  }

  /* to += sign · STEP · H from, with H = −½ (the sum of the second derivatives) + V. */
  function push(to, from, sign) {
    for (let j = 1; j < rows - 1; j++) {
      for (let i = j * columns + 1; i < (j + 1) * columns - 1; i++) {
        const around = from[i - 1] + from[i + 1] + from[i - columns] + from[i + columns] - 4 * from[i];
        to[i] = kept[i] * (to[i] + sign * STEP * (-0.5 * around + wall[i] * from[i]));
      }
    }
  }

  function amount() {
    let sum = 0;
    for (let i = 0; i < real.length; i++) sum += real[i] * real[i] + imaginary[i] * imaginary[i];
    return sum;
  }

  function tick() {
    if (ticks % EVERY_TICKS === 0 && amount() < MOST) {
      setOff(...cellAt(frame.x - 0.62 * frame.radius, frame.y + (Math.random() - 0.5) * 0.25 * frame.radius));
    }
    ticks++;
    for (let step = 0; step < STEPS_PER_TICK; step++) {
      push(real, imaginary, 1);
      push(imaginary, real, -1);
    }
  }

  return {
    name: 'quantum',

    start(newFrame) {
      frame = newFrame;
      const cell = Math.max(frame.width, frame.height) / CELLS_ALONG;
      columns = Math.max(3, Math.round(frame.width / cell));
      rows = Math.max(3, Math.round(frame.height / cell));
      real = new Float32Array(columns * rows);
      imaginary = new Float32Array(columns * rows);
      wall = new Float32Array(columns * rows);
      kept = new Float32Array(columns * rows);
      // the wall stands across the middle of the free part of the screen, with its two slits
      [wallColumn] = cellAt(frame.x + 0.05 * frame.radius, 0);
      const [, middle] = cellAt(0, frame.y);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < columns; i++) {
          const inShore = Math.max(0, 1 - Math.min(i, j, columns - 1 - i, rows - 1 - j) / SHORE.cells);
          kept[j * columns + i] = 1 - SHORE.lost * inShore ** 2;
          const inSlit = Math.abs(Math.abs(j - middle) - WALL.apart / 2) < WALL.slit / 2;
          if (Math.abs(i - wallColumn) < WALL.thick / 2 && !inSlit) wall[j * columns + i] = WALL.high;
        }
      }
      sheet = document.createElement('canvas');
      sheet.width = columns;
      sheet.height = rows;
      image = sheet.getContext('2d').createImageData(columns, rows);
      ticks = 0;
    },

    tick,

    /* Where the particle may be found, brighter where it is likelier; the crests of its wave in
       one colour and the troughs in another. The wall is a faint line. */
    draw(ctx) {
      const pixels = image.data;
      for (let i = 0; i < real.length; i++) {
        const tone = real[i] > 0 ? CREST : TROUGH;
        pixels[4 * i] = tone[0];
        pixels[4 * i + 1] = tone[1];
        pixels[4 * i + 2] = tone[2];
        const likely = real[i] * real[i] + imaginary[i] * imaginary[i];
        const crest = Math.abs(real[i]) / Math.sqrt(likely + 1e-12);
        pixels[4 * i + 3] = 255 * clamp((BRIGHT * likely) ** 0.38 * (0.3 + 0.7 * crest), 0, 0.95);
        if (wall[i] > 0) pixels.set([244, 239, 230, 110], 4 * i);
      }
      sheet.getContext('2d').putImageData(image, 0, 0);
      ctx.drawImage(sheet, 1, 1, columns - 2, rows - 2, 0, 0, frame.width, frame.height);
    },

    press(px, py) {
      if (amount() < 2 * MOST) setOff(...cellAt(px, py));
    },

    drag() {},

    release() {},
  };
}
