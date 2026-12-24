/* The Lorenz butterfly: a toy model of the weather, three numbers (x, y, z) that obey
   x' = σ (y − x),  y' = x (ρ − z) − y,  z' = x y − β z.  Many points flow along it, each stepped
   with the Runge-Kutta method of order 4; one wing is gold, the other salmon. The reader drops a
   handful of pale points with a finger: they start together and soon fly apart. */
import { COLOR } from '../draw.js';
import { TICK } from './time.js';

const SIGMA = 10;
const RHO = 28;
const BETA = 8 / 3;
const PACE = 0.42;             // units of time of the model in a second
const POINTS = 260;
const TAIL = 14;               // places remembered by each point
const TICKS_PER_SAMPLE = 3;
const WARM_UP = 900;           // ticks run before the scene shows: the points are on the butterfly
const SCALE = 24;              // units of the model in a radius of the frame
const MIDDLE = 24.5;           // the z drawn at the middle of the frame
const SWAY = { angle: 0.55, speed: 0.22 };   // the butterfly turns a little to each side, slowly
const HANDFUL = 28;            // points dropped by a touch
const SPRINKLE = 3;            // points dropped at each place of a drag
const DROP_SPREAD = 0.35;      // how far apart they start, in units of the model
const COLORS = [COLOR.curve, COLOR.a1, COLOR.ink];   // left wing, right wing, the reader's

export function createButterfly() {
  let frame = null;
  const place = new Float32Array(3 * POINTS);
  const tails = new Float32Array(3 * POINTS * TAIL);   // tails[3 * (sample * POINTS + point)]
  const ofReader = new Uint8Array(POINTS);
  let newest = 0;            // the sample written last
  let nextDropped = 0;       // the point that the next drop replaces
  let ticks = 0;
  let lastDrop = null;

  function rateInto(out, x, y, z) {
    out[0] = SIGMA * (y - x);
    out[1] = x * (RHO - z) - y;
    out[2] = x * y - BETA * z;
  }

  const k1 = [0, 0, 0];
  const k2 = [0, 0, 0];
  const k3 = [0, 0, 0];
  const k4 = [0, 0, 0];
  function tick() {
    const step = PACE * TICK;
    for (let at = 0; at < 3 * POINTS; at += 3) {
      const x = place[at];
      const y = place[at + 1];
      const z = place[at + 2];
      rateInto(k1, x, y, z);
      rateInto(k2, x + step / 2 * k1[0], y + step / 2 * k1[1], z + step / 2 * k1[2]);
      rateInto(k3, x + step / 2 * k2[0], y + step / 2 * k2[1], z + step / 2 * k2[2]);
      rateInto(k4, x + step * k3[0], y + step * k3[1], z + step * k3[2]);
      for (let axis = 0; axis < 3; axis++) {
        place[at + axis] += step / 6 * (k1[axis] + 2 * k2[axis] + 2 * k3[axis] + k4[axis]);
      }
    }
    ticks++;
    if (ticks % TICKS_PER_SAMPLE === 0) {
      newest = (newest + 1) % TAIL;
      tails.set(place, 3 * newest * POINTS);
    }
  }

  const angleNow = () => SWAY.angle * Math.sin(SWAY.speed * ticks * TICK);

  /* Puts points at the place of the model drawn at (px, py), in the plane of the screen. */
  function drop(px, py, count) {
    const angle = angleNow();
    const across = (px - frame.x) / frame.radius * SCALE;
    const z = MIDDLE - (py - frame.y) / frame.radius * SCALE;
    for (let i = 0; i < count; i++) {
      const at = 3 * nextDropped;
      place[at] = across * Math.cos(angle) + DROP_SPREAD * (Math.random() - 0.5);
      place[at + 1] = across * Math.sin(angle) + DROP_SPREAD * (Math.random() - 0.5);
      place[at + 2] = z + DROP_SPREAD * (Math.random() - 0.5);
      for (let sample = 0; sample < TAIL; sample++) {
        tails.set(place.subarray(at, at + 3), 3 * sample * POINTS + at);
      }
      ofReader[nextDropped] = 1;
      nextDropped = (nextDropped + 1) % POINTS;
    }
  }

  return {
    name: 'butterfly',

    start(newFrame) {
      frame = newFrame;
      ofReader.fill(0);
      nextDropped = 0;
      for (let at = 0; at < 3 * POINTS; at += 3) {
        place[at] = 16 * (Math.random() - 0.5);
        place[at + 1] = 16 * (Math.random() - 0.5);
        place[at + 2] = 20 + 12 * Math.random();
      }
      for (let i = 0; i < WARM_UP; i++) tick();
    },

    tick,

    draw(ctx) {
      const { x, y, radius } = frame;
      const scale = radius / SCALE;
      const cosine = Math.cos(angleNow());
      const sine = Math.sin(angleNow());
      ctx.save();
      // from the oldest piece of every tail to the newest, each colour with one stroke
      for (let age = TAIL - 1; age >= 1; age--) {
        const from = 3 * ((newest - age + TAIL) % TAIL) * POINTS;
        const to = 3 * ((newest - age + 1 + TAIL) % TAIL) * POINTS;
        const fresh = 1 - (age - 1) / (TAIL - 1);
        COLORS.forEach((color, kind) => {
          ctx.strokeStyle = color;
          ctx.globalAlpha = (kind === 2 ? 1 : 0.8) * fresh ** 1.5;
          ctx.lineWidth = kind === 2 ? 1.7 : 1.15;
          ctx.beginPath();
          for (let point = 0; point < POINTS; point++) {
            const head = to + 3 * point;
            if ((ofReader[point] ? 2 : tails[head] < 0 ? 0 : 1) !== kind) continue;
            const tail = from + 3 * point;
            ctx.moveTo(x + scale * (tails[tail] * cosine + tails[tail + 1] * sine), y + scale * (MIDDLE - tails[tail + 2]));
            ctx.lineTo(x + scale * (tails[head] * cosine + tails[head + 1] * sine), y + scale * (MIDDLE - tails[head + 2]));
          }
          ctx.stroke();
        });
      }
      ctx.restore();
    },

    press(px, py) {
      lastDrop = [px, py];
      drop(px, py, HANDFUL);
    },

    drag(px, py) {
      if (Math.hypot(px - lastDrop[0], py - lastDrop[1]) < 0.06 * frame.radius) return;
      lastDrop = [px, py];
      drop(px, py, SPRINKLE);
    },

    release() {},
  };
}
