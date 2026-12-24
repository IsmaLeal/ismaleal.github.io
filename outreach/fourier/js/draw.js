/* Drawing on a canvas in the "classic isma" style: the palette, the fonts,
   and the strokes every stage uses (broad-nib pen, pencil, arrows, labels). */
import { TAU } from './math.js';
import { byId } from './dom.js';
import { t } from './i18n.js';

/* The palette. The same colours, under the same names, are CSS variables in ../outreach.css. */
export const COLOR = {
  bg: '#002147',
  ink: '#F4EFE6',
  curve: '#CDC87A',
  a1: '#FEAC9E',
  a2: '#9BD69C',
  a3: '#E1AFED',
};

const TEXT_FONT = '"Berenis ADF Pro", Georgia, serif';
const MATH_ITALIC_FONT = 'KaTeX_Math, "Latin Modern Math", "Times New Roman", serif';
const MATH_ROMAN_FONT = 'KaTeX_Main, "Latin Modern Roman", "Times New Roman", serif';

/* ---------- the canvas ---------- */

/* A window of a computer: the figure has the whole height at the right of the words
   (../fourier.css, "a computer"), and the drawings grow to fill it. */
const computer = window.matchMedia('(min-width: 861px) and (min-height: 521px) and (orientation: landscape)');
export function onComputer() {
  return computer.matches;
}

/* Prepares the <canvas> with this id for drawing and keeps it sharp on any screen.
   Returns a "view": { element, ctx, width, height, stale }.
   width and height are in CSS pixels, the unit every drawing function works in.
   stale is true when the picture has to be drawn again (new size, new language). */
