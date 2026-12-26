/* Drawing on a canvas in the "classic isma" style: the palette, the fonts and the strokes every
   stage uses (broad-nib pen, pencil, labels). */
import { TAU } from './math.js';
import { byId } from './dom.js';

/* The palette. The same colours, under the same names, are CSS variables in ../outreach.css.
   On this page two of them have a meaning, the same on every stage:
     REAL    what the car does
     GUESS   what a rule of three says it will do */
export const COLOR = {
  bg: '#002147',
  ink: '#F4EFE6',
  curve: '#CDC87A',
  a1: '#FEAC9E',
};
export const REAL = COLOR.curve;
export const GUESS = COLOR.a1;

const TEXT_FONT = '"Berenis ADF Pro", Georgia, serif';

/* ---------- the canvas ---------- */

/* Prepares the <canvas> with this id for drawing and keeps it sharp on any screen.
   Returns a "view": { element, ctx, width, height }.
   width and height are in CSS pixels, the unit every drawing function works in. */
export function openCanvas(id) {
  const element = byId(id);
  const ctx = element.getContext('2d');
  const view = { element, ctx, width: 0, height: 0 };
  element.addEventListener('contextmenu', (event) => event.preventDefault());    // what a long touch opens

  const fit = () => {
    const box = element.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);   // above 2 costs speed for no visible gain
    element.width = Math.max(1, Math.round(box.width * pixelRatio));
    element.height = Math.max(1, Math.round(box.height * pixelRatio));
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    view.width = box.width;
    view.height = box.height;
  };
  if (window.ResizeObserver) new ResizeObserver(fit).observe(element);
  window.addEventListener('resize', fit);
  fit();
  return view;
}

export function clear(view) {
  view.ctx.clearRect(0, 0, view.width, view.height);
}

/* ---------- strokes ---------- */

/* Strokes the path that buildPath traces.
   style: any of { color, alpha, width, dash, cap, join }; what is left out keeps the canvas default. */
export function stroke(ctx, style, buildPath) {
  ctx.save();
  if (style.color !== undefined) ctx.strokeStyle = style.color;
  if (style.alpha !== undefined) ctx.globalAlpha = style.alpha;
  if (style.width !== undefined) ctx.lineWidth = style.width;
  if (style.dash !== undefined) ctx.setLineDash(style.dash);
  if (style.cap !== undefined) ctx.lineCap = style.cap;
  if (style.join !== undefined) ctx.lineJoin = style.join;
  ctx.beginPath();
  buildPath();
  ctx.stroke();
  ctx.restore();
}

/* Broad-nib pen through the points (xs[i], ys[i]). The stroke is the area swept by a flat nib
   held at a fixed angle, so it is thick in one direction and thin in the other, as in calligraphy. */
const NIB_ANGLE = -Math.PI / 4;
export function penStroke(ctx, xs, ys, color, width = 3.4) {
  const count = xs.length;
  if (count < 2) return;
  // half of the nib, as a vector
  const nibX = Math.cos(NIB_ANGLE) * width / 2;
  const nibY = Math.sin(NIB_ANGLE) * width / 2;

  ctx.save();
  ctx.fillStyle = color;

  // each segment sweeps a parallelogram; all of them are filled as one shape
  ctx.beginPath();
  for (let i = 0; i < count - 1; i++) {
    const x0 = xs[i], y0 = ys[i], x1 = xs[i + 1], y1 = ys[i + 1];
    // every parallelogram is traced in the same rotation direction, so that overlapping ones add up
    const turnsLeft = (x1 - x0) * nibY - (y1 - y0) * nibX >= 0;
    const side = turnsLeft ? 1 : -1;
    ctx.moveTo(x0 + side * nibX, y0 + side * nibY);
    ctx.lineTo(x1 + side * nibX, y1 + side * nibY);
    ctx.lineTo(x1 - side * nibX, y1 - side * nibY);
    ctx.lineTo(x0 - side * nibX, y0 - side * nibY);
    ctx.closePath();
  }
  ctx.fill('nonzero');

  // a thin line along the middle, so that the stroke never vanishes where the nib moves edge-on
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.8, width * 0.28);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(xs[0], ys[0]);
  for (let i = 1; i < count; i++) ctx.lineTo(xs[i], ys[i]);
  ctx.stroke();
  ctx.restore();
}

