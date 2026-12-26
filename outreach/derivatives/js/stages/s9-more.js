/* Stage 9 · four more things of the world, those of the title that are not a pair of numbers:
   a string that waves, the weather, a quantum particle and a star beside a black hole.

   The first three have more numbers than the two sides of the sheet: every bit of the string and
   every place of the quantum wave has its own two, and the weather has three. The sheet shows
   two of them, and its arrows are worked out with the others as they are now: so the arrows
   change while the ball flows. Such a rule keeps its numbers here and has, besides `flow`:
     place(x, y)   the ball has been put at this place of the sheet: the numbers start from it
     step(dt)      all the numbers go on for dt seconds; gives the place of the ball
     keep()        the numbers as they are now
     recall(kept)  the numbers are again those
   The star has only its two numbers, like a planet.

   Every rule here also has draw(ctx, frame, ball, more): the thing itself, in the frame beside
   the sheet. Places of the sheet go from 0 to 1 each way. */
import { TAU } from '../math.js';
import { COLOR, GUESS, dot, stroke } from '../draw.js';

/* An arrow on the thing itself, for a number of the ball that the thing would otherwise show only
   once it moves (a speed): from a place, this far each way. Too short to be seen, it is not drawn. */
export function drawSpeed(ctx, x, y, alongX, alongY) {
  const long = Math.hypot(alongX, alongY);
  if (long < 4) return;
  const toX = x + alongX, toY = y + alongY, head = Math.min(9, 0.45 * long);
  const wayX = alongX / long, wayY = alongY / long;
  stroke(ctx, { color: COLOR.ink, width: 2.4, alpha: 0.95, cap: 'round', join: 'round' }, () => {
    ctx.moveTo(x, y);
    ctx.lineTo(toX, toY);
    ctx.moveTo(toX - head * (wayX + 0.6 * wayY), toY - head * (wayY - 0.6 * wayX));
    ctx.lineTo(toX, toY);
    ctx.lineTo(toX - head * (wayX - 0.6 * wayY), toY - head * (wayY + 0.6 * wayX));
  });
}

/* ---------- a string that waves ---------- */
const BITS = 61, MIDDLE = 30;      // the bits of the string, and the one that the sheet shows
const PULL = 900;                  // how hard a bit is pulled towards the bits beside it
const STRING_SLOW = 0.35;          // of real time
const RISE = 8;                    // the speed at the top of the sheet
const WIDE = 4;                    // bits: how wide the string is lifted around the middle
function createString() {
  const high = new Float32Array(BITS), fast = new Float32Array(BITS);
  return {
    axes: ['s9high', 's9rise'],
    start: [0.75, 0.5],
    place(x, y) {
      for (let i = 1; i < BITS - 1; i++) {
        const near = Math.exp(-(((i - MIDDLE) / WIDE) ** 2) / 2);
        high[i] = (x - 0.5) * 2 * near;
        fast[i] = (y - 0.5) * 2 * RISE * near;
      }
    },
    step(dt) {
      const time = dt * STRING_SLOW;
      for (let i = 1; i < BITS - 1; i++) fast[i] = (fast[i] + PULL * (high[i - 1] - 2 * high[i] + high[i + 1]) * time) * (1 - 0.1 * time);
      for (let i = 1; i < BITS - 1; i++) high[i] += fast[i] * time;
      return [0.5 + high[MIDDLE] / 2, 0.5 + fast[MIDDLE] / (2 * RISE)];
    },
    keep: () => ({ high, fast }),
    recall(kept) {
      high.set(kept.high);
      fast.set(kept.fast);
    },
    flow(x, y) {
      const height = (x - 0.5) * 2, speed = (y - 0.5) * 2 * RISE;
      return [STRING_SLOW * speed / 2, STRING_SLOW * PULL * (high[MIDDLE - 1] + high[MIDDLE + 1] - 2 * height) / (2 * RISE)];
    },
    draw(ctx, { x, y, radius }, ball) {
      const along = (i) => x + 0.9 * radius * (2 * i / (BITS - 1) - 1), up = (i) => y - 0.55 * radius * high[i];
      stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.3, dash: [3, 5] }, () => {
        ctx.moveTo(along(0), y);
        ctx.lineTo(along(BITS - 1), y);
      });
      stroke(ctx, { color: COLOR.ink, width: 2.2, alpha: 0.9, join: 'round' }, () => {
        for (let i = 0; i < BITS; i++) (i ? ctx.lineTo(along(i), up(i)) : ctx.moveTo(along(i), up(i)));
      });
      dot(ctx, along(0), y, 4, COLOR.ink);
      dot(ctx, along(BITS - 1), y, 4, COLOR.ink);
      dot(ctx, along(MIDDLE), up(MIDDLE), 0.05 * radius + 3, ball.color);
      drawSpeed(ctx, along(MIDDLE), up(MIDDLE), 0, -0.45 * radius * fast[MIDDLE] / RISE);
    },
  };
}

