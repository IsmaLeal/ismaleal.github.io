/* A graph of five regions beside its matrix, small enough to read every number. The numbers are made up.
   For the optional stage "from the brain to a matrix", in four ways (`view`):
     "weights"  the reader touches a fibre and its weight flies to its two cells: the matrix of weights A;
     "laplace"  the same matrix as A, as D (the sum of each row, on the diagonal) or as L = D - A (`phase`),
                with the sum of every row beside it;
     "line"     the five regions as the row of points of stage 2: each joined to the ones beside it by a
                fibre of weight 1, and as high as its level, which the reader moves by hand. Beside it, the L
                of that row (-1, 2, -1) and what it does to the levels, -L c: the second difference of
                line.js, the second derivative of stage 2, drawn as the same green arrows. Then the row is
                bent (`bent`) into the graph, with two more fibres and other weights, and its L comes back;
     "row"      every region has a level c, shown by its colour: beside L, the column of the levels and what
                L does to them, -L c, the spreading term of each region (fisherTerms of model.js, with rho = 1
                and volume 1), as arrows: up what comes in, down what goes out. No decimals are written.
   L is laplacian() of model.js. */
import { concColour, css, INK, SPREAD } from "./colour.js";
import { lessMotion } from "./dom.js";
import { fisherTerms, laplacian } from "./model.js";
import { atMost, arrow, FONT, prepare, text } from "./vessel.js";

/* nodes: where each region stands in the drawing of the graph, from 0 to 1; edges: [i, j, weight];
   levels: the sets of levels that the reader goes through; row: the levels of the row of points, until
   the reader moves them (a bump in the middle, and a little slope at the ends). */
export const TOY = {
  nodes: [[0.12, 0.14], [0.88, 0.14], [0.5, 0.5], [0.88, 0.86], [0.12, 0.86]],
  edges: [[0, 1, 2], [0, 2, 1], [1, 2, 3], [2, 3, 1], [3, 4, 2], [2, 4, 1]],
  levels: [[0.8, 0.5, 0.2, 0.1, 0.6], [0.1, 0.9, 0.4, 0.7, 0], [0, 0, 1, 0, 0]],
  even: 0.4,
  row: [0.25, 0.35, 0.8, 0.45, 0.55],
};
const N = TOY.nodes.length;
const ALONE = { rho: 1, alpha: 0 };      // the spreading term by itself, with nothing to scale it
const ONES = new Array(N).fill(1);
const FLIGHT_MS = 520;             // a weight on its way to its cells
const SHIFT_MS = 650;              // from one matrix to another
const FOLD_MS = 2200;              // the row of points on its way to the graph, or back
const POINT = 7;                   // the radius of a point of the row, in CSS pixels
// On its way to the graph a point of the row goes round the others: how far its path bows downwards (or
// upwards, if negative), as a part of the height of the drawing. The second one goes over the third, which
// stays where it is, and the last one under the fourth, which waits a little before it goes down.
const BOW = [0, -0.3, 0, -0.15, 0.5];
// "line": the canvas on which the row of points stands above its matrix, though it is not higher than
// wide, in CSS pixels: less than STACK_WIDE wide and at least STACK_HIGH high; or, where it is so narrow
// (less than STACK_NARROW) that the row has no room beside the matrix, at least STACK_LOW high, a little
// under the least that the two need (the 13rem, 208 pixels, that css/alzheimers.css keeps for them)
const STACK_WIDE = 560;
const STACK_HIGH = 250;
const STACK_NARROW = 400;
const STACK_LOW = 200;
const NODE_REACH = 30;             // how near a finger must be, in CSS pixels
const EDGE_REACH = 28;
const KEY_STEP = 0.05;             // what an arrow key moves a level of the row
const WAITING = [254, 172, 158];   // a weight that has not been touched yet

const ease = (s) => s * s * (3 - 2 * s);
const clamp = (s) => Math.max(0, Math.min(1, s));
/* The weight of the fibre between the points i and j of the row: 1 for two points side by side. */
const besides = (i, j) => (Math.abs(i - j) === 1 ? 1 : 0);

/* Where things stand on a canvas of w x h: { nodes: the regions of the graph, box: the rectangle that the
   graph is drawn in, room: how much empty canvas there is to the left of it, cell: the side of a cell of the
   matrix, x, y: the corner of its first cell }. The graph is on the left of the matrix, or above it on a
   canvas that is not wide (a phone held upright). The matrix needs a column for each thing beside it. */
