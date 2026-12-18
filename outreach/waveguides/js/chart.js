/* A plain chart for the results of the report: axes with their ticks and names, lines and dots.
   spec: { x: [min, max], y: [min, max], xTicks, yTicks, xName, yName, xFormat, yFormat,
           series: [{ points: [[x, y]…], colour, line, dots }], marks: [{ x, words, colour }],
           legend: [{ words, colour, dots }] } */
import { fit, FONT, INK, pencil, text } from "./draw.js";

export function drawChart(canvas, spec) {
  const { ctx, w, h } = fit(canvas);
  if (w === 0) return;
  const pad = { left: 54, right: 18, top: 34, bottom: 52 };
  const X = (x) => pad.left + ((x - spec.x[0]) / (spec.x[1] - spec.x[0])) * (w - pad.left - pad.right);
  const Y = (y) => h - pad.bottom - ((y - spec.y[0]) / (spec.y[1] - spec.y[0])) * (h - pad.top - pad.bottom);
  const fx = spec.xFormat || String;
  const fy = spec.yFormat || String;
  // the axes and their ticks
  ctx.strokeStyle = "rgba(244, 239, 230, 0.8)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(X(spec.x[0]), Y(spec.y[1]));
  ctx.lineTo(X(spec.x[0]), Y(spec.y[0]));
  ctx.lineTo(X(spec.x[1]), Y(spec.y[0]));
  ctx.stroke();
  ctx.strokeStyle = "rgba(244, 239, 230, 0.08)";
  for (const t of spec.yTicks) {
    ctx.beginPath(); ctx.moveTo(X(spec.x[0]), Y(t)); ctx.lineTo(X(spec.x[1]), Y(t)); ctx.stroke();
    text(ctx, fy(t), X(spec.x[0]) - 8, Y(t), { size: 13, align: "right" });
  }
  for (const t of spec.xTicks) text(ctx, fx(t), X(t), Y(spec.y[0]) + 14, { size: 13, align: "center" });
  text(ctx, spec.xName, (X(spec.x[0]) + X(spec.x[1])) / 2, h - 12, { size: 14, align: "center" });
  ctx.save();
  ctx.translate(13, (Y(spec.y[0]) + Y(spec.y[1])) / 2);
  ctx.rotate(-Math.PI / 2);
  text(ctx, spec.yName, 0, 0, { size: 14, align: "center" });
  ctx.restore();
  // vertical marks (the critical angle…)
  for (const mark of spec.marks || []) {
    ctx.save();
    pencil(ctx);
    ctx.strokeStyle = mark.colour;
    ctx.beginPath(); ctx.moveTo(X(mark.x), Y(spec.y[0])); ctx.lineTo(X(mark.x), Y(spec.y[1])); ctx.stroke();
    ctx.restore();
    text(ctx, mark.words, X(mark.x) + 5, Y(spec.y[1]) + 2, { size: 13, colour: mark.colour, base: "top" });
  }
  // the data
  for (const s of spec.series) {
    ctx.strokeStyle = s.colour;
    ctx.fillStyle = s.colour;
    ctx.lineWidth = 2;
    if (s.line) {
      ctx.beginPath();
      s.points.forEach(([x, y], n) => (n ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
      ctx.stroke();
    }
    if (s.dots) {
      for (const [x, y] of s.points) { ctx.beginPath(); ctx.arc(X(x), Y(y), 4.5, 0, 2 * Math.PI); ctx.fill(); }
    }
    for (const [x, y, words] of s.points) {
      if (!words) continue;
      // near the right edge, the words go to the left of their point
      const left = X(x) > w - pad.right - 70;
      text(ctx, words, X(x) + (left ? -8 : 8), Y(y) - 12, { size: 14, colour: s.colour, align: left ? "right" : "left" });
    }
  }
  // the legend, top right
  let ly = pad.top - 18;
  ctx.font = `13px ${FONT}`;
  for (const item of spec.legend || []) {
    const right = w - pad.right;
    const width = ctx.measureText(item.words).width;
    ctx.fillStyle = item.colour;
    ctx.strokeStyle = item.colour;
    ctx.lineWidth = 2;
    if (item.dots) { ctx.beginPath(); ctx.arc(right - width - 14, ly, 4, 0, 2 * Math.PI); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(right - width - 22, ly); ctx.lineTo(right - width - 6, ly); ctx.stroke(); }
    text(ctx, item.words, right, ly, { size: 13, colour: INK, align: "right" });
    ly += 18;
  }
}
