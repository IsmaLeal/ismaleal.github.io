/* Stage 2 · how the 83 glasses of many.js become a dish, in one movement: the eye goes up until it looks at the
   glasses from above, where each one is a disc with the colour of its level; the rows close into a round; and every
   disc splits into smaller and smaller ones, until they are too many to tell apart. The levels do not change
   meanwhile: the protein stays where the reader left it. */
import { concColour, css, INK, mix } from "./colour.js";

const PAGE = [0, 33, 71];          // the colour behind the drawing
const TILT = [0, 1.8];             // seconds: from when to when each part of the movement lasts
const GATHER = [1.4, 3];
const SPLITS = [[3, 3.8], [3.8, 4.5], [4.5, 5.1]];
const FADE = [4.7, 5.8];           // the discs give way to the dish
export const WHOLE = FADE[1];
const FULL = 0.46;                 // the radius of a disc, in distances to the next one

/* How much of a part has gone by, from 0 to 1, slow at both ends. */
function part([from, to], time) {
  const s = Math.max(0, Math.min(1, (time - from) / (to - from)));
  return s * s * (3 - 2 * s);
}

const between = (a, b, s) => a + (b - a) * s;

/* From the square of side 2 to the disc of radius 1, and back. */
const toDisc = (u, v) => [u * Math.sqrt(1 - (v * v) / 2), v * Math.sqrt(1 - (u * u) / 2)];
function toSquare(x, y) {
  const half = (a, b) => {
    const c = 2 + a * a - b * b;
    const d = 2 * Math.SQRT2 * a;
    return (Math.sqrt(Math.max(0, c + d)) - Math.sqrt(Math.max(0, c - d))) / 2;
  };
  return [half(x, y), half(y, x)];
}

/* The level at (u, v) of the square, between the glasses; the places of the last row without a glass take the level
   of the one over them. */
function fieldOf(levels, columns) {
  const rows = Math.ceil(levels.length / columns);
  const of = (i, j) => {
    const k = j * columns + i;
    return levels[k < levels.length ? k : k - columns];
  };
  const place = (s, count) => {
    const at = Math.max(0, Math.min(count - 1, ((s + 1) / 2) * count - 0.5));
    const first = Math.min(count - 2, Math.floor(at));
    return [first, at - first];
  };
  return (u, v) => {
    const [i, a] = place(u, columns);
    const [j, b] = place(v, rows);
    return between(between(of(i, j), of(i + 1, j), a), between(of(i, j + 1), of(i + 1, j + 1), a), b);
  };
}

/* The level of the dish at (x, y) from its centre, in radii. */
export function levelsOfDish(levels, columns) {
  const field = fieldOf(levels, columns);
  return (x, y) => field(...toSquare(x, y));
}

/* The colour of a level seen from above, as in the dish (dishes.js), without anything showing through. */
const seen = (level) => mix(PAGE, concColour(level), Math.min(1, 0.25 + 6 * level));

/* A glass around (x, y), as wide as 2 r and h high, looked at from the side (up = 0) to from above (up = 1). */
function drawTilted(ctx, x, y, r, h, level, up) {
  const angle = (up * Math.PI) / 2;
  const [tall, open] = [h * Math.cos(angle), r * Math.sin(angle)];
  const [top, foot] = [y - tall / 2, y + tall / 2];
  // the foot, which is round when it is looked at from the side too
  const round = Math.min(tall, between(0.35 * r, r, up)) * (1 - up) + open * up;
  const surface = foot - level * tall;
  const body = (from) => {
    ctx.beginPath();
    ctx.moveTo(x - r, from);
    ctx.lineTo(x - r, Math.max(from, foot - round * (1 - up)));
    ctx.ellipse(x, Math.max(from, foot - round * (1 - up)), r, Math.max(0.01, round), 0, Math.PI, 0, true);
    ctx.lineTo(x + r, from);
  };
  const colour = seen(level);
  body(top);
  ctx.fillStyle = css(mix(PAGE, concColour(level), Math.min(0.4, 0.8 * Math.sqrt(level)) * (1 - up)));
  ctx.fill();
  if (level > 0.004) {
    body(surface);
    ctx.fillStyle = css(mix(PAGE, concColour(level), 0.95));
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x, surface, r, Math.max(0.01, open), 0, 0, Math.PI * 2);
  ctx.fillStyle = css(colour, up);
  ctx.fill();
  ctx.strokeStyle = css(mix(PAGE, INK, 0.55));
  ctx.lineWidth = 1.3;
  body(top);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, top, r, Math.max(0.01, open), 0, 0, Math.PI * 2);
  ctx.globalAlpha *= Math.min(1, 4 * up);
  ctx.stroke();
}

