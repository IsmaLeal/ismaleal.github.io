/* A face drawn with the pen, the way the character maker of a video game draws one: from three
   numbers, each from 0 to 1, in this order:
     eyes    how far apart the eyes are: 0 close together, 1 far apart
     smile   0 sad, 0.5 a straight mouth, 1 happy
     nose    0 short, 1 long */
import { TAU, clamp } from '../math.js';
import { COLOR, penStroke, dot } from '../draw.js';

const SMALLEST_EYE_OUTLINE = 14;   // px of unit: a smaller face gets its pupils and no eye outline

function between(from, to, amount) {
  return from + (to - from) * amount;
}

/* The points of a curve, count + 1 of them: pointAt(along) = [x, y], for along from 0 to 1.
   Returned as [xs, ys], the way penStroke takes them. */
function traced(count, pointAt) {
  const xs = [];
  const ys = [];
  for (let i = 0; i <= count; i++) {
    const [x, y] = pointAt(i / count);
    xs.push(x);
    ys.push(y);
  }
  return [xs, ys];
}

/* Draws the face with its middle at (x, y). unit: half the height of the head, in px.
   face: [eyes, smile, nose]. */
export function drawFace(ctx, x, y, unit, [eyes, smile, nose], alpha = 1) {
  const nib = clamp(unit * 0.035, 0.9, 3.4);
  const pen = ([xs, ys]) => penStroke(ctx, xs, ys, COLOR.ink, nib, alpha);
  // a point of the face, in units from its middle (y down)
  const at = (across, down) => [x + across * unit, y + down * unit];

  // the head, and an ear on each side
  pen(traced(48, (along) => at(0.78 * Math.cos(TAU * along), Math.sin(TAU * along))));
  for (const side of [-1, 1]) {
    pen(traced(12, (along) => {
      const angle = between(-1.25, 1.25, along);
      return at(side * (0.74 + 0.16 * Math.cos(angle)), 0.02 + 0.17 * Math.sin(angle));
    }));
  }

  // a curl of hair on top
  pen(traced(16, (along) => {
    const angle = between(Math.PI, 2.6 * Math.PI, along);
    const radius = between(0.13, 0.05, along);
    return at(0.04 + radius * Math.cos(angle), -1.06 + radius * Math.sin(angle) + 0.06 * along);
  }));

  // the eyes: an outline and a pupil
  const eyeAcross = between(0.17, 0.47, eyes);
  for (const side of [-1, 1]) {
    const [eyeX, eyeY] = at(side * eyeAcross, -0.12);
    if (unit >= SMALLEST_EYE_OUTLINE) {
      pen(traced(24, (along) => [
        eyeX + 0.11 * unit * Math.cos(TAU * along),
        eyeY + 0.11 * unit * Math.sin(TAU * along),
      ]));
      dot(ctx, eyeX, eyeY, 0.05 * unit, COLOR.ink, alpha);
    } else {
      dot(ctx, eyeX, eyeY, Math.max(1, 0.09 * unit), COLOR.ink, alpha);
    }
  }

  // the nose: down from between the eyes, then a little hook at its tip
  const tipDown = between(0.1, 0.42, nose);
  const [shaftXs, shaftYs] = traced(6, (along) => at(between(0.03, 0.065, along),
    between(-0.02, tipDown, along)));
  const [hookXs, hookYs] = traced(10, (along) => {
    const angle = 0.9 * Math.PI * along;
    return at(0.065 * Math.cos(angle), tipDown + 0.065 * Math.sin(angle));
  });
  pen([[...shaftXs, ...hookXs.slice(1)], [...shaftYs, ...hookYs.slice(1)]]);

  // the mouth: its corners go up as the smile grows, and down when it shrinks
  const bend = between(-0.22, 0.22, smile);
  pen(traced(16, (along) => {
    const across = 2 * along - 1;
    return at(0.28 * across, 0.66 + bend / 2 - bend * across * across);
  }));
}
