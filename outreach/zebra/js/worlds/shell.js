/* The pattern on a sea shell. A shell grows only at its edge, and what is painted there stays:
   the pattern is the story of one row of cells, each new line the same row a moment later.

   The model is Meinhardt's for Oliva porphyria, with his numbers: the program "A simple Basic
   program to simulate the patterns on Oliva porphyria" (Max Planck Institute for Biology,
   Tübingen), after Meinhardt & Klingler, J. Theor. Biol. 126, 63 (1987). In every cell of the row:
     lit       a, which makes more of itself:   a ← a (1 − RA − 2 DA) + DA (a_left + a_right) + q / (SB + b)
     brake     b, made with it, which stays:    b ← b (1 − 2 DB − RB / c) + DB (b_left + b_right) + q
     where     q = z a² / (1 + SA a²),  z = RA (0.96 + 0.08 × a random number from 0 to 1)
   and one more substance, c, the same all along the row, which counts how much is lit:
               c ← c (1 − RC) + RC × (the sum of a over the row) / (the number of cells)
   When little is lit, c falls, the brake goes sooner, and new waves start.
   A cell is pigment where a > 0.5. Each line of the picture is 12 steps of the model.

   The picture is a grid (see js/worlds/view.js): `first` is a, line by line from the oldest;
   `second` is 1 on the lines grown so far, 2 on the edge, and 0 below it. Around the lines there is
   a frame of MARGIN empty cells: the view repeats the cells of the rim of a grid beyond it, and
   beyond an empty rim there is nothing to see.
   This file knows nothing of the page. */

const DA = 0.015;
const RA = 0.1;
const SA = 0.25;
const DB = 0;
const RB = 0.014;
const SB = 0.1;
const RC = 0.1;
const STEPS_PER_LINE = 12;
const LIT = 1;                 // a in a cell that the reader lights, as in the program's first cells
const SHELL = 1;               // `second` on the lines grown
const EDGE = 2;                // and on the edge
export const MARGIN = 2;       // cells

export function createShell() {
  let columns = 0;
  let rows = 0;
  let lit = null;
  let brake = null;
  let nextLit = null;
  let nextBrake = null;
  let rate = null;             // z: how fast each cell lights itself
  let counts = 0.5;            // c
  let keepsBrake = 0;          // 1 − 2 DB − RB / c, from the last step (1 − RB − 2 DB before the first, as in the program)
  let first = null;
  let second = null;

  const shell = {
    hex: false,
    lines: 0,                  // lines grown since the start
    get columns() { return columns + 2 * MARGIN; },
    get rows() { return rows + 2 * MARGIN; },
    get first() { return first; },
    get second() { return second; },
    /* the line of the picture that is the edge now */
    get edge() { return Math.min(shell.lines, rows - 1); },

    /* the rates z of the cells, which differ a little at random */
    get rates() { return rate; },
    /* how many cells of the edge are pigment */
    get pigmented() { return lit.reduce((count, a) => count + (a > 0.5), 0); },

    /* A new row of `newColumns` cells, nothing lit, in a picture `newRows` lines high.
       rates: the rates of another row of as many cells, to grow the same shell again. */
    start(newColumns, newRows, rates = null) {
      columns = newColumns;
      rows = newRows;
      rate = rates ? rates.slice() : new Float32Array(columns).map(() => RA * (0.96 + 0.08 * Math.random()));
      [lit, nextLit, nextBrake] = [0, 1, 2].map(() => new Float32Array(columns));
      brake = new Float32Array(columns).fill(0.1);
      counts = 0.5;
      keepsBrake = 1 - RB - 2 * DB;
      first = new Float32Array(shell.columns * shell.rows);
      second = new Float32Array(shell.columns * shell.rows);
      shell.lines = 0;
      shell.record();
    },

    /* Lights cell x of the edge. */
    light(x) {
      lit[Math.max(0, Math.min(columns - 1, Math.round(x)))] = LIT;
      shell.record();
    },

    /* The shell grows by one line. Once the picture is full, it slides up by one line: the
       oldest line leaves at the top. */
    grow() {
      for (let n = 0; n < STEPS_PER_LINE; n++) shell.oneStep();
      if (shell.lines >= rows - 1) {
        const width = shell.columns;
        first.copyWithin(MARGIN * width, (MARGIN + 1) * width, (MARGIN + rows) * width);
        second.copyWithin(MARGIN * width, (MARGIN + 1) * width, (MARGIN + rows) * width);
      }
      shell.lines += 1;
      shell.record();
    },

    /* Writes the edge into the picture. */
    record() {
      const line = shell.edge;
      const at = (row) => (MARGIN + row) * shell.columns + MARGIN;   // the first cell of a line
      if (line > 0) second.fill(SHELL, at(line - 1), at(line - 1) + columns);
      first.set(lit, at(line));
      second.fill(EDGE, at(line), at(line) + columns);
    },

    oneStep() {
      // a row with nothing lit stays as it is (the program never meets one: it starts with cells lit);
      // without this, c would fall to 0 and the brake would grow without end
      if (!lit.some((a) => a > 0)) return;
      const keepsLit = 1 - RA - 2 * DA;
      let sum = 0;
      for (let i = 0; i < columns; i++) {
        // at the two ends a cell is its own missing neighbour, as in the program
        const left = i > 0 ? i - 1 : i;
        const right = i < columns - 1 ? i + 1 : i;
        const a = lit[i];
        const q = rate[i] * a * a / (1 + SA * a * a);
        nextLit[i] = a * keepsLit + DA * (lit[left] + lit[right]) + q / (SB + brake[i]);
        nextBrake[i] = brake[i] * keepsBrake + DB * (brake[left] + brake[right]) + q;
        sum += a;
      }
      [lit, nextLit] = [nextLit, lit];
      [brake, nextBrake] = [nextBrake, brake];
      counts = counts * (1 - RC) + (RC * sum) / columns;
      keepsBrake = 1 - 2 * DB - RB / counts;
    },
  };
  return shell;
}
