/* The equations of the last stage break into points of light, and the points fly to the brain and make its surface.
   The points begin exactly on the ink of the letters: each letter that KaTeX has put on the page is drawn again on a
   hidden canvas, in its place, and the points are taken from there. */
import { css } from "./colour.js";

export const SHATTER = 2.9;        // seconds, from the touch to the last point in its place
const HOLD = 0.2;                  // of the way of a point: until then it only flies away
const STOP = 2.6;                  // 1 / s: the air
const ease = (s) => s * s * (3 - 2 * s);

/* The pixels of ink of `holder`, as [x, y, colour index], with the origin at the corner of `frame`. */
function inkOf(holder, frame, colours) {
  const corner = frame.getBoundingClientRect();
  const sheet = document.createElement("canvas");
  sheet.width = Math.max(1, Math.round(corner.width));
  sheet.height = Math.max(1, Math.round(corner.height));
  const ctx = sheet.getContext("2d", { willReadFrequently: true });
  const ink = [];
  // one sheet for each colour, one after another
  colours.forEach((_, index) => {
    ctx.clearRect(0, 0, sheet.width, sheet.height);
    ctx.fillStyle = "#fff";
    ctx.textBaseline = "alphabetic";
    for (const piece of holder.querySelectorAll(`[data-colour="${index}"] .katex-html`)) {
      const letters = document.createTreeWalker(piece, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      while (letters.nextNode()) {
        const node = letters.currentNode;
        const style = getComputedStyle(node.parentElement);
        ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText("x");
        for (let k = 0; k < node.data.length; k += 1) {
          range.setStart(node, k);
          range.setEnd(node, k + 1);
          const box = range.getBoundingClientRect();
          if (box.width < 0.5) continue;
          ctx.fillText(node.data[k], box.left - corner.left, box.top - corner.top + (box.height * up) / (up + down));
        }
      }
      for (const line of piece.querySelectorAll(".frac-line")) {
        const box = line.getBoundingClientRect();
        ctx.fillRect(box.left - corner.left, box.bottom - corner.top - 1.5, box.width, 1.5);
      }
    }
    const { data } = ctx.getImageData(0, 0, sheet.width, sheet.height);
    for (let p = 0; p < data.length / 4; p += 1) if (data[4 * p + 3] > 90) ink.push([p % sheet.width, Math.floor(p / sheet.width), index]);
  });
  return ink;
}

export class Shatter {
  /* holder: the element with the equations, whose pieces carry data-colour, an index of colours; frame: the element that
     the canvas covers; from: the point that is touched, [x, y] in the frame. */
  constructor(holder, frame, colours, brain, from) {
    Object.assign(this, { brain, colours, t: 0 });
    const ink = inkOf(holder, frame, colours);
    const surface = brain.cortex && brain.cortex.ready ? brain.cortex.position : null;
    const spot = () => {
      if (surface) {
        const v = 3 * Math.floor(Math.random() * (surface.length / 3));
        return [surface[v], surface[v + 1], surface[v + 2]];
      }
      return brain.regions[Math.floor(Math.random() * brain.regions.length)].pos.map((v) => v + (Math.random() - 0.5) * 9);
    };
    const [w, h] = [frame.clientWidth, frame.clientHeight];
    const many = ink.length ? Math.round(Math.min(4200, Math.max(1900, (w * h) / 130))) : 0;
    const wide = Math.hypot(w, h);
    this.points = Array.from({ length: many }, () => {
      const [px, py, colour] = ink[Math.floor(Math.random() * ink.length)];
      const [x, y] = [px + Math.random(), py + Math.random()];
      const far = Math.hypot(x - from[0], y - from[1]);
      const turn = Math.atan2(y - from[1], x - from[0]) + (Math.random() - 0.5) * 1.5;
      const speed = wide * (0.2 + 0.75 * Math.random() ** 2) * (1 - 0.5 * Math.min(1, far / wide));
      return {
        x, y, colour, to: spot(), vx: speed * Math.cos(turn), vy: speed * Math.sin(turn), wait: (far / wide) * 0.5 + Math.random() * 0.06,
        takes: SHATTER - 0.6 - 0.7 * Math.random(), spin: 0.6 + Math.random() * 1.3, size: 1.2 + 1.9 * Math.random() ** 2,
      };
    });
  }

  step(seconds) { this.t += seconds; }

  /* How much of the brain itself is there, from 0 to 1: it comes as the points get to their places. */
  get brainShare() { return ease(Math.max(0, Math.min(1, (this.t - 0.5 * SHATTER) / (0.55 * SHATTER)))); }

  get over() { return this.t > SHATTER + 0.8; }

  draw(ctx) {
    const { t, brain } = this;
    const [w, h] = [ctx.canvas.clientWidth, ctx.canvas.clientHeight];
    const gone = Math.max(0, 1 - Math.max(0, t - SHATTER + 0.3) / 1.1);
    if (gone === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    this.colours.forEach((colour, index) => {
      ctx.fillStyle = css(colour);
      for (const p of this.points) {
        if (p.colour !== index) continue;
        const since = Math.max(0, t - p.wait);
        const flown = (1 - Math.exp(-STOP * since)) / STOP;
        const m = ease(Math.max(0, Math.min(1, (since / p.takes - HOLD) / (1 - HOLD))));
        const [tx, ty, z] = brain.place(p.to);
        const [dx, dy] = [p.x + p.vx * flown - tx, p.y + p.vy * flown - ty];
        // what is left of the way gets shorter and turns: the points come in round
        const angle = p.spin * m;
        const [cos, sin] = [Math.cos(angle) * (1 - m), Math.sin(angle) * (1 - m)];
        const [x, y] = [tx + dx * cos - dy * sin, ty + dx * sin + dy * cos];
        const near = 0.5 + 0.5 * Math.max(-1, Math.min(1, z / 36));
        // fainter towards the edges of the drawing: no point is cut there
        const inside = Math.max(0, Math.min(1, Math.min(x, w - x, y, h - y) / 36));
        ctx.globalAlpha = gone * (since < 0.25 ? 1 : inside) * (1 - m * (1 - (0.25 + 0.75 * near)));
        const r = p.size * (1 + 0.5 * Math.exp(-since * 3));
        ctx.fillRect(x - r / 2, y - r / 2, r, r);
      }
    });
    ctx.restore();
  }
}
