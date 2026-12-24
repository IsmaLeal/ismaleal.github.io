/* What is in every glass. Where the protein only spreads, misfolded proteins, side by side, as many as its level says:
   they go up and down with the surface, and come in and go out through the bottom, where the pipes are (drawLiquid).
   Where it multiplies, the glass is always full: misfolded ones up to its level and well folded ones over it (Mixed). */
import { css, GROWTH } from "./colour.js";
import { lessMotion } from "./dom.js";
import { drawProtein, proteinPictures } from "./misfold.js";
import { sharpness } from "./vessel.js";

export const FULL = 300;           // proteins in a full glass
const NEAR = 1.5;                  // from one to the next, in radii of a protein
const SIZES = [2, 4, 7, 11, 16, 24, 36];         // the drawings are made once in these sizes, and shrunk
const made = new Map();

const TURNING = 8;                 // drawings of a protein on its way from well folded to misfolded
const SOFT = 0.07;                 // of the glass: those so near the level are on that way

/* The drawings for a protein of this radius: well folded and misfolded; or all those of the way from one to the other. */
export function picturesFor(size, turning = false) {
  const own = SIZES.find((s) => s >= size) || SIZES[SIZES.length - 1];
  const key = turning ? -own : own;
  if (!made.has(key)) {
    const stages = turning ? Array.from({ length: TURNING }, (_, k) => k / (TURNING - 1)) : undefined;
    made.set(key, proteinPictures(own, stages));
  }
  return made.get(key);
}

