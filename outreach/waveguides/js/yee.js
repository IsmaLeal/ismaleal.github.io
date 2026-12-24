/* Stage 2: a few cells of a real grid (fdtd.js) seen from close and in slow motion, as Kane Yee placed the
   fields in them (Yee, 1966; figure 2.1 of the report): the magnetic field Hz at the centre of every cell (a
   dot and its number), the electric field on its edges (arrows: Ex on the horizontal ones, Ey on the vertical
   ones). The two halves of a step take turns: first every dot is worked out from the four arrows around it,
   then every arrow from the two dots beside it. A tap puts field in a cell. */
import { A2, arrow, bigger, fit, INK, label, onComputer, text } from "./draw.js";
import { numberText } from "./dom.js";
import { Grid } from "./fdtd.js";

const HALF = 650;                 // milliseconds of each half step
const PAD = 24;                   // cells out of sight on each side: a sponge, so that nothing comes back
const UP = "#DED678";             // the colours of the field in the other figures (view.js)
const DOWN = "#E2A4F0";

export class YeeCells {
  /* labels(): { magnetic, electric }, words of the language shown. */
  constructor(canvas, labels) {
    this.canvas = canvas;
    this.labels = labels;
    this.phase = 1;               // what was worked out last: 0, the dots; 1, the arrows
    this.timer = null;
    this.quiet = 99;              // half steps since the last tap
    this.chosen = null;           // the cell of the last tap
  }

  /* As many cells as can be read on this canvas. */
  layout() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const foot = 34 * bigger();
    const least = 50 * bigger();
    const cols = Math.max(3, Math.min(9, Math.floor((w - 16) / least)));
    // on a computer, as many rows as the height takes with cells as wide as they can be
    const [most, side] = onComputer() ? [12, (w - 16) / cols] : [6, least];
    const rows = Math.max(2, Math.min(most, Math.floor((h - foot - 12) / side)));
    const s = Math.min((w - 16) / cols, (h - foot - 12) / rows);
    if (!this.grid || this.cols !== cols || this.rows !== rows) {
      this.cols = cols;
      this.rows = rows;
      this.grid = new Grid(cols + 2 * PAD, rows + 2 * PAD, { sponge: PAD - 4, dt: 0.5 });
      this.quiet = 99;
    }
    return { s, x0: (w - cols * s) / 2, y0: Math.max(6, (h - foot - rows * s) / 2), w, h };
  }

  put(i, j) {
    const { grid } = this;
    this.chosen = { i, j };
    grid.Hz[(j + PAD) * grid.nx + i + PAD] += 1;
    grid.touch(i + PAD - 1, j + PAD - 1, i + PAD + 2, j + PAD + 2);
    this.phase = 0;
    this.quiet = 0;
    this.draw();
    // the next half step comes a whole beat after the tap
    if (this.timer) { this.pause(); this.play(); }
  }

  tap(event) {
    const box = this.canvas.getBoundingClientRect();
    const { s, x0, y0 } = this.layout();
    const i = Math.floor((event.clientX - box.left - x0) / s);
    const j = Math.floor((event.clientY - box.top - y0) / s);
    if (i < 0 || j < 0 || i >= this.cols || j >= this.rows) return false;
    this.put(i, j);
    return true;
  }

  play() {
    if (this.timer) return;
    this.timer = setInterval(() => {
      this.layout();
      this.phase = 1 - this.phase;
      if (this.phase === 0) this.grid.stepMagnetic(); else this.grid.stepElectric();
      this.quiet += 1;
      // nobody touches it for a while: it starts again by itself, in the middle
      if (this.quiet > 22) { this.grid.clear(); this.put(Math.floor(this.cols / 2), Math.floor(this.rows / 2)); return; }
      this.draw();
    }, HALF);
  }

  pause() {
    clearInterval(this.timer);
    this.timer = null;
  }

  draw() {
    const { ctx, w, h } = fit(this.canvas);
    if (w === 0 || h < 60) return;
    const words = this.labels();
    const { s, x0, y0 } = this.layout();
    const { grid, cols, rows, chosen } = this;
    const magnetic = this.phase === 0;
    const place = (i, j) => (j + PAD) * grid.nx + i + PAD;
    // the cells, each one with the colour of its field
    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < cols; i += 1) {
        const v = grid.Hz[place(i, j)];
        ctx.globalAlpha = Math.min(0.55, Math.abs(v) * 0.9);
        ctx.fillStyle = v > 0 ? UP : DOWN;
        ctx.fillRect(x0 + i * s, y0 + j * s, s, s);
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(244, 239, 230, 0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= cols; i += 1) { ctx.moveTo(x0 + i * s, y0); ctx.lineTo(x0 + i * s, y0 + rows * s); }
    for (let j = 0; j <= rows; j += 1) { ctx.moveTo(x0, y0 + j * s); ctx.lineTo(x0 + cols * s, y0 + j * s); }
    ctx.stroke();
    // the electric field: arrows as long as the field, a dot where there is none
    ctx.globalAlpha = magnetic ? 0.45 : 1;
    ctx.strokeStyle = A2;
    ctx.fillStyle = A2;
    ctx.lineWidth = 2.5;
    const shaft = (x, y, across, value) => {
      const long = Math.sign(value) * Math.min(1, Math.abs(value) * 2.2) * s * 0.38;
      if (Math.abs(long) < 3) { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 2 * Math.PI); ctx.fill(); return; }
      const [dx, dy] = across ? [long, 0] : [0, long];
      arrow(ctx, x - dx, y - dy, x + dx, y + dy, Math.min(8, 3 + Math.abs(long) / 2));
    };
    for (let j = 0; j <= rows; j += 1) for (let i = 0; i < cols; i += 1) shaft(x0 + (i + 0.5) * s, y0 + j * s, true, grid.Ex[place(i, j)]);
    for (let j = 0; j < rows; j += 1) for (let i = 0; i <= cols; i += 1) shaft(x0 + i * s, y0 + (j + 0.5) * s, false, grid.Ey[place(i, j)]);
    // the magnetic field: a dot and its number
    ctx.globalAlpha = magnetic ? 1 : 0.55;
    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < cols; i += 1) {
        const v = grid.Hz[place(i, j)];
        const [x, y] = [x0 + (i + 0.5) * s, y0 + (j + 0.5) * s];
        ctx.fillStyle = Math.abs(v) < 0.005 ? "rgba(244, 239, 230, 0.4)" : v > 0 ? UP : DOWN;
        ctx.beginPath();
        ctx.arc(x, y - s * 0.13, 3 + s * 0.09 * Math.min(1, Math.abs(v) * 1.5), 0, 2 * Math.PI);
        ctx.fill();
        if (Math.abs(v) >= 0.005) label(ctx, numberText(v, 2).replace("-", "−"), x, y + s * 0.18, { size: 14, align: "center" });
      }
    }
    ctx.globalAlpha = 1;
    if (chosen && this.quiet < 6) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + chosen.i * s + 2, y0 + chosen.j * s + 2, s - 4, s - 4);
    }
    // which half of the step has just been done, under the cells
    const y = y0 + rows * s + 20 * bigger();
    const faint = "rgba(244, 239, 230, 0.4)";
    text(ctx, `1 · ${words.magnetic}`, w / 2 - 14, y, { size: 17, colour: magnetic ? UP : faint, align: "right" });
    text(ctx, `2 · ${words.electric}`, w / 2 + 14, y, { size: 17, colour: magnetic ? faint : A2 });
  }
}
