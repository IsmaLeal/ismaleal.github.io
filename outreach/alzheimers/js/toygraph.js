/* A graph of five regions beside its matrix, small enough to read every number. The numbers are made up.
   For the optional stage "from the brain to a matrix", in three ways (`view`):
     "weights"  the reader touches a fibre and its weight flies to its two cells: the matrix of weights A;
     "laplace"  the same matrix as A, as D (the sum of each row, on the diagonal) or as L = D - A (`phase`),
                with the sum of every row beside it;
     "row"      every region has a level c: beside L, the levels and what L does to them, -L c, which is
                the spreading term of each region (fisherTerms of model.js, with rho = 1 and volume 1).
   L is laplacian() of model.js. */
import { concColour, css, INK, SPREAD } from "./colour.js";
import { lessMotion, numberText, signedText } from "./dom.js";
import { fisherTerms, laplacian } from "./model.js";
import { arrow, FONT, prepare, text } from "./vessel.js";

/* nodes: where each region stands in the drawing of the graph, from 0 to 1; edges: [i, j, weight];
   levels: the sets of levels that the reader goes through. */
export const TOY = {
  nodes: [[0.12, 0.14], [0.88, 0.14], [0.5, 0.5], [0.88, 0.86], [0.12, 0.86]],
  edges: [[0, 1, 2], [0, 2, 1], [1, 2, 3], [2, 3, 1], [3, 4, 2], [2, 4, 1]],
  levels: [[0.8, 0.5, 0.2, 0.1, 0.6], [0.1, 0.9, 0.4, 0.7, 0], [0, 0, 1, 0, 0]],
  even: 0.4,
};
const N = TOY.nodes.length;
const ALONE = { rho: 1, alpha: 0 };      // the spreading term by itself, with nothing to scale it
const ONES = new Array(N).fill(1);
const FLIGHT_MS = 520;             // a weight on its way to its cells
const SHIFT_MS = 650;              // from one matrix to another
const NODE_REACH = 30;             // how near a finger must be, in CSS pixels
const EDGE_REACH = 28;
const WAITING = [254, 172, 158];   // a weight that has not been touched yet

const ease = (s) => s * s * (3 - 2 * s);

/* Where things stand on a canvas of w x h: { nodes: the regions of the graph, cell: the side of a cell of
   the matrix, x, y: the corner of its first cell }. The graph is on the left of the matrix, or above it
   on a canvas that is not wide (a phone held upright). The matrix needs a column for each thing beside it. */
export function layout(w, h, view) {
  const columns = 0.9 + N + { weights: 0, laplace: 1.4, row: 3 }[view] + 0.3;
  const rows = N + 1.1;
  if (h > w * 0.8) {
    const high = Math.min(h * 0.4, 200);
    const wide = Math.min(w - 30, 330);
    const cell = Math.max(16, Math.min(54, (w - 12) / columns, (h - high - 22) / rows));
    const top = Math.max(0, (h - high - 14 - rows * cell) / 2);
    return {
      nodes: TOY.nodes.map(([x, y]) => [(w - wide) / 2 + 16 + x * (wide - 32), top + 16 + y * (high - 32)]),
      cell,
      x: (w - columns * cell) / 2 + 0.9 * cell,
      y: top + high + 14 + 1.1 * cell,
    };
  }
  const side = Math.min(h - 16, w * 0.36, 330);
  const cell = Math.max(16, Math.min(54, (w - side - 30) / columns, (h - 34) / rows));
  const left = Math.max(4, (w - side - 22 - columns * cell) / 2);
  return {
    nodes: TOY.nodes.map(([x, y]) => [left + 14 + x * (side - 28), (h - side) / 2 + 14 + y * (side - 28)]),
    cell,
    x: left + side + 22 + 0.9 * cell,
    y: (h - rows * cell) / 2 + 1.1 * cell,
  };
}

