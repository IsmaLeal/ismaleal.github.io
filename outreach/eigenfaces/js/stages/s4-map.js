/* Stage 4 · the map of a pair of dots, and the arrow that turns over it.
   A map is a square: across, the brightness of the first dot of the pair; up, the brightness of
   the second; each from black (0) to white (1). Every face is a point of the map, and many faces
   make a cloud. The cloud has a shape, long one way and narrow the other: a pencil oval outlines
   it, with its long side and its short side. An arrow through the middle of the cloud catches
   the shadow of every point: the place on the arrow straight across from the point, as if a
   lamp shone square onto the arrow. The shadows spread the most when the arrow lies along the
   long side.

   Here are the arithmetic of a cloud and the drawing of a map; s4-directions.js tells the story.
   Angles are in radians, measured on the map: 0 points right (first dot brighter), π/2 up. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, stroke, fillRect, outlineRect, pencilLine, arrow, dot, label, labelWidth,
} from '../draw.js';

const STRIP = 8;              // px, the black-to-white strip along the bottom and the left side
const STRIP_GAP = 5;          // px between the square and a strip
const AXIS_NAME = 16;         // px for the name of an axis, beyond its strip
export const AXIS_ROOM = STRIP_GAP + STRIP + AXIS_NAME;   // px a map needs below and at its left
export const TITLE_ROOM = 24;  // px a map needs above it, for its title
const POINT = 2;              // px, the side of the square that draws a point
const SHADOW = 7;             // px, half the length of the tick that draws a shadow
const SHADOW_ALPHA = 0.07;    // a single shadow is faint; where many fall, they add up
const ARROW_INSET = 0.04;     // the arrow stops this far, in brightness, inside the square
const OVAL_SPREADS = 2;       // the oval reaches this many times the spread of the shadows
const OVAL_POINTS = 72;       // points of the line that draws the oval
const SMALL_MAP = 200;        // px: on a smaller map the names of the oval's sides are smaller,
                              // and the arrow thicker
const ROOMIER = 10;           // px more room beyond the lower end of the short side that takes
                              // those names there
export const ARROW_COLOR = COLOR.a3;
export const SHADOW_COLOR = COLOR.curve;

/* ---------- the arithmetic of a cloud ---------- */

/* points: [[first, second], …], brightnesses from 0 to 1. Returns:
     points       the same array
     centre       [first, second], the middle of the cloud (the average point)
     bestAngle    the direction of the long side of the cloud: the arrow at this angle
                  catches the most spread-out shadows. It points up and to the right when the
                  two dots grow lighter together.
     spreadAt(angle)   how spread out the shadows are on an arrow at that angle: their standard
                  deviation, in brightness
     bestSpread   spreadAt(bestAngle)
   bestAngle is the direction of the eigenvector of the largest eigenvalue of the 2 x 2
   covariance matrix [[xx, xy], [xy, yy]]: ½ atan2(2 xy, xx - yy). */
export function describeCloud(points) {
  let first = 0;
  let second = 0;
  for (const [a, b] of points) {
    first += a;
    second += b;
  }
  first /= points.length;
  second /= points.length;
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (const [a, b] of points) {
    xx += (a - first) ** 2;
    xy += (a - first) * (b - second);
    yy += (b - second) ** 2;
  }
  xx /= points.length;
  xy /= points.length;
  yy /= points.length;
  const spreadAt = (angle) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return Math.sqrt(Math.max(0, xx * cos * cos + 2 * xy * cos * sin + yy * sin * sin));
  };
  const bestAngle = 0.5 * Math.atan2(2 * xy, xx - yy);
  return { points, centre: [first, second], bestAngle, spreadAt, bestSpread: spreadAt(bestAngle) };
}

/* The difference between two angles of a line (an arrow and its reverse catch the same
   shadows), from -π/2 to π/2. */
export function lineGap(angle, other) {
  const gap = (angle - other) % Math.PI;
  if (gap > Math.PI / 2) return gap - Math.PI;
  if (gap < -Math.PI / 2) return gap + Math.PI;
  return gap;
}

