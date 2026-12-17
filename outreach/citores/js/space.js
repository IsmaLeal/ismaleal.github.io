/* A camera among the stars.

   Vectors are arrays [x, y, z], in light years. A turn is a quaternion [x, y, z, w] that takes the
   axes of the camera (x to the right of the screen, y up, z back towards the viewer) to space.

   A camera: { position, right, up, forward, focal, x, y }
     focal   px on the screen per unit of slope: the larger, the narrower the view
     x, y    the point of the canvas straight ahead */
import { TAU } from './math.js';
import { TINTS } from './stars.js';

/* ---------- vectors ---------- */

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];
export const normalize = (a) => scale(a, 1 / Math.hypot(...a));

/* ---------- turns ---------- */

/* The turn of a camera that looks along `forward` with `up` (roughly) upwards on the screen. */
export function turnLooking(forward, up) {
  const back = scale(normalize(forward), -1);
  const right = normalize(cross(up, back));
  const [u0, u1, u2] = cross(back, right);
  const [r0, r1, r2] = right;
  const [b0, b1, b2] = back;
  // from the matrix whose columns are right, up and back, by its largest component
  const trace = r0 + u1 + b2;
  if (trace > 0) {
    const s = 2 * Math.sqrt(1 + trace);
    return [(u2 - b1) / s, (b0 - r2) / s, (r1 - u0) / s, s / 4];
  }
  if (r0 > u1 && r0 > b2) {
    const s = 2 * Math.sqrt(1 + r0 - u1 - b2);
    return [s / 4, (u0 + r1) / s, (b0 + r2) / s, (u2 - b1) / s];
  }
  if (u1 > b2) {
    const s = 2 * Math.sqrt(1 + u1 - r0 - b2);
    return [(u0 + r1) / s, s / 4, (b1 + u2) / s, (b0 - r2) / s];
  }
  const s = 2 * Math.sqrt(1 + b2 - r0 - u1);
  return [(b0 + r2) / s, (b1 + u2) / s, s / 4, (r1 - u0) / s];
}

export const turnAbout = (axis, angle) => (
  [...scale(axis, Math.sin(angle / 2)), Math.cos(angle / 2)]);

/* First b, then a: combine(camera, small) turns a camera about its own axes. */
export function combine([ax, ay, az, aw], [bx, by, bz, bw]) {
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

const product = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];

/* How big the turn from a to b is, in radians. */
export const turnBetween = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(product(a, b))));

/* The turn `u` of the way from a to b, along the shortest way. */
export function turnTowards(a, b, u) {
  const cosine = product(a, b);
  const side = cosine < 0 ? -1 : 1;
  const angle = Math.acos(Math.min(1, Math.abs(cosine)));
  let fromA = 1 - u;
  let fromB = u;
  if (angle > 1e-5) {
    fromA = Math.sin((1 - u) * angle) / Math.sin(angle);
    fromB = Math.sin(u * angle) / Math.sin(angle);
  }
  const turn = a.map((value, i) => fromA * value + side * fromB * b[i]);
  const size = Math.hypot(...turn);
  return turn.map((value) => value / size);
}