/* ---------- the weather: the three numbers of Lorenz ----------
   X how fast the air turns (and which way), Y how much warmer the air that rises is than the air
   that sinks, Z how much heat has risen. X' = 10 (Y − X), Y' = X (28 − Z) − Y, Z' = X Y − 8/3 Z.
   The sheet shows X and Z. */
const WEATHER_SLOW = 0.3;
const X_SPAN = 44, Z_SPAN = 50;
function createWeather() {
  let X = 1, Y = 1, Z = 15, turned = 0;
  const rates = (x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - 8 / 3 * z];
  return {
    axes: ['s9spin', 's9warm'],
    start: [0.52, 0.3],
    place(x, y) {
      X = (x - 0.5) * X_SPAN;
      Z = y * Z_SPAN;
      Y = X;
    },
    step(dt) {
      const time = dt * WEATHER_SLOW;
      const [aX, aY, aZ] = rates(X, Y, Z);
      const [bX, bY, bZ] = rates(X + aX * time / 2, Y + aY * time / 2, Z + aZ * time / 2);
      X += bX * time;
      Y += bY * time;
      Z += bZ * time;
      turned += 0.25 * X * time;
      return [0.5 + X / X_SPAN, Z / Z_SPAN];
    },
    keep: () => ({ X, Y, Z, turned }),
    recall(kept) {
      ({ X, Y, Z, turned } = kept);
    },
    flow(x, y) {
      const [fastX, , fastZ] = rates((x - 0.5) * X_SPAN, Y, y * Z_SPAN);
      return [WEATHER_SLOW * fastX / X_SPAN, WEATHER_SLOW * fastZ / Z_SPAN];
    },
    /* The air, turning as fast as X says; in its middle, the heat that has risen. */
    draw(ctx, { x, y, radius }, ball) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      dot(ctx, x, y, 0.5 * radius * Math.sqrt(Math.max(0, Z) / Z_SPAN), GUESS);
      ctx.restore();
      stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.35 }, () => ctx.arc(x, y, 0.7 * radius, 0, TAU));
      for (let i = 0; i < 10; i++) {
        const angle = turned + TAU * i / 10;
        dot(ctx, x + 0.7 * radius * Math.cos(angle), y + 0.7 * radius * Math.sin(angle), 0.045 * radius, ball.color);
      }
      drawSpeed(ctx, x, y - 0.86 * radius, 1.3 * radius * X / X_SPAN, 0);
    },
  };
}

/* ---------- a quantum particle in a box ----------
   Its wave ψ has two numbers at every place, a and b (ψ = a + i b), and obeys the equation of
   Schrödinger, i ψ_t = −½ ψ_xx: a_t = −K b_xx, b_t = K a_xx, stepped in turn. The sheet shows a
   and b at the middle of the box. */
