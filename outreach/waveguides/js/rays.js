/* Stage 1: a ray of light meets the border between the core glass (above) and the cladding plastic (below).
   The reader drags the ray to tilt it. The bent ray follows Snell's law (n₁ sin θ₁ = n₂ sin θ₂, Snell 1621,
   equation 3.1 of the report); how much of the light passes and how much bounces back follows Fresnel's
   formula for this polarisation, the electric field in the plane of the picture (Born and Wolf, 2013,
   Principles of Optics, section 1.5), as in the report's simulation. */
import { N_CLAD, N_CORE } from "./fdtd.js";
import { A3, arrow, bigger, CURVE, fit, handle, INK, label, pencil, text } from "./draw.js";

export const CRITICAL = (Math.asin(N_CLAD / N_CORE) * 180) / Math.PI;   // 60.0°

/* For an angle θ₁ (degrees, from the perpendicular): the angle of the ray that passes (null if none
   passes), and the fraction of the light's energy that passes. */
export function crossing(angle) {
  const a = (angle * Math.PI) / 180;
  const s = (N_CORE / N_CLAD) * Math.sin(a);
  if (s >= 1) return { out: null, passes: 0 };
  const b = Math.asin(s);
  const r = (N_CLAD * Math.cos(a) - N_CORE * Math.cos(b)) / (N_CLAD * Math.cos(a) + N_CORE * Math.cos(b));
  return { out: (b * 180) / Math.PI, passes: 1 - r * r };
}

export class Rays {
  /* labels(): { top, bottom, passes, bounces, pull } words of the language shown; onChange(angle) after a drag. */
  constructor(canvas, { labels, onChange }) {
    this.canvas = canvas;
    this.labels = labels;
    this.onChange = onChange;
    this.angle = 25;
    this.touched = false;
    this.maths = false;           // the optional maths: the angles are written with their symbols
    this.held = false;            // a finger is on it
    const move = (event) => {
      this.touched = true;
      const box = canvas.getBoundingClientRect();
      const { hx, hy } = this.hit();
      const dx = hx - (event.clientX - box.left);
      const dy = hy - (event.clientY - box.top);
      if (dy <= 2) return;                                    // below the border: no ray comes from there
      this.setAngle(Math.min(88, Math.max(0, (Math.atan2(Math.abs(dx), dy) * 180) / Math.PI)));
    };
    canvas.addEventListener("pointerdown", (event) => { this.held = true; canvas.setPointerCapture(event.pointerId); move(event); });
    canvas.addEventListener("pointermove", (event) => { if (this.held) move(event); });
    canvas.addEventListener("pointerup", () => { this.held = false; });
    canvas.addEventListener("pointercancel", () => { this.held = false; });
    // the keyboard: arrows tilt the ray a degree at a time
    canvas.addEventListener("keydown", (event) => {
      const by = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[event.key];
      if (by === undefined) return;
      event.preventDefault();
      this.touched = true;
      this.setAngle(Math.min(88, Math.max(0, Math.round(this.angle) + by)));
    });
  }

  setAngle(angle) {
    this.angle = angle;
    this.draw();
    this.onChange(angle);
  }

