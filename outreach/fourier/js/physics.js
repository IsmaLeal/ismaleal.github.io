/* The physical models that several stages share: air as a cloud of particles (stages 1 to 3),
   and the frequencies of a plucked guitar string (stages 4 and 5). */
import { seededRandom } from './math.js';

/* ---------- air ---------- */

/* A cloud of air particles at rest: one per cell of a grid of columns × rows, each moved a little
   off the centre of its cell so that the cloud does not look like a grid.
   Each particle is { u, v, radius, inSparseCloud }:
     u, v           position, from 0 to 1 across and down the box the stage draws the air in
     radius         in pixels
     inSparseCloud  true for about half of the particles: the ones a narrow screen draws */
export function makeAirParticles(columns, rows, seed) {
  const random = seededRandom(seed);
  const particles = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      particles.push({
        u: (column + 0.5 + (random() - 0.5) * 0.55) / columns,
        v: (row + 0.5 + (random() - 0.5) * 0.6) / rows,
        radius: 1.6 + random() * 1.2,
        inSparseCloud: random() < 0.5,
      });
    }
  }
  return particles;
}

/* Narrow screens draw half of the cloud, so that it does not turn into a grey block. */
export const NARROW_SCREEN = 600;   // px, width of the canvas

/* ---------- guitar string ---------- */

/* A string tied at both ends vibrates only at whole multiples of its lowest frequency:
   harmonic n has frequency n · STRING_FREQUENCY. */
export const STRING_FREQUENCY = 440 * Math.pow(2, -17 / 12);   // the note E, 164.81 Hz

/* How strongly each harmonic sounds when an ideal string is plucked at a fraction PLUCK_POSITION
   of its length: a_n ∝ sin(n π p) / n² (Fletcher & Rossing, 1998, The Physics of Musical Instruments,
   2nd ed., Springer, ch. 2). PLUCK_POSITION is chosen by ear.
   PLUCKED_AMPLITUDES[n - 1] is the amplitude of harmonic n, with its sign. */
const PLUCK_POSITION = 0.18;
export const HARMONIC_COUNT = 100;
export const PLUCKED_AMPLITUDES = [];
for (let n = 1; n <= HARMONIC_COUNT; n++) {
  PLUCKED_AMPLITUDES.push(Math.sin(n * Math.PI * PLUCK_POSITION) / (n * n));
}

/* The first 6 harmonics, the ones the page draws: their sizes, scaled so that the largest is 1. */
export const DRAWN_HARMONICS = 6;
const firstSizes = PLUCKED_AMPLITUDES.slice(0, DRAWN_HARMONICS).map(Math.abs);
const largestSize = Math.max(...firstSizes);
export const DRAWN_AMPLITUDES = firstSizes.map((size) => size / largestSize);
