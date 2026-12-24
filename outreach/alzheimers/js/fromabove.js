/* Stage 2 · how the 83 glasses of many.js become a dish, in one movement of the eye, without a stop: while it goes up
   until it looks at the glasses from above, where each one is a disc with the colour of its level, it goes away from
   them, so that they get smaller and more and more of them come into sight, until they are too many to tell apart.
   The protein does not wait for them to pass: it stays around the place where the reader left it. */
import { concColour, css, GROWTH, INK, mix } from "./colour.js";
import { drawLiquid } from "./liquid.js";
import { sharpness } from "./vessel.js";

const PAGE = [0, 33, 71];          // the colour behind the drawing
export const WHOLE = 5;            // seconds that it all takes
// from when to when each part lasts, in seconds: all of them overlap, so that nothing ever stands still
const RISE = [0, 3];               // from the side to from above
const AWAY = [0.3, 5];             // the glasses get smaller
const GATHER = [0.3, 3.4];         // the protein goes to its place in the dish
const MORE = [0.6, 2.2];           // the new glasses come out
const FADE = [2.9, 4.9];           // the glasses give way to the dish
const ACROSS = 22;                 // glasses in the radius of the dish at the end
const FULL = 0.48;                 // the radius of a glass at the end, in distances to the next one
const ROUND = 0.55;                // how far the protein of a glass reaches in the dish, in distances between glasses

/* How much of a part has gone by, from 0 to 1, slow at both ends. */
function part([from, to], time) {
  const s = Math.max(0, Math.min(1, (time - from) / (to - from)));
  return s * s * (3 - 2 * s);
}

const between = (a, b, s) => a + (b - a) * s;

/* The levels between the glasses, at the place (i, j) counted in glasses from the first one: `own` goes in straight
   lines from each glass to the next, and `soft` is round. */
function fieldsOf(levels, columns) {
  const of = (i, j) => {
    const k = j * columns + i;
    return i >= 0 && i < columns && j >= 0 && k < levels.length ? levels[k] : 0;      // there is nothing around them
  };
  return {
    own(i, j) {
      const [a, b] = [Math.floor(i), Math.floor(j)];
      return between(between(of(a, b), of(a + 1, b), i - a), between(of(a, b + 1), of(a + 1, b + 1), i - a), j - b);
    },
    /* tall: the distance between two rows, in distances between two columns. */
    soft(i, j, tall) {
      const reach = 2 * (ROUND * Math.sqrt(tall)) ** 2;
      const [a, b] = [Math.round(i), Math.round(j)];
      let [sum, all] = [0, 0];
      for (let n = b - 2; n <= b + 2; n += 1) {
        for (let m = a - 2; m <= a + 2; m += 1) {
          const weight = Math.exp(-((m - i) ** 2 + ((n - j) * tall) ** 2) / reach);
          sum += weight * of(m, n);
          all += weight;
        }
      }
      return all ? sum / all : 0;
    },
  };
}

/* How much smaller the 83 glasses are in the dish, so that all of them fit in it. */
const fitOf = ({ wide, high, columns }, count, r) => (2 * r) / Math.hypot(columns * wide, Math.ceil(count / columns) * high);

/* The level of the dish at (x, y) from its centre, in radii. */
export function levelsOfDish(levels, rows) {
  const { wide, high, columns } = rows;
  const { soft } = fieldsOf(levels, columns);
  const count = Math.ceil(levels.length / columns);
  const reach = 1 / fitOf(rows, levels.length, 1);
  return (x, y) => soft((x * reach) / wide + (columns - 1) / 2, (y * reach) / high + (count - 1) / 2, high / wide);
}

/* The colour of a level seen from above, as in the dish (dishes.js), without anything showing through. */
const seen = (level) => mix(PAGE, concColour(level), Math.min(1, 0.25 + 6 * level));

/* A glass around (x, y), as wide as 2 r and h high, looked at from the side (up = 0) to from above (up = 1). */
function drawTilted(ctx, x, y, r, h, level, up, edge) {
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
  body(top);
  // from the side the liquid is proteins, as in the glasses; from above, the colour of its level, as in the dish
  const colour = mix(GROWTH, concColour(level), up);
  ctx.fillStyle = css(mix(PAGE, colour, Math.min(0.4, 0.8 * Math.sqrt(level)) * (1 - up)));
  ctx.fill();
  if (level > 0.004) {
    body(surface);
    ctx.fillStyle = css(colour, 0.95 * up);
    ctx.fill();
    const near = 1 - 2 * up;
    if (near > 0 && level > 0.01) {
      ctx.save();
      ctx.clip();
      ctx.globalAlpha *= near;
      drawLiquid(ctx, { x: x - r, y: top, w: 2 * r, h: tall }, level);
      ctx.restore();
    }
  }
  ctx.beginPath();
  ctx.ellipse(x, surface, r, Math.max(0.01, open), 0, 0, Math.PI * 2);
  ctx.fillStyle = css(seen(level), up);
  ctx.fill();
  ctx.strokeStyle = css(mix(PAGE, INK, edge));
  ctx.lineWidth = 1.3;
  body(top);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, top, r, Math.max(0.01, open), 0, 0, Math.PI * 2);
  ctx.globalAlpha *= Math.min(1, 4 * up);
  ctx.stroke();
}