export function layout(w, h, view) {
  const columns = 0.9 + N + { weights: 0, laplace: 1.4, line: 3, row: 3 }[view] + 0.3;
  const rows = N + 1.1;
  // the row of points needs width, for its five points to be told apart: on a canvas that is not wide it
  // stands above its matrix wherever there is height for the two, and not only where the canvas is higher
  // than wide. css/alzheimers.css keeps that height for the canvas, except on a phone held sideways that
  // is neither narrow nor very low, where the row has room beside the matrix (rowPlot)
  if (h > w * 0.8 || (view === "line" && w < STACK_WIDE && h >= (w < STACK_NARROW ? STACK_LOW : STACK_HIGH))) {
    // the row of points needs height for its levels: with it, and with the graph that it is bent into,
    // the drawing above the matrix is a little higher
    const high = view === "line" || view === "row" ? Math.min(h * 0.46, atMost(210)) : Math.min(h * 0.4, atMost(200));
    const wide = Math.min(w - 30, atMost(330));
    const cell = Math.max(16, Math.min(54, (w - 12) / columns, (h - high - 22) / rows));
    const top = Math.max(0, (h - high - 14 - rows * cell) / 2);
    return {
      nodes: TOY.nodes.map(([x, y]) => [(w - wide) / 2 + 16 + x * (wide - 32), top + 16 + y * (high - 32)]),
      box: { x: (w - wide) / 2, y: top, w: wide, h: high },
      room: 0,
      cell,
      x: (w - columns * cell) / 2 + 0.9 * cell,
      y: top + high + 14 + 1.1 * cell,
    };
  }
  const side = Math.min(h - 16, w * 0.36, atMost(330));
  const cell = Math.max(16, Math.min(54, (w - side - 30) / columns, (h - 34) / rows));
  const left = Math.max(4, (w - side - 22 - columns * cell) / 2);
  return {
    nodes: TOY.nodes.map(([x, y]) => [left + 14 + x * (side - 28), (h - side) / 2 + 14 + y * (side - 28)]),
    box: { x: left, y: (h - side) / 2, w: side, h: side },
    room: left - 6,
    cell,
    x: left + side + 22 + 0.9 * cell,
    y: (h - rows * cell) / 2 + 1.1 * cell,
  };
}

