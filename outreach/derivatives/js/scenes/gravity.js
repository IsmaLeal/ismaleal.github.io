/* Two stars that turn around each other, and the space around them, drawn as a net. How much the
   net is bent, h, obeys the equations of Einstein for a space that is only a little bent: a wave
   equation with the stars as its source, h_tt = c² (h_xx + h_yy) − (the stars), on a grid that
   covers the screen, stepped with the leapfrog method. Each star sinks the net where it is, and as
   the two turn the dents leave as waves: gravitational waves. The stars turn in a circle that is
   given, not computed. The reader's finger is a third star. */
import { TAU } from '../math.js';
import { COLOR, dot } from '../draw.js';
import { TICK } from './time.js';

const CELLS_ALONG = 150;       // cells along the longer side of the screen
const COURANT = 0.02;          // (c · tick / cell)²: the waves are slow enough to be seen leaving
const CALMING = 0.002;         // the fraction of its speed the net loses in a tick
const SHORE = { cells: 16, calming: 0.1 };   // near an edge it loses more: no wave comes back
const STAR = 2.4;              // cells: the size of a star
const PULL = 0.0022;           // how much a star sinks the net in a tick
const FINGER = { pull: 9, size: 1.8 };     // the star under the finger: so many times the pull and the size of the others
const TURN = 4;                // seconds the two stars take to go around
const APART = 0.2;             // how far each star is from the middle, in radii of the frame
const THREAD = 3;              // cells between two threads of the net
const DEPTH = 0.13;            // how far down a dent of depth 1 is drawn, in radii of the frame
const COLORS = [COLOR.curve, COLOR.a1, COLOR.ink];

export function createGravity() {
  let frame = null;
  let columns = 0;
  let rows = 0;
  let now = null;            // how much the net is bent in each cell
  let before = null;         // and one tick ago
  let kept = null;           // the fraction of its speed that each cell keeps in a tick
  let ticks = 0;
  let finger = null;         // the cell of the star under the finger

  const cellAt = (px, py) => [px / frame.width * columns, py / frame.height * rows];

  /* The cells of the stars: the two that turn and, if the finger is down, a third. */
  function stars() {
    const angle = TAU * ticks * TICK / TURN;
    const [column, row] = cellAt(frame.x, frame.y);
    const far = APART * frame.radius / frame.width * columns;
    const two = [[column + far * Math.cos(angle), row + far * Math.sin(angle)], [column - far * Math.cos(angle), row - far * Math.sin(angle)]];
    return finger ? [...two, [...finger, FINGER.pull, FINGER.size]] : two;
  }

  function tick() {
    const next = before;
    for (let j = 1; j < rows - 1; j++) {
      for (let i = j * columns + 1; i < (j + 1) * columns - 1; i++) {
        const beside = now[i - 1] + now[i + 1] + now[i - columns] + now[i + columns];
        const corners = now[i - columns - 1] + now[i - columns + 1] + now[i + columns - 1] + now[i + columns + 1];
        next[i] = now[i] + kept[i] * (now[i] - before[i]) + COURANT * (4 * beside + corners - 20 * now[i]) / 6;
      }
    }
    for (const [column, row, pull = 1, size = 1] of stars()) {
      const reach = Math.ceil(3 * STAR * size);
      for (let j = Math.max(1, Math.floor(row - reach)); j <= Math.min(rows - 2, row + reach); j++) {
        for (let i = Math.max(1, Math.floor(column - reach)); i <= Math.min(columns - 2, column + reach); i++) {
          next[j * columns + i] -= pull * PULL * Math.exp(-((i - column) ** 2 + (j - row) ** 2) / (STAR * size) ** 2);
        }
      }
    }
    before = now;
    now = next;
    ticks++;
  }

  /* How much the net is bent at a place between cells. */
  function bentAt(column, row) {
    const i = Math.max(0, Math.min(columns - 2, Math.floor(column))), j = Math.max(0, Math.min(rows - 2, Math.floor(row)));
    const u = column - i, v = row - j, k = j * columns + i;
    return (1 - u) * (1 - v) * now[k] + u * (1 - v) * now[k + 1] + (1 - u) * v * now[k + columns] + u * v * now[k + columns + 1];
  }

  return {
    name: 'gravity',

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
      ticks = 0;
      finger = null;
    },

    tick,

    /* The net seen a little from above: a thread goes down on the screen where the net is sunk. */
    draw(ctx) {
      const wide = frame.width / columns, high = frame.height / rows, deep = DEPTH * frame.radius;
      ctx.save();
      ctx.strokeStyle = COLOR.ink;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let j = 0; j < rows; j += THREAD) {
        for (let i = 0; i < columns; i++) {
          const px = (i + 0.5) * wide, py = (j + 0.5) * high - deep * now[j * columns + i];
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      }
      for (let i = 0; i < columns; i += THREAD) {
        for (let j = 0; j < rows; j++) {
          const px = (i + 0.5) * wide, py = (j + 0.5) * high - deep * now[j * columns + i];
          if (j === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.restore();
      stars().forEach(([column, row], i) => {
        dot(ctx, column * wide, row * high - deep * bentAt(column - 0.5, row - 0.5), i < 2 ? 6 : 5, COLORS[i]);
      });
    },

    press(px, py) {
      finger = cellAt(px, py);
    },

    drag(px, py) {
      finger = cellAt(px, py);
    },

    release() {
      finger = null;
    },
  };
}
