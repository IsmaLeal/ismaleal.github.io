/* The road and, beside it, the graph of the car's position against t.
   The road runs up the screen and is the vertical axis of the graph: the car is always at the
   height of its point of the graph, and a pencil line joins the two. */
import { COLOR, big, dot, label, pencilLine, stroke } from './draw.js';
import { CAR_LENGTH, drawCar } from './car.js';

const ROAD_WIDTH = 30;
const MARK_SIZE = 13;           // of the words of the marks of the road and of the axis

/* Where the road and the graph go on the canvas of this view.
   range: what the graph shows, { t: [from, to], x: [from, to] }; t in hours, x in km.
   Returns { left, right, top, bottom, road, px, py, kmAt }: the box of the graph, the middle of
   the road, the place on the canvas of a time and of a position, and the position at a height. */
export function placePlot(view, range) {
  const road = big(MARK_SIZE) * 3.5 + 12 + ROAD_WIDTH / 2;      // at its left, room for "400 km"
  const left = road + ROAD_WIDTH / 2 + 12;
  const right = view.width - big(14);
  const top = CAR_LENGTH / 2 + 10;
  const bottom = view.height - Math.max(big(MARK_SIZE) + 12, CAR_LENGTH / 2 + 4);
  const [t0, t1] = range.t;
  const [x0, x1] = range.x;
  return {
    left, right, top, bottom, road,
    px: (t) => left + (right - left) * (t - t0) / (t1 - t0),
    py: (x) => bottom - (bottom - top) * (x - x0) / (x1 - x0),
    kmAt: (y) => x0 + (x1 - x0) * (bottom - y) / (bottom - top),
  };
}

/* The road, with a mark and its words at the left for each of marks: [{ km, text }]. */
export function drawRoad(ctx, plot, marks) {
  const left = plot.road - ROAD_WIDTH / 2;
  const top = plot.top - CAR_LENGTH / 2 - 6;
  const height = plot.bottom + CAR_LENGTH / 2 + 4 - top;
  ctx.save();
  ctx.fillStyle = COLOR.ink;
  ctx.globalAlpha = 0.1;
  ctx.fillRect(left, top, ROAD_WIDTH, height);
  ctx.restore();
  for (const { km, text } of marks) {
    const y = plot.py(km);
    if (y < plot.top - 1 || y > plot.bottom + 1) continue;
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.6 }, () => {
      ctx.moveTo(left - 5, y);
      ctx.lineTo(left + 5, y);
    });
    if (text) label(ctx, text, left - 8, y, { size: MARK_SIZE, align: 'right', base: 'middle', alpha: 0.75 });
  }
}

/* The axis of time under the graph, with a mark and its words for each of ticks: [{ t, text, color }]. */
export function drawTimeAxis(ctx, plot, ticks) {
  stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.6 }, () => {
    ctx.moveTo(plot.left, plot.bottom);
    ctx.lineTo(plot.right, plot.bottom);
  });
  label(ctx, 't', plot.right + 3, plot.bottom, { size: 14, base: 'middle', italic: true, alpha: 0.75 });
  for (const { t, text, color = COLOR.ink } of ticks) {
    const x = plot.px(t);
    stroke(ctx, { color, width: 1.2, alpha: 0.8 }, () => {
      ctx.moveTo(x, plot.bottom - 4);
      ctx.lineTo(x, plot.bottom + 4);
    });
    label(ctx, text, x, plot.bottom + 8, { size: MARK_SIZE, color, align: 'center', base: 'top' });
  }
}

/* The car on the road at this position, its point of the graph at the time t, and the pencil
   line that joins them. */
export function drawCarAt(ctx, plot, km, t, color, isGhost = false) {
  const x = plot.px(t);
  const y = plot.py(km);
  pencilLine(ctx, plot.road + ROAD_WIDTH / 2, y, x, y, color, 0.55);
  dot(ctx, x, y, 4.5, color);
  if (isGhost) dot(ctx, x, y, 2.5, COLOR.bg);
  drawCar(ctx, plot.road, y, color, isGhost);
}