export class ToyGraph {
  /* onChange(what): "edge" (a fibre was touched), "row" (a region, or a row of the matrix), "held" (the hand
     moves a point of the row), "drop" (it lets go) or "fold" (the row has been bent, or straightened). */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.A = TOY.nodes.map(() => new Array(N).fill(0));
    for (const [i, j, w] of TOY.edges) { this.A[i][j] = w; this.A[j][i] = w; }
    this.L = laplacian(this.A);
    // the same five regions as a row of points: its weights and its Laplacian
    this.rowA = TOY.nodes.map((a, i) => TOY.nodes.map((b, j) => besides(i, j)));
    this.rowL = laplacian(this.rowA);
    this.bent = false;             // "line": the row has been bent into the graph
    this.fold = 0;                 // how far, from 0 (the row) to 1 (the graph)
    this.folding = null;           // { from, start }: on its way
    this.held = null;              // "line": { i, id }, the point that a finger is moving
    this.touched = false;          // "line": the reader has chosen a point since use()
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
    this.phase = view === "weights" ? "A" : (view === "laplace" ? this.phase : "L");
    if (view !== "weights") TOY.edges.forEach((e, k) => this.placed.add(k));
    this.bent = false;
    this.fold = 0;
    this.folding = null;
    this.held = null;
    this.touched = false;
    if (view === "line") this.levels = Float64Array.from(TOY.row);
  }

  /* "line": is the graph that the matrix speaks of the row of points (not bent yet)? */
  isRow() {
    return this.view === "line" && !this.bent;
  }

  /* "line": bend the row into the graph (true), or straighten it again (false). */
  bend(bent) {
    if (bent === this.bent) return;
    this.bent = bent;
    this.held = null;
    if (lessMotion()) {
      this.fold = bent ? 1 : 0;
      this.draw();
    } else {
      this.folding = { from: this.fold, start: performance.now() };
      this.animate();
    }
    this.onChange("fold");
  }

  /* "line": the three parts of the way from the row to the graph, each from 0 to 1. First the row lies
     flat (the heights go, the colours stay); then it bends, and every point goes to its place in the graph;
     then the two new fibres come, and the weights and the matrix change. */
  stages() {
    const f = this.fold;
    return { flat: ease(clamp(f / 0.28)), move: ease(clamp((f - 0.28) / 0.4)), grow: ease(clamp((f - 0.66) / 0.34)) };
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

  /* The cell (i, j) of the matrix of a phase: of the graph, or of the row of points until it is bent. */
  value(i, j, phase = this.phase) {
    const [A, L] = this.isRow() ? [this.rowA, this.rowL] : [this.A, this.L];
    if (phase === "A") return A[i][j];
    if (i === j) return L[i][i];
    return phase === "D" ? 0 : L[i][j];
  }

  rowSum(i, phase = this.phase) {
    let sum = 0;
    for (let j = 0; j < N; j += 1) sum += this.value(i, j, phase);
    return sum;
  }

  /* What comes into each region along its fibres: -L c, for the Laplacian of the graph or of the row. */
  spread(L = this.isRow() ? this.rowL : this.L) {
    return fisherTerms(L, ONES, this.levels, ALONE).spread;
  }

  /* The neighbours of region i: [j, weight], in the order of the matrix. */
  neighbours(i) {
    return (this.isRow() ? this.rowA : this.A)[i].map((w, j) => [j, w]).filter(([, w]) => w > 0);
  }

  /* The fibre k leaves for its two cells. */
  place(k) {
    this.edge = k;
    this.row = null;
    if (!this.placed.has(k) && !lessMotion()) this.flights.set(k, performance.now());
    this.placed.add(k);
    this.animate();
  }

  /* "line": the level that a height y of the canvas stands for, and the height of a level. */
  levelAt(y) {
    const { top, high } = this.rowPlot();
    return clamp(1 - (y - top) / high);
  }

  heightOf(level) {
    const { top, high } = this.rowPlot();
    return top + (1 - level) * high;
  }

  /* "line": the part of the box of the graph where the row of points is drawn: level 1 at `top`, level 0
     `high` below it, the first point at `left` and each one `step` to the right of the one before. Where
     the box is narrow (a canvas that is low, as on a phone held sideways) the row takes, to its left, the
     room that it needs to be read. */
  rowPlot() {
    const { box, room } = this.where;
    const more = Math.max(0, Math.min(room, 220 - box.w));
    const top = box.y + 14;
    const high = Math.max(40, box.h - 14 - 34);     // under it: the floor, the numbers and the weights
    const left = box.x - more + 30;
    return { top, high, left, step: (box.w + more - 60) / (N - 1) };
  }

  /* "line": the hand takes point i to the height y. */
  lift(i, y) {
    this.levels[i] = this.levelAt(y);
    this.row = i;
    this.edge = null;
    this.touched = true;
    this.draw();
    this.onChange("held");
  }

  bind() {
    const c = this.canvas;
    c.addEventListener("pointerdown", (event) => {
      const box = c.getBoundingClientRect();
      const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      if (this.folding || this.held) return;
      // the row of points: a finger anywhere over it takes the point of that column
      const { left, step, top, high } = this.rowPlot();
      const i = Math.round((x - left) / step);
      if (this.isRow() && i >= 0 && i < N && Math.abs(x - left - i * step) < step / 2 && y > top - 14 && y < top + high + 34) {
        c.setPointerCapture(event.pointerId);
        this.held = { i, id: event.pointerId };
        this.lift(i, y);
        return;
      }
      this.touch(x, y);
    });
    c.addEventListener("pointermove", (event) => {
      if (this.held && event.pointerId === this.held.id) this.lift(this.held.i, event.clientY - c.getBoundingClientRect().top);
    });
    const release = (event) => {
      if (!this.held || event.pointerId !== this.held.id) return;
      this.held = null;
      this.onChange("drop");
    };
    c.addEventListener("pointerup", release);
    c.addEventListener("pointercancel", release);
    c.addEventListener("keydown", (event) => {
      if (this.folding) return;
      if (this.isRow()) {
        // the row of points: left and right choose a point, up and down move its level
        const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        const up = { ArrowUp: KEY_STEP, ArrowDown: -KEY_STEP }[event.key];
        if (!side && !up) return;
        event.preventDefault();
        const i = this.row === null ? 2 : Math.max(0, Math.min(N - 1, this.row + (side || 0)));
        this.lift(i, this.heightOf(clamp(this.levels[i] + (up || 0))));
        this.onChange("drop");
        return;
      }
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
    if (this.isRow() && !inRows) return;
    if (this.view === "line") this.touched = true;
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
      if (this.folding) {
        const { from, start } = this.folding;
        const to = this.bent ? 1 : 0;
        // the whole way takes FOLD_MS: a way begun half bent takes half of it
        const s = from === to ? 1 : Math.min(1, (now - start) / (FOLD_MS * Math.abs(to - from)));
        this.fold = from + (to - from) * s;
        if (s === 1) this.folding = null;
      }
      this.draw();
      if (this.flights.size || this.shift || this.folding) { this.pending = true; requestAnimationFrame(tick); }
    };
    this.pending = true;
    requestAnimationFrame(tick);
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    this.where = layout(w, h, this.view);
    this.size = Math.max(14, Math.min(20, this.where.cell * 0.55));
    if (this.view === "line") this.drawLine(ctx); else this.drawGraph(ctx);
    this.drawMatrix(ctx);
  }

  /* Where the weight of the fibre between i and j is written, in a graph whose regions stand at `nodes`:
     [x, y, turn]. Along the middle of it: a label, with no plate, so that it is not taken for a region.
     Outside the graph for the fibres of its border, and between the two fibres of a side for the others
     (the spokes). `width` is how thick the fibre is drawn. */
  weightPlace(nodes, i, j, width) {
    // drawn flat (a phone held upright) or about as high as wide
    const flat = Math.abs(nodes[0][1] - nodes[2][1]) < 0.6 * Math.abs(nodes[0][0] - nodes[2][0]);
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
    const off = width / 2 + this.size * 0.68;
    let turn = Math.atan2(nodes[j][1] - nodes[i][1], nodes[j][0] - nodes[i][0]);
    if (Math.abs(turn) > Math.PI / 2) turn -= Math.sign(turn) * Math.PI;
    return [lx + nx * off, ly + ny * off, turn];
  }

  /* The weight of a fibre, written at a place of weightPlace(). */
  writeWeight(ctx, [x, y, turn], weight, colour, alpha, bold = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.font = `italic ${bold ? "bold " : ""}${this.size * 0.95}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = css(colour, alpha);
    ctx.fillText(`w = ${weight}`, 0, 0.5);
    ctx.restore();
  }

  /* Beside the region i of the graph, which stands at (x, y), on the outer side: what comes in to it (an
     arrow up) or goes out (down). The region in the middle has no room for one. */
  sideArrow(ctx, x, y, i, value, radius) {
    if (i === 2 || Math.abs(value) <= 0.005) return;
    const out = x < this.where.nodes[2][0] ? -1 : 1;
    const reach = Math.sign(value) * Math.min(radius * 2.2, 5 + Math.abs(value) * radius * 1.1);
    arrow(ctx, x + out * (radius + 9), y + reach / 2, x + out * (radius + 9), y - reach / 2, SPREAD, 3);
  }

  drawGraph(ctx) {
    const { nodes } = this.where;
    const { size } = this;
    const radius = Math.max(11, Math.min(18, size * 1.05));
    const lit = this.row === null ? null : new Set([this.row, ...this.neighbours(this.row).map(([j]) => j)]);
    TOY.edges.forEach(([i, j, weight], k) => {
      const mine = this.edge === k || (this.row !== null && (i === this.row || j === this.row));
      const faint = (this.edge !== null || this.row !== null) && !mine;
      ctx.strokeStyle = css(mine ? SPREAD : INK, faint ? 0.25 : (mine ? 0.95 : 0.6));
      ctx.lineWidth = 1.5 + 2.2 * weight;
      ctx.beginPath();
      ctx.moveTo(...nodes[i]);
      ctx.lineTo(...nodes[j]);
      ctx.stroke();
      // its weight: one still to be touched is in the colour of the hint
      const waiting = this.view === "weights" && !this.placed.has(k);
      this.writeWeight(ctx, this.weightPlace(nodes, i, j, ctx.lineWidth), weight,
        waiting ? WAITING : (mine ? SPREAD : INK), faint ? 0.4 : (waiting || mine ? 1 : 0.8), waiting);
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
      if (spread) this.sideArrow(ctx, x, y, i, spread[i], radius);
    });
  }

  /* The five regions as the row of points of stage 2, on their way to the graph, or in it. In the row a
     point is as high as its level, and its green arrow goes to the middle of its two neighbours: half of
     its second difference, the arrow that profile.js draws in the maths of stage 2 (a point at an end has
     one neighbour: the wall counts as another at its own level). Under the floor, the number of each point
     and, between two of them, the weight of their fibre. On the way the points grow into the regions of the
     graph, with their numbers inside. In the graph the arrows are those of the view "row". */
  drawLine(ctx) {
    const { size } = this;
    const { flat, move, grow } = this.stages();
    const { left, step, top, high } = this.rowPlot();
    const { nodes, box } = this.where;
    const inRow = 1 - clamp(this.fold / 0.12);         // what is only of the row goes as soon as it moves
    const inGraph = clamp((this.fold - 0.8) / 0.2);    // what is only of the graph comes when it is there
    const big = Math.max(11, Math.min(18, size * 1.05));
    const radius = POINT + (big - POINT) * move;
    // flat, the row lies at the height of the region in the middle of the graph, which then stays where it is
    const at = nodes.map(([gx, gy], i) => {
      const rx = left + i * step;
      const ry = this.heightOf(this.levels[i]);
      const fy = ry + (nodes[2][1] - ry) * flat;
      const [bx, by] = [(rx + gx) / 2, (nodes[2][1] + gy) / 2 + BOW[i] * box.h];   // where its path bows to
      const [a, b, c] = [(1 - move) ** 2, 2 * move * (1 - move), move ** 2];
      return [a * rx + b * bx + c * gx, a * fy + b * by + c * gy];
    });
    const lit = this.row === null ? null : new Set([this.row, ...this.neighbours(this.row).map(([j]) => j)]);

    if (inRow > 0) {
      // the floor, and what the height measures: the level c
      const floor = this.heightOf(0) + POINT + 5;
      ctx.strokeStyle = css(INK, 0.3 * inRow);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left - 22, top - 10);
      ctx.lineTo(left - 22, floor);
      ctx.lineTo(left + (N - 1) * step + 22, floor);
      ctx.stroke();
      ctx.font = `italic ${Math.min(size, 15)}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = css(INK, 0.75 * inRow);
      ctx.fillText("c", left - 13, top - 4);
      // under the floor: the number of every point, and between two of them the weight of their fibre
      for (let k = 0; k < N; k += 1) {
        const mine = k === this.row;
        text(ctx, String(k + 1), left + k * step, floor + 14, { size: size * 0.9, alpha: (mine ? 1 : 0.7) * inRow });
        if (k === N - 1 || step < 34) continue;      // no room between two numbers: the caption says the weights
        const lit = this.row === k || this.row === k + 1;
        ctx.font = `italic ${size * 0.8}px ${FONT}`;
        ctx.fillStyle = css(lit ? SPREAD : INK, (lit ? 1 : 0.6) * inRow);
        ctx.fillText("w = 1", left + (k + 0.5) * step, floor + 14.5);
      }
      // the chosen point: the straight line between its two neighbours, whose middle is their mean
      const i = this.row;
      if (i !== null && i > 0 && i < N - 1) {
        ctx.strokeStyle = css(INK, 0.6 * inRow);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(...at[i - 1]);
        ctx.lineTo(...at[i + 1]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    TOY.edges.forEach(([i, j, heavy]) => {
      const light = besides(i, j);
      const there = light ? 1 : grow;                  // a fibre that the row does not have comes with the graph
      if (there < 0.01) return;
      const mine = this.row !== null && (i === this.row || j === this.row);
      const faint = this.row !== null && !mine;
      ctx.strokeStyle = css(mine ? SPREAD : INK, (faint ? 0.25 : (mine ? 0.95 : 0.6)) * there);
      ctx.lineWidth = 1.5 + 2.2 * (light + (heavy - light) * grow);
      ctx.beginPath();
      ctx.moveTo(...at[i]);
      ctx.lineTo(...at[j]);
      ctx.stroke();
      if (inGraph > 0) {
        this.writeWeight(ctx, this.weightPlace(at, i, j, ctx.lineWidth), heavy, mine ? SPREAD : INK, (faint ? 0.4 : (mine ? 1 : 0.8)) * inGraph);
      }
    });

    if (inRow > 0) {
      // from every point to the mean of its neighbours: a ring there, and an arrow from the rim of the point
      const second = this.spread(this.rowL);
      ctx.globalAlpha = inRow;
      at.forEach(([x, y], k) => {
        const reach = -(second[k] / 2) * high;
        if (Math.abs(reach) <= radius + 4) return;
        ctx.strokeStyle = css(SPREAD, 0.85);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(x, y + reach, 3.2, 0, Math.PI * 2);
        ctx.stroke();
        arrow(ctx, x, y + Math.sign(reach) * (radius + 1), x, y + reach, SPREAD, 3);
      });
      ctx.globalAlpha = 1;
    }

    at.forEach(([x, y], i) => {
      const faint = lit && !lit.has(i);
      if (this.fold === 0 && !this.touched && i === 2) {
        // "take me": until the reader has moved a point
        ctx.fillStyle = css(WAITING, 0.3);
        ctx.beginPath();
        ctx.arc(x, y, radius + 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = faint ? 0.4 : 1;
      ctx.fillStyle = css(concColour(this.levels[i]));
      ctx.strokeStyle = css(INK, i === this.row ? 1 : 0.7);
      ctx.lineWidth = i === this.row ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(x, y, radius + (i === this.row ? 1.5 * (1 - move) : 0), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // its number comes inside it as it grows into a region of the graph
      if (move > 0) text(ctx, String(i + 1), x, y + 0.5, { size: size * (radius / big), colour: [0, 33, 71], alpha: move * (faint ? 0.4 : 1) });
      ctx.globalAlpha = 1;
    });

    if (inGraph > 0) {
      const spread = this.spread(this.L);
      ctx.globalAlpha = inGraph;
      at.forEach(([x, y], i) => this.sideArrow(ctx, x, y, i, spread[i], radius));
      ctx.globalAlpha = 1;
    }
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
      ctx.fillRect(x - 0.9 * cell, y + this.row * cell, (N + 0.9 + { weights: 0, laplace: 1.5, line: 3.1, row: 3.1 }[this.view]) * cell, cell);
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
    if (this.view === "row" || this.view === "line") this.drawLevels(ctx);
  }

  /* One number of the matrix. A weight on its way flies from its fibre; between two phases the numbers of
     a row slide to the diagonal (A to D) or the old ones fade while the new ones come; and while the row of
     points is bent, the numbers of its L fade into those of the L of the graph. */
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
    if (this.view === "line") {
      const { grow } = this.stages();
      const [before, after] = [this.rowL[i][j], this.L[i][j]];
      if (before === after) { write(after, x, y, 1); return; }
      if (grow < 1) write(before, x, y, 1 - grow);
      if (grow > 0) write(after, x, y, grow);
      return;
    }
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

  /* Beside L: the level of every region as its colour, and what the row gives with them as an arrow. For
     the row of points the arrow is longer for the same number, so that it reads beside the arrow of its
     point; while the row is bent, one fades into the other. */
  drawLevels(ctx) {
    const { cell, x, y } = this.where;
    const { size } = this;
    const grow = this.view === "line" ? this.stages().grow : 1;
    const spread = this.spread(this.L);
    const second = this.spread(this.rowL);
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
      if (grow > 0 && Math.abs(spread[i]) > 0.005) {
        const reach = Math.sign(spread[i]) * Math.min(cell * 0.85, 4 + Math.abs(spread[i]) * cell * 0.35);
        ctx.globalAlpha = grow;
        arrow(ctx, rx, cy + reach / 2, rx, cy - reach / 2, SPREAD, 3);
      }
      if (grow < 1 && Math.abs(second[i]) > 0.005) {
        const reach = Math.sign(second[i]) * Math.min(cell * 0.85, 4 + Math.abs(second[i]) * cell * 0.7);
        ctx.globalAlpha = 1 - grow;
        arrow(ctx, rx, cy + reach / 2, rx, cy - reach / 2, SPREAD, 3);
      }
      ctx.globalAlpha = 1;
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