const PLACES = 81, CENTRE = 40;
const SPREAD = 40;                 // K, in places² per second
const QUANTUM_SLOW = 0.6;
const PACKET = 6;                  // places: how wide the wave starts
function createQuantum() {
  const a = new Float32Array(PLACES), b = new Float32Array(PLACES);
  const bend = (wave, i) => wave[i - 1] - 2 * wave[i] + wave[i + 1];
  return {
    axes: ['s9first', 's9second'],
    start: [0.8, 0.5],
    place(x, y) {
      for (let i = 1; i < PLACES - 1; i++) {
        const near = Math.exp(-(((i - CENTRE) / PACKET) ** 2) / 2);
        a[i] = (x - 0.5) * 2 * near;
        b[i] = (y - 0.5) * 2 * near;
      }
    },
    step(dt) {
      const time = dt * QUANTUM_SLOW;
      for (let i = 1; i < PLACES - 1; i++) a[i] -= SPREAD * bend(b, i) * time;
      for (let i = 1; i < PLACES - 1; i++) b[i] += SPREAD * bend(a, i) * time;
      return [0.5 + a[CENTRE] / 2, 0.5 + b[CENTRE] / 2];
    },
    keep: () => ({ a, b }),
    recall(kept) {
      a.set(kept.a);
      b.set(kept.b);
    },
    /* The arrow at a place of the sheet: how the two numbers at the middle would change if the
       whole wave were as it is now, made larger or smaller and turned so that its middle is there. */
    flow(x, y) {
      const first = (x - 0.5) * 2, second = (y - 0.5) * 2;
      const fastA = -SPREAD * bend(b, CENTRE), fastB = SPREAD * bend(a, CENTRE);
      const size = a[CENTRE] ** 2 + b[CENTRE] ** 2;
      if (size < 0.0025) return [QUANTUM_SLOW * fastA / 2, QUANTUM_SLOW * fastB / 2];
      const grow = (fastA * a[CENTRE] + fastB * b[CENTRE]) / size, turn = (fastB * a[CENTRE] - fastA * b[CENTRE]) / size;
      return [QUANTUM_SLOW * (first * grow - second * turn) / 2, QUANTUM_SLOW * (first * turn + second * grow) / 2];
    },
    /* The box, and over its floor how likely the particle is to be found at each place. */
    draw(ctx, { x, y, radius }, ball) {
      const along = (i) => x + 0.85 * radius * (2 * i / (PLACES - 1) - 1), floor = y + 0.45 * radius;
      const up = (i) => floor - 0.9 * radius * Math.min(1, a[i] ** 2 + b[i] ** 2);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(along(0), floor);
      for (let i = 0; i < PLACES; i++) ctx.lineTo(along(i), up(i));
      ctx.lineTo(along(PLACES - 1), floor);
      ctx.closePath();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = GUESS;
      ctx.fill();
      ctx.restore();
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.7 }, () => {
        ctx.moveTo(along(0), floor - 0.95 * radius);
        ctx.lineTo(along(0), floor);
        ctx.lineTo(along(PLACES - 1), floor);
        ctx.lineTo(along(PLACES - 1), floor - 0.95 * radius);
      });
      // the two numbers at every place: the first in gold, the second in white, around the floor
      for (const [wave, color] of [[a, COLOR.curve], [b, COLOR.ink]]) {
        stroke(ctx, { color, width: 1.4, alpha: 0.8, join: 'round' }, () => {
          for (let i = 0; i < PLACES; i++) (i ? ctx.lineTo(along(i), floor - 0.3 * radius * wave[i]) : ctx.moveTo(along(i), floor - 0.3 * radius * wave[i]));
        });
      }
      dot(ctx, along(CENTRE), up(CENTRE), 0.04 * radius + 3, ball.color);
    },
  };
}

/* ---------- a star beside a black hole ----------
   x is its distance r to the hole, y how fast it moves away, v. With the hole's weight 1 and the
   star's turning L² = TURNING:  r' = v,  v' = L²/r³ − 1/r² − 3 L²/r⁴. The last part is what a
   black hole adds to a sun: nearer than INNER nothing can go round, and the star falls in. */