/* How far along the arrow, in brightness, from the centre of the cloud, a point of the map is:
   where its shadow falls. Negative behind the centre. */
export function shadowOf(cloud, angle, [a, b]) {
  return (a - cloud.centre[0]) * Math.cos(angle) + (b - cloud.centre[1]) * Math.sin(angle);
}

/* The point of the map that is `along` brightness from the centre, along the arrow. */
export function pointAlong(cloud, angle, along) {
  return [
    cloud.centre[0] + along * Math.cos(angle),
    cloud.centre[1] + along * Math.sin(angle),
  ];
}

/* Where the arrow starts and ends, as distances along it from the centre: it crosses the whole
   square, but for ARROW_INSET at each side. Returns [tail, head]. */
export function arrowReach(cloud, angle) {
  const direction = [Math.cos(angle), Math.sin(angle)];
  let tail = -Infinity;
  let head = Infinity;
  direction.forEach((step, axis) => {
    if (Math.abs(step) < 1e-9) return;
    const low = (ARROW_INSET - cloud.centre[axis]) / step;
    const high = (1 - ARROW_INSET - cloud.centre[axis]) / step;
    tail = Math.max(tail, Math.min(low, high));
    head = Math.min(head, Math.max(low, high));
  });
  return [tail, head];
}

/* ---------- a map on the canvas ---------- */

/* A map: { left, top, size } in px, the square; pair: the dots it maps, as
   { names: [first, second], colors: [first, second], title }. */
export function toCanvas(map, [a, b]) {
  return [map.left + a * map.size, map.top + (1 - b) * map.size];
}

/* The point of the map under a position on the canvas, held inside the square. */
export function fromCanvas(map, x, y) {
  return [clamp((x - map.left) / map.size, 0, 1), clamp(1 - (y - map.top) / map.size, 0, 1)];
}

export function isOverMap(map, x, y, margin) {
  return x > map.left - margin && x < map.left + map.size + margin
    && y > map.top - margin && y < map.top + map.size + margin;
}

/* A strip that goes from black to white: across (left to right) or up (bottom to top). */
function drawStrip(ctx, x, y, width, height, across) {
  const shading = across
    ? ctx.createLinearGradient(x, 0, x + width, 0)
    : ctx.createLinearGradient(0, y + height, 0, y);
  shading.addColorStop(0, '#000000');
  shading.addColorStop(1, '#ffffff');
  ctx.save();
  ctx.fillStyle = shading;
  ctx.fillRect(x, y, width, height);
  ctx.restore();
}

/* A label turned by `angle` radians on the canvas (negative turns it anticlockwise). */
function turnedLabel(ctx, text, x, y, angle, options) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  label(ctx, text, 0, 0, options);
  ctx.restore();
}

/* The square, the strips that say which way each dot grows brighter, the name of each axis,
   the line where the two dots are equally bright, and the title above.
   axisName(name): the name of the axis of the dot with that name. */
export function drawMapFrame(ctx, map, pair, axisName) {
  const { left, top, size } = map;
  const bottom = top + size;
  outlineRect(ctx, left, top, size, size, { color: COLOR.ink, alpha: 0.25, width: 1 });
  drawStrip(ctx, left, bottom + STRIP_GAP, size, STRIP, true);
  drawStrip(ctx, left - STRIP_GAP - STRIP, top, STRIP, size, false);
  const nameLook = { size: 13, align: 'center', alpha: 0.95 };
  label(ctx, axisName(pair.names[0]), left + size / 2, bottom + AXIS_ROOM - 2, {
    ...nameLook, color: pair.colors[0],
  });
  turnedLabel(ctx, axisName(pair.names[1]), left - AXIS_ROOM + 12, top + size / 2, -Math.PI / 2, {
    ...nameLook, color: pair.colors[1],
  });
  label(ctx, pair.title, left + size / 2, top - 9, { size: 14, align: 'center', alpha: 0.9 });

  pencilLine(ctx, left, bottom, left + size, top, COLOR.ink, 0.45);
}

