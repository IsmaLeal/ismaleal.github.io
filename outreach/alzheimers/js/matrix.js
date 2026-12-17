/* The 83 x 83 matrix of the brain as a picture: one cell for each pair of regions. For the optional stage
   "from the brain to a matrix", in three ways (`view`):
     "weights"  the matrix of weights A; when it comes, every fibre flies from a ring of regions to its two
                cells (arrive());
     "row"      the Laplacian L = D - A; under it, the chosen row drawn large and the levels of the 83
                regions: the two things that, multiplied cell by cell and added, give what comes into that
                region along its fibres;
     "product"  the whole model as a picture: the column of the changes = L times the column of the levels,
                plus the column of the growth.
   A finger on the picture chooses a cell: its row is a region, its column another one. The brighter a
   cell, the stronger the fibre; the scale is logarithmic, because the weights go from 1 to 0.0000002. */
import { CHANGE, concColour, css, GROWTH, INK, mix, ROOM, SPREAD } from "./colour.js";
import { lessMotion } from "./dom.js";
import { ringPlace } from "./ring.js";
import { FONT, prepare, text } from "./vessel.js";

const DECADES = 6.8;               // from the strongest fibre (1) down to the weakest, in powers of ten
const PAGE = [0, 33, 71];
const FLIGHT_MS = 1700;
const STRIP = 13;                  // how thick a row or a column drawn apart is, in CSS pixels
const GAPS = [62, 8, 34];          // "product": the room between the four things, for the signs
const BESIDE = 3 * STRIP + GAPS[0] + GAPS[1] + GAPS[2];   // what the three columns and the signs take
const PIECE_COLOURS = { change: CHANGE, spread: SPREAD, level: INK, growth: GROWTH, matrix: ROOM };

const ease = (s) => s * s * (3 - 2 * s);
const brightness = (w) => (w > 0 ? Math.max(0, Math.min(1, 1 + Math.log10(w) / DECADES)) : 0);

