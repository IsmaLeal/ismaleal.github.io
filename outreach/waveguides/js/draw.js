/* Small helpers for the canvases that are drawn by hand (rays, cells, charts): the colours of the page, a
   canvas sized to its box, arrows and text. */
export const INK = "#F4EFE6";
export const CURVE = "#CDC87A";
export const A1 = "#FEAC9E";
export const A2 = "#9BD69C";
export const A3 = "#E1AFED";
export const BG = "#002147";
export const FONT = "\"Berenis ADF Pro\", Georgia, serif";

/* A window of a computer: a figure has the whole height at the right of the words (waveguides.css, "a computer"). */
const computer = window.matchMedia("(min-width: 861px) and (min-height: 501px)");
export const onComputer = () => computer.matches;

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

/* Words on a figure grow with the text of the page (the root size in waveguides.css), so that they can be read
   on a phone: a size of 15 here is never under 15 px there. */
let grown = { at: 0, by: 1 };
export function bigger() {
  if (performance.now() - grown.at > 500) {
    const root = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    grown = { at: performance.now(), by: Math.max(1.05, root / 15) };
  }
  return grown.by;
}

export function text(ctx, words, x, y, { size = 15, colour = INK, align = "left", base = "middle", italic = false } = {}) {
  ctx.font = `${italic ? "italic " : ""}${size * bigger()}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillText(words, x, y);
}

/* The dash-dot pencil of construction lines ("classic isma"). */
export function pencil(ctx) {
  ctx.setLineDash([7, 3, 1.5, 3]);
}

/* Words with a dark halo, to be read over a wave. */
export function label(ctx, words, x, y, options = {}) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0, 33, 71, 0.85)";
  ctx.lineWidth = 5;
  text(ctx, "", x, y, options);             // sets the font and the alignment
  ctx.strokeText(words, x, y);
  text(ctx, words, x, y, options);
  ctx.restore();
}

/* A point that can be dragged: a disc inside a ring that beats until it has been touched. */
export function handle(ctx, x, y, colour, untouched) {
  const beat = untouched ? 0.5 + 0.5 * Math.sin(performance.now() / 280) : 0;
  ctx.save();
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, 2 * Math.PI); ctx.fill();
  ctx.globalAlpha = 0.8 - 0.4 * beat;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 15 + 5 * beat, 0, 2 * Math.PI); ctx.stroke();
  ctx.restore();
}

/* How much is left: a bar with its name and its number, its bottom left corner at (x, y). */
export function gauge(ctx, x, y, width, part, words, percent) {
  const high = 12;
  label(ctx, words, x, y - high - 14 * bigger(), { size: 14 });
  ctx.fillStyle = "rgba(0, 33, 71, 0.8)";
  ctx.fillRect(x, y - high, width, high);
  ctx.fillStyle = CURVE;
  ctx.fillRect(x, y - high, width * part, high);
  ctx.strokeStyle = "rgba(244, 239, 230, 0.6)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y - high, width, high);
  label(ctx, percent, x + width + 10, y - high / 2, { size: 17, colour: CURVE });
}