/* Dash-dot pencil line: construction lines. */
export function pencilLine(ctx, x0, y0, x1, y1, color = COLOR.ink, alpha = 0.5) {
  stroke(ctx, { alpha, color, width: 1, dash: [7, 4, 1.4, 4], cap: 'round' }, () => {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  });
}

export function dot(ctx, x, y, radius, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/* ---------- text ---------- */

/* Everything written on a canvas is this many times as large as the sizes that the stages give: it
   grows with the letters of the page (the font size of <html> in derivatives.css), and on a phone a
   little more. big(px) turns one of those sizes, or a distance that depends on it, into that of
   this screen. */
const TEXT_SCALE = { phone: 1.2, computer: 1.08 };
const PHONE_SIDE = 600;      // px: a screen whose shorter side is less than this is a phone
let textScale = 1;
const measureScreen = () => {
  const letters = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
  textScale = letters * TEXT_SCALE[Math.min(window.innerWidth, window.innerHeight) < PHONE_SIDE ? 'phone' : 'computer'];
};
window.addEventListener('resize', measureScreen);
measureScreen();
export const big = (px) => px * textScale;

/* A line of text at (x, y). align: 'left' | 'center' | 'right'; base: the canvas textBaseline. */
export function label(ctx, text, x, y, options = {}) {
  const { size = 14, color = COLOR.ink, align = 'left', base = 'alphabetic', alpha = 0.9, italic = false } = options;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${italic ? 'italic ' : ''}${big(size)}px ${TEXT_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/* How wide label() draws this text at this size, in px. */
export function textWidth(ctx, text, size) {
  ctx.save();
  ctx.font = `${big(size)}px ${TEXT_FONT}`;
  const { width } = ctx.measureText(text);
  ctx.restore();
  return width;
}

/* A few words on the drawing, beside the thing they are about: on a backing of the colour of the
   page, so that what passes behind does not cross them. align: 'left' | 'center' | 'right';
   base: 'top' | 'middle' | 'bottom': where (x, y) is on the words. */
export function tag(ctx, text, x, y, options = {}) {
  const { size = 13, color = COLOR.ink, align = 'left', base = 'middle', alpha = 1, italic = false } = options;
  const width = textWidth(ctx, text, size), height = big(size);
  const left = align === 'left' ? x : align === 'center' ? x - width / 2 : x - width;
  const top = base === 'top' ? y : base === 'middle' ? y - height / 2 : y - height;
  ctx.save();
  ctx.globalAlpha = 0.82 * alpha;
  ctx.fillStyle = COLOR.bg;
  ctx.beginPath();
  ctx.roundRect(left - 5, top - 3, width + 10, height + 6, 5);
  ctx.fill();
  ctx.restore();
  label(ctx, text, x, top + height / 2, { size, color, align, base: 'middle', alpha, italic });
}

/* ---------- "touch this" marks ---------- */

/* Goes back and forth between 0 and 1 about every 1.6 s: the rhythm of everything that pulses. */
export function pulseAt(seconds) {
  return 0.5 + 0.5 * Math.sin(seconds * 4);
}

/* A small padlock, its middle at (x, y): the mark of a thing that is held still. */
export function drawLock(ctx, x, y, size, color, alpha = 1) {
  if (alpha <= 0) return;
  const wide = size, high = 0.72 * size;
  stroke(ctx, { color, width: Math.max(1.6, size / 7), alpha, cap: 'round' }, () => {
    ctx.arc(x, y - 0.1 * size, 0.3 * size, Math.PI, 0);
  });
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - wide / 2, y - 0.1 * size, wide, high, size / 6);
  ctx.fill();
  ctx.restore();
}
