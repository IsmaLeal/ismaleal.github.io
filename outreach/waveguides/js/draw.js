/* Small helpers for the canvases that are drawn by hand (rays, cells, charts): the colours of the page, a
   canvas sized to its box, arrows and text. */
export const INK = "#F4EFE6";
export const CURVE = "#CDC87A";
export const A1 = "#FEAC9E";
export const A2 = "#9BD69C";
export const A3 = "#E1AFED";
export const BG = "#002147";
export const FONT = "\"Berenis ADF Pro\", Georgia, serif";

/* The canvas at the size of its box, sharp on every screen; returns its context and its size in CSS pixels. */
export function fit(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

/* A line from (x0, y0) to (x1, y1) with a head at its end. */
export function arrow(ctx, x0, y0, x1, y1, head = 8) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - head * Math.cos(a - 0.4), y1 - head * Math.sin(a - 0.4));
  ctx.lineTo(x1 - head * Math.cos(a + 0.4), y1 - head * Math.sin(a + 0.4));
  ctx.closePath();
  ctx.fill();
}

export function text(ctx, words, x, y, { size = 15, colour = INK, align = "left", base = "middle", italic = false } = {}) {
  ctx.font = `${italic ? "italic " : ""}${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillText(words, x, y);
}

/* The dash-dot pencil of construction lines ("classic isma"). */
export function pencil(ctx) {
  ctx.setLineDash([7, 3, 1.5, 3]);
}
