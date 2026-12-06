/* Numbers: small helpers and the fast Fourier transform. */

export const TAU = 2 * Math.PI;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/* Goes from 0 to 1 as u goes from 0 to 1, starting and ending gently. Used to animate. */
export function smoothStep(u) {
  u = clamp(u, 0, 1);
  return u * u * (3 - 2 * u);
}

/* A generator of pseudo-random numbers in [0, 1). The same seed gives the same numbers,
   so a figure built from them looks the same on every visit. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/* Fast Fourier transform of a complex signal, in place.
   real, imag: the two parts of the signal; their length must be a power of two.
   inverse: true to go from frequencies back to the signal. */
export function fft(real, imag, inverse) {
  const n = real.length;

  // 1. Reorder the samples: sample i swaps places with the sample whose index is i with its bits reversed.
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let swap = real[i]; real[i] = real[j]; real[j] = swap;
      swap = imag[i]; imag[i] = imag[j]; imag[j] = swap;
    }
  }

  // 2. Combine blocks of 2 samples, then of 4, then of 8…, each block from its two halves.
  for (let size = 2; size <= n; size <<= 1) {
    const angle = (inverse ? 2 : -2) * Math.PI / size;
    const stepReal = Math.cos(angle), stepImag = Math.sin(angle);
    const half = size >> 1;
    for (let start = 0; start < n; start += size) {
      let turnReal = 1, turnImag = 0;   // the unit complex number that the upper half is multiplied by
      for (let k = 0; k < half; k++) {
        const low = start + k, high = low + half;
        const upperReal = real[high] * turnReal - imag[high] * turnImag;
        const upperImag = real[high] * turnImag + imag[high] * turnReal;
        real[high] = real[low] - upperReal;
        imag[high] = imag[low] - upperImag;
        real[low] += upperReal;
        imag[low] += upperImag;
        const nextReal = turnReal * stepReal - turnImag * stepImag;
        turnImag = turnReal * stepImag + turnImag * stepReal;
        turnReal = nextReal;
      }
    }
  }

  if (inverse) {
    for (let i = 0; i < n; i++) { real[i] /= n; imag[i] /= n; }
  }
}
