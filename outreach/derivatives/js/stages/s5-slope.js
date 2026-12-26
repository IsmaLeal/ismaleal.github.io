/* Stage 5 · the curve as a road. The curve of the trip is seen as a mountain road from the side:
   the hours of the axis become km along the ground, and the km of the road, metres of height
   (1 h → 1 km and 1 km → 1 m, so that the car that went at 100 km/h climbs a slope of 10 %). The
   car asks where it is hardest to climb; the reader moves the car with the knob, reads in the
   lens and in the corner of the graph the metres climbed in 100 m, and answers with the button,
   which fills the slope sign in. After a hit the stage ends as stage 4 does, with one look
   through the lens: the metres climbed over the 100 m as a fraction, then dh over dx; and once
   the knob is moved again, the letter x of the axis lit, a derivative in space, beside dx over dt.
   (All that is in ../steepest.js; here is only what is of this stage: the mountain, the car seen
   from the side, the sign, the words.) */
import { clamp, mix } from '../math.js';
import { COLOR, GUESS, REAL, big, label, stroke } from '../draw.js';
import { positionAt, speedAt } from '../car.js';
import { drawCarAt, drawRoad } from '../plot.js';
import { KNOB, TRIP, setupSteepest } from '../steepest.js';
import { t } from '../i18n.js';

const HEIGHTS = [50, 100];      // the marks of the vertical axis: km of road before, metres of height after
const PLACES = [1, 2];          // those of the horizontal axis: hours before, km along the ground after
const SAMPLES = 160;

/* The metres climbed in 100 m at a place, as written: the per cent of the slope. */
const climbAt = (hours) => Number((speedAt(hours) / 10).toFixed(1));

/* Two texts, one going and one coming, as one mark of an axis. */
const crossed = (before, after, shown) => (shown < 0.5 ? before : after);

/* The car seen from the side, on the road at this point, tilted as the road is. */
export function drawSideCar(ctx, x, y, angle, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = REAL;
  ctx.beginPath();
  ctx.roundRect(-17, -15, 34, 9, 3);       // the body
  ctx.roundRect(-9, -22, 17, 9, 4);        // the cabin
  ctx.fill();
  ctx.fillStyle = COLOR.bg;
  for (const wheel of [-10, 10]) {
    ctx.beginPath();
    ctx.arc(wheel, -5, 5.5, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = REAL;
  for (const wheel of [-10, 10]) {
    ctx.beginPath();
    ctx.arc(wheel, -5, 3.6, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

export default function setup() {
  return setupSteepest('s5', {
    ticks: (shown) => PLACES.map((place) => ({ t: place, text: crossed(`${place} h`, `${place} km`, shown) })),
    axisLetter: (shown) => crossed('t', 'x', shown),
    /* The road of the stages before goes, with its car; the ground under the curve comes. */
    back(ctx, plot, hours, shown) {
      ctx.save();
      ctx.globalAlpha = 1 - shown;
      if (shown < 1) {
        drawRoad(ctx, plot, HEIGHTS.map((km) => ({ km, text: '' })));
        drawCarAt(ctx, plot, positionAt(hours), hours, REAL);
      }
      ctx.restore();
      for (const height of HEIGHTS) {
        label(ctx, crossed(`${height} km`, `${height} m`, shown), plot.left - 12, plot.py(height), {
          size: 13, align: 'right', base: 'middle', alpha: 0.75 * Math.abs(1 - 2 * shown),
        });
      }
      stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.6 * shown }, () => {
        ctx.moveTo(plot.left, plot.bottom);
        ctx.lineTo(plot.left, plot.top);
      });
      ctx.save();
      ctx.globalAlpha = 0.12 * shown;
      ctx.fillStyle = COLOR.ink;
      ctx.beginPath();
      ctx.moveTo(plot.px(0), plot.bottom);
      for (let i = 0; i <= SAMPLES; i++) ctx.lineTo(plot.px(TRIP * i / SAMPLES), plot.py(positionAt(TRIP * i / SAMPLES)));
      ctx.lineTo(plot.px(TRIP), plot.bottom);
      ctx.fill();
      ctx.restore();
    },
    front(ctx, plot, hours, shown) {
      const slope = speedAt(hours) * (plot.py(0) - plot.py(1)) / (plot.px(1) - plot.px(0));
      drawSideCar(ctx, plot.px(hours), plot.py(positionAt(hours)), -Math.atan(slope), shown);
    },
    /* The slope sign, on its post: a wedge, and under it the per cent, or "?" while covered. */
    gauge(ctx, plot, hours, covered, swing) {
      const side = clamp(0.24 * Math.min(plot.right - plot.left, plot.bottom - plot.top), 54, 120);
      const x = plot.right - side - 6;
      const y = plot.bottom - side - 3 * KNOB - big(8);
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.6 }, () => {
        ctx.moveTo(x + side / 2, y + side);
        ctx.lineTo(x + side / 2, plot.bottom);
      });
      ctx.save();
      ctx.fillStyle = COLOR.bg;
      ctx.beginPath();
      ctx.roundRect(x, y, side, side, 8);
      ctx.fill();
      ctx.restore();
      stroke(ctx, { color: COLOR.ink, width: Math.max(2, side / 30), alpha: 0.85 }, () => {
        ctx.roundRect(x, y, side, side, 8);
      });
      // the wedge: as steep as the place, once the cover is off
      const rise = covered ? 0.3 : mix(0, clamp(speedAt(hours) / 125, 0.15, 1) * 0.42, swing);
      ctx.save();
      ctx.globalAlpha = covered ? 0.25 : 0.9;
      ctx.fillStyle = covered ? COLOR.ink : GUESS;
      ctx.beginPath();
      ctx.moveTo(x + 0.18 * side, y + 0.5 * side);
      ctx.lineTo(x + 0.82 * side, y + 0.5 * side);
      ctx.lineTo(x + 0.82 * side, y + (0.5 - rise) * side);
      ctx.fill();
      ctx.restore();
      label(ctx, covered ? '? %' : t('percent')(climbAt(hours)), x + side / 2, y + 0.76 * side, {
        size: Math.max(14, side / (3.6 * big(1))), align: 'center', base: 'middle', alpha: 1,
      });
    },
    rows: (hours) => [{ from: '100 m', to: t('metres')(climbAt(hours)) }],
    zooms: [1],
    fraction: (hours) => ({ top: t('metres')(climbAt(hours)), bottom: '100 m', value: t('percent')(climbAt(hours)) }),
    letters: { top: 'dh', bottom: 'dx' },
    others: [{ top: 'dx', bottom: 'dt' }],
    missWords: (hours) => t('percent')(climbAt(hours)),
  }, { intro: true });
}
