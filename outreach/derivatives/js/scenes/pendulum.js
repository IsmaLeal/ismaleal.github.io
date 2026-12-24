/* Three double pendulums let go from nearly the same place. Each obeys the equations of motion of
   two equal rods and two equal weights, stepped with the Runge-Kutta method of order 4. They move
   as one for a moment and then each goes its own way: chaos. The reader takes the weights with a
   finger, anywhere, and lets them go. */
import { COLOR, dot, stroke } from '../draw.js';
import { TICK } from './time.js';
import { createTrail } from './trail.js';

/* Lengths are in radii of the frame, times in seconds, angles from the vertical, downwards. */
const ROD = 0.5;
const GRAVITY = 6.5;
const STEPS_PER_TICK = 2;
const START = [2.35, 2.75];            // the angles of the two rods
const APART = 0.004;                   // the difference between one pendulum and the next, radians
const COLORS = [COLOR.curve, COLOR.a1, COLOR.ink];
const TRAIL_SAMPLES = 210;
const TICKS_PER_SAMPLE = 2;
const FOLLOW = 0.12;                   // the fraction of the way to the finger covered in a tick

/* The rates of change of [angle 1, angle 2, turning speed 1, turning speed 2]. */
function rates([a1, a2, w1, w2]) {
  const between = a1 - a2;
  const sine = Math.sin(between);
  const cosine = Math.cos(between);
  const bottom = ROD * (3 - Math.cos(2 * between));
  return [
    w1,
    w2,
    (-3 * GRAVITY * Math.sin(a1) - GRAVITY * Math.sin(a1 - 2 * a2)
      - 2 * sine * ROD * (w2 * w2 + w1 * w1 * cosine)) / bottom,
    2 * sine * (2 * ROD * w1 * w1 + 2 * GRAVITY * Math.cos(a1) + ROD * w2 * w2 * cosine) / bottom,
  ];
}

function rungeKutta(state, step) {
  const moved = (by, factor) => state.map((value, i) => value + factor * by[i]);
  const k1 = rates(state);
  const k2 = rates(moved(k1, step / 2));
  const k3 = rates(moved(k2, step / 2));
  const k4 = rates(moved(k3, step));
  return state.map((value, i) => value + step / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/* The angle from `from` to `to` by the shorter way around. */
function turn(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function createPendulum() {
  let frame = null;
  let pendulums = [];        // { state, trail }
  let finger = null;         // the angles that put the lower weight under the finger
  let ticks = 0;

  function tick() {
    pendulums.forEach((pendulum, i) => {
      if (finger) {
        const [a1, a2] = pendulum.state;
        pendulum.state = [
          a1 + FOLLOW * turn(a1, finger[0]),
          a2 + FOLLOW * turn(a2, finger[1] + i * APART),
          0,
          0,
        ];
      } else {
        for (let step = 0; step < STEPS_PER_TICK; step++) {
          pendulum.state = rungeKutta(pendulum.state, TICK / STEPS_PER_TICK);
        }
      }
      if (ticks % TICKS_PER_SAMPLE === 0) pendulum.trail.add(...weights(pendulum.state).slice(2));
    });
    ticks++;
  }

  /* Where the two weights are: [x1, y1, x2, y2]. */
  function weights([a1, a2]) {
    const x1 = ROD * Math.sin(a1);
    const y1 = ROD * Math.cos(a1);
    return [x1, y1, x1 + ROD * Math.sin(a2), y1 + ROD * Math.cos(a2)];
  }

  /* The angles of the two rods that put the lower weight at (px, py), or as near as they reach. */
  function reach(px, py) {
    const x = (px - frame.x) / frame.radius;
    const y = (py - frame.y) / frame.radius;
    const towards = Math.atan2(x, y);
    const bend = Math.acos(Math.min(1, Math.hypot(x, y) / (2 * ROD)));
    finger = [towards + bend, towards - bend];
  }

  return {
    name: 'pendulum',

    start(newFrame) {
      frame = newFrame;
      finger = null;
      pendulums = COLORS.map((color, i) => ({
        state: [START[0], START[1] + i * APART, 0, 0],
        trail: createTrail(TRAIL_SAMPLES),
      }));
    },

    tick,

    draw(ctx) {
      const { x, y, radius } = frame;
      pendulums.forEach((pendulum, i) => pendulum.trail.draw(ctx, frame, COLORS[i], 1.6));
      pendulums.forEach((pendulum, i) => {
        const [x1, y1, x2, y2] = weights(pendulum.state);
        stroke(ctx, { color: COLOR.ink, width: 1.3, alpha: 0.55, join: 'round' }, () => {
          ctx.moveTo(x, y);
          ctx.lineTo(x + radius * x1, y + radius * y1);
          ctx.lineTo(x + radius * x2, y + radius * y2);
        });
        dot(ctx, x + radius * x1, y + radius * y1, 2.6, COLOR.ink);
        dot(ctx, x + radius * x2, y + radius * y2, 4.4, COLORS[i]);
      });
      dot(ctx, x, y, 2.6, COLOR.ink);
    },

    press: reach,
    drag: reach,

    release() {
      finger = null;
    },
  };
}
