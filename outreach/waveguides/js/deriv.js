/* Stage 2, optional maths: how a slope becomes a subtraction. A curve f, a point x, and the two points at
   x − Δx and x + Δx; the line through them (the central difference, equation 2.1 of the report) and the
   true slope at x. The reader drags the outer points to change Δx. */
import { A3, CURVE, fit, handle, INK, pencil, text } from "./draw.js";

const f = (x) => Math.sin(x) + 0.35 * Math.sin(2.1 * x + 0.6);
const slope = (x) => Math.cos(x) + 0.735 * Math.cos(2.1 * x + 0.6);
const X0 = 1.1;
const RANGE = [-1.2, 3.6];

export class Difference {
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.dx = 1.3;
    this.touched = false;
    this.held = false;            // a finger is on it
    const move = (event) => {
      this.touched = true;
      const box = canvas.getBoundingClientRect();
      const x = this.toX(event.clientX - box.left);
      this.setDx(Math.min(1.8, Math.max(0.05, Math.abs(x - X0))));
    };
    canvas.addEventListener("pointerdown", (event) => { this.held = true; canvas.setPointerCapture(event.pointerId); move(event); });
    canvas.addEventListener("pointermove", (event) => { if (this.held) move(event); });
    canvas.addEventListener("pointerup", () => { this.held = false; });
    canvas.addEventListener("keydown", (event) => {
      const by = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[event.key];
      if (by === undefined) return;
      event.preventDefault();
      this.setDx(Math.min(1.8, Math.max(0.05, this.dx + by)));
    });
  }

  setDx(dx) {
    this.dx = dx;
    this.draw();
    this.onChange(this.values());
  }

  /* The numbers of the formula: the true slope, and the one from the two points. */
  values() {
    const { dx } = this;
    return { dx, exact: slope(X0), guess: (f(X0 + dx) - f(X0 - dx)) / (2 * dx) };
  }

  toX(px) {
    const w = this.canvas.clientWidth;
    return RANGE[0] + ((px - 20) / (w - 40)) * (RANGE[1] - RANGE[0]);
  }

  draw() {
    const { ctx, w, h } = fit(this.canvas);
    if (w === 0) return;
    const X = (x) => 20 + ((x - RANGE[0]) / (RANGE[1] - RANGE[0])) * (w - 40);
    const Y = (y) => h * 0.5 - y * h * 0.26;
    // the curve
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let n = 0; n <= 200; n += 1) {
      const x = RANGE[0] + (n / 200) * (RANGE[1] - RANGE[0]);
      if (n) ctx.lineTo(X(x), Y(f(x))); else ctx.moveTo(X(x), Y(f(x)));
    }
    ctx.stroke();
    const { dx, exact, guess } = this.values();
    const reach = 1.6;
    // the true slope at x
    ctx.strokeStyle = CURVE;
    ctx.beginPath();
    ctx.moveTo(X(X0 - reach), Y(f(X0) - reach * exact));
    ctx.lineTo(X(X0 + reach), Y(f(X0) + reach * exact));
    ctx.stroke();
    // the line through the two points
    ctx.save();
    pencil(ctx);
    ctx.strokeStyle = A3;
    ctx.beginPath();
    ctx.moveTo(X(X0 - reach), Y(f(X0) - reach * guess));
    ctx.lineTo(X(X0 + reach), Y(f(X0) + reach * guess));
    ctx.stroke();
    ctx.restore();
    // the points
    for (const x of [X0 - dx, X0 + dx]) handle(ctx, X(x), Y(f(x)), A3, false);
    ctx.fillStyle = CURVE;
    ctx.beginPath();
    ctx.arc(X(X0), Y(f(X0)), 6, 0, 2 * Math.PI);
    ctx.fill();
    const base = h - 18;
    // when the two are close, their names step aside
    const aside = Math.max(0, 34 - (X(X0 + dx) - X(X0)));
    text(ctx, "x − Δx", X(X0 - dx) - aside, base, { size: 14, colour: A3, align: "center", italic: true });
    text(ctx, "x", X(X0), base - 24, { size: 14, colour: CURVE, align: "center", italic: true });
    text(ctx, "x + Δx", X(X0 + dx) + aside, base, { size: 14, colour: A3, align: "center", italic: true });
  }
}
