/* Drawing on a canvas in the "classic isma" style: the palette, the fonts,
   the strokes every stage uses (broad-nib pen, pencil, labels), the person lying on the ground
   and the marks that say "touch this". */
import { TAU } from './math.js';
import { byId } from './dom.js';

/* The palette. The same colours, under the same names, are CSS variables in ../outreach.css.
   On this page two of them have a meaning, the same on every stage:
     THEM   the two stars are closer to each other than you are to either
     YOU    you are closer to one of the stars */
export const COLOR = {
  bg: '#002147',
  ink: '#F4EFE6',
  curve: '#CDC87A',
  a1: '#FEAC9E',
  a2: '#9BD69C',
  a3: '#E1AFED',
};
export const THEM = COLOR.curve;
export const YOU = COLOR.a3;

const TEXT_FONT = '"Berenis ADF Pro", Georgia, serif';

/* ---------- the canvas ---------- */

/* Prepares the <canvas> with this id for drawing and keeps it sharp on any screen.
   Returns a "view": { element, ctx, width, height, stale }.
   width and height are in CSS pixels, the unit every drawing function works in.
   stale is true when the picture has to be drawn again (new size, new language).
   A stage may set redraw(): it is called right after a change of size, which empties the canvas. */
export function openCanvas(id) {
  const element = byId(id);
  const ctx = element.getContext('2d');
  const view = { element, ctx, width: 0, height: 0, stale: true };
  element.addEventListener('contextmenu', (event) => event.preventDefault());    // what a long touch opens

  const fit = () => {
    const box = element.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);   // above 2 costs speed for no visible gain
    element.width = Math.max(1, Math.round(box.width * pixelRatio));
    element.height = Math.max(1, Math.round(box.height * pixelRatio));
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    view.width = box.width;
    view.height = box.height;
    view.stale = true;
    view.redraw?.();
  };
  if (window.ResizeObserver) new ResizeObserver(fit).observe(element);
  window.addEventListener('resize', fit);
  fit();
  return view;
}

export function clear(view) {
  view.ctx.clearRect(0, 0, view.width, view.height);
}

/* A window of a computer: the figure has its whole height ("a computer" in ../citores.css, which has the same list). */
const computer = window.matchMedia('(min-width: 861px) and (min-height: 521px) and (orientation: landscape)');
export const onComputer = () => computer.matches;

/* A largest size for a drawing, in px. On a computer there is none: the drawing fills its place. */
export const atMost = (size) => (onComputer() ? Infinity : size);

/* Do the two parts of a figure go side by side, and not one over the other? wide: from how many times as wide as
   high. On a computer the place is high enough for one over the other, unless the window is very low. */
export const isSideBySide = (width, height, wide) => width > (onComputer() ? 2 : wide) * height;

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
export function penStroke(ctx, xs, ys, color, width = 3.4, alpha = 1) {
  const count = xs.length;
  if (count < 2) return;
  // half of the nib, as a vector
  const nibX = Math.cos(NIB_ANGLE) * width / 2;
  const nibY = Math.sin(NIB_ANGLE) * width / 2;

  ctx.save();
  ctx.globalAlpha = alpha;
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

/* Dash-dot pencil line: construction lines, rest positions, zero lines. */
export function pencilLine(ctx, x0, y0, x1, y1, color = COLOR.ink, alpha = 0.5) {
  stroke(ctx, { alpha, color, width: 1, dash: [7, 4, 1.4, 4], cap: 'round' }, () => {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  });
}

export function dot(ctx, x, y, radius, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/* ---------- text ---------- */

/* Everything written on a canvas is this many times as large as the sizes that the stages give: it
   grows with the letters of the page (the font size of <html> in citores.css), and on a phone a little
   more. big(px) turns one of those sizes, or a distance
   that depends on it, into that of this screen. */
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

/* A line of text at (x, y). align: 'left' | 'center' | 'right'; base: the canvas textBaseline;
   halo: the colour of the page around the letters, to read them over a line. */
export function label(ctx, text, x, y, options = {}) {
  const {
    size = 14, color = COLOR.ink, align = 'left', base = 'alphabetic', alpha = 0.9, italic = false, halo = false,
  } = options;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${italic ? 'italic ' : ''}${big(size)}px ${TEXT_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  if (halo) {
    ctx.strokeStyle = COLOR.bg;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
  }
  ctx.fillText(text, x, y);
  ctx.restore();
}

/* How wide, in pixels, label() draws this text at this size (upright, not italic). */
export function labelWidth(ctx, text, size = 14) {
  ctx.save();
  ctx.font = `${big(size)}px ${TEXT_FONT}`;
  const { width } = ctx.measureText(text);
  ctx.restore();
  return width;
}

/* ---------- "touch this" marks ---------- */

/* Goes back and forth between 0 and 1 about every 1.6 s: the rhythm of everything that pulses. */
export function pulseAt(seconds) {
  return 0.5 + 0.5 * Math.sin(seconds * 4);
}

/* A pulsing ring around (x, y), with what to do written above it. time: seconds. */
export function touchMark(ctx, x, y, text, time, radius = 15) {
  const beat = pulseAt(time);
  stroke(ctx, { color: COLOR.a1, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
    ctx.arc(x, y, radius + 5 * beat, 0, TAU);
  });
  if (text) label(ctx, text, x, y - radius - 11, { size: 16, color: COLOR.a1, align: 'center', alpha: 1 });
}

/* ---------- you ---------- */

/* A person lying on the ground, looking up. (x, y): the point of the ground under the middle of
   the body; size: from the head to the feet, in px. The head is at the left, at
   HEAD_FROM_MIDDLE; flipped, at the right. */
export const HEAD_FROM_MIDDLE = [-0.37, 0.12];   // in sizes: to the right, up
export function lyingPerson(ctx, x, y, size, color = YOU, alpha = 1, flipped = false) {
  const at = (along, up) => [x + (flipped ? -along : along) * size, y - up * size];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, 0.075 * size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // the arm behind the head, the back, the bent legs
  ctx.moveTo(...at(-0.2, 0.07));
  ctx.lineTo(...at(-0.36, 0.2));
  ctx.lineTo(...at(-0.46, 0.06));
  ctx.moveTo(...at(-0.24, 0.06));
  ctx.lineTo(...at(0.12, 0.05));
  ctx.lineTo(...at(0.28, 0.27));
  ctx.lineTo(...at(0.4, 0.04));
  ctx.lineTo(...at(0.48, 0.06));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(...at(...HEAD_FROM_MIDDLE), 0.1 * size, 0, TAU);
  ctx.fill();
  ctx.restore();
}
