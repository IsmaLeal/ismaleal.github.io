/* The car: how it moves once its speed changes (from stage 2 on), and drawing it and its
   speedometer.

   The car sets off at t = 0, t in hours. It crosses a town slowly, speeds up on a motorway and
   slows down again for the next town: its speed is a smooth hill, SLOWEST far from the top.
   NOW is the moment from which the page predicts: the car is then just past its top speed, at
   SPEED_NOW and braking gently. */
import { TAU, clamp } from './math.js';
import { COLOR, big, label, stroke } from './draw.js';

export const NOW = 1;            // hours
export const SPEED_NOW = 100;    // km/h
const SLOWEST = 30;              // km/h
const HILL_WIDTH = 0.12;         // hours
export const FASTEST_AT = NOW - 0.6 * HILL_WIDTH;     // hours: when the car goes fastest
const HILL_HEIGHT = (SPEED_NOW - SLOWEST) * (1 + ((NOW - FASTEST_AT) / HILL_WIDTH) ** 2);

/* The speed of the car at the time t, in km/h. */
export function speedAt(t) {
  return SLOWEST + HILL_HEIGHT / (1 + ((t - FASTEST_AT) / HILL_WIDTH) ** 2);
}

/* How far the car is at the time t from where it set off, in km: the speed, added up. */
export function positionAt(t) {
  const hill = Math.atan((t - FASTEST_AT) / HILL_WIDTH) + Math.atan(FASTEST_AT / HILL_WIDTH);
  return SLOWEST * t + HILL_HEIGHT * HILL_WIDTH * hill;
}

/* ---------- drawing ---------- */

export const CAR_LENGTH = 30;   // px
const CAR_WIDTH = 17;

/* The car seen from above, driving up the screen, with its middle at (x, y).
   A ghost is only an outline: where somebody says the car will be. */
export function drawCar(ctx, x, y, color, isGhost = false) {
  const left = x - CAR_WIDTH / 2;
  const top = y - CAR_LENGTH / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(left, top, CAR_WIDTH, CAR_LENGTH, 5);
  if (isGhost) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.18;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
    // the windscreen and the rear window
    ctx.fillStyle = COLOR.bg;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(left + 2.5, top + 7, CAR_WIDTH - 5, 5);
    ctx.fillRect(left + 3, top + CAR_LENGTH - 8, CAR_WIDTH - 6, 3);
  }
  ctx.restore();
}

const TOP_OF_DIAL = 160;        // km/h
const DIAL_START = TAU * 5 / 12;      // the angle of 0 km/h: down and to the left
const DIAL_SWEEP = TAU * 2 / 3;

/* A speedometer with its middle at (x, y): the needle, and the speed in numbers under it. Its
   strokes and its numbers grow with its radius. With no speed (null) it is broken: no needle, and
   "?" for the number. */
export function drawSpeedometer(ctx, x, y, radius, speed) {
  const angleOf = (kmh) => DIAL_START + DIAL_SWEEP * clamp(kmh / TOP_OF_DIAL, 0, 1);
  stroke(ctx, { color: COLOR.ink, width: Math.max(1.4, radius / 28), alpha: 0.6 }, () => {
    ctx.arc(x, y, radius, DIAL_START, DIAL_START + DIAL_SWEEP);
    for (let kmh = 0; kmh <= TOP_OF_DIAL; kmh += 40) {
      const angle = angleOf(kmh);
      ctx.moveTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
      ctx.lineTo(x + 0.82 * radius * Math.cos(angle), y + 0.82 * radius * Math.sin(angle));
    }
  });
  if (speed !== null) {
    const angle = angleOf(speed);
    stroke(ctx, { color: COLOR.ink, width: Math.max(2.4, radius / 16), cap: 'round' }, () => {
      ctx.moveTo(x, y);
      ctx.lineTo(x + 0.78 * radius * Math.cos(angle), y + 0.78 * radius * Math.sin(angle));
    });
  }
  const size = Math.max(14, radius / (3.4 * big(1)));
  label(ctx, `${speed === null ? '?' : Math.round(speed)} km/h`, x, y + radius * 0.55 + big(size), { size, align: 'center', alpha: 1 });
}