/* The name of the line of equal brightness, over the points, just above the line near the
   dark corner, where faces are few. */
export function nameSameLine(ctx, map, text) {
  const { left, top, size } = map;
  const name = nameOf(ctx, text, 12, true);
  const along = Math.max(0.14, 26 / size);
  const aside = (name.halfHeight + 1) / Math.SQRT2;
  writeAlong(ctx, map, name, [left + size * along - aside, top + size * (1 - along) - aside],
    [Math.SQRT1_2, -Math.SQRT1_2], COLOR.ink, 0.75);
}

/* A name to write along a line of the figure, on a patch of background so that it reads over
   the points: { text, size, italic, halfWidth, halfHeight }, the half sides of the patch in
   px. */
function nameOf(ctx, text, size, italic = false) {
  const halfWidth = labelWidth(ctx, text, size) / 2 + 3;
  return { text, size, italic, halfWidth, halfHeight: 0.65 * size };
}

/* Writes a name (see nameOf) with its middle at `at`, turned along the unit `step` but never
   upside down, and moved as little as needed for its patch to stay inside the square. */
function writeAlong(ctx, map, name, at, step, color, alpha) {
  const { halfWidth, halfHeight } = name;
  const [across, down] = step.map(Math.abs);
  const reach = [across * halfWidth + down * halfHeight, down * halfWidth + across * halfHeight];
  const x = clamp(at[0], map.left + reach[0] + 1, map.left + map.size - reach[0] - 1);
  const y = clamp(at[1], map.top + reach[1] + 1, map.top + map.size - reach[1] - 1);
  let angle = Math.atan2(step[1], step[0]);
  if (angle > Math.PI / 2) angle -= Math.PI;
  if (angle <= -Math.PI / 2) angle += Math.PI;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  fillRect(ctx, -halfWidth, -halfHeight, 2 * halfWidth, 2 * halfHeight, COLOR.bg, 0.85 * alpha);
  label(ctx, name.text, 0, 0, {
    size: name.size, italic: name.italic, align: 'center', base: 'middle', color, alpha,
  });
  ctx.restore();
}

/* How far, in px, the square goes on from `from` in the direction of the unit `step`. */
function roomBeyond(map, from, step) {
  const room = [Infinity];
  [0, 1].forEach((axis) => {
    const low = axis === 0 ? map.left : map.top;
    if (step[axis] > 1e-9) room.push((low + map.size - from[axis]) / step[axis]);
    if (step[axis] < -1e-9) room.push((low - from[axis]) / step[axis]);
  });
  return Math.min(...room);
}

/* Where the oval of a cloud is drawn on a map (see drawOval):
     at(alongLong, alongShort)   the point of the canvas so far, in brightness, from the middle
                                 of the cloud along its long side and along its short side
     longReach, shortReach       how far the oval reaches along each, in brightness
     long, short                 the upper end of each side, as upperEnd returns it */
function ovalOf(map, cloud) {
  const longAngle = cloud.bestAngle;
  const shortAngle = longAngle + Math.PI / 2;
  const at = (alongLong, alongShort) => toCanvas(map, [
    cloud.centre[0] + alongLong * Math.cos(longAngle) + alongShort * Math.cos(shortAngle),
    cloud.centre[1] + alongLong * Math.sin(longAngle) + alongShort * Math.sin(shortAngle),
  ]);
  const longReach = OVAL_SPREADS * cloud.bestSpread;
  const shortReach = OVAL_SPREADS * cloud.spreadAt(shortAngle);
  const middle = at(0, 0);
  return {
    at, longReach, shortReach,
    long: upperEnd(middle, at(longReach, 0)),
    short: upperEnd(middle, at(0, shortReach)),
  };
}

/* Of the two ends of a side through `middle` (one end is given), the one higher on the
   canvas, or the right one if they are level: { end, length: from the middle, in px,
   step: the unit step on the canvas from the middle towards it }. */