/* An n x n picture of the matrix M, one pixel a cell. colour(i, j, value) gives [r, g, b] or null. */
function picture(M, colour) {
  const n = M.length;
  const canvas = document.createElement("canvas");
  canvas.width = n;
  canvas.height = n;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(n, n);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const rgb = colour(i, j, M[i][j]);
      if (!rgb) continue;
      image.data.set([rgb[0], rgb[1], rgb[2], 255], 4 * (i * n + j));
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export class MatrixView {
  /* A: the weights; L: the Laplacian (model.js); links: [i, j, weight] of every fibre;
     onChange(): the reader has chosen a cell (this.row, this.column). */
  constructor(canvas, A, L, links, onChange) {
    this.canvas = canvas;
    this.A = A;
    this.L = L;
    this.links = links;
    this.onChange = onChange;
    this.n = A.length;
    this.view = "weights";
    this.row = null;
    this.column = null;
    this.flight = 1;           // 0: the fibres are in the ring; 1: in their cells
    this.piece = null;         // "product": the piece of the equation that is lit
    this.levels = null;        // the level of every region
    this.columns = null;       // "product": { change, growth }, each from 0 to 1
    this.box = { x: 0, y: 0, side: 1 };
    this.images = {
      weights: picture(A, (i, j, w) => (w > 0 ? mix(PAGE, INK, 0.12 + 0.88 * brightness(w)) : null)),
      // L: its diagonal is positive (yellow) and the rest negative or zero (blue)
      laplace: picture(L, (i, j, v) => {
        if (v === 0) return null;
        return mix(PAGE, i === j ? CHANGE : ROOM, 0.12 + 0.88 * brightness(Math.abs(v)));
      }),
    };
    this.bind();
  }

  use(view) {
    this.view = view;
    this.piece = null;
    this.flight = 1;
  }

  bind() {
    const c = this.canvas;
    let held = null;
    const choose = (event) => {
      const box = c.getBoundingClientRect();
      const { x, y, side } = this.box;
      const cell = side / this.n;
      const i = Math.floor((event.clientY - box.top - y) / cell);
      const j = Math.floor((event.clientX - box.left - x) / cell);
      // a little beyond the edge still counts: a finger is wide
      if (i < -4 || j < -4 || i > this.n + 3 || j > this.n + 3) return;
      this.pick(Math.max(0, Math.min(this.n - 1, i)), Math.max(0, Math.min(this.n - 1, j)));
    };
    c.addEventListener("pointerdown", (event) => {
      if (held !== null) return;
      held = event.pointerId;
      c.setPointerCapture(held);
      choose(event);
    });
    c.addEventListener("pointermove", (event) => { if (event.pointerId === held) choose(event); });
    const release = (event) => { if (event.pointerId === held) held = null; };
    c.addEventListener("pointerup", release);
    c.addEventListener("pointercancel", release);
    c.addEventListener("keydown", (event) => {
      const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
      if (!move) return;
      event.preventDefault();
      const wrap = (v) => (v + this.n) % this.n;
      this.pick(wrap((this.row ?? 0) + move[0]), wrap((this.column ?? this.row ?? 0) + move[1]));
    });
  }

  pick(row, column) {
    if (row === this.row && column === this.column) return;
    this.row = row;
    this.column = column;
    this.draw();
    this.onChange();
  }

  /* The fibres fly from the ring to their cells. */
  arrive() {
    if (lessMotion()) { this.flight = 1; this.draw(); return; }
    const start = performance.now();
    this.flight = 0;
    const tick = (now) => {
      if (this.flight === 1) return;
      this.flight = Math.min(1, (now - start) / FLIGHT_MS);
      this.draw();
      if (this.flight < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const { n, view } = this;
    this.size = Math.max(12, Math.min(15, w / 24));
    // the square of the matrix, and the room that each view needs beside it
    // "row": the two strips go under the picture, or beside it on a canvas that is wide and low
    this.beside = view === "row" && w > h * 1.5;
    let side = Math.min(w - 8, h - 8);
    if (view === "row" && !this.beside) side = Math.min(w - 8, h - 3 * STRIP - 44);
    if (this.beside) side = Math.min(h - 8, w * 0.62);
    if (view === "product") side = Math.min(w - BESIDE - 28, h - 34);
    side = Math.max(n, Math.floor(side));
    let x = Math.round(view === "product" ? (w - side - BESIDE) / 2 + STRIP + GAPS[0] : (w - side) / 2);
    let y = Math.round(view === "product" ? 26 + (h - 34 - side) / 2 : (h - side) / 2);
    if (view === "row") [x, y] = this.beside ? [4, y] : [x, 4];
    this.width = w;
    this.box = { x, y, side };
    const cell = side / n;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "rgba(0,22,50,0.55)";
    ctx.fillRect(x, y, side, side);
    if (this.flight < 1) { this.drawFlight(ctx, w, h); return; }
    ctx.drawImage(this.images[view === "weights" ? "weights" : "laplace"], x, y, side, side);
    ctx.strokeStyle = css(INK, 0.3);
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 0.5, y - 0.5, side + 1, side + 1);
    if (view === "product") { this.drawProduct(ctx); return; }
    if (this.row === null) return;
    // the row, the column and the cell where they cross
    const [cy, cx] = [y + (this.row + 0.5) * cell, x + (this.column + 0.5) * cell];
    ctx.fillStyle = css(INK, 0.16);
    ctx.fillRect(x, cy - Math.max(cell, 3) / 2, side, Math.max(cell, 3));
    ctx.strokeStyle = css(INK, 0.9);
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 3, cy - Math.max(cell, 4) / 2 - 1.5, side + 6, Math.max(cell, 4) + 3);
    if (view === "weights") {
      ctx.fillStyle = css(INK, 0.1);
      ctx.fillRect(cx - Math.max(cell, 3) / 2, y, Math.max(cell, 3), side);
      ctx.strokeStyle = css([250, 230, 128]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(7, cell * 1.6), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      this.drawRow(ctx);
    }
  }

  /* Between the ring and the picture: every fibre is a dot on its way from the middle of its line in the
     ring to each of its two cells, and the regions go to the left edge, one for each row. */
  drawFlight(ctx, w, h) {
    const { n, links } = this;
    const { x, y, side } = this.box;
    const cell = side / n;
    const s = ease(this.flight);
    const radius = Math.min(w, h) * 0.44;
    const ring = this.A.map((row, i) => ringPlace(i, n, w / 2, h / 2, radius));
    const fade = Math.max(0, 1 - s * 2.2);
    if (fade > 0) {
      ctx.lineWidth = 0.7;
      for (const [i, j, weight] of links) {
        ctx.strokeStyle = css(INK, fade * (0.05 + 0.4 * brightness(weight) ** 3));
        ctx.beginPath();
        ctx.moveTo(...ring[i]);
        ctx.lineTo(...ring[j]);
        ctx.stroke();
      }
    }
    const dot = 2 + (Math.max(cell, 2) - 2) * s;
    for (const [i, j, weight] of links) {
      const from = [(ring[i][0] + ring[j][0]) / 2, (ring[i][1] + ring[j][1]) / 2];
      ctx.fillStyle = css(mix(PAGE, INK, 0.12 + 0.88 * brightness(weight)), 0.35 + 0.65 * s);
      for (const [a, b] of [[i, j], [j, i]]) {
        const to = [x + (b + 0.5) * cell, y + (a + 0.5) * cell];
        ctx.fillRect(from[0] + (to[0] - from[0]) * s - dot / 2, from[1] + (to[1] - from[1]) * s - dot / 2, dot, dot);
      }
    }
    ctx.fillStyle = css(INK, 0.9 * (1 - s) + 0.25);
    ring.forEach(([rx, ry], i) => {
      const to = [x - 4, y + (i + 0.5) * cell];
      ctx.beginPath();
      ctx.arc(rx + (to[0] - rx) * s, ry + (to[1] - ry) * s, 2.6 - 1.6 * s, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  /* Under the picture of L: the chosen row, large, and the levels of the regions in the same order. */
  drawRow(ctx) {
    const { n, L, row } = this;
    const { x, y, side } = this.box;
    const cell = side / n;
    // where the two strips are: [left, top, width]
    const [sx, top, wide] = this.beside
      ? [x + side + 16, y + side / 2 - STRIP - 7, this.width - x - side - 22]
      : [x, y + side + 16, side];
    const step = wide / n;
    // from the thin row in the picture to the large one
    ctx.fillStyle = css(INK, 0.07);
    ctx.beginPath();
    if (this.beside) {
      ctx.moveTo(x + side, y + row * cell);
      ctx.lineTo(sx, top);
      ctx.lineTo(sx, top + STRIP);
      ctx.lineTo(x + side, y + (row + 1) * cell);
    } else {
      ctx.moveTo(x, y + (row + 1) * cell);
      ctx.lineTo(x + side, y + (row + 1) * cell);
      ctx.lineTo(x + side, top);
      ctx.lineTo(x, top);
    }
    ctx.closePath();
    ctx.fill();
    for (let j = 0; j < n; j += 1) {
      const v = L[row][j];
      if (v !== 0) {
        ctx.fillStyle = css(mix(PAGE, j === row ? CHANGE : ROOM, 0.12 + 0.88 * brightness(Math.abs(v))));
        ctx.fillRect(sx + j * step, top, step + 0.5, STRIP);
      }
      if (this.levels) {
        ctx.fillStyle = css(concColour(this.levels[j]));
        ctx.fillRect(sx + j * step, top + STRIP + 14, step + 0.5, STRIP);
      }
    }
    ctx.strokeStyle = css(INK, 0.5);
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - 0.5, top - 0.5, wide + 1, STRIP + 1);
    ctx.strokeRect(sx - 0.5, top + STRIP + 13.5, wide + 1, STRIP + 1);
    text(ctx, "×", sx + wide / 2, top + STRIP + 7, { size: this.size, alpha: 0.85 });
    ctx.font = `italic ${this.size}px ${FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = css(INK, 0.9);
    ctx.fillText("L", sx + 2, top + STRIP + 7);
    ctx.fillText("c", sx + wide - this.size * 0.6, top + STRIP + 7);
  }

  /* The model as a picture: [dc/dt] = -rho V^-1 [L] [c] + alpha [c o (1 - c)]. The columns are drawn
     beside the square of L, each in the colour of its piece of the equation. */
  drawProduct(ctx) {
    const { n, levels, columns, piece, size } = this;
    const { x, y, side } = this.box;
    const cell = side / n;
    const column = (cx, name, colourOf) => {
      for (let i = 0; i < n; i += 1) {
        ctx.fillStyle = css(colourOf(i));
        ctx.fillRect(cx, y + i * cell, STRIP, cell + 0.5);
      }
      const lit = piece === name;
      ctx.strokeStyle = css(lit ? PIECE_COLOURS[name] : INK, lit ? 1 : 0.5);
      ctx.lineWidth = lit ? 2.5 : 1;
      ctx.strokeRect(cx - (lit ? 2.5 : 0.5), y - (lit ? 2.5 : 0.5), STRIP + (lit ? 5 : 1), side + (lit ? 5 : 1));
    };
    const tint = (colour, value) => mix([20, 50, 90], colour, Math.max(0, Math.min(1, value)));
    const words = (letters, cx, colour, align = "center") => {
      ctx.font = `italic ${size}px ${FONT}`;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillStyle = css(colour);
      ctx.fillText(letters, cx, y - 13);
    };
    const changeAt = x - STRIP - GAPS[0];
    const levelAt = x + side + GAPS[1];
    const growthAt = levelAt + STRIP + GAPS[2];
    if (levels && columns) {
      column(changeAt, "change", (i) => tint(CHANGE, columns.change[i]));
      column(levelAt, "level", (i) => concColour(levels[i]));
      column(growthAt, "growth", (i) => tint(GROWTH, columns.growth[i]));
    }
    words("dc/dt", changeAt - 8, CHANGE, "left");
    words("L", x + side / 2, piece === "matrix" ? ROOM : INK);
    words("c", levelAt + STRIP / 2, INK);
    words("c∘(1−c)", growthAt + STRIP + 8, GROWTH, "right");
    text(ctx, "= −ρV⁻¹", changeAt + STRIP + GAPS[0] / 2, y + side / 2, { size: size * 0.95, alpha: 0.9 });
    text(ctx, "+ α", levelAt + STRIP + GAPS[2] / 2, y + side / 2, { size: size * 0.95, alpha: 0.9 });
    if (piece === "matrix") {
      ctx.strokeStyle = css(ROOM);
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x - 2.5, y - 2.5, side + 5, side + 5);
    }
  }
}
