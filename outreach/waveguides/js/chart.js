/* A plain chart for the results of the report: axes with their ticks and names, lines and dots.
   spec: { x: [min, max], y: [min, max], xTicks, yTicks, xName, yName, xFormat, yFormat,
           series: [{ points: [[x, y, words, lift]…], colour, line, dots, size }] (words beside a point, lift lines higher), marks: [{ x, words, colour }],
           legend: [{ words, colour, dots }] } */
import { bigger, fit, INK, label, pencil, text } from "./draw.js";

export function drawChart(canvas, spec) {
  const { ctx, w, h } = fit(canvas);
  if (w === 0) return;
  const big = bigger();
  const rows = (spec.legend || []).length;
  const pad = { left: 62 * big, right: 18, top: 12 + (w < 520 ? 21 * big * Math.ceil(rows / 2) : 21 * big), bottom: 46 * big };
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
    text(ctx, fy(t), X(spec.x[0]) - 8, Y(t), { size: 14, align: "right" });
  }
  for (const t of spec.xTicks) text(ctx, fx(t), X(t), Y(spec.y[0]) + 13 * big, { size: 14, align: "center" });
  text(ctx, spec.xName, (X(spec.x[0]) + X(spec.x[1])) / 2, h - 11 * big, { size: 15, align: "center" });
  ctx.save();
  ctx.translate(10 * big, (Y(spec.y[0]) + Y(spec.y[1])) / 2);
  ctx.rotate(-Math.PI / 2);
  text(ctx, spec.yName, 0, 0, { size: 15, align: "center" });
  ctx.restore();
  // vertical marks (the critical angle…)
  for (const mark of spec.marks || []) {
    ctx.save();
    pencil(ctx);
    ctx.strokeStyle = mark.colour;
    ctx.beginPath(); ctx.moveTo(X(mark.x), Y(spec.y[0])); ctx.lineTo(X(mark.x), Y(spec.y[1])); ctx.stroke();
    ctx.restore();
    text(ctx, mark.words, X(mark.x) + 5, Y(spec.y[1]) + 2, { size: 15, colour: mark.colour, base: "top" });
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
      for (const [x, y] of s.points) { ctx.beginPath(); ctx.arc(X(x), Y(y), s.size || 4.5, 0, 2 * Math.PI); ctx.fill(); }
    }
    for (const [x, y, words, lift = 1] of s.points) {
      // on a low chart there is no room for the words that go well over their point
      if (!words || (lift > 2 && h < 240)) continue;
      // near the right edge, the words end at the edge, clear of the line that comes down on their left
      const left = X(x) > w - pad.right - 70 * big;
      label(ctx, words, left ? w - 2 : X(x) + 8, Y(y) - 14 * lift * big, { size: 15, colour: s.colour, align: left ? "right" : "left" });
    }
  }
  // the legend, over the chart: in one line, or in two columns on a narrow screen
  const columns = w < 520 ? 2 : rows;
  const wide = Math.min(170 * big, (w - pad.left - pad.right) / Math.max(1, columns));
  (spec.legend || []).forEach((item, n) => {
    const x = pad.left + (n % columns) * wide;
    const y = 12 * big + Math.floor(n / columns) * 21 * big;
    ctx.fillStyle = item.colour;
    ctx.strokeStyle = item.colour;
    ctx.lineWidth = 2;
    if (item.dots) { ctx.beginPath(); ctx.arc(x + 8, y, 5, 0, 2 * Math.PI); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 16, y); ctx.stroke(); }
    text(ctx, item.words, x + 23, y, { size: 15, colour: INK });
  });
}