function upperEnd(middle, [x, y]) {
  const other = [2 * middle[0] - x, 2 * middle[1] - y];
  const isUpper = Math.abs(y - other[1]) > 1 ? y < other[1] : x > other[0];
  const end = isUpper ? [x, y] : other;
  const across = end[0] - middle[0];
  const down = end[1] - middle[1];
  const length = Math.hypot(across, down) || 1;
  return { end, length, step: [across / length, down / length] };
}

/* A line over the cloud: first a wider one in the colour of the background, so that it reads
   over the points. */
function strokeOverCloud(ctx, style, buildPath) {
  stroke(ctx, { ...style, color: COLOR.bg, alpha: 0.7 * style.alpha, width: style.width + 3 },
    buildPath);
  stroke(ctx, style, buildPath);
}

/* The shape of the cloud: a pencil oval around most of its points (OVAL_SPREADS times the
   spread of the shadows each way), and across it its two sides: the long side, along
   bestAngle, and the short side, square to it. nameOvalSides names them.
   alpha: from 0 to 1, to fade it in. longColor: of the long side. */
export function drawOval(ctx, map, cloud, { alpha = 1, longColor = COLOR.ink } = {}) {
  const { at, longReach, shortReach } = ovalOf(map, cloud);
  ctx.save();
  ctx.beginPath();
  ctx.rect(map.left, map.top, map.size, map.size);
  ctx.clip();
  const ovalLook = { color: COLOR.ink, alpha, width: 1.8, dash: [7, 4, 1.4, 4] };
  strokeOverCloud(ctx, ovalLook, () => {
    for (let i = 0; i <= OVAL_POINTS; i++) {
      const turn = TAU * i / OVAL_POINTS;
      const [x, y] = at(longReach * Math.cos(turn), shortReach * Math.sin(turn));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  });
  const drawSide = (from, to, color) => {
    strokeOverCloud(ctx, { color, alpha, width: 1.8, dash: [6, 4] }, () => {
      ctx.moveTo(...from);
      ctx.lineTo(...to);
    });
  };
  drawSide(at(-longReach, 0), at(longReach, 0), longColor);
  drawSide(at(0, -shortReach), at(0, shortReach), COLOR.ink);
  ctx.restore();
}

/* The names of the two sides of the oval, both towards the end of the short side with more
   room beyond it (the upper end, unless the other has clearly more): the short side's beyond
   that end; the long side's beside the upper half of the long side, just out of the oval,
   and far enough along not to touch the other name. Each stays inside the square.
   names: [long side, short side]; alpha and longColor as in drawOval. */
export function nameOvalSides(ctx, map, cloud, names, { alpha = 1, longColor = COLOR.ink } = {}) {
  const { at, long, short } = ovalOf(map, cloud);
  const middle = at(0, 0);
  const textSize = map.size < SMALL_MAP ? 11 : 13;
  const [longName, shortName] = names.map((text) => nameOf(ctx, text, textSize));
  const lowerEnd = {
    end: short.end.map((value, axis) => 2 * middle[axis] - value),
    step: short.step.map((value) => -value),
  };
  const isLowerRoomier = roomBeyond(map, lowerEnd.end, lowerEnd.step)
    > roomBeyond(map, short.end, short.step) + ROOMIER;
  const { end, step } = isLowerRoomier ? lowerEnd : short;

  const shortGap = shortName.halfWidth + 5;
  writeAlong(ctx, map, shortName, end.map((value, axis) => value + shortGap * step[axis]), step,
    COLOR.ink, alpha);
  const along = Math.max(0.5 * long.length, longName.halfWidth + shortName.halfHeight + 4);
  const aside = short.length + longName.halfHeight + 3;
  writeAlong(ctx, map, longName,
    middle.map((value, axis) => value + along * long.step[axis] + aside * step[axis]),
    long.step, longColor, alpha);
}

/* The first `count` points of the cloud, as small squares. */
export function drawPoints(ctx, map, points, count) {
  ctx.save();
  ctx.fillStyle = COLOR.ink;
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < Math.min(count, points.length); i++) {
    const [x, y] = toCanvas(map, points[i]);
    ctx.fillRect(x - POINT / 2, y - POINT / 2, POINT, POINT);
  }
  ctx.restore();
}