export function openCanvas(id) {
  const element = byId(id);
  const ctx = element.getContext('2d');
  const view = { element, ctx, width: 0, height: 0, stale: true };

  const fit = () => {
    const box = element.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);   // above 2 costs speed for no visible gain
    element.width = Math.max(1, Math.round(box.width * pixelRatio));
    element.height = Math.max(1, Math.round(box.height * pixelRatio));
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    view.width = box.width;
    view.height = box.height;
    view.stale = true;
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

/* The outline of a rectangle; style as in stroke(). */
export function outlineRect(ctx, x, y, width, height, style) {
  ctx.save();
  if (style.color !== undefined) ctx.strokeStyle = style.color;
  if (style.alpha !== undefined) ctx.globalAlpha = style.alpha;
  if (style.width !== undefined) ctx.lineWidth = style.width;
  if (style.dash !== undefined) ctx.setLineDash(style.dash);
  ctx.strokeRect(x, y, width, height);
  ctx.restore();
}

export function fillRect(ctx, x, y, width, height, color, alpha = 1) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.fillRect(x, y, width, height);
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

/* Broad-nib pen along the curve y = yOf(x), from xStart to xEnd, one point every `step` pixels. */
export function penCurve(ctx, xStart, xEnd, yOf, color, width, alpha, step = 2) {
  const xs = [], ys = [];
  for (let x = xStart; x <= xEnd + 0.01; x += step) {
    xs.push(x);
    ys.push(yOf(x));
  }
  penStroke(ctx, xs, ys, color, width, alpha);
}

/* Dash-dot pencil line: construction lines, rest positions, zero lines. */
export function pencilLine(ctx, x0, y0, x1, y1, color = COLOR.ink, alpha = 0.5) {
  stroke(ctx, { alpha, color, width: 1, dash: [7, 4, 1.4, 4], cap: 'round' }, () => {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  });
}

/* Ink arrow from (x0, y0) to (x1, y1), with the head at the second point. */
export function arrow(ctx, x0, y0, x1, y1, color = COLOR.ink, width = 1.4) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  const HEAD_LENGTH = 9, HEAD_HALF_ANGLE = 0.32;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';

  // the shaft stops 3 px short, so that its round end does not poke out of the head's tip
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - Math.cos(angle) * 3, y1 - Math.sin(angle) * 3);
  ctx.stroke();

  // the head: tip, one barb, a curve in towards the shaft, the other barb
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(
    x1 - HEAD_LENGTH * Math.cos(angle - HEAD_HALF_ANGLE),
    y1 - HEAD_LENGTH * Math.sin(angle - HEAD_HALF_ANGLE),
  );
  ctx.quadraticCurveTo(
    x1 - HEAD_LENGTH * 0.6 * Math.cos(angle),
    y1 - HEAD_LENGTH * 0.6 * Math.sin(angle),
    x1 - HEAD_LENGTH * Math.cos(angle + HEAD_HALF_ANGLE),
    y1 - HEAD_LENGTH * Math.sin(angle + HEAD_HALF_ANGLE),
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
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

/* Every text on a canvas is this much larger than the size asked for, and larger still on a
   phone, held either way. The same screens as in ../fourier.css. */
const SCREEN_TEXT = 1.3;
const PHONE_TEXT = 1.35;
const SMALLEST_TEXT = 12;   // px
const phoneScreen = window.matchMedia('(max-width: 860px), (max-height: 520px)');

/* The size in px at which label() and mathLabel() draw a text of this size on this screen. */
export function textSize(size) {
  return size * (phoneScreen.matches ? PHONE_TEXT : SCREEN_TEXT);
}

/* Draws the text with an outline in the colour of the paper, so that it reads over a curve. */
function inkText(ctx, text, x, y, size) {
  ctx.strokeStyle = COLOR.bg;
  ctx.lineWidth = size * 0.28;
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

/* A line of text at (x, y). align: 'left' | 'center' | 'right'; base: the canvas textBaseline. */
export function label(ctx, text, x, y, options = {}) {
  const {
    size: askedSize = 14, color = COLOR.ink, align = 'left', base = 'alphabetic', alpha = 0.9, italic = false,
  } = options;
  let size = textSize(askedSize);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  const fontAt = (pixels) => `${italic ? 'italic ' : ''}${pixels}px ${TEXT_FONT}`;
  ctx.font = fontAt(size);
  // a text that would run past the edge of the canvas gets smaller until it fits
  const canvasWidth = ctx.canvas.width / ctx.getTransform().a;
  const { width } = ctx.measureText(text);
  let room = canvasWidth - x;
  if (align === 'right') room = x;
  if (align === 'center') room = 2 * Math.min(x, canvasWidth - x);
  if (width > room && room > 0) {
    size = Math.max(SMALLEST_TEXT, size * room / width);
    ctx.font = fontAt(size);
  }
  ctx.textAlign = align;
  ctx.textBaseline = base;
  inkText(ctx, text, x, y, size);
  ctx.restore();
}

/* How wide, in pixels, label() draws this text at this size (upright, not italic). */
export function labelWidth(ctx, text, size = 14) {
  ctx.save();
  ctx.font = `${textSize(size)}px ${TEXT_FONT}`;
  const { width } = ctx.measureText(text);
  ctx.restore();
  return width;
}

/* A short formula at (x, y), in the fonts KaTeX uses. It is given in parts, each [text, kind]:
   'italic' for a variable, 'roman' for digits and signs, 'subscript' for an index.
   Example: [['f', 'italic'], ['1', 'subscript']] draws f₁. */
export function mathLabel(ctx, parts, x, y, options = {}) {
  const { size: askedSize = 15, color = COLOR.ink, align = 'left', alpha = 0.95 } = options;
  const size = textSize(askedSize);
  const fontOf = (kind) => {
    if (kind === 'italic') return `italic ${size}px ${MATH_ITALIC_FONT}`;
    if (kind === 'subscript') return `${size * 0.7}px ${MATH_ROMAN_FONT}`;
    return `${size}px ${MATH_ROMAN_FONT}`;
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  let totalWidth = 0;
  for (const [text, kind] of parts) {
    ctx.font = fontOf(kind);
    totalWidth += ctx.measureText(text).width;
  }
  let penX = x;
  if (align === 'center') penX = x - totalWidth / 2;
  if (align === 'right') penX = x - totalWidth;

  for (const [text, kind] of parts) {
    ctx.font = fontOf(kind);
    inkText(ctx, text, penX, kind === 'subscript' ? y + size * 0.22 : y, size);
    penX += ctx.measureText(text).width;
  }
  ctx.restore();
}

/* The name of harmonic n as parts for mathLabel: f₁ for the first, 2f₁, 3f₁… for the others. */
export function harmonicNameParts(n) {
  const fundamental = [['f', 'italic'], ['1', 'subscript']];
  return n === 1 ? fundamental : [[`${n}`, 'roman'], ...fundamental];
}

/* ---------- graphs ---------- */

/* Two axes from the origin: x to the right as far as xEnd; y from heightDown below to heightUp above. */
export function axes(ctx, originX, originY, xEnd, heightUp, heightDown, xLabel, yLabel) {
  arrow(ctx, originX, originY, xEnd, originY);
  arrow(ctx, originX, originY + heightDown, originX, originY - heightUp);
  const style = { size: 13, alpha: 0.75, italic: true };
  if (xLabel) label(ctx, xLabel, xEnd, originY + 18, { ...style, align: 'right' });
  if (yLabel) label(ctx, yLabel, originX + 8, originY - heightUp + 4, { ...style, base: 'top' });
}

/* What the vertical axis of a displacement graph means: up = the air moved right, down = left. */
export function directionLabels(ctx, originX, originY, heightUp, heightDown) {
  const yTop = originY - heightUp + 8;
  const yBottom = originY + heightDown - 6;
  const style = { size: 13, base: 'middle', italic: true, alpha: 0.85 };
  arrow(ctx, originX + 10, yTop, originX + 30, yTop, COLOR.a1, 1.3);
  label(ctx, t('right'), originX + 36, yTop, style);
  arrow(ctx, originX + 30, yBottom, originX + 10, yBottom, COLOR.a1, 1.3);
  label(ctx, t('left'), originX + 36, yBottom, style);
}

/* ---------- "touch this" marks ---------- */

/* Goes back and forth between 0 and 1 about every 1.6 s: the rhythm of everything that pulses. */
export function pulseAt(seconds) {
  return 0.5 + 0.5 * Math.sin(seconds * 4);
}