export class ToyGraph {
  /* onChange(what): "edge" (a fibre was touched) or "row" (a region, or a row of the matrix). */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.A = TOY.nodes.map(() => new Array(N).fill(0));
    for (const [i, j, w] of TOY.edges) { this.A[i][j] = w; this.A[j][i] = w; }
    this.L = laplacian(this.A);
    this.view = "weights";
    this.phase = "A";
    this.placed = new Set();       // "weights": the fibres whose weight is in the matrix already
    this.flights = new Map();      // fibre -> when its weight left
    this.shift = null;             // { from, start }: the matrix is on its way from another phase
    this.row = null;               // the region chosen, or null
    this.edge = null;              // the fibre chosen, or null
    this.levels = Float64Array.from(TOY.levels[0]);
    this.where = layout(300, 200, "weights");
    this.bind();
  }

  use(view) {
    this.view = view;
    this.row = null;
    this.edge = null;
    this.shift = null;
    this.flights.clear();
    this.phase = view === "weights" ? "A" : (view === "row" ? "L" : this.phase);
    if (view !== "weights") TOY.edges.forEach((e, k) => this.placed.add(k));
  }

  /* Another matrix: "A", "D" or "L". */
  show(phase) {
    if (phase === this.phase) return;
    this.shift = lessMotion() ? null : { from: this.phase, start: performance.now() };
    this.phase = phase;
    this.animate();
  }

  setLevels(levels) {
    this.levels = Float64Array.from(levels);
    this.draw();
  }

  /* The cell (i, j) of the matrix of a phase. */
  value(i, j, phase = this.phase) {
    if (phase === "A") return this.A[i][j];
    if (i === j) return this.L[i][i];
    return phase === "D" ? 0 : this.L[i][j];
  }

  rowSum(i, phase = this.phase) {
    let sum = 0;
    for (let j = 0; j < N; j += 1) sum += this.value(i, j, phase);
    return sum;
  }

  /* What comes into each region along its fibres: -L c. */
  spread() {
    return fisherTerms(this.L, ONES, this.levels, ALONE).spread;
  }

  /* The neighbours of region i: [j, weight], in the order of the matrix. */
  neighbours(i) {
    return this.A[i].map((w, j) => [j, w]).filter(([, w]) => w > 0);
  }

  /* The fibre k leaves for its two cells. */
  place(k) {
    this.edge = k;
    this.row = null;
    if (!this.placed.has(k) && !lessMotion()) this.flights.set(k, performance.now());
    this.placed.add(k);
    this.animate();
  }

  bind() {
    const c = this.canvas;
    c.addEventListener("pointerdown", (event) => {
      const box = c.getBoundingClientRect();
      this.touch(event.clientX - box.left, event.clientY - box.top);
    });
    c.addEventListener("keydown", (event) => {
      const way = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (way) {
        event.preventDefault();
        this.row = this.row === null ? 0 : (this.row + way + N) % N;
        this.edge = null;
        this.draw();
        this.onChange("row");
      } else if ((event.key === "Enter" || event.key === " ") && this.view === "weights") {
        event.preventDefault();
        const next = TOY.edges.findIndex((e, k) => !this.placed.has(k));
        this.place(next < 0 ? ((this.edge ?? -1) + 1) % TOY.edges.length : next);
        this.onChange("edge");
      }
    });
  }

  /* A finger at (x, y): on a region, on a fibre, or on the matrix. */
  touch(x, y) {
    const { nodes, cell } = this.where;
    const far = nodes.map(([nx, ny]) => Math.hypot(nx - x, ny - y));
    const node = far.indexOf(Math.min(...far));
    const middles = TOY.edges.map(([i, j]) => Math.hypot((nodes[i][0] + nodes[j][0]) / 2 - x, (nodes[i][1] + nodes[j][1]) / 2 - y));
    let edge = middles.indexOf(Math.min(...middles));
    if (middles[edge] > EDGE_REACH) edge = -1;
    const i = Math.floor((y - this.where.y) / cell);
    const j = Math.floor((x - this.where.x) / cell);
    const inRows = i >= 0 && i < N && x > this.where.x - cell;
    if (inRows && j >= 0 && j < N && this.view === "weights" && this.A[i][j] > 0) {
      edge = TOY.edges.findIndex(([a, b]) => (a === i && b === j) || (a === j && b === i));
    } else if (inRows) {
      edge = -1;
    } else if (far[node] > NODE_REACH && edge < 0) {
      return;
    }
    if (edge >= 0 && this.view === "weights" && (inRows || middles[edge] <= far[node])) {
      this.place(edge);
      this.onChange("edge");
      return;
    }
    this.row = inRows ? i : node;
    this.edge = null;
    this.draw();
    this.onChange("row");
  }

  /* Draw now, and again while something is on its way. */
  animate() {
    this.draw();
    if (this.pending) return;
    const tick = () => {
      this.pending = false;
      const now = performance.now();
      for (const [k, start] of this.flights) if (now - start > FLIGHT_MS) this.flights.delete(k);
      if (this.shift && now - this.shift.start > SHIFT_MS) this.shift = null;
      this.draw();
      if (this.flights.size || this.shift) { this.pending = true; requestAnimationFrame(tick); }
    };
    this.pending = true;
    requestAnimationFrame(tick);
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    this.where = layout(w, h, this.view);
    this.size = Math.max(11.5, Math.min(19, this.where.cell * 0.5));
    this.drawGraph(ctx);
    this.drawMatrix(ctx);
  }

  drawGraph(ctx) {
    const { nodes } = this.where;
    const { size } = this;
    const radius = Math.max(11, Math.min(18, size * 1.05));
    const lit = this.row === null ? null : new Set([this.row, ...this.neighbours(this.row).map(([j]) => j)]);
    // drawn flat (a phone held upright) or about as high as wide
    const flat = Math.abs(nodes[0][1] - nodes[2][1]) < 0.6 * Math.abs(nodes[0][0] - nodes[2][0]);
    TOY.edges.forEach(([i, j, weight], k) => {
      const mine = this.edge === k || (this.row !== null && (i === this.row || j === this.row));
      const faint = (this.edge !== null || this.row !== null) && !mine;
      ctx.strokeStyle = css(mine ? SPREAD : INK, faint ? 0.25 : (mine ? 0.95 : 0.6));
      ctx.lineWidth = 1.5 + 2.2 * weight;
      ctx.beginPath();
      ctx.moveTo(...nodes[i]);
      ctx.lineTo(...nodes[j]);
      ctx.stroke();
      // its weight, written along the middle of it: a label, with no plate, so that it is not taken for
      // a region. Outside the graph for the fibres of its border, and between the two fibres of a side
      // for the others (the spokes). One still to be touched is in the colour of the hint.
      const [mx, my] = [(nodes[i][0] + nodes[j][0]) / 2, (nodes[i][1] + nodes[j][1]) / 2];
      const long = Math.hypot(nodes[j][0] - nodes[i][0], nodes[j][1] - nodes[i][1]);
      let [nx, ny] = [(nodes[j][1] - nodes[i][1]) / long, (nodes[i][0] - nodes[j][0]) / long];
      const [ox, oy] = [mx - nodes[2][0], my - nodes[2][1]];
      const away = nx * ox + ny * oy;
      const spoke = Math.abs(away) <= 0.5;      // a fibre of the region in the middle
      if (away < -0.5 || (spoke && ny * oy > 0)) [nx, ny] = [-nx, -ny];
      // in a graph drawn flat, the two spokes of one side come together in the middle: their labels
      // stand nearer the outer ends
      const out = spoke && flat ? 0.3 : 0;
      const [lx, ly] = [mx + ox * out, my + oy * out];
      const off = ctx.lineWidth / 2 + size * 0.68;
      const waiting = this.view === "weights" && !this.placed.has(k);
      let turn = Math.atan2(nodes[j][1] - nodes[i][1], nodes[j][0] - nodes[i][0]);
      if (Math.abs(turn) > Math.PI / 2) turn -= Math.sign(turn) * Math.PI;
      ctx.save();
      ctx.translate(lx + nx * off, ly + ny * off);
      ctx.rotate(turn);
      ctx.font = `italic ${waiting ? "bold " : ""}${size * 0.95}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = css(waiting ? WAITING : (mine ? SPREAD : INK), faint ? 0.4 : (waiting || mine ? 1 : 0.8));
      ctx.fillText(`w = ${weight}`, 0, 0.5);
      ctx.restore();
    });
    const spread = this.view === "row" ? this.spread() : null;
    nodes.forEach(([x, y], i) => {
      const faint = lit && !lit.has(i);
      const level = this.view === "row" ? this.levels[i] : null;
      ctx.globalAlpha = faint ? 0.4 : 1;
      ctx.fillStyle = level === null ? "rgb(18,52,96)" : css(concColour(level));
      ctx.strokeStyle = css(INK, i === this.row ? 1 : 0.7);
      ctx.lineWidth = i === this.row ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      text(ctx, String(i + 1), x, y + 0.5, { size, colour: level === null ? INK : [0, 33, 71] });
      ctx.globalAlpha = 1;
      if (!spread) return;
      // its level, on the outer side of the graph, and beside it what comes in (up) or goes out (down)
      const out = x < this.where.nodes[2][0] ? -1 : 1;
      const [lx, ly] = i === 2
        ? (flat ? [x + radius + size * 1.1, y] : [x, y + radius + size * 0.75])
        : [x, y + (y > this.where.nodes[2][1] ? 1 : -1) * (radius + size * 0.7)];
      text(ctx, numberText(level, 1), lx, ly, { size: size * 0.9, colour: concColour(level) });
      const reach = Math.sign(spread[i]) * Math.min(radius * 2.2, 5 + Math.abs(spread[i]) * radius * 1.1);
      if (i !== 2 && Math.abs(spread[i]) > 0.005) arrow(ctx, x + out * (radius + 9), y + reach / 2, x + out * (radius + 9), y - reach / 2, SPREAD, 3);
    });
  }

  drawMatrix(ctx) {
    const { cell, x, y } = this.where;
    const { size } = this;
    const at = (i, j) => [x + (j + 0.5) * cell, y + (i + 0.5) * cell];
    const now = performance.now();
    const s = this.shift ? ease(Math.min(1, (now - this.shift.start) / SHIFT_MS)) : 1;
    // the band of the chosen row, the name of the matrix, the numbers of rows and columns, the brackets
    if (this.row !== null) {
      ctx.fillStyle = css(INK, 0.1);
      ctx.fillRect(x - 0.9 * cell, y + this.row * cell, (N + 0.9 + { weights: 0, laplace: 1.5, row: 3.1 }[this.view]) * cell, cell);
    }
    ctx.font = `italic ${size * 1.25}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = css(INK);
    ctx.fillText(this.phase, x - 0.5 * cell, y - 0.55 * cell);
    for (let k = 0; k < N; k += 1) {
      text(ctx, String(k + 1), x + (k + 0.5) * cell, y - 0.5 * cell, { size: size * 0.85, alpha: 0.55 });
      text(ctx, String(k + 1), x - 0.45 * cell, y + (k + 0.5) * cell, { size: size * 0.85, alpha: k === this.row ? 1 : 0.55 });
    }
    this.brackets(ctx, x, N * cell);
    for (let i = 0; i < N; i += 1) {
      for (let j = 0; j < N; j += 1) this.drawCell(ctx, i, j, at, s, now);
    }
    if (this.view === "laplace") {
      // the sum of each row
      const sx = x + (N + 0.85) * cell;
      text(ctx, "∑", sx, y - 0.5 * cell, { size, alpha: 0.7 });
      for (let i = 0; i < N; i += 1) {
        const from = this.shift ? this.rowSum(i, this.shift.from) : this.rowSum(i);
        const sum = s < 0.5 ? from : this.rowSum(i);
        text(ctx, `= ${sum}`, sx, y + (i + 0.5) * cell, { size, colour: SPREAD, alpha: Math.abs(2 * s - 1) });
      }
    }
    if (this.view === "row") this.drawLevels(ctx);
  }

  /* One number of the matrix. A weight on its way flies from its fibre; between two phases the numbers of
     a row slide to the diagonal (A to D) or the old ones fade while the new ones come. */
  drawCell(ctx, i, j, at, s, now) {
    const { size } = this;
    const [x, y] = at(i, j);
    const edge = TOY.edges.findIndex(([a, b]) => (a === i && b === j) || (a === j && b === i));
    const chosen = this.edge !== null && edge === this.edge;
    if (chosen) {
      ctx.strokeStyle = css(SPREAD);
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x - this.where.cell / 2 + 2, y - this.where.cell / 2 + 2, this.where.cell - 4, this.where.cell - 4);
    }
    const write = (value, px, py, alpha) => {
      const words = value < 0 ? `−${-value}` : String(value);
      const zero = value === 0;
      text(ctx, words, px, py, { size, colour: chosen ? SPREAD : INK, alpha: alpha * (zero ? 0.3 : 1) });
    };
    if (this.view === "weights") {
      if (edge < 0 || !this.placed.has(edge)) { write(0, x, y, edge < 0 ? 1 : 0.5); return; }
      const start = this.flights.get(edge);
      if (start === undefined) { write(this.A[i][j], x, y, 1); return; }
      const f = ease(Math.min(1, (now - start) / FLIGHT_MS));
      const [a, b] = TOY.edges[edge];
      const { nodes } = this.where;
      const from = [(nodes[a][0] + nodes[b][0]) / 2, (nodes[a][1] + nodes[b][1]) / 2];
      write(this.A[i][j], from[0] + (x - from[0]) * f, from[1] + (y - from[1]) * f, 1);
      return;
    }
    if (!this.shift) { write(this.value(i, j), x, y, 1); return; }
    const before = this.value(i, j, this.shift.from);
    const after = this.value(i, j);
    if (before === after) { write(after, x, y, 1); return; }
    if (this.shift.from === "A" && this.phase === "D" && i !== j) {
      // a weight slides along its row to the diagonal, where the sum is
      const [dx] = at(i, i);
      if (before !== 0) write(before, x + (dx - x) * s, y, 1 - s);
      write(0, x, y, s);
      return;
    }
    write(before, x, y, 1 - s);
    write(after, x, y, s);
  }

  /* Beside L: the level of every region, and what the row gives with them. */
  drawLevels(ctx) {
    const { cell, x, y } = this.where;
    const { size } = this;
    const spread = this.spread();
    const cx = x + (N + 0.75) * cell;
    const rx = x + (N + 2.25) * cell;
    ctx.font = `italic ${size * 1.1}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillStyle = css(INK);
    ctx.fillText("c", cx, y - 0.55 * cell);
    ctx.fillStyle = css(SPREAD);
    ctx.fillText("−L c", rx, y - 0.55 * cell);
    this.brackets(ctx, cx - 0.5 * cell, cell);
    for (let i = 0; i < N; i += 1) {
      const cy = y + (i + 0.5) * cell;
      ctx.fillStyle = css(concColour(this.levels[i]), 0.9);
      ctx.fillRect(cx - cell / 2 + 2, cy - cell / 2 + 2, cell - 4, cell - 4);
      text(ctx, numberText(this.levels[i], 1), cx, cy + 0.5, { size: size * 0.92, colour: [0, 33, 71] });
      text(ctx, signedText(spread[i], 1), rx, cy + 0.5, { size, colour: SPREAD });
    }
  }

  /* The two square brackets of a matrix whose first column begins at x and which is `wide` across. */
  brackets(ctx, x, wide) {
    const { cell, y } = this.where;
    const high = N * cell;
    ctx.strokeStyle = css(INK, 0.7);
    ctx.lineWidth = 1.5;
    for (const [bx, way] of [[x - 1, 1], [x + wide + 1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(bx + way * 5, y);
      ctx.lineTo(bx, y);
      ctx.lineTo(bx, y + high);
      ctx.lineTo(bx + way * 5, y + high);
      ctx.stroke();
    }
  }
}