/* A number from 0 to 1, always the same for the same three. */
function chance(a, b, c) {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

/* The radius of a protein in the glass { w, h }. */
export const sizeIn = ({ w, h }, full = FULL) => Math.sqrt((w * h) / full) / NEAR;

/* Seconds that move them a little; still for a reader who has asked for less motion. */
const now = () => (lessMotion() ? 0 : performance.now() / 1000);

/* How the proteins lie in a glass. All that is measured in glasses is the same for glasses of nearly the same shape, so
   that a glass that changes its size keeps its rows. high: from one row to the next, in glasses. */
function layIn({ w, h }, full) {
  const shape = Math.round(Math.log(w / h) * 20);
  const wide = Math.exp(shape / 20);
  const columns = Math.max(1, Math.round(wide / (1.07 * Math.sqrt(wide / full))));
  const apart = Math.sqrt((w * h) / full);
  return { shape, full, columns, high: columns / full, apart, size: apart / NEAR };
}

/* Protein k of a row: how far it is from the left side of the glass and from the middle of its row, how it is turned,
   and a number of its own. After ROWS rows they begin again. */
const ROWS = 12;
const rowOf = (row) => ((row % ROWS) + ROWS) % ROWS;
function lies({ columns, apart, size }, w, row, k) {
  const r = rowOf(row);
  const x = ((k + 0.5 + (r % 2 ? 0.2 : -0.2)) * w) / columns + (chance(r, k, 1) - 0.5) * 0.3 * apart;
  return {
    x: Math.max(1.1 * size, Math.min(w - 1.1 * size, x)),
    y: (chance(r, k, 3) - 0.5) * 0.3 * apart,
    angle: 6.3 * chance(r, k, 3),
    own: chance(r, k, 2),
  };
}

/* Each row moves a little, on its own. */
function swayOf({ apart }, row, time) {
  const own = 6.3 * chance(rowOf(row), 0, 4);
  return [0.12 * apart * Math.sin(1.9 * time + own), 0.08 * apart * Math.sin(1.6 * time + 2 * own)];
}

/* Whole rows, painted once: hundreds of proteins one by one at every frame are too many for a phone. In one canvas, the
   ROWS rows well folded and then the same ones misfolded; the last ones that were used are kept. */
const HALF = 1.6;                  // from the middle of a row to the edge of its picture, in radii
const KEPT = 24;
const painted = new Map();
function rowsFor(lay, glass) {
  const dpr = sharpness();
  const step = Math.ceil(Math.log(lay.size * dpr) / Math.log(1.2));             // as large as they are drawn, or a little more
  const key = `${lay.shape},${lay.full},${step}`;
  let sheet = painted.get(key);
  if (sheet) painted.delete(key);
  else {
    const scale = 1.2 ** step / lay.size;
    const [across, down] = [Math.ceil((glass.w + 2 * lay.size) * scale), Math.ceil(2 * HALF * lay.size * scale)];
    sheet = { canvas: document.createElement("canvas"), across, down };
    sheet.canvas.width = across;
    sheet.canvas.height = 2 * ROWS * down;
    const ctx = sheet.canvas.getContext("2d");
    const pictures = picturesFor(lay.size * scale / dpr);
    for (let row = 0; row < 2 * ROWS; row += 1) {
      for (let k = 0; k < lay.columns; k += 1) {
        const { x, y, angle } = lies(lay, glass.w, row, k);
        drawProtein(ctx, pictures, row >= ROWS, (x + lay.size) * scale, (row + 0.5) * down + y * scale, angle, lay.size * scale);
      }
    }
    if (painted.size >= KEPT) painted.delete(painted.keys().next().value);
  }
  painted.set(key, sheet);
  return sheet;
}

function drawRow(ctx, { canvas, across, down }, lay, glass, row, bad, y, [dx, dy]) {
  const half = HALF * lay.size;
  ctx.drawImage(canvas, 0, (rowOf(row) + (bad ? ROWS : 0)) * down, across, down,
    glass.x - lay.size + dx, y + dy - half, glass.w + 2 * lay.size, 2 * half);
}

/* The place of every protein of the liquid, row after row from the surface down: { x, y, angle }. columns: how many
   there are in a row. */
export function placesIn(glass, level, full = FULL, time = now()) {
  const lay = layIn(glass, full);
  const places = [];
  for (let row = 0; (row + 0.5) * lay.high < level; row += 1) {
    const middle = glass.y + glass.h * (1 - level + (row + 0.5) * lay.high);
    const [dx, dy] = swayOf(lay, row, time);
    for (let k = 0; k < lay.columns; k += 1) {
      const { x, y, angle } = lies(lay, glass.w, row, k);
      places.push({ x: glass.x + x + dx, y: Math.min(middle + y + dy, glass.y + glass.h - 0.5 * lay.size), angle });
    }
  }
  return { places, columns: lay.columns, size: lay.size };
}

/* The liquid of a glass up to its level. */
export function drawLiquid(ctx, glass, level, { full = FULL, time = now() } = {}) {
  if (level <= 0 || glass.w < 1) return;
  const { x, y, w, h } = glass;
  const lay = layIn(glass, full);
  ctx.fillStyle = css(GROWTH, 0.16);
  ctx.fillRect(x, y + h * (1 - level), w, h * level);
  if (0.5 * lay.high >= level) return;
  const sheet = rowsFor(lay, glass);
  for (let row = 0; (row + 0.5) * lay.high < level; row += 1) {
    const up = level - (row + 0.5) * lay.high;         // over the bottom of the glass
    const sway = swayOf(lay, row, time);
    if (up >= 0.5 * lay.high) { drawRow(ctx, sheet, lay, glass, row, true, y + h * (1 - up), sway); continue; }
    // the lowest row is still coming in through the bottom
    const pictures = picturesFor(lay.size);
    for (let k = 0; k < lay.columns; k += 1) {
      const p = lies(lay, w, row, k);
      drawProtein(ctx, pictures, true, x + p.x + sway[0], Math.min(y + h * (1 - up) + p.y + sway[1], y + h - 0.5 * lay.size), p.angle,
        (lay.size * up) / (0.5 * lay.high));
    }
  }
}

/* A glass where the protein multiplies. The well folded ones that the level reaches misfold where they are. When it goes
   down, no protein folds well again: all of them go down, the misfolded ones out through the bottom, and new well folded
   ones come in at the top. */
export class Mixed {
  constructor() {
    this.gone = 0;                 // how much has gone out through the bottom, in glasses
    this.level = null;             // when it was last drawn
    this.owed = 0;                 // what has gone out since then
  }

  /* So much goes out, in glasses, also when the level stays where it is. */
  drain(much) {
    this.owed += much;
  }

  /* The glass of another drawing goes on in this one. */
  goOnFrom({ gone, level }) {
    this.gone = gone;
    this.level = level;
    this.owed = 0;
  }

  draw(ctx, glass, level, time = now()) {
    const { x, y, w, h } = glass;
    if (w < 1) return;
    const reach = level * (1 + SOFT);
    if (this.level !== null) this.gone += Math.max(this.owed, this.level * (1 + SOFT) - reach);
    this.level = level;
    this.owed = 0;
    const lay = layIn(glass, FULL);
    const { high, size } = lay;
    const sheet = rowsFor(lay, glass);
    const pictures = picturesFor(size, true);
    ctx.fillStyle = css(GROWTH, 0.16);
    ctx.fillRect(x, y + h * (1 - level), w, h * level);
    const seen = ctx.globalAlpha;
    const turnedAt = (up) => Math.max(0, Math.min(1, (reach - Math.max(0, up)) / SOFT));
    for (let row = Math.floor(this.gone / high); (row + 0.5) * high < this.gone + 1; row += 1) {
      const up = (row + 0.5) * high - this.gone;       // over the bottom of the glass
      const share = Math.max(0, Math.min(1, up / (0.5 * high), (1 - up) / (0.5 * high)));
      if (share === 0) continue;
      const sway = swayOf(lay, row, time);
      const middle = y + h * (1 - up);
      const [most, least] = [turnedAt(up - 0.5 * high), turnedAt(up + 0.5 * high)];
      if (share === 1 && most === least) {             // all of the row are alike
        ctx.globalAlpha = seen * (0.6 + 0.4 * most);
        drawRow(ctx, sheet, lay, glass, row, most === 1, middle, sway);
        continue;
      }
      for (let k = 0; k < lay.columns; k += 1) {
        const p = lies(lay, w, row, k);
        const turned = turnedAt(up + (p.own - 0.5) * high);
        ctx.globalAlpha = seen * (0.6 + 0.4 * turned);
        drawProtein(ctx, pictures, Math.round(turned * (TURNING - 1)), x + p.x + sway[0], Math.min(middle + p.y + sway[1], y + h - 0.5 * size),
          p.angle, size * share);
      }
    }
    ctx.globalAlpha = seen;
  }
}
