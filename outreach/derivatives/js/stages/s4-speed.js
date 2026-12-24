/* Stage 4 · no speedometer. The same car and the same trip, already driven: its curve is whole,
   and the speedometer is covered. The car asks at what moment of the trip it goes fastest; the
   reader moves the time with the knob, reads in the lens and in the corner of the graph the
   metres gone in 1 second, and answers with the button, which lifts the cover. After a hit the
   stage ends step by step: the metres over the second as a fraction, then dx over dt, then the
   letter t of the axis lit: a derivative in time. (All that is in ../steepest.js; here is only
   what is of this stage: the road, the car, the speedometer and the words.) */
import { TAU, clamp } from '../math.js';
import { COLOR, REAL, big } from '../draw.js';
import { drawSpeedometer, positionAt, speedAt } from '../car.js';
import { drawCarAt, drawRoad } from '../plot.js';
import { KNOB, setupSteepest } from '../steepest.js';
import { t } from '../i18n.js';

const MARKS = [50, 100].map((km) => ({ km, text: `${km} km` }));
const TICKS = [1, 2].map((hour) => ({ t: hour, text: `${hour} h` }));

/* The metres gone in 1 second at a moment, as written, and the km/h they come to. */
const metresAt = (hours) => Number((speedAt(hours) / 3.6).toFixed(1));
const kmhAt = (hours) => Math.round(3.6 * metresAt(hours));

export default function setup() {
  return setupSteepest('s4', {
    ticks: () => TICKS,
    axisLetter: () => 't',
    back(ctx, plot, hours) {
      drawRoad(ctx, plot, MARKS);
      drawCarAt(ctx, plot, positionAt(hours), hours, REAL);
    },
    front() {},
    /* The speedometer; covered, a disc hides its needle. */
    gauge(ctx, plot, hours, covered, swing) {
      const radius = clamp(0.2 * Math.min(plot.right - plot.left, plot.bottom - plot.top), 36, 92);
      const x = plot.right - radius - 6;
      const y = plot.bottom - 0.55 * radius - 2 * big(Math.max(14, radius / (3.4 * big(1)))) - 2 * KNOB;
      drawSpeedometer(ctx, x, y, radius, covered ? null : speedAt(hours) * swing);
      if (!covered) return;
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = COLOR.ink;
      ctx.beginPath();
      ctx.arc(x, y, 0.8 * radius, 0, TAU);
      ctx.fill();
      ctx.restore();
    },
    rows(hours, open) {
      const rows = [{ from: '1 s', to: t('metres')(metresAt(hours)) }];
      if (open) rows.push({ from: '3600 s', to: `${kmhAt(hours)} km` });
      return rows;
    },
    fraction: (hours) => ({ top: t('metres')(metresAt(hours)), bottom: '1 s', value: `${kmhAt(hours)} km/h` }),
    letters: { top: 'dx', bottom: 'dt' },
    missWords: kmhAt,
  });
}
