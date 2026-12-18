/* Stage 1: a ray of light meets the border between the core glass (above) and the cladding plastic (below).
   The reader drags the ray to tilt it. The bent ray follows Snell's law (n₁ sin θ₁ = n₂ sin θ₂, Snell 1621,
   equation 3.1 of the report); how much of the light passes and how much bounces back follows Fresnel's
   formula for this polarisation, the electric field in the plane of the picture (Born and Wolf, 2013,
   Principles of Optics, section 1.5), as in the report's simulation. */
import { N_CLAD, N_CORE } from "./fdtd.js";
import { A3, arrow, CURVE, fit, INK, pencil, text } from "./draw.js";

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
  /* labels(): { top, bottom, passes, bounces } words of the language shown; onChange(angle) after a drag. */
  constructor(canvas, { labels, onChange }) {
    this.canvas = canvas;
    this.labels = labels;
    this.onChange = onChange;
    this.angle = 35;
    this.maths = false;           // the optional maths: the angles are written with their symbols
    let dragging = false;
    const move = (event) => {
      const box = canvas.getBoundingClientRect();
      const { hx, hy } = this.hit();
      const dx = hx - (event.clientX - box.left);
      const dy = hy - (event.clientY - box.top);
      if (dy <= 2) return;                                    // below the border: no ray comes from there
      this.setAngle(Math.min(88, Math.max(0, (Math.atan2(Math.abs(dx), dy) * 180) / Math.PI)));
    };
    canvas.addEventListener("pointerdown", (event) => { dragging = true; canvas.setPointerCapture(event.pointerId); move(event); });
    canvas.addEventListener("pointermove", (event) => { if (dragging) move(event); });
    canvas.addEventListener("pointerup", () => { dragging = false; });
    canvas.addEventListener("pointercancel", () => { dragging = false; });
    // the keyboard: arrows tilt the ray a degree at a time
    canvas.addEventListener("keydown", (event) => {
      const by = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[event.key];
      if (by === undefined) return;
      event.preventDefault();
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
    const L = Math.min(w * 0.42, h * 0.46);
    // the two materials
    ctx.fillStyle = "rgba(14, 52, 98, 0.85)";
    ctx.fillRect(0, 0, w, hy);
    ctx.strokeStyle = "rgba(244, 239, 230, 0.7)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(w, hy);
    ctx.stroke();
    text(ctx, words.top, 14, 20, { size: 15, colour: INK });
    text(ctx, words.bottom, 14, h - 20, { size: 15, colour: INK });
    // the perpendicular to the border, and the critical angle
    ctx.save();
    pencil(ctx);
    ctx.strokeStyle = "rgba(244, 239, 230, 0.45)";
    ctx.beginPath();
    ctx.moveTo(hx, hy - L);
    ctx.lineTo(hx, hy + L);
    ctx.stroke();
    const c = (CRITICAL * Math.PI) / 180;
    ctx.strokeStyle = "rgba(225, 175, 237, 0.55)";
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx - L * 0.8 * Math.sin(c), hy - L * 0.8 * Math.cos(c));
    ctx.stroke();
    ctx.restore();
    text(ctx, `${Math.round(CRITICAL)}°`, hx - L * 0.86 * Math.sin(c), hy - L * 0.86 * Math.cos(c), { size: 13, colour: A3, align: "center" });

    const a = (this.angle * Math.PI) / 180;
    const { out, passes } = crossing(this.angle);
    const sx = hx - L * Math.sin(a);
    const sy = hy - L * Math.cos(a);
    ctx.lineWidth = 3;
    // the light that comes
    ctx.strokeStyle = CURVE;
    ctx.fillStyle = CURVE;
    arrow(ctx, sx, sy, hx - 0.06 * (hx - sx), hy - 0.06 * (hy - sy), 11);
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, 2 * Math.PI);
    ctx.fill();
    // the light that bounces back
    ctx.globalAlpha = 0.15 + 0.85 * (1 - passes);
    arrow(ctx, hx, hy, hx + L * Math.sin(a), hy - L * Math.cos(a), 11);
    // the light that passes
    if (out !== null) {
      const b = (out * Math.PI) / 180;
      ctx.globalAlpha = 0.15 + 0.85 * passes;
      arrow(ctx, hx, hy, hx + L * Math.sin(b), hy + L * Math.cos(b), 11);
    }
    ctx.globalAlpha = 1;
    // the angles
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.arc(hx, hy, 34, -Math.PI / 2 - a, -Math.PI / 2);
    ctx.stroke();
    const first = this.maths ? `θ₁ = ${Math.round(this.angle)}°` : `${Math.round(this.angle)}°`;
    text(ctx, first, hx - 44 * Math.sin(a / 2) - 4, hy - 50 * Math.cos(a / 2), { size: 15, align: "right" });
    if (out !== null && this.maths) {
      const b = (out * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(hx, hy, 34, Math.PI / 2 - b, Math.PI / 2);
      ctx.stroke();
      text(ctx, `θ₂ = ${Math.round(out)}°`, hx + 44 * Math.sin(b / 2) + 4, hy + 50 * Math.cos(b / 2), { size: 15 });
    }
    // how much goes each way
    const pct = (x) => `${Math.round(100 * x)} %`;
    text(ctx, `${words.bounces} ${pct(1 - passes)}`, hx + L * Math.sin(a) * 0.62 + 10, hy - L * Math.cos(a) * 0.62 - 4, { size: 14, colour: CURVE });
    if (out !== null) {
      const b = (out * Math.PI) / 180;
      text(ctx, `${words.passes} ${pct(passes)}`, hx + L * Math.sin(b) * 0.62 + 10, hy + L * Math.cos(b) * 0.62, { size: 14, colour: CURVE });
    }
  }
}
