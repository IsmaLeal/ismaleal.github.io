/* Stage 0 · the title, with a wave travelling under it.
   There is nothing to do here but go on: the arrow to the next stage leads from the start. */
import { TAU } from '../math.js';
import { COLOR, openCanvas, clear, penCurve, pencilLine } from '../draw.js';

const WAVES_ACROSS = 3;       // wavelengths that fit in the width of the canvas
const WAVE_HEIGHT = 0.32;     // amplitude, as a fraction of the height of the canvas
const PHASE_SPEED = 1.2;      // radians per second
const MARGIN = 4;             // px left empty at each end

export default function setup() {
  const view = openCanvas('c0');
  const { ctx } = view;
  let phase = 0;

  function draw(dt) {
    const { width, height } = view;
    const middle = height / 2;
    phase += dt * PHASE_SPEED;
    clear(view);

    pencilLine(ctx, 0, middle, width, middle, COLOR.ink, 0.35);

    // a travelling sine, squeezed to zero at both ends by half a sine across the whole width
    const wavelength = width / WAVES_ACROSS;
    const waveY = (x) => {
      const travelling = Math.sin(TAU * x / wavelength - phase);
      const envelope = Math.sin(Math.PI * x / width);
      return middle - height * WAVE_HEIGHT * travelling * envelope;
    };
    penCurve(ctx, MARGIN, width - MARGIN, waveY, COLOR.curve, 3.6);
  }

  return { view, draw, done: () => true };
}
