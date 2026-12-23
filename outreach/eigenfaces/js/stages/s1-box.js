/* The box of stage 1. Three numbers, each from 0 to 1, are a point in it: one number along
   each of its three directions (its axes), counted from the corner where all three are 0.

   The box is drawn turned by two angles, which the reader changes by dragging, with a little
   perspective. Its third direction can be squashed (depth 0): the box is then a square seen
   from the front, the map of the first two numbers. */
import { clamp } from '../math.js';
import { COLOR, stroke, penStroke, dot, label, labelWidth } from '../draw.js';

const EYE_DISTANCE = 3.5;   // the eye is this many sides of the box away from its middle
/* However the box is turned, no corner falls farther than this many sides from its middle on
   the screen. The farthest is a corner a little nearer the eye than the middle: on the screen
   it is almost half a diagonal of the box away (√3/2), and the perspective enlarges that. */
const FARTHEST_CORNER = 0.9;
const NAME_GAP = 14;        // px between an axis and its name
const NAME_AT = 0.8;        // how far along its axis a name goes: away from the corner where
                            // the three axes meet, and their names would crowd
const NAMES_FROM = 90;      // px of side from which the names of the axes start to show…
const NAMES_FULL = 120;     // … and from which they show fully: in a smaller box they crowd,
                            // and the sliders, in the same colours, say them

/* The 8 corners, as [x, y, z] with each 0 or 1. */
const CORNERS = [];
for (const x of [0, 1]) {
  for (const y of [0, 1]) {
    for (const z of [0, 1]) CORNERS.push([x, y, z]);
  }
}

/* The 12 edges, each { from, to, axis }: from the corner `from`, along `axis`. */
const EDGES = [];
for (const from of CORNERS) {
  [0, 1, 2].forEach((axis) => {
    if (from[axis] === 1) return;
    const to = [...from];
    to[axis] = 1;
    EDGES.push({ from, to, axis });
  });
}

const ORIGIN = [0, 0, 0];

/* A turn from which the three axes are seen well: the corner where all three numbers are 0
   is the nearest and the lowest, and the top of the box shows. */
export const STARTING_TURN = { yaw: 0.65, pitch: 0.42 };

/* The largest box in the middle of `region` ({ x, y, width, height }) that leaves around it
   `cornerRoom` px for what marks its corners: its { x, y, side }. opened: 0 for a flat
   square; 1 for a box that stays inside however it is turned; or anything between, for a box
   on its way from one to the other. */
export function fitBox(region, cornerRoom, opened) {
  const room = Math.max(0, Math.min(region.width, region.height) / 2 - cornerRoom);
  return {
    x: region.x + region.width / 2,
    y: region.y + region.height / 2,
    side: 2 * room + (room / FARTHEST_CORNER - 2 * room) * opened,
  };
}

/* Where the point [x, y, z] of the box falls on the screen: { x, y, far }, far being how much
   farther from the eye than the middle of the box it is, in sides.
   box: { x, y, side, yaw, pitch, depth }: its middle on the screen and its side, in px; how far
   it is turned, in radians (yaw about the vertical, then pitch about the horizontal); and how
   much of its third direction shows, from 0 (a flat square) to 1. */
export function project(box, [x, y, z]) {
  // from the middle of the box: x to the right, y up, z away from the eye
  const right = x - 0.5;
  const up = y - 0.5;
  const away = (z - 0.5) * box.depth;
  const yawCos = Math.cos(box.yaw);
  const yawSin = Math.sin(box.yaw);
  const turnedRight = right * yawCos - away * yawSin;
  const turnedAway = right * yawSin + away * yawCos;
  const pitchCos = Math.cos(box.pitch);
  const pitchSin = Math.sin(box.pitch);
  const liftedUp = up * pitchCos + turnedAway * pitchSin;
  const far = turnedAway * pitchCos - up * pitchSin;
  const scale = box.side * EYE_DISTANCE / (EYE_DISTANCE + far);
  return { x: box.x + turnedRight * scale, y: box.y - liftedUp * scale, far };
}

/* A unit vector from `from` to `to` on the screen; straight down if the two meet. */
function directionBetween(from, to) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length < 1e-6) return { x: 0, y: 1 };
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}

/* A short text `gap` px from the point `at`, towards `direction` (a unit vector), aligned so
   that it grows away from the point. options as in label() of ../draw.js. */
export function labelBeside(ctx, text, at, direction, gap, options) {
  let align = 'center';
  if (direction.x > 0.5) align = 'left';
  if (direction.x < -0.5) align = 'right';
  label(ctx, text, at.x + direction.x * gap, at.y + direction.y * gap, {
    ...options, align, base: 'middle',
  });
}

