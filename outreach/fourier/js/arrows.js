/* A closed drawing as a sum of turning arrows (stage 9).

   Put the arrows one after another, the first at the centre, each at the tip of the one before.
   Every arrow has a length, a direction at the start, and a speed: a whole number of turns per
   lap, to one side or to the other. In one lap the tip of the last arrow goes round the drawing.

   The arrows are found with the spinning papers of stage 8: for each speed, a paper turns at that
   speed under a pencil that goes round the drawing, and the arrow goes from the centre of the
   paper to the centre of the ink. The Fourier transform does it for every speed at once.

   Nothing here touches the page or the sound: it is only arithmetic. */
import { TAU, fft } from './math.js';

export const LAP_POINTS = 4096;   // points of one lap round a drawing: a power of two, for the transform

/* LAP_POINTS points evenly spaced along the closed line through (xs[i], ys[i]): its last point
   is joined to the first. Moved and scaled so that the drawing is centred on (0, 0) and its larger side is 2.
   Returns { xs, ys }, or null if the line is a single point. */
export function evenLap(xs, ys) {
  const count = xs.length;
  const lengths = [0];   // of the line, from its first point to each of the others
  for (let i = 1; i <= count; i++) {
    const to = i % count;
    lengths.push(lengths[i - 1] + Math.hypot(xs[to] - xs[i - 1], ys[to] - ys[i - 1]));
  }
  const whole = lengths[count];
  if (!whole) return null;

  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const scale = 2 / Math.max(maxX - minX, maxY - minY);
  const lap = { xs: new Float64Array(LAP_POINTS), ys: new Float64Array(LAP_POINTS) };
  let segment = 0;
  for (let i = 0; i < LAP_POINTS; i++) {
    const along = whole * i / LAP_POINTS;
    while (lengths[segment + 1] < along) segment++;
    const to = (segment + 1) % count;
    const part = (along - lengths[segment]) / ((lengths[segment + 1] - lengths[segment]) || 1);
    const x = xs[segment] + part * (xs[to] - xs[segment]);
    const y = ys[segment] + part * (ys[to] - ys[segment]);
    lap.xs[i] = scale * (x - (minX + maxX) / 2);
    lap.ys[i] = scale * (y - (minY + maxY) / 2);
  }
  return lap;
}

/* The arrows of a lap. Returns { centre, arrows }:
     centre   [x, y], where the first arrow starts: the centre of the ink on a paper that is still
     arrows   longest first, each { turns, x, y }: its turns per lap (negative: clockwise), and
              the arrow itself at the start of the lap */
export function arrowsOfLap({ xs, ys }) {
  const real = Float64Array.from(xs);
  const imag = Float64Array.from(ys);
  fft(real, imag, false);
  const arrows = [];
  for (let index = 1; index < LAP_POINTS; index++) {
    const turns = index < LAP_POINTS / 2 ? index : index - LAP_POINTS;
    arrows.push({ turns, x: real[index] / LAP_POINTS, y: imag[index] / LAP_POINTS });
  }
  arrows.sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y));
  return { centre: [real[0] / LAP_POINTS, imag[0] / LAP_POINTS], arrows };
}

/* The whole lap that the first `count` arrows draw: { xs, ys }, LAP_POINTS points. */
export function lapOfArrows({ centre, arrows }, count) {
  const real = new Float64Array(LAP_POINTS);
  const imag = new Float64Array(LAP_POINTS);
  real[0] = centre[0] * LAP_POINTS;
  imag[0] = centre[1] * LAP_POINTS;
  for (const { turns, x, y } of arrows.slice(0, count)) {
    const index = (turns + LAP_POINTS) % LAP_POINTS;
    real[index] = x * LAP_POINTS;
    imag[index] = y * LAP_POINTS;
  }
  fft(real, imag, true);
  return { xs: real, ys: imag };
}

/* An arrow once the lap has got to `along`, from 0 to 1: [x, y]. */
export function turnArrow({ turns, x, y }, along) {
  const angle = TAU * turns * along;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [x * cos - y * sin, x * sin + y * cos];
}

/* How alike two laps are, from 0 to 1 (1 = the same). */
export function likenessOfLaps(lap, original) {
  let difference = 0;
  let size = 1e-12;
  for (let i = 0; i < LAP_POINTS; i++) {
    difference += (lap.xs[i] - original.xs[i]) ** 2 + (lap.ys[i] - original.ys[i]) ** 2;
    size += original.xs[i] ** 2 + original.ys[i] ** 2;
  }
  return Math.max(0, 1 - Math.sqrt(difference / size));
}

/* The first `count` arrows as two waves that a loudspeaker can play: how the pencil goes from side
   to side, and how it goes up and down. Each wave is { cosines, sines }: the amplitudes of its
   harmonics, with index n for the one that repeats n times per lap (index 0 is unused). */
export function wavesOfArrows({ arrows }, count, harmonicCount) {
  const newWave = () => ({
    cosines: new Float32Array(harmonicCount + 1), sines: new Float32Array(harmonicCount + 1),
  });
  const sideways = newWave();
  const upwards = newWave();
  for (const { turns, x, y } of arrows.slice(0, count)) {
    const n = Math.abs(turns);
    if (n > harmonicCount) continue;
    const way = Math.sign(turns);
    sideways.cosines[n] += x;
    sideways.sines[n] -= way * y;
    upwards.cosines[n] += y;
    upwards.sines[n] += way * x;
  }
  return { sideways, upwards };
}
