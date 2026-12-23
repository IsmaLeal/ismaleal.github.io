/* A recording cut into short slices, each slice written as a sum of pure waves.

   A whole voice changes all the time, so no handful of pure waves can describe it. A slice of
   about 23 ms is short enough for the voice to stay nearly the same in it, and there a few
   pure waves do most of the work. This file does both things stage 6 needs:
     for the figure   the loudest slice (loudestSliceStart), and a slice as a list of pure waves,
                      strongest first (sinesOfSlice, sumOfSines)
     for the sound    the whole recording rebuilt keeping only the strongest pure waves of every
                      slice (analyseRecording, rebuildRecording)
   and two helpers for figures that show a recording by frequency (barsOfSlice, averagePowers).

   A pure wave of a slice is given by three numbers: how many times it repeats within the slice
   (its frequency), how tall it is (its amplitude) and where in its swing it starts (its phase).
   Nothing here touches the page or the sound: it is only arithmetic. */
import { TAU, fft } from './math.js';

export const SLICE_SAMPLES = 1024;   // samples in one slice (about 23 ms at 44.1 kHz)

const HALF = SLICE_SAMPLES / 2;      // the fastest wave a slice can hold repeats this many times
const HOP = SLICE_SAMPLES / 2;       // for the sound, a new slice starts every this many samples

/* ---------- for the figure: one slice ---------- */

/* Where the slice with the most energy starts: where the voice is loudest. */
export function loudestSliceStart(samples) {
  let energy = 0;   // of the SLICE_SAMPLES samples that end at i
  let mostEnergy = -1;
  let bestStart = 0;
  for (let i = 0; i < samples.length; i++) {
    energy += samples[i] * samples[i];
    if (i >= SLICE_SAMPLES) energy -= samples[i - SLICE_SAMPLES] * samples[i - SLICE_SAMPLES];
    if (i >= SLICE_SAMPLES - 1 && energy > mostEnergy) {
      mostEnergy = energy;
      bestStart = i - SLICE_SAMPLES + 1;
    }
  }
  return bestStart;
}

/* One slice, cut straight out of the recording, as a sum of pure waves.
   Returns { mean, sines }, where sines is a list, strongest first, of
   { cycles, amplitude, phase } such that, for i = 0 … SLICE_SAMPLES - 1,
     samples[start + i] ≈ mean + Σ amplitude · cos(TAU · cycles · i / SLICE_SAMPLES + phase)
   cycles goes from 1 to SLICE_SAMPLES / 2 - 1, amplitude is never negative, and phase lies
   between -π and π. With every sine, the sum is the slice, up to the fastest wave of all
   (SLICE_SAMPLES / 2 cycles), which is tiny in a recording and is left out.
   Samples beyond the end of the recording count as 0. */
export function sinesOfSlice(samples, start) {
  const real = new Float64Array(SLICE_SAMPLES);
  const imag = new Float64Array(SLICE_SAMPLES);
  for (let i = 0; i < SLICE_SAMPLES; i++) {
    const index = start + i;
    real[i] = index >= 0 && index < samples.length ? samples[index] : 0;
  }
  fft(real, imag, false);

  const sines = [];
  for (let cycles = 1; cycles < HALF; cycles++) {
    sines.push({
      cycles,
      // the transform gives each wave split in two halves (at cycles and at its mirror image),
      // each SLICE_SAMPLES times too large
      amplitude: 2 * Math.hypot(real[cycles], imag[cycles]) / SLICE_SAMPLES,
      phase: Math.atan2(imag[cycles], real[cycles]),
    });
  }
  sines.sort((a, b) => b.amplitude - a.amplitude);
  return { mean: real[0] / SLICE_SAMPLES, sines };
}

/* The sum of the first `count` sines, plus the mean, as a Float32Array of SLICE_SAMPLES values.
   Adding the waves one by one would take count · SLICE_SAMPLES cosines; the inverse transform
   adds them all at once. */
export function sumOfSines(mean, sines, count) {
  const real = new Float64Array(SLICE_SAMPLES);
  const imag = new Float64Array(SLICE_SAMPLES);
  real[0] = mean * SLICE_SAMPLES;
  const kept = Math.min(count, sines.length);
  for (let j = 0; j < kept; j++) {
    const { cycles, amplitude, phase } = sines[j];
    const size = amplitude * SLICE_SAMPLES / 2;
    real[cycles] = size * Math.cos(phase);
    imag[cycles] = size * Math.sin(phase);
    // the mirror image, which makes the sum a real signal
    real[SLICE_SAMPLES - cycles] = real[cycles];
    imag[SLICE_SAMPLES - cycles] = -imag[cycles];
  }
  fft(real, imag, true);
  return Float32Array.from(real);
}

/* ---------- for the sound: the whole recording ---------- */

/* Slices cut straight out of a sound and glued back click where they meet, once each has lost
   different waves. So for the sound the slices overlap by half and each fades in and out.
   The fade is applied twice, when a slice is taken and when it is put back; with this shape the
   two fades of two overlapping slices add up to exactly 1, so that nothing thrown away means
   nothing changed. (It is the square root of a Hann window.) */
const FADE = new Float32Array(SLICE_SAMPLES);
for (let i = 0; i < SLICE_SAMPLES; i++) FADE[i] = Math.sin(Math.PI * i / SLICE_SAMPLES);