const TURNING = 14;
const CLOSE = 2, REACH = 16;       // the sheet goes from r = CLOSE to r = CLOSE + REACH
const STAR_FAST = 25;              // seconds of the star in one of ours
const INNER = (TURNING - Math.sqrt(TURNING * (TURNING - 12))) / 2;     // where the star can just stay, and the least push takes it away
const STEADY = (TURNING + Math.sqrt(TURNING * (TURNING - 12))) / 2;    // where the star goes round in a circle
const well = (r) => -1 / r + TURNING / (2 * r * r) - TURNING / r ** 3;  // its energy standing still at r
const BRIM = well(INNER);          // with more than this, a star that comes in falls into the hole
const star = {
  axes: ['s9hole', 's9speed'],
  start: [(STEADY - CLOSE) / REACH, 0.5],
  far: true,                       // it may go farther than the sheet shows
  tame: true,                      // near the hole the arrows are huge: the others are not drawn against them
  flow: (x, y) => {
    const r = CLOSE + REACH * Math.max(0, x), leaving = y - 0.5;
    return [STAR_FAST * leaving / REACH, STAR_FAST * (TURNING / r ** 3 - 1 / r ** 2 - 3 * TURNING / r ** 4)];
  },
  turn: (x) => STAR_FAST * Math.sqrt(TURNING) / (CLOSE + REACH * Math.max(0, x)) ** 2,
  reach: (x) => 0.95 * (CLOSE + REACH * x) / (CLOSE + REACH),
  lost: (ball) => ball.x <= 0,     // it has fallen in
  draw(ctx, frame, ball, { orbit, at }) {
    const { x, y, radius } = frame;
    orbit.draw(ctx, frame, ball.color, 1.6);
    dot(ctx, x, y, 0.95 * radius * CLOSE / (CLOSE + REACH) + 2, '#00060F');
    stroke(ctx, { color: COLOR.ink, width: 1.5, alpha: 0.85 }, () => ctx.arc(x, y, 0.95 * radius * CLOSE / (CLOSE + REACH) + 2, 0, TAU));
    if (ball.gone) return;
    const [px, py] = at(ball);
    dot(ctx, x + radius * px, y + radius * py, 0.04 * radius, ball.color);
    const far = Math.hypot(px, py) || 1, leaving = 0.6 * radius * (ball.y - 0.5);
    drawSpeed(ctx, x + radius * px, y + radius * py, leaving * px / far, leaving * py / far);
  },
};

export const MORE_RULES = { waves: createString(), butterfly: createWeather(), quantum: createQuantum(), gravity: star };

/* ---------- their marks and their tries ---------- */
const SAMPLES = 160;
/* The places of the sheet where the star has this energy and moves away (side 1) or comes in
   (−1): one line for each stretch of them that is on the sheet. */
function withEnergy(energy, side) {
  const lines = [[]];
  for (let i = 0; i <= SAMPLES; i++) {
    const x = i / SAMPLES, spare = 2 * (energy - well(CLOSE + REACH * x));
    const y = 0.5 + side * Math.sqrt(Math.max(0, spare));
    if (spare >= 0 && y >= 0 && y <= 1) lines[lines.length - 1].push([x, y]);
    else if (lines[lines.length - 1].length > 0) lines.push([]);
  }
  return lines.filter((line) => line.length > 1);
}
const settled = Math.sqrt(8 / 3 * 27);      // the weather can turn steadily at X = ±this, Z = 27
export const MORE_MARKS = {
  waves: { points: [[0.5, 0.5]], words: [['s9flat', 0.5, 0.6]] },
  butterfly: {
    points: [[0.5 + settled / X_SPAN, 27 / Z_SPAN], [0.5 - settled / X_SPAN, 27 / Z_SPAN]],
    words: [['s9never', 0.5, 0.95]],
  },
  quantum: { points: [[0.5, 0.5]], words: [['s9none', 0.5, 0.6]] },
  // energy 0: with less, the star comes back; energy BRIM: with more, a star that comes in falls into the hole
  gravity: {
    lines: [...withEnergy(0, 1), ...withEnergy(0, -1), ...withEnergy(BRIM, 1), ...withEnergy(BRIM, -1)],
    words: [['s9orbits', 0.5, 0.58], ['s9escapes', 0.75, 0.96], ['s9falls', 0.3, 0.04]],
  },
};
export const MORE_TRIES = {
  waves: [[0.65, 0.5], [0.95, 0.5], [0.65, 0.75], [0.65, 0.95]],
  butterfly: [[0.52, 0.3], [0.535, 0.3], [0.52, 0.6], [0.52, 0.9]],      // the first two almost at one place
  quantum: [[0.7, 0.5], [0.95, 0.5], [0.7, 0.75], [0.7, 0.95]],
  gravity: [[(STEADY - CLOSE) / REACH, 0.5], [0.03, 0.5], [(STEADY - CLOSE) / REACH, 0.7], [(STEADY - CLOSE) / REACH, 0.95]],
};
