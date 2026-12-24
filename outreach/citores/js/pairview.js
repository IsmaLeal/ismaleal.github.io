/* Two stars that look almost glued together, drawn twice: in a round window, as they are seen from
   the ground, and from the side, with you at the left and each star at its distance. Stage 4 uses it.

   The side view is to scale, the angle included: for a pair 1.5 degrees apart the triangle is so
   thin that it is nearly a line, and all that counts is how far along it each star is.

   createPairView(view, stars) gives an object with
     place(hasDots)               where everything goes on the canvas now: { window, side, dots }
     drawWindow(window, pair, look), drawSide(side, pair, look)
     onSide(side, pair, span, which)   where the near (0) or the far (1) star is on the side view
     headX(side), lengthOf(side)       where your head is there, and the room from it to the edge
     pairOf(i, j)                      the pair of those two stars:
     stars       the near one and the far one; middle: the direction between them
     near, far   the distances of the two stars, in any unit; angle: in degrees
     yours       are you closer to the near one than they are to each other? */
import { clamp, mix, smoothStep, TAU } from './math.js';
import {
  COLOR, THEM, YOU, HEAD_FROM_MIDDLE, atMost, big, dot as drawDot, isSideBySide, label, labelWidth, lyingPerson,
  pencilLine, penStroke, stroke,
} from './draw.js';
import { t } from './i18n.js';
import { add, cameraAt, createStarPainter, normalize, project, turnLooking } from './space.js';

const DEGREE = Math.PI / 180;
const NORTH = [0, 0, 1];
const HOME = [0, 0, 0];
const WINDOW_REACH = 6.5 * DEGREE;     // from the middle of the window to its edge
const WINDOW_SKY = '#001834';
const WINDOW_LARGEST = 215;            // px, its radius
const PERSON = 46;                     // px
const SIDE_ABOVE = 62;                 // px the side view needs over and under its line
const SIDE_BELOW = 64;
const DOTS_HEIGHT = 44;
const WIDE = 1.25;                     // wider than this many times its height, the figure goes side by side
const RAY_ENDS = 0.78;                 // of the reveal: the ray has got to the far star; then, the verdict