/* One point picked out: a ring around it. */
export function ringPoint(ctx, map, point, color) {
  const [x, y] = toCanvas(map, point);
  stroke(ctx, { color, width: 2 }, () => ctx.arc(x, y, 7, 0, 2 * Math.PI));
  dot(ctx, x, y, 2.5, color);
}

/* The address of a point: from the strip at the bottom, a line up as far as the brightness of
   the second dot, and from the strip at the left, a line across as far as the brightness of the
   first, each in the colour of its dot, each with a mark on its strip. growth, from 0 to 1: how
   far the lines have grown; at 1 they meet at the point. */
export function drawAddress(ctx, map, pair, [a, b], growth) {
  const [x, y] = toCanvas(map, [a, b]);
  const bottom = map.top + map.size;
  const look = (color) => ({ color, alpha: 0.9, width: 1.5, dash: [4, 3] });
  stroke(ctx, look(pair.colors[0]), () => {
    ctx.moveTo(x, bottom + STRIP_GAP + STRIP);
    ctx.lineTo(x, bottom + (y - bottom) * growth);
  });
  stroke(ctx, look(pair.colors[1]), () => {
    ctx.moveTo(map.left - STRIP_GAP - STRIP, y);
    ctx.lineTo(map.left + (x - map.left) * growth, y);
  });
  dot(ctx, x, bottom + STRIP_GAP + STRIP / 2, 3.5, pair.colors[0]);
  dot(ctx, map.left - STRIP_GAP - STRIP / 2, y, 3.5, pair.colors[1]);
}

/* The arrow at `angle` through the centre of the cloud, and on it the shadow of every point.
   rayPoints: indices of a few points that also get the line from the point to its shadow, so
   that the reader sees what a shadow is. Returns the head of the arrow on the canvas, [x, y]. */
export function drawArrowWithShadows(ctx, map, cloud, angle, rayPoints) {
  const [tail, head] = arrowReach(cloud, angle);
  const [centreX, centreY] = toCanvas(map, cloud.centre);
  const [tailX, tailY] = toCanvas(map, pointAlong(cloud, angle, tail));
  const [headX, headY] = toCanvas(map, pointAlong(cloud, angle, head));
  arrow(ctx, tailX, tailY, headX, headY, ARROW_COLOR, map.size < SMALL_MAP ? 3.2 : 2.4);

  for (const index of rayPoints) {
    const point = cloud.points[index];
    const [x, y] = toCanvas(map, point);
    const shadow = pointAlong(cloud, angle, shadowOf(cloud, angle, point));
    const [shadowX, shadowY] = toCanvas(map, shadow);
    stroke(ctx, { color: SHADOW_COLOR, alpha: 0.85, width: 1.2, dash: [3, 3] }, () => {
      ctx.moveTo(x, y);
      ctx.lineTo(shadowX, shadowY);
    });
    dot(ctx, x, y, 3, COLOR.ink);
  }

  // turned so that the arrow runs along x: a shadow is then a thin upright rectangle
  ctx.save();
  ctx.translate(centreX, centreY);
  ctx.rotate(-angle);
  ctx.fillStyle = SHADOW_COLOR;
  ctx.globalAlpha = SHADOW_ALPHA;
  for (const point of cloud.points) {
    ctx.fillRect(shadowOf(cloud, angle, point) * map.size - 0.6, -SHADOW, 1.2, 2 * SHADOW);
  }
  ctx.globalAlpha = 1;
  for (const index of rayPoints) {
    const along = shadowOf(cloud, angle, cloud.points[index]) * map.size;
    ctx.fillRect(along - 1, -SHADOW - 2, 2, 2 * SHADOW + 4);
  }
  ctx.restore();
  return [headX, headY];
}