export function cameraAt(position, [x, y, z, w], focal, centerX, centerY) {
  return {
    position, focal, x: centerX, y: centerY,
    right: [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
    up: [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
    forward: [-2 * (x * z + y * w), -2 * (y * z - x * w), -1 + 2 * (x * x + y * y)],
  };
}

/* ---------- from space to the screen ---------- */

/* A point as the camera has it: [to the right, up, ahead], in light years. */
function inCamera(camera, point) {
  const offset = [
    point[0] - camera.position[0], point[1] - camera.position[1], point[2] - camera.position[2],
  ];
  return [dot(offset, camera.right), dot(offset, camera.up), dot(offset, camera.forward)];
}

const onScreen = (camera, [right, up, ahead]) => [
  camera.x + camera.focal * right / ahead, camera.y - camera.focal * up / ahead,
];

/* Where a point is seen, [x, y] on the canvas, or null if it is behind the camera. */
export function project(camera, point) {
  const seen = inCamera(camera, point);
  return seen[2] > 0 ? onScreen(camera, seen) : null;
}

/* The part of the segment a-b that is ahead of the camera and on the canvas: [x0, y0, x1, y1],
   or null if there is none. */
export function projectSegment(camera, a, b, width, height) {
  let start = inCamera(camera, a);
  let end = inCamera(camera, b);
  const near = 1e-4 * Math.max(Math.hypot(...start), Math.hypot(...end));
  if (start[2] < near && end[2] < near) return null;
  const cut = (from, to) => {
    const u = (near - from[2]) / (to[2] - from[2]);
    return from.map((value, i) => value + u * (to[i] - value));
  };
  if (start[2] < near) start = cut(start, end);
  else if (end[2] < near) end = cut(end, start);
  const [x0, y0] = onScreen(camera, start);
  const [x1, y1] = onScreen(camera, end);
  // keep the part within the canvas and a margin: a dashed line millions of px long is very slow
  const MARGIN = 40;
  let from = 0;
  let to = 1;
  for (const [step, room] of [
    [x0 - x1, x0 + MARGIN], [x1 - x0, width + MARGIN - x0],
    [y0 - y1, y0 + MARGIN], [y1 - y0, height + MARGIN - y0],
  ]) {
    if (step === 0) {
      if (room < 0) return null;
    } else if (step < 0) from = Math.max(from, room / step);
    else to = Math.min(to, room / step);
  }
  if (from >= to) return null;
  return [
    x0 + from * (x1 - x0), y0 + from * (y1 - y0), x0 + to * (x1 - x0), y0 + to * (y1 - y0),
  ];
}

/* ---------- drawing the stars ---------- */

const BRIGHT = 2.6;      // a star brighter than this magnitude gets a round dot and a glow
const ROUND_FROM = 1.3;  // px: a faint star drawn larger than it is would look square from this radius on
const ALPHA_LEVELS = 6;  // the faint stars are drawn in this many strengths

const radiusOf = (magnitude) => 0.6 + 5 * 10 ** (-0.16 * (magnitude + 1.5));
const alphaOf = (magnitude) => Math.max(0.28, Math.min(1, 1.35 - 0.18 * magnitude));

const glows = new Map();
function glowOf(tint) {
  if (!glows.has(tint)) {
    const SIZE = 64;
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    const shade = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2);
    shade.addColorStop(0, `${TINTS[tint]}B0`);
    shade.addColorStop(0.25, `${TINTS[tint]}38`);
    shade.addColorStop(1, `${TINTS[tint]}00`);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, SIZE, SIZE);
    glows.set(tint, canvas);
  }
  return glows.get(tint);
}

/* Returns a function drawStars(ctx, camera, width, height, light, glow, size) that draws every star as
   that camera sees it. Each keeps the size and the colour it has from the Earth, wherever the
   camera goes: that way the reader can follow them. light: from 0 to 1, for all of them; glow:
   from 0 to 1, for the halo of the bright ones; size: 1, or how many times as large they are drawn. */
export function createStarPainter(stars) {
  const { count, x, y, z, magnitude, tint } = stars;
  const radius = Float32Array.from(magnitude, radiusOf);
  const level = magnitude.map((value) => Math.ceil(ALPHA_LEVELS * alphaOf(value)));
  const firstFaint = magnitude.findIndex((value) => value >= BRIGHT);
  // the faint ones by strength and colour, so that the brush changes only a few times
  const faint = Array.from({ length: count - firstFaint }, (_, i) => firstFaint + i)
    .sort((i, j) => level[i] - level[j] || tint[i] - tint[j]);

  return (ctx, camera, width, height, light = 1, glow = 1, size = 1) => {
    const [px, py, pz] = camera.position;
    const [rx, ry, rz] = camera.right;
    const [ux, uy, uz] = camera.up;
    const [fx, fy, fz] = camera.forward;
    const { focal } = camera;
    ctx.save();
    let brush = -1;
    for (const i of faint) {
      const dx = x[i] - px;
      const dy = y[i] - py;
      const dz = z[i] - pz;
      const ahead = dx * fx + dy * fy + dz * fz;
      if (ahead <= 0) continue;
      const sx = camera.x + focal * (dx * rx + dy * ry + dz * rz) / ahead;
      if (sx < 0 || sx > width) continue;
      const sy = camera.y - focal * (dx * ux + dy * uy + dz * uz) / ahead;
      if (sy < 0 || sy > height) continue;
      const needed = level[i] * TINTS.length + tint[i];
      if (needed !== brush) {
        brush = needed;
        ctx.fillStyle = TINTS[tint[i]];
        ctx.globalAlpha = light * level[i] / ALPHA_LEVELS;
      }
      const r = size * radius[i];
      if (r < ROUND_FROM || size <= 1) {
        ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r);
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, TAU);
        ctx.fill();
      }
    }
    for (let i = firstFaint - 1; i >= 0; i--) {
      const seen = project(camera, [x[i], y[i], z[i]]);
      if (!seen || seen[0] < -30 || seen[0] > width + 30 || seen[1] < -30 || seen[1] > height + 30) continue;
      const r = size * radius[i];
      ctx.globalAlpha = light * glow;
      ctx.drawImage(glowOf(tint[i]), seen[0] - 6 * r, seen[1] - 6 * r, 12 * r, 12 * r);
      ctx.globalAlpha = light;
      ctx.fillStyle = TINTS[tint[i]];
      ctx.beginPath();
      ctx.arc(seen[0], seen[1], r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };
}