/* From above there are more than a thousand glasses, and each one is a copy of one of these discs, of radius r, in a
   row: one for each shade of the scale, with more of them among the low levels, where the colour changes fastest. */
const SHADES = 40;
const shadeOf = (level) => Math.round(Math.sqrt(Math.max(0, Math.min(1, level))) * (SHADES - 1));
let sheet = null;
function paintDiscs(r, edge) {
  sheet = sheet || document.createElement("canvas");
  const dpr = sharpness();
  const side = Math.ceil(2 * (r + 1.5) * dpr);
  sheet.width = side * SHADES;
  sheet.height = side;
  const ctx = sheet.getContext("2d");
  const scale = side / (2 * (r + 1.5));
  ctx.lineWidth = 1.3 * scale;
  for (let n = 0; n < SHADES; n += 1) {
    ctx.beginPath();
    ctx.arc((n + 0.5) * side, side / 2, r * scale, 0, Math.PI * 2);
    ctx.fillStyle = css(seen((n / (SHADES - 1)) ** 2));
    ctx.fill();
    ctx.strokeStyle = css(mix(PAGE, INK, edge), Math.min(1, edge / 0.1));
    ctx.stroke();
  }
  return sheet;
}

/* One moment of the movement. rows: { x0, y0, wide, high, columns, r, h }, where the glasses stood (many.js); dish:
   { x, y, r }; drawPipes(), where the glasses stood; drawDish(): the dish itself. */
export function drawFromAbove(ctx, time, levels, rows, dish, drawPipes, drawDish) {
  const { x0, y0, wide, high, columns } = rows;
  const count = Math.ceil(levels.length / columns);
  const up = part(RISE, time);
  const away = part(AWAY, time);
  const gather = part(GATHER, time);
  const more = part(MORE, time);
  const fade = part(FADE, time);
  const { own, soft } = fieldsOf(levels, columns);

  // the protein: its middle, and its size compared with that on the glasses
  const [cx, cy] = [x0 + (columns * wide) / 2, y0 + (count * high) / 2];
  const size = fitOf(rows, levels.length, dish.r) ** gather;
  const [mx, my] = [between(cx, dish.x, gather), between(cy, dish.y, gather)];
  // the glasses: they get smaller around the fullest one, which stays with its protein
  const fullest = levels.indexOf(Math.max(...levels));
  const [fi, fj] = [fullest % columns, Math.floor(fullest / columns)];
  const [ax, ay] = [x0 + (fi + 0.5) * wide, y0 + (fj + 0.5) * high];
  const [px, py] = [mx + size * (ax - cx), my + size * (ay - cy)];
  const small = (dish.r / ACROSS / wide) ** away;
  const flat = (wide / high) ** away;                      // the rows end as close as the columns
  const [dx, dy] = [wide * small, high * small * flat];
  const r = between(rows.r, FULL * wide, away) * small;
  const edge = 0.55 * Math.max(0, Math.min(1, (r - 1.5) / 6));

  if (fade > 0) {
    ctx.save();
    ctx.globalAlpha = fade;
    drawDish();
    ctx.restore();
  }
  if (fade === 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - fade;
  if (up < 1) {
    ctx.save();
    ctx.globalAlpha *= 1 - up;
    ctx.translate(px, py);
    ctx.scale(small, small * flat);
    ctx.translate(-ax, -ay);
    drawPipes();
    ctx.restore();
  }
  const discs = up < 1 ? null : paintDiscs(r, edge);
  const rim = Math.max(12, dish.r * 0.12);                 // near the edge of the dish the glasses are smaller
  const first = (at, middle, step) => Math.floor((middle - dish.r - at) / step);
  const last = (at, middle, step) => Math.ceil((middle + dish.r - at) / step);
  const [i0, i1] = [Math.min(-fi, first(px, dish.x, dx)), Math.max(columns - 1 - fi, last(px, dish.x, dx))];
  const [j0, j1] = [Math.min(-fj, first(py, dish.y, dy)), Math.max(count - 1 - fj, last(py, dish.y, dy))];
  for (let j = j0; j <= j1; j += 1) {
    for (let i = i0; i <= i1; i += 1) {
      const [x, y] = [px + i * dx, py + j * dy];
      const inside = Math.max(0, Math.min(1, (dish.r - Math.hypot(x - dish.x, y - dish.y)) / rim));
      const [a, b] = [i + fi, j + fj];
      const first83 = a >= 0 && a < columns && b >= 0 && b * columns + a < levels.length;
      const much = first83 ? between(1, inside, away) : inside * more;
      if (much * r < 0.2) continue;
      // the place of this glass among the 83, for the protein
      const [u, v] = [(((x - mx) / size + cx) - x0) / wide - 0.5, (((y - my) / size + cy) - y0) / high - 0.5];
      const level = between(own(u, v), soft(u, v, high / wide), gather);
      if (up < 1) {
        ctx.save();
        drawTilted(ctx, x, y, r * much, rows.h * small * flat * much, level, up, edge);
        ctx.restore();
        continue;
      }
      const side = 2 * (r + 1.5) * much;
      const cut = discs.height;
      ctx.drawImage(discs, shadeOf(level) * cut, 0, cut, cut, x - side / 2, y - side / 2, side, side);
    }
  }
  ctx.restore();
}
