/* One region drawn as a glass: how high the liquid stands is its concentration, from 0 to 1, and the liquid is
   misfolded proteins (liquid.js). And the hand
   that moves the levels: a finger, the mouse, or the arrow keys. Used by vessels.js and growth.js. */
import { css, GROWTH, INK, mix } from "./colour.js";
import { drawLiquid } from "./liquid.js";

export const FONT = "\"Berenis ADF Pro\", Georgia, serif";

/* Pixels of a drawing for each CSS pixel. Never over 2: a phone with 3 would have to paint more than twice as many. */
export const sharpness = () => Math.min(2, window.devicePixelRatio || 1);

/* Set the canvas to the size of its box and clear it. Returns { ctx, w, h } in CSS pixels, or null while the
   canvas is hidden. */
export function prepare(canvas) {
  const ctx = canvas.getContext("2d");
  const dpr = sharpness();
  const box = canvas.getBoundingClientRect();
  const w = Math.round(box.width);
  const h = Math.round(box.height);
  if (w === 0 || h === 0) return null;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

/* The size on the screen of a word of a drawing asked for at `size` px: never under 16, so that it reads on a
   phone, and larger on a large screen, as the rest of the page (the font size of html in alzheimers.css). */
export function wordSize(size) {
  const page = parseFloat(getComputedStyle(document.documentElement).fontSize) || 18;
  return Math.max(16, size) * Math.max(1, page / 18);
}

/* A window of a computer: the drawing has the whole height at the right of the words (alzheimers.css, "a computer"). */
const computer = window.matchMedia("(min-width: 861px) and (min-height: 501px)");
export const onComputer = () => computer.matches;

/* A phone held upright (alzheimers.css). */
const upright = window.matchMedia("(max-width: 860px) and (orientation: portrait)");
export const isUpright = () => upright.matches;

/** A largest size for a drawing, in px, that grows with the words. On a computer there is none: the drawing fills
    its place. */
export const atMost = (size) => (onComputer() ? Infinity : size * (wordSize(16) / 16));

/** How wide a glass of this height may be: `size` px, and on a computer more if it is tall, so that it keeps its shape. */
export const glassWidth = (size, high) => (onComputer() ? Math.max(size, 0.3 * high) : size);

export function text(ctx, words, x, y, { size = 16, colour = INK, alpha = 1, align = "center" } = {}) {
  ctx.font = `${wordSize(size)}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = css(colour, alpha);
  ctx.fillText(words, x, y);
}

/* Words in two lines of about the same length. */
export function halves(words) {
  const spaces = [...words.matchAll(/ /g)].map(({ index }) => index);
  if (!spaces.length) return [words];
  const at = spaces.reduce((best, i) => (Math.abs(i - words.length / 2) < Math.abs(best - words.length / 2) ? i : best));
  return [words.slice(0, at), words.slice(at + 1)];
}

/* An arrow from (x0, y0) to (x1, y1); nothing when it is shorter than a pixel. */
export function arrow(ctx, x0, y0, x1, y1, colour, width = 2.5) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  if (length < 1) return;
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  const head = Math.min(9, length * 0.6);
  const [bx, by] = [x1 - ux * head, y1 - uy * head];
  ctx.strokeStyle = css(colour);
  ctx.fillStyle = css(colour);
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(bx - uy * head * 0.6, by + ux * head * 0.6);
  ctx.lineTo(bx + uy * head * 0.6, by - ux * head * 0.6);
  ctx.closePath();
  ctx.fill();
}

/* The height on the screen of a level in the glass { x, y, w, h }. */
export function heightOf(glass, level) {
  return glass.y + glass.h * (1 - level);
}

/* The glass, its liquid, and the grip on the surface of the liquid.
   grip: 0 hidden, 1 shown, 2 shown and lit ("take me"). full: how many proteins fill it; time: that of their small
   movements, in seconds, if it is not that of the clock; mixed: what is in it, where the protein multiplies (Mixed in
   liquid.js). */
export function drawGlass(ctx, glass, level, grip, { full, time, mixed } = {}) {
  const { x, y, w, h } = glass;
  const r = Math.min(18, w / 3);
  const top = heightOf(glass, level);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y - 10, w, h + 10, [0, 0, r, r]);
  ctx.fillStyle = css(INK, 0.04);
  ctx.fill();
  ctx.clip();
  if (mixed) mixed.draw(ctx, glass, level, time);
  else drawLiquid(ctx, glass, level, { full, time });
  // the light on the glass
  const light = ctx.createLinearGradient(x, 0, x + w, 0);
  light.addColorStop(0, css(INK, 0.16));
  light.addColorStop(0.18, css(INK, 0.02));
  light.addColorStop(0.8, css(INK, 0));
  light.addColorStop(1, css(INK, 0.1));
  ctx.fillStyle = light;
  ctx.fillRect(x, y - 10, w, h + 10);
  ctx.restore();
  // the surface of the liquid, shining
  ctx.save();
  ctx.globalAlpha *= Math.min(1, 0.25 + 20 * level);
  for (const [wide, colour] of [[11, css(GROWTH, 0.12)], [6, css(GROWTH, 0.25)], [2.5, css(mix(GROWTH, [255, 255, 255], 0.4))]]) {
    ctx.strokeStyle = colour;      // the light around it in wider lines: a shadow is slow on a phone
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(x + 2, top);
    ctx.lineTo(x + w - 2, top);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = css(INK, 0.6);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y - 12);
  ctx.lineTo(x, y + h - r);
  ctx.quadraticCurveTo(x, y + h, x + r, y + h);
  ctx.lineTo(x + w - r, y + h);
  ctx.quadraticCurveTo(x + w, y + h, x + w, y + h - r);
  ctx.lineTo(x + w, y - 12);
  ctx.stroke();
  if (!grip) return;
  const gx = x + w / 2;
  if (grip === 2) {
    ctx.fillStyle = css([254, 172, 158], 0.3);
    ctx.beginPath();
    ctx.arc(gx, top, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = css(INK);
  ctx.strokeStyle = "rgba(0,33,71,0.6)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(gx, top, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgb(0,33,71)";
  for (const up of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(gx, top + up * 9);
    ctx.lineTo(gx - 4.5, top + up * 3);
    ctx.lineTo(gx + 4.5, top + up * 3);
    ctx.closePath();
    ctx.fill();
  }
}

/* The hand on the levels of a canvas. glasses(): the glasses now on it.
   onTake(i) the hand takes glass i; onLevel(i, level) moves its level; onDrop() lets go. */
export function bindLevels(canvas, { glasses, level, onTake, onLevel, onDrop }) {
  let held = null;
  let chosen = 0;           // the glass that the arrow keys move
  const levelAt = (glass, clientY) => {
    const y = clientY - canvas.getBoundingClientRect().top;
    return Math.max(0, Math.min(1, 1 - (y - glass.y) / glass.h));
  };
  canvas.addEventListener("pointerdown", (event) => {
    if (held) return;
    const x = event.clientX - canvas.getBoundingClientRect().left;
    const far = glasses().map((g) => Math.abs(x - (g.x + g.w / 2)) - g.w / 2);
    const i = far.indexOf(Math.min(...far));
    if (far[i] > 30) return;
    canvas.setPointerCapture(event.pointerId);
    held = { i, id: event.pointerId };
    chosen = i;
    onTake(i);
    onLevel(i, levelAt(glasses()[i], event.clientY));
  });
  canvas.addEventListener("pointermove", (event) => {
    if (held && event.pointerId === held.id) onLevel(held.i, levelAt(glasses()[held.i], event.clientY));
  });
  const release = (event) => {
    if (!held || event.pointerId !== held.id) return;
    held = null;
    onDrop();
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("keydown", (event) => {
    const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const up = { ArrowUp: 0.1, ArrowDown: -0.1 }[event.key];
    if (!side && !up) return;
    event.preventDefault();
    chosen = Math.max(0, Math.min(glasses().length - 1, chosen + (side || 0)));
    onTake(chosen);
    if (up) onLevel(chosen, Math.max(0, Math.min(1, level(chosen) + up)));
    onDrop();
  });
}
