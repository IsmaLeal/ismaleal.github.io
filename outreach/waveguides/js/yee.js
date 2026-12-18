/* Stage 2: a few cells of the grid, as Kane Yee placed the fields in them (Yee, 1966; figure 2.1 of the
   report): the magnetic field Hz at the centre of every cell (a dot), the electric field on its edges
   (arrows: Ex on the horizontal ones, Ey on the vertical ones). The two halves of a step take turns: first
   every dot is computed from the four arrows around it, then every arrow from the two dots beside it. */
import { A3, arrow, CURVE, fit, INK, text } from "./draw.js";

const COLS = 5;
const ROWS = 3;
const HALF = 1300;                // milliseconds of each half step

export class YeeCells {
  constructor(canvas, labels) {
    this.canvas = canvas;
    this.labels = labels;         // () => { magnetic, electric }
    this.phase = 0;               // 0: the dots are computed; 1: the arrows
    this.timer = null;
  }

  play() {
    if (this.timer) return;
    this.timer = setInterval(() => { this.phase = 1 - this.phase; this.draw(); }, HALF);
  }

  pause() {
    clearInterval(this.timer);
    this.timer = null;
  }

  draw() {
    const { ctx, w, h } = fit(this.canvas);
    if (w === 0) return;
    const words = this.labels();
    const s = Math.min((w - 40) / COLS, (h - 90) / ROWS);
    const x0 = (w - COLS * s) / 2;
    const y0 = (h - ROWS * s) / 2 - 18;
    // the cells
    ctx.strokeStyle = "rgba(244, 239, 230, 0.25)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= COLS; i += 1) { ctx.beginPath(); ctx.moveTo(x0 + i * s, y0); ctx.lineTo(x0 + i * s, y0 + ROWS * s); ctx.stroke(); }
    for (let j = 0; j <= ROWS; j += 1) { ctx.beginPath(); ctx.moveTo(x0, y0 + j * s); ctx.lineTo(x0 + COLS * s, y0 + j * s); ctx.stroke(); }
    const magnetic = this.phase === 0;
    const len = s * 0.3;
    // while the dots are computed, one cell in the middle shows the four arrows that its dot uses
    const mi = Math.floor(COLS / 2);
    const mj = Math.floor(ROWS / 2);
    // the arrows of the electric field
    ctx.lineWidth = 2;
    for (let j = 0; j <= ROWS; j += 1) {
      for (let i = 0; i < COLS; i += 1) {
        const near = magnetic && i === mi && (j === mj || j === mj + 1);
        const lit = !magnetic || near;
        ctx.globalAlpha = lit ? 1 : 0.3;
        ctx.strokeStyle = ctx.fillStyle = magnetic && !near ? INK : A3;
        const cx = x0 + (i + 0.5) * s;
        const cy = y0 + j * s;
        arrow(ctx, cx - len / 2, cy, cx + len / 2, cy, 6);
      }
    }
    for (let j = 0; j < ROWS; j += 1) {
      for (let i = 0; i <= COLS; i += 1) {
        const near = magnetic && j === mj && (i === mi || i === mi + 1);
        const lit = !magnetic || near;
        ctx.globalAlpha = lit ? 1 : 0.3;
        ctx.strokeStyle = ctx.fillStyle = magnetic && !near ? INK : A3;
        const cx = x0 + i * s;
        const cy = y0 + (j + 0.5) * s;
        arrow(ctx, cx, cy - len / 2, cx, cy + len / 2, 6);
      }
    }
    // the dots of the magnetic field
    for (let j = 0; j < ROWS; j += 1) {
      for (let i = 0; i < COLS; i += 1) {
        ctx.globalAlpha = magnetic ? 1 : 0.3;
        ctx.fillStyle = magnetic ? CURVE : INK;
        ctx.beginPath();
        ctx.arc(x0 + (i + 0.5) * s, y0 + (j + 0.5) * s, Math.max(4, s * 0.08), 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // the cell that is being computed, framed
    ctx.strokeStyle = magnetic ? CURVE : A3;
    ctx.lineWidth = 2;
    if (magnetic) ctx.strokeRect(x0 + mi * s + 3, y0 + mj * s + 3, s - 6, s - 6);
    // the two halves of the step, under the cells
    const y = y0 + ROWS * s + 34;
    text(ctx, `1 · ${words.magnetic}`, w / 2 - 12, y, { size: 16, colour: magnetic ? CURVE : "rgba(244, 239, 230, 0.45)", align: "right" });
    text(ctx, `2 · ${words.electric}`, w / 2 + 12, y, { size: 16, colour: magnetic ? "rgba(244, 239, 230, 0.45)" : A3 });
  }
}
