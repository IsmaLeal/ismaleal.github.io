/* A short film that repeats · seven proteins drawn as strings of beads. The one in the middle is still
   stretched out; it begins to fold as the others did, goes wrong and ends up crooked. Then it touches a well
   folded one, which goes crooked too, and those two touch others: 1, 2, 4 and all 7. It is a drawing that
   follows a script (TOUCHES), not a sum: the sums of the model are in model.js. */
import { css, GROWTH, INK, mix, ROOM } from "./colour.js";
import { tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { FONT, prepare, text, wordSize } from "./vessel.js";

const BEADS = 24;
const FOLDS = [0.9, 2.5];          // seconds: the middle one folds, and gets this far (HALF) the right way
const HALF = 0.55;
const GOES_WRONG = [2.5, 3.4];     // and here it takes the wrong shape
const TOUCHES = [                  // who touches whom, and when it sets off; 0 is the middle, 1 to 6 the ring
  { from: 0, to: 1, at: 4.4 },
  { from: 0, to: 3, at: 6.4 }, { from: 1, to: 2, at: 6.4 },
  { from: 0, to: 5, at: 8.4 }, { from: 1, to: 6, at: 8.4 }, { from: 3, to: 4, at: 8.4 },
];
const TRIP = 1.5;                  // seconds to go and come back; they touch half way
const CHANGES = 0.7;               // seconds that a touched one takes to go wrong
const END = 12.4;
const FADE = 0.5;                  // seconds, at both ends of the film
const STILL = 5.9;                 // the moment shown to a reader who has asked for less motion

const beads = Array.from({ length: BEADS }, (_, k) => k / (BEADS - 1));
const STRETCHED = beads.map((s) => [2.3 * (s - 0.5), 0.16 * Math.sin(s * 15)]);
const WELL = beads.map((s) => {    // a neat coil, with its beads evenly spaced
  const r = Math.sqrt(0.03 + 0.8 * s);
  return [r * Math.cos(14.5 * r), r * Math.sin(14.5 * r)];
});
const CORNERS = [[-1.05, 0.2], [-0.5, -0.85], [-0.3, 0.6], [0.3, -0.75], [0.1, 0.9], [0.75, -0.2], [0.6, 0.75], [1.1, 0.35]];
const WRONG = beads.map((s) => {   // sharp corners, one after another
  const place = s * (CORNERS.length - 1);
  const k = Math.min(CORNERS.length - 2, Math.floor(place));
  return [0, 1].map((v) => CORNERS[k][v] + (CORNERS[k + 1][v] - CORNERS[k][v]) * (place - k));
});

/* From 0 to 1 while t goes from a to b, slow at both ends. */
function ease(t, a, b) {
  const s = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return s * s * (3 - 2 * s);
}

const between = (one, other, s) => one.map(([x, y], k) => [x + (other[k][0] - x) * s, y + (other[k][1] - y) * s]);

/* When a protein of the ring is touched. */
const touchedAt = (i) => TOUCHES.find(({ to }) => to === i).at + TRIP / 2;

export class Misfold {
  constructor(canvas) {
    this.canvas = canvas;
    this.time = STILL;
    this.loop = createLoop((seconds) => {
      this.time = (this.time + seconds) % END;
      this.draw();
      return true;
    });
    canvas.addEventListener("click", () => this.play());
  }

  /* From the beginning. */
  play() {
    this.time = 0;
    this.loop.start();
  }

  pause() {
    this.loop.stop();
  }

  /* The beads of protein i at this moment, and how wrong it is, from 0 to 1. */
  shape(i) {
    if (i > 0) {
      const wrong = ease(this.time, touchedAt(i), touchedAt(i) + CHANGES);
      return { points: between(WELL, WRONG, wrong), wrong };
    }
    const wrong = ease(this.time, ...GOES_WRONG);
    const folding = between(STRETCHED, WELL, HALF * ease(this.time, ...FOLDS));
    return { points: between(folding, WRONG, wrong), wrong };
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const line = wordSize(17);
    const room = h - 2.2 * line;                       // the words are under the proteins
    // the ring, a little flattened or stretched to use the place; size: half of a protein
    let [across, down] = [Math.min(w / 2.9, 0.75 * room), room / 3.05];
    down = Math.min(down, 1.35 * across);
    const size = 0.38 * Math.min(across, down);
    const places = Array.from({ length: 7 }, (_, i) => {
      if (i === 0) return [w / 2, room / 2];
      const angle = ((i - 1) * Math.PI) / 3 - Math.PI / 2;
      return [w / 2 + across * Math.cos(angle), room / 2 + down * Math.sin(angle)];
    });
    ctx.globalAlpha = Math.min(1, ease(this.time, 0, FADE), 1 - ease(this.time, END - FADE, END));
    places.forEach((place, i) => this.drawProtein(ctx, i, this.moved(i, places, size), size));
    ctx.globalAlpha = 1;
    this.drawWords(ctx, w / 2, h - 0.8 * line);
  }

  /* Where protein i is now: on its way to the one it touches, or at its place. */
  moved(i, places, size) {
    let [x, y] = places[i];
    for (const { from, to, at } of TOUCHES) {
      if (from !== i || this.time < at || this.time > at + TRIP) continue;
      const [dx, dy] = [places[to][0] - places[i][0], places[to][1] - places[i][1]];
      const far = Math.hypot(dx, dy);
      const way = ease(this.time, at, at + TRIP / 2) - ease(this.time, at + TRIP / 2, at + TRIP);
      x += (dx / far) * Math.max(0, far - 1.75 * size) * way;
      y += (dy / far) * Math.max(0, far - 1.75 * size) * way;
    }
    return [x, y];
  }

  drawProtein(ctx, i, [x, y], size) {
    const { points, wrong } = this.shape(i);
    const turn = i === 0 ? 0 : i * 1.9;
    const angle = turn + 0.12 * Math.sin(1.3 * this.time + i) * (1 - wrong) + 0.05 * Math.sin(11 * this.time + 2 * i) * wrong;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const at = points.map(([px, py]) => [x + size * (px * c - py * s), y + size * (px * s + py * c)]);
    const colour = mix(ROOM, GROWTH, wrong);
    const since = this.time - (i === 0 ? GOES_WRONG[0] : touchedAt(i));
    if (since > 0 && since < 1) {
      ctx.strokeStyle = css(GROWTH, 0.8 * (1 - since));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, size * (1 + 0.3 * since), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = css(colour, 0.55);
    ctx.lineWidth = size * 0.1;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (const [px, py] of at) ctx.lineTo(px, py);
    ctx.stroke();
    for (const [px, py] of at) {
      ctx.fillStyle = css(colour);
      ctx.beginPath();
      ctx.arc(px, py, size * 0.105, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = css(INK, 0.55);
      ctx.beginPath();
      ctx.arc(px - size * 0.03, py - size * 0.03, size * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* What each colour is, in one line under the proteins. */
  drawWords(ctx, middle, y) {
    const words = [[tr("foldWell"), ROOM], [tr("foldWrong"), GROWTH]];
    ctx.font = `${wordSize(17)}px ${FONT}`;
    const gap = 1.6 * wordSize(17);
    const widths = words.map(([word]) => ctx.measureText(word).width);
    let x = middle - (widths[0] + widths[1] + gap) / 2;
    words.forEach(([word, colour], k) => {
      text(ctx, word, x, y, { size: 17, colour, align: "left" });
      x += widths[k] + gap;
    });
  }
}