/* One moment of the movement. rows: { x0, y0, wide, high, columns, r, h }, where the glasses stand (many.js); dish:
   { x, y, r }; drawDish(): the dish itself. */
export function drawFromAbove(ctx, time, levels, rows, dish, drawPipes, drawDish) {
  const { x0, y0, wide, high, columns } = rows;
  const count = Math.ceil(levels.length / columns);
  const up = part(TILT, time);
  const round = part(GATHER, time);
  const field = fieldOf(levels, columns);
  const at = (u, v) => {
    const [x, y] = toDisc(u, v);
    return [
      between(x0 + ((u + 1) / 2) * columns * wide, dish.x + dish.r * x, round),
      between(y0 + ((v + 1) / 2) * count * high, dish.y + dish.r * y, round),
    ];
  };
  if (up < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - up;
    drawPipes();
    ctx.restore();
  }
  const middle = (i, n) => (2 * (i + 0.5)) / n - 1;
  const size = (n, m) => FULL * 2 * dish.r / Math.max(n, m);
  if (time < SPLITS[0][0]) {
    for (let k = 0; k < columns * count; k += 1) {
      const [u, v] = [middle(k % columns, columns), middle(Math.floor(k / columns), count)];
      const [x, y] = at(u, v);
      const missing = k >= levels.length;            // the last row is not whole: the rest of it comes with the round
      const r = between(rows.r, size(columns, count), round) * (missing ? round : 1);
      if (r < 0.1) continue;
      ctx.save();
      drawTilted(ctx, x, y, r, rows.h, field(u, v), up);
      ctx.restore();
    }
    return;
  }
  const gone = part(FADE, time);
  if (gone < 1) {
    // the longer side of the places splits alone until they are about square
    let [n, m] = [columns, count];
    let split = 0;
    const next = () => [n > 1.5 * m ? n : 2 * n, m > 1.5 * n ? m : 2 * m];
    while (split < SPLITS.length - 1 && time >= SPLITS[split][1]) { [n, m] = next(); split += 1; }
    const [n2, m2] = next();
    const apart = part(SPLITS[split], time);
    const r = between(size(n, m), size(n2, m2), apart);
    const edge = split === 0 ? 0.55 * (1 - apart) : 0;
    ctx.save();
    ctx.globalAlpha = 1 - gone;
    ctx.lineWidth = 1.3;
    for (let j = 0; j < m2; j += 1) {
      const v0 = middle(Math.floor((j * m) / m2), m);
      const v = middle(j, m2);
      for (let i = 0; i < n2; i += 1) {
        const u0 = middle(Math.floor((i * n) / n2), n);
        const u = middle(i, n2);
        const [x, y] = at(between(u0, u, apart), between(v0, v, apart));
        const colour = seen(between(field(u0, v0), field(u, v), apart));
        ctx.fillStyle = css(colour);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        if (!edge) continue;
        ctx.strokeStyle = css(mix(colour, INK, edge));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  if (!gone) return;
  ctx.save();
  ctx.globalAlpha = gone;
  drawDish();
  ctx.restore();
}