export function createPairView(view, stars) {
  const { ctx } = view;
  const paintStars = createStarPainter(stars);
  const at = (i) => [stars.x[i], stars.y[i], stars.z[i]];

  function pairOf(i, j) {
    const [a, b] = stars.distance[i] <= stars.distance[j] ? [i, j] : [j, i];
    return {
      stars: [a, b],
      near: stars.distance[a],
      far: stars.distance[b],
      angle: stars.angle(a, b),
      yours: stars.youAreCloser(a, b),
      middle: normalize(add(normalize(at(a)), normalize(at(b)))),
    };
  }

  function place(hasDots) {
    const { width, height } = view;
    const above = big(SIDE_ABOVE);
    const below = big(SIDE_BELOW) + (hasDots ? DOTS_HEIGHT - 14 : 0);
    if (isSideBySide(width, height, WIDE)) {
      const radius = Math.min(height / 2 - 4, 0.21 * width, atMost(WINDOW_LARGEST));
      const gap = Math.min(40, 0.04 * width);
      const sideWidth = Math.min(width - 2 * radius - gap, atMost(620));
      const left = (width - 2 * radius - gap - sideWidth) / 2;
      const y = clamp(height / 2 + (above - below) / 2, above, height - below);
      const side = { left: left + 2 * radius + gap, width: sideWidth, y };
      return { window: { x: left + radius, y: height / 2, radius }, side, dots: { ...side, y: y + below - 18 } };
    }
    const sideWidth = Math.min(width, atMost(560));
    const radius = Math.max(40, Math.min(width / 2 - 6, (height - above - below) / 2 - 4, atMost(WINDOW_LARGEST)));
    const spare = Math.max(0, height - above - below - 2 * radius - 6);
    const y = height - below - spare / 2;
    const side = { left: (width - sideWidth) / 2, width: sideWidth, y };
    return { window: { x: width / 2, y: 3 + radius + spare / 3, radius }, side, dots: { ...side, y: y + below - 18 } };
  }

  /* ---------- as it is seen from the ground ---------- */

  /* look: light, of the sky, from 0 to 1; color, of the line around the pair; dim, how much weaker
     the far star looks, from 0 to 1; names: write them? apart: write how far apart they look? */
  function drawWindow({ x, y, radius }, pair, { light = 1, color = COLOR.ink, dim = 0, names = false, apart: saysApart = false }) {
    const camera = cameraAt(HOME, turnLooking(pair.middle, NORTH), radius / Math.tan(WINDOW_REACH), x, y);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fillStyle = WINDOW_SKY;
    ctx.fill();
    ctx.clip();
    paintStars(ctx, camera, view.width, view.height, 0.75 * light, 0.5 * light);
    const seen = pair.stars.map((i) => project(camera, at(i)));
    seen.forEach(([sx, sy], order) => {
      const strength = light * (order === 1 ? 1 - 0.55 * dim : 1);
      drawDot(ctx, sx, sy, 9, COLOR.ink, 0.16 * strength);
      drawDot(ctx, sx, sy, order === 1 ? mix(3.8, 2.6, dim) : 3.8, COLOR.ink, strength);
    });
    const [[x0, y0], [x1, y1]] = seen;
    const apart = Math.hypot(x1 - x0, y1 - y0);
    stroke(ctx, { color, width: 1.8, alpha: 0.95 * light }, () => {
      ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, apart / 2 + 14, 15, Math.atan2(y1 - y0, x1 - x0), 0, TAU);
    });
    ctx.restore();
    stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.55 }, () => ctx.arc(x, y, radius, 0, TAU));
    if (names) {
      // one above the pair and one below, whichever star is higher
      const upper = y0 <= y1 ? 0 : 1;
      const reach = 24 + Math.abs(y1 - y0) / 2;
      [upper, 1 - upper].forEach((order, isLower) => {
        label(ctx, stars.name(pair.stars[order]), Math.max((x0 + x1) / 2, labelWidth(ctx, stars.name(pair.stars[order]), 16) / 2 + 3), (y0 + y1) / 2 + (isLower ? reach + big(12) : -reach), {
          size: 16, align: 'center', alpha: light, halo: true,
        });
      });
    }
    if (saysApart) {
      label(ctx, t('s4inSky')(pair.angle), x, Math.min((y0 + y1) / 2 + 22 + Math.abs(y1 - y0) / 2 + big(14), y + radius - 8), {
        size: 16, color, align: 'center', alpha: light, halo: true,
      });
    }
    // in a small window the names of the stars need that place
    if (!names || radius > big(110)) label(ctx, t('s4seen'), x, y - radius + big(20) + 4, { size: 14, italic: true, align: 'center', alpha: 0.75 });
  }

  /* ---------- from the side ---------- */

  const headX = ({ left }) => left + 0.87 * PERSON;
  const lengthOf = (side) => side.left + side.width - 14 - headX(side);

  function onSide(side, pair, span, which) {
    const along = (which === 0 ? pair.near : pair.far) / span * lengthOf(side);
    const slope = (which === 0 ? 1 : -1) * pair.angle * DEGREE / 2;
    return [headX(side) + along * Math.cos(slope), side.y + along * Math.sin(slope)];
  }

  /* Text centred at x, moved as little as needed to stay inside the side view. */
  function write(side, text, x, y, options) {
    const half = labelWidth(ctx, text, options.size) / 2;
    label(ctx, text, clamp(x, side.left + half, side.left + side.width - half), y, { align: 'center', ...options });
  }

  /* look: reveal, from 0, only you and a question, to 1, the whole answer; span: the distance that
     fills the width; names: write the names and the distances? double: show where twice as far as
     the near star is, from 0 to 1. */
  function drawSide(side, pair, { reveal, span, names = false, double = 0 }) {
    const you = [headX(side), side.y];
    const near = onSide(side, pair, span, 0);
    const far = onSide(side, pair, span, 1);
    const length = lengthOf(side);
    label(ctx, t('s4side'), side.left, side.y - big(46), { size: 14, italic: true, alpha: 0.75 });

    // nobody knows yet how far the stars are: two lines that leave, and a question
    if (reveal < 1) {
      for (const slope of [1, -1]) {
        pencilLine(ctx, ...you, you[0] + 0.86 * length, side.y + slope * 0.86 * length * Math.sin(pair.angle * DEGREE / 2),
          COLOR.ink, 0.5 * (1 - reveal));
      }
      label(ctx, '?', you[0] + 0.93 * length, side.y + 9, { size: 28, color: COLOR.a1, align: 'center', alpha: 1 - smoothStep(5 * reveal) });
    }

    const tip = smoothStep(reveal / RAY_ENDS) * pair.far / span;       // how far the ray has got
    const verdict = smoothStep((reveal - RAY_ENDS) / (1 - RAY_ENDS));
    const color = pair.yours ? YOU : THEM;
    if (tip > 0) {
      for (const [star, distance] of [[near, pair.near], [far, pair.far]]) {
        const part = Math.min(1, tip * span / distance);
        stroke(ctx, { color: COLOR.ink, width: 1.3, alpha: 0.7 }, () => {
          ctx.moveTo(...you);
          ctx.lineTo(mix(you[0], star[0], part), mix(you[1], star[1], part));
        });
      }
    }
    if (verdict > 0) {
      const [from, to] = pair.yours ? [you, near] : [near, far];
      penStroke(ctx, [from[0], to[0]], [from[1], to[1]], color, 7, verdict);
    }
    if (double > 0) {
      const x = you[0] + 2 * pair.near / span * length;
      pencilLine(ctx, x, side.y - 20, x, side.y + 20, COLOR.a1, 0.9 * double);
      write(side, t('s4double'), x, side.y - 27, { size: 15, color: COLOR.a1, alpha: double });
    }
    for (const [star, distance] of [[near, pair.near], [far, pair.far]]) {
      const since = tip * span / distance - 1;      // the ray has just gone by it: it lights up
      if (since < 0 && reveal < 1) continue;
      const flash = reveal < 1 ? Math.max(0, 1 - 2 * since) : 0;
      drawDot(ctx, ...star, 10 + 8 * flash, COLOR.ink, 0.14 + 0.2 * flash);
      drawDot(ctx, ...star, 4.6, COLOR.ink);
    }
    lyingPerson(ctx, you[0] + HEAD_FROM_MIDDLE[0] * PERSON, side.y + HEAD_FROM_MIDDLE[1] * PERSON, PERSON, YOU, 1, true);
    label(ctx, t('you'), you[0] - 12, side.y - 15, { size: 16, color: YOU, align: 'center' });

    if (names && verdict > 0) {
      const [i, j] = pair.stars;
      const styleOf = (isShortest) => ({ size: 14, color: isShortest ? color : COLOR.ink, alpha: verdict });
      const words = [pair.near, pair.far].reduce((sum, distance) => sum + labelWidth(ctx, t('fromYou')(distance), 14), 0);
      // stars far apart on the page, with room for the words: both under them; if not, the near one
      // under and the far one over
      const isApart = far[0] - near[0] > 0.45 * side.width && words + 12 < side.width;
      const farY = side.y + (isApart ? big(28) : big(-32));
      write(side, stars.name(i), near[0], side.y + big(28), { size: 15, alpha: verdict });
      write(side, t('fromYou')(pair.near), near[0], side.y + big(45), styleOf(pair.yours));
      write(side, stars.name(j), far[0], farY, { size: 15, alpha: verdict });
      write(side, t('fromYou')(pair.far), far[0], farY + big(17), styleOf(false));
      write(side, t('betweenThem')(stars.between(i, j)), (near[0] + far[0]) / 2, side.y + (isApart ? -14 : big(62)), styleOf(!pair.yours));
    }
  }

  return { pairOf, place, drawWindow, drawSide, onSide, headX, lengthOf };
}
