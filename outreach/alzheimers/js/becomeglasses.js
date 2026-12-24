/* Stage 2 · how the two rooms of crowd.js become the two glasses of vessels.js, in one movement: the rooms part, and
   the gap between them gets longer and thinner until it is the pipe; the well folded proteins go; and the misfolded
   ones, the same ones, fall and settle, each in its place in the liquid. So the level is seen to be how many there are. */
import { css, GROWTH, INK, SPREAD } from "./colour.js";
import { placesIn } from "./liquid.js";
import { drawTurned } from "./misfold.js";
import { text, wordSize } from "./vessel.js";

export const WHOLE = 4;            // seconds that it all takes
// from when to when each part lasts, in seconds: they overlap, so that nothing ever stands still
const PART = [0.2, 2.2];           // the rooms part and take the shape of the glasses
const GO = [0.1, 1.5];             // the well folded ones fade
const FALLS = 1.1;                 // the first ones begin to fall
const SPREAD_OUT = 0.9;            // and the last ones, so much later
const FALL = 1.1;                  // how long each one takes
const SHOW = [3.3, 4];             // the level, its number and the hand on it

const part = ([from, to], time) => {
  const s = Math.max(0, Math.min(1, (time - from) / (to - from)));
  return s * s * (3 - 2 * s);
};
const between = (a, b, s) => a + (b - a) * s;

/* How much of the glasses as they will be is there: they are drawn over this. */
export const shown = (time) => part(SHOW, time);

/* From 0 to 1 and back again, as something that goes to and fro between two walls. */
function bounce(v, wall) {
  const room = 1 - 2 * wall;
  const s = (((v - wall) % (2 * room)) + 2 * room) % (2 * room);
  return wall + (s < room ? s : 2 * room - s);
}

/* Which place of the liquid each misfolded protein goes to: the lowest ones to the bottom, and in every row from left
   to right as they are, so that they do not cross. Gives, for each protein, the number of its place. */
function placesOf(dots, count, columns) {
  const goes = new Map();
  const low = [...dots].sort((a, b) => b.y - a.y);
  const rows = Math.ceil(count / columns);
  for (let n = 0; n < rows; n += 1) {
    const row = low.slice(n * columns, (n + 1) * columns).sort((a, b) => a.x - b.x);
    row.forEach((dot, k) => {
      const across = row.length < columns ? Math.floor(((k + 0.5) * columns) / row.length) : k;
      goes.set(dot, (rows - 1 - n) * columns + across);
    });
  }
  return goes;
}

/* One moment of it. rooms: { x, y, side, high, tall, gap, size, dots, words, tints, drawn, goes }, as crowd.js left them, on this canvas;
   pipe: { y, thick }, that of the glasses. */
export function drawBecoming(ctx, time, rooms, glasses, levels, pipe) {
  const open = part(PART, time);
  const boxes = glasses.map((glass, k) => ({
    x: between(rooms.x + k * rooms.side, glass.x, open), y: between(rooms.y, glass.y, open),
    w: between(rooms.side, glass.w, open), h: between(rooms.high, glass.h, open),
  }));
  const [a, b] = boxes;
  const half = (rooms.high * rooms.gap) / 2;
  const middle = rooms.y + rooms.high / 2;
  const mouth = [between(middle - half, pipe.y - pipe.thick / 2, open), between(middle + half, pipe.y + pipe.thick / 2, open)];

  // the light of each room, as it was
  const words = 1 - part([0, 0.9], time);
  boxes.forEach((box, k) => {
    ctx.fillStyle = css(GROWTH, words * rooms.tints[k]);
    ctx.fillRect(box.x, box.y, box.w, box.h);
  });

  // the walls
  const r = Math.min(18, glasses[0].w / 3) * open;
  const over = 12 * open;
  ctx.strokeStyle = css(INK, 0.6);
  ctx.lineWidth = 1.7;
  const line = (...points) => {
    ctx.beginPath();
    points.forEach((p) => ctx.lineTo(...p));
    ctx.stroke();
  };
  boxes.forEach((box, k) => {
    const [outer, inner, way] = k ? [box.x + box.w, box.x, -1] : [box.x, box.x + box.w, 1];
    const foot = box.y + box.h;
    ctx.beginPath();
    ctx.moveTo(outer, box.y - over);
    ctx.lineTo(outer, foot - r);
    ctx.quadraticCurveTo(outer, foot, outer + way * r, foot);
    ctx.lineTo(inner - way * r, foot);
    ctx.quadraticCurveTo(inner, foot, inner, foot - r);
    ctx.lineTo(inner, Math.min(foot - r, mouth[1]));
    ctx.stroke();
    line([inner, box.y - over], [inner, mouth[0]]);
    ctx.save();
    ctx.globalAlpha *= 1 - part([0.2, 1.1], time);
    line([box.x, box.y], [box.x + box.w, box.y]);
    ctx.restore();
  });
  for (const y of mouth) line([a.x + a.w, y], [b.x, y]);

  // what was written over the rooms
  if (words > 0) {
    rooms.words.counts.forEach((count, k) => text(ctx, String(count), rooms.x + (k + 0.5) * rooms.side, rooms.y - 15, { size: 21, alpha: words }));
    text(ctx, rooms.words.lead, rooms.x + rooms.side, rooms.y - 15 - 1.5 * wordSize(18), { size: 18, colour: SPREAD, alpha: words });
  }

  // the proteins: they go on as they were, more and more slowly, until each one falls to its place
  const run = (1 - Math.exp(-1.2 * time)) / 1.2;
  const well = 1 - part(GO, time);
  boxes.forEach((box, k) => {
    const mine = rooms.dots.filter((dot) => (dot.x < 1 ? 0 : 1) === k);
    const bad = mine.filter((dot) => dot.bad);
    const { places, columns, size } = placesIn(glasses[k], levels[k]);
    // who goes where is worked out once, unless the glasses change their shape
    const kept = rooms.goes[k];
    const goes = kept && kept.count === places.length && kept.columns === columns ? kept.places : placesOf(bad, places.length, columns);
    rooms.goes[k] = { count: places.length, columns, places: goes };
    const rows = Math.max(1, Math.ceil(places.length / columns));
    const now = between(rooms.size, size, open);
    for (const dot of mine) {
      if (!dot.bad && well === 0) continue;
      const u = bounce(dot.x - k + dot.vx * run, 1 / 30);
      const v = bounce((dot.y + dot.vy * run) / rooms.tall, 1 / 30 / rooms.tall);
      let [x, y, angle] = [box.x + u * box.w, box.y + v * box.h, dot.angle];
      ctx.globalAlpha = dot.bad ? 1 : well;
      if (dot.bad) {
        const place = places[goes.get(dot)];
        const above = place ? 1 - Math.floor(goes.get(dot) / columns) / rows : 1;     // the bottom row goes first
        const begins = FALLS + SPREAD_OUT * above;
        const fall = part([begins, begins + FALL], time);
        if (place) {
          x = between(x, place.x, fall);
          y = between(y, place.y, fall * fall);
          angle = between(angle, place.angle, fall);
        } else ctx.globalAlpha = 1 - fall;            // one or two more than the rows of the liquid hold
      }
      drawTurned(ctx, rooms.drawn, dot.bad, x, y, angle, now);
    }
    ctx.globalAlpha = 1;
  });
}
