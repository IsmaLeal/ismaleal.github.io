/* The magnetic field Hz of a grid (fdtd.js), drawn on a canvas: one pixel per cell on a small canvas, then
   stretched smoothly over the figure, whole and centred. Positive field is yellow, negative lilac, zero the
   background; the core of a fibre is a little lighter. Over it, overlay(ctx, view) draws lines and labels in
   the coordinates of the grid (view.x, view.y turn them into pixels of the figure). */
const BG = [0, 33, 71];
const CORE = [14, 52, 98];          // the background where the light is guided (εr above 2)
const UP = [205, 200, 122];         // --curve
const DOWN = [225, 175, 237];       // --a3

export class FieldView {
  constructor(canvas, grid, { overlay = null, crop = null } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.overlay = overlay;
    this.small = document.createElement("canvas");
    this.smallCtx = this.small.getContext("2d");
    this.level = 1e-3;              // the field that is drawn at full colour; it follows the largest one
    this.setGrid(grid, crop);
  }

  /* crop: { i0, j0, i1, j1 }, the part of the grid shown (the absorbing band at the edges is left out). */
  setGrid(grid, crop = null) {
    this.grid = grid;
    this.crop = crop || { i0: 0, j0: 0, i1: grid.nx, j1: grid.ny };
    const { i0, j0, i1, j1 } = this.crop;
    this.small.width = i1 - i0;
    this.small.height = j1 - j0;
    this.image = this.smallCtx.createImageData(i1 - i0, j1 - j0);
    this.level = 1e-3;
  }

  /* Where the grid goes in the figure: the scale (pixels per cell) and the corner. */
  layout() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const { i0, j0, i1, j1 } = this.crop;
    const scale = Math.min(w / (i1 - i0), h / (j1 - j0));
    return { w, h, scale, left: (w - scale * (i1 - i0)) / 2 - scale * i0, top: (h - scale * (j1 - j0)) / 2 - scale * j0 };
  }

  /* The cell under a point of the figure (CSS pixels), or null outside the grid. */
  cellAt(px, py) {
    const { scale, left, top } = this.layout();
    const x = (px - left) / scale;
    const y = (py - top) / scale;
    const { i0, j0, i1, j1 } = this.crop;
    return x >= i0 && x < i1 && y >= j0 && y < j1 ? { x, y } : null;
  }

  draw() {
    const { canvas, ctx, grid } = this;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === 0) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const { i0, j0, i1, j1 } = this.crop;
    const { Hz, eps, nx } = grid;
    let largest = 0;
    for (let j = j0; j < j1; j += 1) {
      for (let i = i0; i < i1; i += 1) largest = Math.max(largest, Math.abs(Hz[j * nx + i]));
    }
    // the colours follow the field: at once up, a little slower down, so that a fading pulse is seen fading
    this.level = Math.max(largest, this.level * 0.94, 1e-4);
    const data = this.image.data;
    let p = 0;
    for (let j = j0; j < j1; j += 1) {
      for (let i = i0; i < i1; i += 1, p += 4) {
        const k = j * nx + i;
        const base = eps[k] > 2 ? CORE : BG;
        let t = Hz[k] / (0.7 * this.level);
        const tint = t > 0 ? UP : DOWN;
        t = Math.min(1, Math.abs(t)) ** 0.75;
        data[p] = base[0] + t * (tint[0] - base[0]);
        data[p + 1] = base[1] + t * (tint[1] - base[1]);
        data[p + 2] = base[2] + t * (tint[2] - base[2]);
        data[p + 3] = 255;
      }
    }
    this.smallCtx.putImageData(this.image, 0, 0);
    const view = this.layout();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(this.small, view.left + view.scale * i0, view.top + view.scale * j0, view.scale * (i1 - i0), view.scale * (j1 - j0));
    if (this.overlay) {
      view.x = (x) => view.left + view.scale * x;
      view.y = (y) => view.top + view.scale * y;
      ctx.save();
      ctx.beginPath();
      ctx.rect(view.x(i0), view.y(j0), view.scale * (i1 - i0), view.scale * (j1 - j0));
      ctx.clip();
      this.overlay(ctx, view);
      ctx.restore();
    }
  }
}
