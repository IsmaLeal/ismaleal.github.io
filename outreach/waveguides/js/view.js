/* The magnetic field Hz of a grid (fdtd.js), drawn on a canvas, whole and centred. Positive field is yellow,
   negative lilac, zero the background; the core of a thread is a little lighter. painter.js paints it on the
   graphics card; without one, here: one pixel per cell on a small canvas, stretched over the figure.
   Over it, overlay(ctx, view) draws lines and labels in the coordinates of the grid (view.x, view.y turn them
   into pixels of the figure). */
import { painter } from "./painter.js";

const BG = [0, 33, 71];
const CORE = [17, 60, 112];
const UP = [222, 214, 120];
const DOWN = [226, 164, 240];
const FEATHER = 16;                 // the picture fades into the page over so many pixels

export class FieldView {
  /* part: the part of the canvas that the field takes, from its top (1 = all of it). */
  constructor(canvas, { overlay = null, part = 1 } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.overlay = overlay;
    this.part = part;
    this.level = 1e-3;
  }

  setScene(scene) {
    this.scene = scene;
    this.grid = scene.grid;
    this.crop = scene.crop;
    this.level = 1e-3;
  }

  /* Where the grid goes in the figure: the scale (pixels per cell) and the corner. */
  layout() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight * this.part;
    const { i0, j0, i1, j1 } = this.crop;
    const scale = Math.min(w / (i1 - i0), h / (j1 - j0));
    const left = (w - scale * (i1 - i0)) / 2 - scale * i0;
    const top = (h - scale * (j1 - j0)) / 2 - scale * j0;
    return { w, h, scale, left, top, x: (x) => left + scale * x, y: (y) => top + scale * y };
  }

  /* The place of the grid under a pointer, held inside the picture. */
  place(event) {
    const box = this.canvas.getBoundingClientRect();
    const { scale, left, top } = this.layout();
    const { i0, j0, i1, j1 } = this.crop;
    return {
      x: Math.max(i0 + 1, Math.min(i1 - 1, (event.clientX - box.left - left) / scale)),
      y: Math.max(j0 + 1, Math.min(j1 - 1, (event.clientY - box.top - top) / scale)),
    };
  }

  draw() {
    const { canvas, ctx, grid, crop, scene } = this;
    if (!scene || canvas.clientWidth === 0 || canvas.clientHeight === 0) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (scene.fixedLevel) {
      this.level = scene.fixedLevel;
    } else {
      // the colours follow the field: at once up, slower down, so that a wave that fades is seen fading
      let largest = 0;
      const { box, Hz, nx } = grid;
      if (box) for (let j = box.j0; j < box.j1; j += 1) for (let k = j * nx + box.i0; k < j * nx + box.i1; k += 1) largest = Math.max(largest, Math.abs(Hz[k]));
      this.level = Math.max(0.8 * largest, this.level * 0.97, 0.035);
    }
    const view = this.layout();
    const place = { left: view.left * dpr, top: view.top * dpr, scale: view.scale * dpr };
    const card = painter();
    if (card && card.ok()) {
      const high = Math.round(h * this.part);
      ctx.drawImage(card.paint(grid, w, high, place, crop, { level: this.level, plain: Boolean(scene.plain), feather: FEATHER * dpr }), 0, 0);
    } else {
      this.drawCells(ctx, place);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.overlay) {
      ctx.save();
      this.overlay(ctx, view);
      ctx.restore();
    }
  }

  drawCells(ctx, { left, top, scale }) {
    const { grid, crop: { i0, j0, i1, j1 } } = this;
    if (!this.small || this.image.width !== i1 - i0 || this.image.height !== j1 - j0) {
      this.small = document.createElement("canvas");
      this.small.width = i1 - i0;
      this.small.height = j1 - j0;
      this.image = this.small.getContext("2d").createImageData(i1 - i0, j1 - j0);
    }
    const { data } = this.image;
    let p = 0;
    for (let j = j0; j < j1; j += 1) {
      for (let i = i0; i < i1; i += 1, p += 4) {
        const k = j * grid.nx + i;
        const core = Math.max(0, Math.min(1, (grid.eps[k] - 1.8) / 0.6));
        const t = grid.Hz[k] / this.level;
        const tint = t > 0 ? UP : DOWN;
        const s = 1 - Math.exp(-1.9 * Math.abs(t) ** 0.85);
        for (let c = 0; c < 3; c += 1) {
          const base = BG[c] + core * (CORE[c] - BG[c]);
          data[p + c] = base + s * (tint[c] - base);
        }
        data[p + 3] = 255;
      }
    }
    this.small.getContext("2d").putImageData(this.image, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(this.small, left + scale * i0, top + scale * j0, scale * (i1 - i0), scale * (j1 - j0));
  }
}