/* The point where the 0 to 1 coordinate `amount` along `axis` meets the rest of `point`. */
function withAxis(point, axis, amount) {
  const moved = [...point];
  moved[axis] = amount;
  return moved;
}

/* Draws the box and the point in it, and returns where the point falls on the screen.
   look: {
     axes        three { name, color }, in the order of the numbers; a small box leaves the
                 names out
     glowAxis    the axis to light up (its slider has just moved), or -1
     glow        how much it glows, from 0 to 1
     point       [x, y, z], each from 0 to 1
     pointColor  the colour of the dot for the point
     pointName   the label next to that dot
     drawCorner(corner, at, outward, alpha)   draws the mark of a corner: corner is its [x, y, z]
                 of 0s and 1s, at where it falls, outward a unit vector pointing away from the
                 middle of the box on the screen
   } */
export function drawBox(ctx, box, look) {
  const { axes, glowAxis, glow, point } = look;
  const middle = project(box, [0.5, 0.5, 0.5]);
  // the back of the box fades away as the box goes flat
  const shown = (corner) => (corner[2] === 1 ? box.depth : 1);

  // the edges: the three that leave the corner where every number is 0 are the axes, drawn
  // with the pen in their colours; the other nine are thin lines
  for (const edge of EDGES) {
    const from = project(box, edge.from);
    const to = project(box, edge.to);
    const alpha = Math.min(shown(edge.from), shown(edge.to));
    if (alpha <= 0) continue;
    const segment = () => {
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
    };
    if (edge.from.some((value) => value !== 0)) {
      stroke(ctx, { color: COLOR.ink, alpha: 0.35 * alpha, width: 1 }, segment);
      continue;
    }
    const { color } = axes[edge.axis];
    if (edge.axis === glowAxis && glow > 0) {
      stroke(ctx, { color, alpha: 0.35 * glow * alpha, width: 11, cap: 'round' }, segment);
    }
    penStroke(ctx, [from.x, to.x], [from.y, to.y], color, 3, alpha);
  }

  // the name of each axis, beside its edge near the far end, on the inner side
  const origin = project(box, ORIGIN);
  const namesShown = clamp((box.side - NAMES_FROM) / (NAMES_FULL - NAMES_FROM), 0, 1);
  axes.forEach(({ name, color }, axis) => {
    const alpha = (axis === 2 ? box.depth : 1) * namesShown;
    if (alpha <= 0) return;
    const end = project(box, withAxis(ORIGIN, axis, 1));
    const at = project(box, withAxis(ORIGIN, axis, NAME_AT));
    const along = directionBetween(origin, end);
    let across = { x: -along.y, y: along.x };
    if (across.x * (middle.x - at.x) + across.y * (middle.y - at.y) < 0) {
      across = { x: -across.x, y: -across.y };
    }
    const lit = axis === glowAxis ? glow : 0;
    labelBeside(ctx, name, at, across, NAME_GAP, {
      size: 15, color, alpha: (0.85 + 0.15 * lit) * alpha,
    });
  });

  // the corners, the farthest first, so that the nearer ones are drawn over them
  const cornersByDistance = CORNERS
    .map((corner) => ({ corner, at: project(box, corner) }))
    .sort((a, b) => b.at.far - a.at.far);
  for (const { corner, at } of cornersByDistance) {
    const alpha = shown(corner);
    if (alpha > 0) look.drawCorner(corner, at, directionBetween(middle, at), alpha);
  }

  // the point's address: dashed, from the corner where every number is 0 along each axis in
  // turn (across, then deep, then up), each as far as the point's number for that axis
  let legStart = ORIGIN;
  for (const axis of [0, 2, 1]) {
    const legEnd = withAxis(legStart, axis, point[axis]);
    const from = project(box, legStart);
    const to = project(box, legEnd);
    const lit = axis === glowAxis ? glow : 0;
    const style = { color: axes[axis].color, alpha: 0.95, width: 1.6 + 1.6 * lit, dash: [5, 4] };
    stroke(ctx, style, () => {
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
    });
    legStart = legEnd;
  }

  const at = project(box, point);
  dot(ctx, at.x, at.y, 7.5, COLOR.ink);
  dot(ctx, at.x, at.y, 6, look.pointColor);
  // the name at the right of the dot, moved left where the figure would cut it
  const nameX = Math.min(at.x + 11,
    ctx.canvas.clientWidth - labelWidth(ctx, look.pointName, 14) - 2);
  label(ctx, look.pointName, nameX, at.y - 13, { size: 14, color: COLOR.curve, alpha: 1 });
  return at;
}