  hit() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    return { hx: w * 0.5, hy: h * 0.52, w, h };
  }

  draw() {
    const { ctx, w, h } = fit(this.canvas);
    if (w === 0) return;
    const { hx, hy } = this.hit();
    const words = this.labels();
    const big = bigger();
    const L = Math.min(w * 0.44, h * 0.46);
    // the two materials
    ctx.fillStyle = "rgba(17, 60, 112, 0.95)";
    ctx.fillRect(0, 0, w, hy);
    ctx.strokeStyle = "rgba(244, 239, 230, 0.7)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(w, hy);
    ctx.stroke();
    text(ctx, words.top, 12, hy - 14 * big, { size: 15 });
    text(ctx, words.bottom, 12, hy + 14 * big, { size: 15 });
    // the perpendicular to the border, and the critical angle
    ctx.save();
    pencil(ctx);
    ctx.strokeStyle = "rgba(244, 239, 230, 0.45)";
    ctx.beginPath();
    ctx.moveTo(hx, hy - L);
    ctx.lineTo(hx, hy + L);
    ctx.stroke();
    const c = (CRITICAL * Math.PI) / 180;
    ctx.strokeStyle = "rgba(225, 175, 237, 0.7)";
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx - L * 0.8 * Math.sin(c), hy - L * 0.8 * Math.cos(c));
    ctx.stroke();
    ctx.restore();
    text(ctx, `${Math.round(CRITICAL)}°`, hx - L * 0.9 * Math.sin(c), hy - L * 0.9 * Math.cos(c), { size: 15, colour: A3, align: "center" });

    const a = (this.angle * Math.PI) / 180;
    const { out, passes } = crossing(this.angle);
    const sx = hx - L * Math.sin(a);
    const sy = hy - L * Math.cos(a);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = CURVE;
    ctx.fillStyle = CURVE;
    // the light that comes
    arrow(ctx, sx, sy, hx - 0.04 * (hx - sx), hy - 0.04 * (hy - sy), 12);
    // the light that bounces back, as strong as the part of the light that it takes
    ctx.globalAlpha = 0.12 + 0.88 * (1 - passes);
    arrow(ctx, hx, hy, hx + L * Math.sin(a), hy - L * Math.cos(a), 12);
    // the light that passes
    const b = out === null ? 0 : (out * Math.PI) / 180;
    if (out !== null) {
      ctx.globalAlpha = 0.12 + 0.88 * passes;
      arrow(ctx, hx, hy, hx + L * Math.sin(b), hy + L * Math.cos(b), 12);
    }
    ctx.globalAlpha = 1;
    handle(ctx, sx, sy, CURVE, !this.touched);
    if (!this.touched) {
      // beside the handle; on a narrow figure, where it does not fit, under it
      if (sx < 130) label(ctx, words.pull, 8, sy + 28, { size: 15 });
      else label(ctx, words.pull, sx - 24, sy, { size: 15, align: "right" });
    }
    // the angles: between the ray and the perpendicular, or on its other side when there is no room
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.arc(hx, hy, 40, -Math.PI / 2 - a, -Math.PI / 2);
    ctx.stroke();
    const first = this.maths ? `θ₁ = ${Math.round(this.angle)}°` : `${Math.round(this.angle)}°`;
    if (this.angle > 40 && !this.maths) label(ctx, first, hx - 62 * Math.sin(a / 2), hy - 62 * Math.cos(a / 2), { size: 16, align: "center" });
    else label(ctx, first, hx + 10, hy - 52, { size: 16 });
    if (out !== null && this.maths) {
      ctx.beginPath();
      ctx.arc(hx, hy, 40, Math.PI / 2 - b, Math.PI / 2);
      ctx.stroke();
      label(ctx, `θ₂ = ${Math.round(out)}°`, hx - 10, hy + 52, { size: 16, align: "right" });
    }
    // how much goes each way, beside the tip of each arrow and inside the figure
    const tag = (word, part, x, y) => {
      const said = `${word} ${Math.round(100 * part)} %`;
      text(ctx, "", x, y, { size: 16 });
      const wide = ctx.measureText(said).width;
      const left = Math.min(w - wide - 6, x);
      // on a narrow figure it could fall on the angle of the ray, which is written at hy - 52: over it, or under
      const row = 18 * big;
      if (this.maths && left < hx + 14 + 72 * big && Math.abs(y - (hy - 52)) < row) y = hy - 52 - row < 14 ? hy - 52 + row : hy - 52 - row;
      label(ctx, said, left, Math.max(14, Math.min(h - 14, y)), { size: 16, colour: CURVE });
    };
    tag(words.bounces, 1 - passes, Math.max(hx + L * 0.8 * Math.sin(a) + 14, hx + (this.maths ? 100 : 56) * big), hy - L * 0.8 * Math.cos(a) + (this.angle > 60 ? -26 : 0));
    if (out !== null) tag(words.passes, passes, hx + L * 0.8 * Math.sin(b) + 14, hy + L * 0.8 * Math.cos(b) + (out > 60 ? 26 : 0));
  }
}
