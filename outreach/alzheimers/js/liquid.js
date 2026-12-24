/* The liquid of every glass: misfolded proteins, side by side, as many as its level says. They go up and down with the
   surface, and come in and go out through the bottom, where the pipes and the drain are. */
import { css, GROWTH } from "./colour.js";
import { lessMotion } from "./dom.js";
import { drawProtein, proteinPictures } from "./misfold.js";

export const FULL = 300;           // proteins in a full glass
const NEAR = 1.5;                  // from one to the next, in radii of a protein
const SIZES = [2, 4, 7, 11, 16, 24, 36];         // the drawings are made once in these sizes, and shrunk
const made = new Map();

/* The drawings for a protein of this radius. */
export function picturesFor(size) {
  const own = SIZES.find((s) => s >= size) || SIZES[SIZES.length - 1];
  if (!made.has(own)) made.set(own, proteinPictures(own));
  return made.get(own);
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

/* The place of every protein of the liquid, row after row from the surface down: { x, y, angle, share }.
   share: from 0 to 1, how much of it has come in through the bottom. columns: how many there are in a row. */
export function placesIn(glass, level, full = FULL, time = now()) {
  const { x, y, w, h } = glass;
  const apart = Math.sqrt((w * h) / full);
  const columns = Math.max(1, Math.round(w / (1.07 * apart)));
  const wide = w / columns;
  const high = (apart * apart) / wide;
  const size = apart / NEAR;
  const [top, floor] = [y + h * (1 - level), y + h];
  const places = [];
  for (let row = 0; (row + 0.5) * high < level * h; row += 1) {
    for (let k = 0; k < columns; k += 1) {
      const [a, b, c] = [chance(row, k, 1), chance(row, k, 2), chance(row, k, 3)];
      const sway = 0.1 * apart;
      const px = x + (k + 0.5 + (row % 2 ? 0.2 : -0.2)) * wide + (a - 0.5) * 0.3 * apart + sway * Math.sin(1.9 * time + 6.3 * b);
      const py = top + (row + 0.5) * high + (b - 0.5) * 0.3 * apart + sway * Math.sin(1.6 * time + 6.3 * c);
      places.push({
        x: Math.max(x + 0.95 * size, Math.min(x + w - 0.95 * size, px)),
        y: Math.min(py, floor - 0.5 * size),
        angle: 6.3 * c + 0.25 * Math.sin(1.3 * time + 6.3 * a),
        share: Math.max(0, Math.min(1, (floor - top - (row + 0.5) * high) / (0.5 * high))),
      });
    }
  }
  return { places, columns, size };
}

/* The liquid of a glass up to its level. */
export function drawLiquid(ctx, glass, level, { full = FULL, time } = {}) {
  if (level <= 0 || glass.w < 1) return;
  const { places, size } = placesIn(glass, level, full, time);
  ctx.fillStyle = css(GROWTH, 0.16);
  ctx.fillRect(glass.x, glass.y + glass.h * (1 - level), glass.w, glass.h * level);
  const pictures = picturesFor(size);
  for (const p of places) drawProtein(ctx, pictures, true, p.x, p.y, p.angle, size * p.share);
}
