/* Stage 3, optional maths: a mode drawn as a ray that bounces between the two walls of the core (figure 4.2
   of the report). The ray meets the walls at the angle θ of the mode; its arrow k splits into kx, along the
   fibre, and ky, across it. */
import { A1, A3, arrow, CURVE, fit, INK, onComputer, pencil, text } from "./draw.js";

export class Zigzag {
  constructor(canvas) {
    this.canvas = canvas;
    this.angle = 71.26;           // degrees, from the perpendicular to the walls
    this.label = "";              // which mode, written in the corner
  }

  draw() {
    const { ctx, w, h } = fit(this.canvas);
    if (w === 0 || h < 40) return;                  // no room: the ray below would never cross the figure
    // low enough for a whole crossing to fit in the width
    const H = Math.min(h * 0.58, onComputer() ? Infinity : 210, w * 0.23);
    const top = (h - H) / 2;
    const a = (this.angle * Math.PI) / 180;
    ctx.fillStyle = "rgba(14, 52, 98, 0.9)";
    ctx.fillRect(0, top, w, H);
    ctx.strokeStyle = "rgba(244, 239, 230, 0.7)";
    ctx.lineWidth = 1.2;
    for (const y of [top, top + H]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // the ray: down and up across the core, H tan θ along it at every crossing
    const run = H * Math.tan(a);
    ctx.strokeStyle = CURVE;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let x = -run * 0.5;
    let down = true;
    ctx.moveTo(x, top + H / 2);
    x += run / 2;
    ctx.lineTo(x, top + H);
    while (x < w + run) {
      x += run;
      ctx.lineTo(x, down ? top : top + H);
      down = !down;
    }
    ctx.stroke();
    // one bounce, on the bottom wall, with its angle and the perpendicular
    const bx = run * 0.5 + run * Math.max(0, Math.round((w * 0.45 - run * 0.5) / (2 * run))) * 2;
    ctx.save();
    pencil(ctx);
    ctx.strokeStyle = "rgba(244, 239, 230, 0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bx, top + H); ctx.lineTo(bx, top + H * 0.25); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, top + H, 34, -Math.PI / 2 - a, -Math.PI / 2);
    ctx.stroke();
    text(ctx, "θ", bx - 48 * Math.sin(a / 2), top + H - 48 * Math.cos(a / 2), { size: 18, italic: true, align: "center" });
    // the arrow k on the rising ray after the bounce, and its two parts
    const L = Math.min(H * 0.95, 150);
    const kx = L * Math.sin(a);
    const ky = L * Math.cos(a);
    const ox = bx + 12 * Math.sin(a);
    const oy = top + H - 12 * Math.cos(a);
    ctx.lineWidth = 2;
    ctx.strokeStyle = ctx.fillStyle = INK;
    arrow(ctx, ox, oy, ox + kx, oy - ky, 9);
    text(ctx, "k", ox + kx * 0.5 - 12, oy - ky * 0.5 - 10, { size: 18, italic: true });
    ctx.strokeStyle = ctx.fillStyle = CURVE;
    arrow(ctx, ox, oy, ox + kx, oy, 8);
    withIndex(ctx, "k", "x", ox + kx * 0.5 - 6, oy + 18, CURVE);
    ctx.strokeStyle = ctx.fillStyle = A1;
    arrow(ctx, ox + kx, oy, ox + kx, oy - ky, 8);
    withIndex(ctx, "k", "y", ox + kx + 8, oy - ky * 0.5, A1);
    // the height of the core
    ctx.strokeStyle = ctx.fillStyle = A3;
    ctx.lineWidth = 1.2;
    arrow(ctx, w - 26, top + H / 2, w - 26, top + 2, 6);
    arrow(ctx, w - 26, top + H / 2, w - 26, top + H - 2, 6);
    text(ctx, "h", w - 34, top + H / 2, { size: 18, colour: A3, align: "right", italic: true });
    text(ctx, this.label, 12, top - 18, { size: 16 });
  }
}

/* A letter with a small index below it, such as kₓ, in one colour. */
function withIndex(ctx, letter, index, x, y, colour) {
  text(ctx, letter, x, y, { size: 18, colour, italic: true });
  const { width } = ctx.measureText(letter);
  text(ctx, index, x + width + 1, y + 6, { size: 13, colour, italic: true });
}
