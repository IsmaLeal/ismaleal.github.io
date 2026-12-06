/* The middle ear, drawn in ink: stage 1 puts it where the sound arrives, stage 7 too. */
import { clamp } from './math.js';
import { stroke } from './draw.js';

/* The ear of the Manim scene (fourier_circles.py: ear_walls without the canal, and ossicles).
   Coordinates are in "ear units": 1 = the height of the eardrum, measured from the umbo
   (the centre of the eardrum), x pointing into the ear and y up. */
export const EAR_SWING = 0.11;             // ear units: largest swing of the umbo
const OSSICLE_PIVOT = [0.3, 0.7];   // the axis the malleus and the incus turn about
const FAR_WALL = 0.84;              // x of the wall with the oval window, where the stapes sits
const MALLEUS = [
  [0, 0], [0, 0.2], [-0.05, 0.4], [-0.06, 0.46], [0.02, 0.55], [0.16, 0.6], [0.22, 0.72],
  [0.14, 0.84], [0, 0.84], [-0.09, 0.74], [-0.1, 0.62], [-0.16, 0.47], [-0.15, 0.41],
  [-0.12, 0.38], [-0.08, 0.2],
];
const INCUS = [
  [0.41, 0.17], [0.39, 0.3], [0.41, 0.5], [0.47, 0.6], [0.61, 0.7], [0.63, 0.76], [0.53, 0.8],
  [0.43, 0.88], [0.31, 0.86], [0.25, 0.74], [0.29, 0.62], [0.33, 0.5], [0.31, 0.3], [0.34, 0.2],
];
const STAPES = [
  [0.84, 0.33], [0.74, 0.32], [0.62, 0.27], [0.52, 0.2], [0.47, 0.17], [0.52, 0.14],
  [0.62, 0.07], [0.74, 0.02], [0.84, 0.01],
];

/* The eardrum at rest is a shallow curve: its x at height y. */
function eardrumX(y) {
  return -0.24 * y * y - 0.16 * y;
}

/* Strokes a line through the points, each [x, y] in pixels.
   smooth: a curve through the points instead of straight segments (a Catmull-Rom spline).
   closed: the line returns to its first point. */
function strokeThrough(ctx, points, style, { smooth = false, closed = false } = {}) {
  const count = points.length;
  // past either end, a closed line wraps around and an open one repeats its end point
  const pointAt = (i) => points[closed ? (i + count) % count : clamp(i, 0, count - 1)];
  stroke(ctx, style, () => {
    ctx.moveTo(...pointAt(0));
    const segments = closed ? count : count - 1;
    for (let i = 0; i < segments; i++) {
      const before = pointAt(i - 1);
      const from = pointAt(i);
      const to = pointAt(i + 1);
      const after = pointAt(i + 2);
      if (smooth) {
        ctx.bezierCurveTo(
          from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6,
          to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6,
          to[0], to[1],
        );
      } else {
        ctx.lineTo(to[0], to[1]);
      }
    }
  });
}

/* Draws the middle ear with its umbo at (umboX, umboY), `unit` pixels per ear unit.
   swing: how far in the air has pushed the umbo, in ear units. The eardrum bows, the malleus
   and the incus turn about their pivot, and the stapes slides into the oval window. */
export function drawEar(ctx, umboX, umboY, unit, swing, style) {
  const [pivotX, pivotY] = OSSICLE_PIVOT;
  const angle = swing / pivotY;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const turn = ([x, y]) => [
    pivotX + cos * (x - pivotX) - sin * (y - pivotY),
    pivotY + sin * (x - pivotX) + cos * (y - pivotY),
  ];
  const toPixels = ([x, y]) => [umboX + unit * x, umboY - unit * y];
  const outline = (points, options) => strokeThrough(ctx, points.map(toPixels), style, options);

  // the eardrum is fixed at its rim and moves fully with the malleus at the umbo
  const eardrum = [];
  for (let i = 0; i < 8; i++) {
    const y = -0.5 * i / 7;
    const x = eardrumX(y);
    const freedom = 1 - 4 * y * y;   // 1 at the umbo, 0 at the rim
    const [turnedX, turnedY] = turn([x, y]);
    eardrum.push([x + freedom * (turnedX - x), y + freedom * (turnedY - y)]);
  }
  // the tip of the incus pushes the stapes: how far in that tip has gone
  const slide = turn(INCUS[0])[0] - INCUS[0][0];
  const atticX = eardrumX(0.5) - 0.1;

  // the walls: the attic and the far wall down to the oval window, then from below the window
  // back to the rim of the eardrum
  outline([[atticX, 0.5], [atticX, 1], [FAR_WALL, 1], [FAR_WALL, 0.39]]);
  outline([[FAR_WALL, -0.05], [FAR_WALL, -0.5], [eardrumX(-0.5), -0.5]]);
  outline(eardrum);
  outline(MALLEUS.map(turn), { smooth: true, closed: true });
  outline(INCUS.map(turn), { smooth: true, closed: true });
  outline(STAPES.map(([x, y]) => [x + slide, y]), { smooth: true });
  outline([[FAR_WALL + slide, 0.33], [FAR_WALL + slide, 0.01]]);   // the footplate of the stapes
}