/* Slice number `slice` starts at this sample. The first one starts half a slice before the
   recording, so that the first samples are covered by two slices like all the others. */
function sliceStart(slice) {
  return (slice - 1) * HOP;
}

/* Prepares a whole recording for rebuildRecording: does every transform once and keeps, for each
   slice, its waves and their order from strongest to weakest.
   Returns an object for rebuildRecording; of use to others are
     length       the number of samples of the recording
     sliceCount   the number of slices */
export function analyseRecording(samples) {
  const { length } = samples;
  const sliceCount = Math.ceil(length / HOP) + 1;
  // per slice: the transform at 0 … HALF cycles (the rest is its mirror image)
  const reals = new Float32Array(sliceCount * (HALF + 1));
  const imags = new Float32Array(sliceCount * (HALF + 1));
  // per slice: the cycles 1 … HALF, from the strongest wave to the weakest
  const strongestFirst = new Uint16Array(sliceCount * HALF);

  const real = new Float64Array(SLICE_SAMPLES);
  const imag = new Float64Array(SLICE_SAMPLES);
  const strength = new Float64Array(HALF + 1);
  const order = Array.from({ length: HALF }, (_, i) => i + 1);

  for (let slice = 0; slice < sliceCount; slice++) {
    const start = sliceStart(slice);
    for (let i = 0; i < SLICE_SAMPLES; i++) {
      const index = start + i;
      real[i] = index >= 0 && index < length ? samples[index] * FADE[i] : 0;
      imag[i] = 0;
    }
    fft(real, imag, false);

    const spectrum = slice * (HALF + 1);
    for (let cycles = 0; cycles <= HALF; cycles++) {
      reals[spectrum + cycles] = real[cycles];
      imags[spectrum + cycles] = imag[cycles];
      strength[cycles] = real[cycles] * real[cycles] + imag[cycles] * imag[cycles];
    }
    order.sort((a, b) => strength[b] - strength[a]);
    strongestFirst.set(order, slice * HALF);
  }
  return { length, sliceCount, reals, imags, strongestFirst };
}

/* The recording rebuilt keeping, in every slice, only its `count` strongest pure waves.
   Returns a Float32Array as long as the original. With count = SLICE_SAMPLES / 2, every wave
   is kept and the result is the original.
   gains, optional: gains[cycles] multiplies the strength of the wave that repeats `cycles`
   times in a slice, the same in every slice; left out, every wave keeps its strength. */
export function rebuildRecording(analysis, count, gains = null) {
  const { length, sliceCount, reals, imags, strongestFirst } = analysis;
  const rebuilt = new Float32Array(length);
  const real = new Float64Array(SLICE_SAMPLES);
  const imag = new Float64Array(SLICE_SAMPLES);
  const kept = Math.max(0, Math.min(HALF, Math.round(count)));

  for (let slice = 0; slice < sliceCount; slice++) {
    const spectrum = slice * (HALF + 1);
    real.fill(0);
    imag.fill(0);
    real[0] = reals[spectrum];   // the mean of the slice: not a wave, always kept
    for (let j = 0; j < kept; j++) {
      const cycles = strongestFirst[slice * HALF + j];
      const gain = gains ? gains[cycles] : 1;
      real[cycles] = gain * reals[spectrum + cycles];
      imag[cycles] = gain * imags[spectrum + cycles];
      // the mirror image, which makes the slice a real signal
      real[SLICE_SAMPLES - cycles] = real[cycles];
      imag[SLICE_SAMPLES - cycles] = -imag[cycles];
    }
    fft(real, imag, true);

    // put the slice back, faded, on top of its neighbours
    const start = sliceStart(slice);
    const first = Math.max(0, -start);
    const end = Math.min(SLICE_SAMPLES, length - start);
    for (let i = first; i < end; i++) rebuilt[start + i] += real[i] * FADE[i];
  }
  return rebuilt;
}

/* ---------- for figures by frequency ---------- */

/* The frequencies of a slice up to topHertz, shared out among at most barCount bars.
   A bar is { first, last }: the waves that repeat first … last times in a slice.
   Low notes get a bar each; higher up, where the ear tells neighbours apart less, a bar holds
   several: each bar is wider than the one before by about the same factor. */
export function barsOfSlice(sampleRate, barCount, topHertz) {
  const highest = Math.min(HALF - 1, Math.round(topHertz * SLICE_SAMPLES / sampleRate));
  const bars = [];
  let first = 1;
  for (let bar = 0; bar < barCount && first <= highest; bar++) {
    const factor = ((highest + 1) / first) ** (1 / (barCount - bar));
    const next = Math.max(first + 1, Math.round(first * factor));
    bars.push({ first, last: Math.min(highest, next - 1) });
    first = next;
  }
  return bars;
}

/* How strong each wave is over the whole recording: powers[cycles] is the average, over the
   slices, of the square of the size of the wave that repeats `cycles` times in a slice.
   analysis: what analyseRecording returns. Only the proportions between waves mean anything. */
export function averagePowers(analysis) {
  const { sliceCount, reals, imags } = analysis;
  const powers = new Float32Array(HALF + 1);
  for (let slice = 0; slice < sliceCount; slice++) {
    const spectrum = slice * (HALF + 1);
    for (let cycles = 1; cycles <= HALF; cycles++) {
      powers[cycles] += (reals[spectrum + cycles] ** 2 + imags[spectrum + cycles] ** 2) / sliceCount;
    }
  }
  return powers;
}
