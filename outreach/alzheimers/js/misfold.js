/* A short film that repeats · seven proteins drawn as strings of beads. The one in the middle is still loose; it
   begins to fold as the others did, goes wrong and ends up flat, in straight stretches side by side. Then it
   touches a well folded one and serves as its mould: from the place of contact on, bead after bead, the string of
   the other lies down in the same shape. They separate, and those two touch others: 1, 2, 4 and all 7.
   It is a drawing that follows a script (TOUCHES), not a sum: the sums of the model are in model.js. The
   strings keep the distance between neighbouring beads and do not cross themselves; how they bend is worked
   out once, before the film (layDown). */
import { css, GROWTH, INK, mix, ROOM } from "./colour.js";
import { tr } from "./dom.js";
import { createLoop } from "./loop.js";
import { FONT, prepare, sharpness, text, wordSize } from "./vessel.js";

const BEADS = 24;
const FOLDS = [0.4, 2.1];          // seconds: the middle one folds, and gets this far (HALF) the right way
const HALF = 0.5;
const GOES_WRONG = [2.1, 3.6];     // and here it takes the wrong shape
const TOUCHES = [                  // who touches whom, when it sets off and how long they stay together (the
  { from: 0, to: 1, at: 4.1, stay: 2.4 },          // first time slowly); 0 is the middle, 1 to 6 the ring
  { from: 0, to: 3, at: 8.3, stay: 1.7 }, { from: 1, to: 2, at: 8.3, stay: 1.7 },
  { from: 0, to: 5, at: 11.6, stay: 1.7 }, { from: 1, to: 6, at: 11.6, stay: 1.7 }, { from: 3, to: 4, at: 11.6, stay: 1.7 },
];
const TRIP = 0.8;                  // seconds to go, and the same to come back
const END = 16;
const FADE = 0.5;                  // seconds, at both ends of the film
const STILL = 6.1;                 // the moment shown to a reader who has asked for less motion: half copied

/* The shapes. Lengths are in halves of a protein, and a shape is seen with the mould at its left. */
const STEP = 0.25;                 // from one bead to the next, always
const THICK = 0.23;                // two strings do not come closer than this
const APART = 0.43;                // between two straight stretches side by side

const centred = (points) => {
  const [mx, my] = [0, 1].map((v) => points.reduce((sum, p) => sum + p[v], 0) / points.length);
  return points.map(([x, y]) => [x - mx, y - my]);
};

/* The string whose steps go in these directions. */
function string(directions) {
  const points = [[0, 0]];
  for (const a of directions) {
    const [x, y] = points[points.length - 1];
    points.push([x + STEP * Math.cos(a), y + STEP * Math.sin(a)]);
  }
  return centred(points);
}

const steps = Array.from({ length: BEADS - 1 }, (_, k) => k);
const LOOSE = steps.map((k) => Math.PI / 2 + 1.4 * Math.cos(k * 0.6 + 4));
const COIL = [];                   // a neat coil, from its outer end, at the lower left, inwards
for (let k = 0, angle = -2.2, r = 0.93; k < BEADS - 1; k++) {
  const turn = STEP / r;
  COIL.push(angle - Math.PI / 2 - turn / 2 - 0.07 / r);
  angle -= turn;
  r -= (0.433 * turn) / (2 * Math.PI);
}
const WELL = string(COIL);
const BEND = Math.acos(APART / 2 / STEP);
const UP = Math.PI / 2;
const WRONG = string([             // three straight stretches, there and back and there again
  ...Array(6).fill(UP), BEND, -BEND, ...Array(7).fill(-UP), -BEND, BEND, ...Array(6).fill(UP),
]);

/* From 0 to 1 while t goes from a to b, slow at both ends. */
function ease(t, a, b) {
  const s = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return s * s * (3 - 2 * s);
}

/* On the way from loose to a coil: the string bends, it does not stretch, and it winds up from its inner end. */
function folding(s) {
  let angle = LOOSE[0];
  return string(LOOSE.map((a, k) => {
    if (k === 0) return angle;
    const [loose, coiled] = [a - LOOSE[k - 1], COIL[k] - COIL[k - 1]];
    angle += loose + (coiled - loose) * ease(s * (BEADS + 6) - (BEADS - 1 - k), 0, 6);
    return angle;
  }));
}

/* How wrong bead k is when this part of the change is done: it runs along the string from its first bead. */
const wrongBead = (done, k) => ease(done * (BEADS + 4) - k, 0, 4);

/* The pictures of a string that passes from the shape start to the wrong one, bead after bead. In each picture the
   beads already reached are drawn to their place in goal and the rest follows, with every step of its length
   and without going over itself or over the mould. */
const PICTURES = 90;
const ROUNDS = 16;
const HOLD = 0.05;                 // how firmly what is not reached yet keeps its coil
const FARTHEST = 1.25;               // from the middle: beyond is the edge of the drawing
const SLOW = 0.012;                // the most that a bead is drawn in one round, of the ROUNDS of a picture
function layDown(start, goal, mould) {
  const now = start.map((p) => [...p]);
  const pictures = [start];
  const push = (p, q, apart, share) => {           // p, and q too if share is a half, to that distance
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const far = (apart / (Math.hypot(dx, dy) || 1) - 1) * share;
    p[0] -= dx * far; p[1] -= dy * far;
    if (share < 1) { q[0] += dx * far; q[1] += dy * far; }
  };
  const held = [];                                 // what is not reached yet keeps its coil: these distances
  for (let k = 0; k < BEADS; k++) {
    for (let j = k + 2; j < Math.min(BEADS, k + 9); j++) held.push([k, j, Math.hypot(start[j][0] - start[k][0], start[j][1] - start[k][1])]);
  }
  const near = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < THICK * THICK;
  for (let n = 1; n <= PICTURES; n++) {
    const front = Math.max(0, Math.min(BEADS - 1, Math.floor((n / PICTURES) * (BEADS + 4)) - 1));
    const clear = goal[front][0] + APART;          // the rest waits beyond, off the place of the next stretch
    for (let round = 0; round < ROUNDS; round++) {
      for (const [k, j, apart] of held) if (k > front + 1) push(now[k], now[j], apart, HOLD);
      now.forEach((p, k) => {
        const [dx, dy] = [goal[k][0] - p[0], goal[k][1] - p[1]];
        const pull = wrongBead(n / PICTURES, k) * Math.min(0.12, SLOW / (Math.hypot(dx, dy) || 1));
        p[0] += dx * pull;
        p[1] += dy * pull;
        if (k > front + 1 && p[0] < clear) p[0] += Math.min(SLOW, 0.12 * (clear - p[0]));
        const out = Math.hypot(...p);
        if (out > FARTHEST) { p[0] *= FARTHEST / out; p[1] *= FARTHEST / out; }
        for (const q of mould) if (near(p, q)) push(p, q, THICK, 1);
        for (let j = k + 2; j < BEADS; j++) if (near(p, now[j])) push(p, now[j], THICK, 0.5);
      });
      for (let again = 0; again < 4; again++) {
        for (let k = 1; k < BEADS; k++) push(now[k - 1], now[k], STEP, 0.5);
      }
    }
    pictures.push(now.map((p) => [...p]));
  }
  return pictures;
}

const shifted = (points, x) => points.map(([px, py]) => [px + x, py]);
const edge = (points) => Math.max(...points.map(([x]) => x));
/* From the middle of the mould to the middle of the one it touches, when they meet and when it is copied. */
const MEET = edge(WRONG) + THICK - Math.min(...WELL.map(([x]) => x));
const COPIED = 2 * edge(WRONG) + APART;
const DRAWN = MEET - COPIED;       // so much is the copy drawn to its mould
const ALONE = layDown(folding(HALF), WRONG, []);
const COPY = layDown(WELL, shifted(WRONG, -DRAWN), shifted(WRONG, -MEET));

/* The picture of a change when this part of it is done. */
function picture(pictures, done) {
  const place = done * PICTURES;
  const k = Math.min(PICTURES - 1, Math.floor(place));
  return pictures[k].map(([x, y], j) => [
    x + (pictures[k + 1][j][0] - x) * (place - k), y + (pictures[k + 1][j][1] - y) * (place - k),
  ]);
}

const part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

/* When the string of protein i goes from right to wrong: alone the middle one, while it is touched the others. */
function changes(i) {
  if (i === 0) return GOES_WRONG;
  const { at, stay } = TOUCHES.find(({ to }) => to === i);
  return [at + TRIP, at + TRIP + stay - 0.3];      // copied, they stay together a little longer
}

/* Where the seven are on a canvas, and half the size of one: the ring is a little flattened or stretched to use the
   place, and the words are under it. */
export function ringOf(w, h) {
  const line = wordSize(17);
  const room = h - 2.2 * line;
  let [across, down] = [Math.min(w / 2.9, 0.75 * room), room / 3.05];
  down = Math.min(down, 1.35 * across);
  const places = Array.from({ length: 7 }, (_, i) => {
    if (i === 0) return [w / 2, room / 2];
    const angle = ((i - 1) * Math.PI) / 3 - Math.PI / 2;
    return [w / 2 + across * Math.cos(angle), room / 2 + down * Math.sin(angle)];
  });
  return { places, size: 0.38 * Math.min(across, down), words: h - 0.8 * line };
}

/* The string of a protein that was well folded, when this part of its change is done. */
export const spoiledString = (done) => shifted(picture(COPY, done), DRAWN * done);

/* A string of beads: size, half of the protein; done, how much of its change, which gives each bead its colour. */
export function drawString(ctx, points, done, { x, y, angle }, size) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const at = points.map(([px, py]) => [x + size * (px * c - py * s), y + size * (px * s + py * c)]);
  const colours = at.map((_, k) => mix(ROOM, GROWTH, wrongBead(done, k)));
  ctx.lineWidth = size * 0.1;
  for (let k = 1; k < BEADS; k++) {                // each step has the colour of its bead
    ctx.strokeStyle = css(colours[k], 0.55);
    ctx.beginPath();
    ctx.moveTo(...at[k - 1]);
    ctx.lineTo(...at[k]);
    ctx.stroke();
  }
  for (const [k, [px, py]] of at.entries()) {
    ctx.fillStyle = css(colours[k]);
    ctx.beginPath();
    ctx.arc(px, py, size * 0.105, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(INK, 0.55);
    ctx.beginPath();
    ctx.arc(px - size * 0.03, py - size * 0.03, size * 0.035, 0, Math.PI * 2);
    ctx.fill();
  }
  return at;
}

/* The two drawings of a protein of this size, well folded and misfolded (or those of other moments of the change, from 0
   to 1), made once: hundreds of strings of beads would
   be too many to draw bead by bead at every frame. */
const EDGE = 1.3;                // the edge of a drawing, from its middle, in radii of the protein
export function proteinPictures(size, stages = [0, 1]) {
  const pictures = stages.map((done) => {
    const canvas = document.createElement("canvas");
    const scale = 1.25 * sharpness();
    canvas.width = Math.ceil(2 * EDGE * size * scale);
    canvas.height = canvas.width;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    drawString(ctx, spoiledString(done), done, { x: EDGE * size, y: EDGE * size, angle: 0 }, size);
    return canvas;
  });
  return { size, pictures };
}

/* One protein, from those drawings; `size` other than theirs draws it larger or smaller. bad: whether it is misfolded,
   or the number of its drawing. */
export function drawProtein(ctx, { size: made, pictures }, bad, x, y, angle, size = made) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(pictures[Number(bad)], -EDGE * size, -EDGE * size, 2 * EDGE * size, 2 * EDGE * size);
  ctx.restore();
}

/* The two drawings turned to every side, in one canvas. Hundreds of proteins that go to and fro are drawn from it: to
   copy a square of one canvas is what a phone does fastest. last: those made before, which go on being used while the
   size is nearly the same. */
const TURNS = 64;
export function turnedPictures(size, last = null) {
  if (last && size <= 1.02 * last.size && size > 0.8 * last.size) return last;
  const pictures = proteinPictures(size);
  const scale = 1.25 * sharpness();
  const cell = Math.ceil(2 * EDGE * size * scale) + 2;
  const canvas = document.createElement("canvas");
  canvas.width = 16 * cell;
  canvas.height = ((2 * TURNS) / 16) * cell;
  const ctx = canvas.getContext("2d");
  for (let n = 0; n < 2 * TURNS; n += 1) {
    drawProtein(ctx, pictures, n >= TURNS, ((n % 16) + 0.5) * cell, (Math.floor(n / 16) + 0.5) * cell, ((n % TURNS) * 2 * Math.PI) / TURNS, size * scale);
  }
  return { size, canvas, cell, wide: cell / scale };
}

/* One protein from that canvas; `size` other than its own draws it larger or smaller. */
export function drawTurned(ctx, { size: made, canvas, cell, wide }, bad, x, y, angle, size = made) {
  const turn = ((Math.round((angle * TURNS) / (2 * Math.PI)) % TURNS) + TURNS) % TURNS;
  const n = turn + (bad ? TURNS : 0);
  const side = (wide * size) / made;
  ctx.drawImage(canvas, (n % 16) * cell, Math.floor(n / 16) * cell, cell, cell, x - side / 2, y - side / 2, side, side);
}

/* What each colour is, in one line under the proteins. */
export function drawFoldWords(ctx, middle, y) {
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

  /* The beads of protein i at this moment, and how much of its change is done, from 0 to 1. */
  shape(i) {
    const done = part(this.time, ...changes(i));
    if (i === 0 && done === 0) return { points: folding(HALF * ease(this.time, ...FOLDS)), done };
    if (i === 0) return { points: picture(ALONE, done), done };
    return { points: spoiledString(done), done };     // about its own middle, to turn on it
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const { places, size, words } = ringOf(w, h);
    ctx.globalAlpha = Math.min(1, ease(this.time, 0, FADE), 1 - ease(this.time, END - FADE, END));
    places.forEach((place, i) => this.drawProtein(ctx, i, this.moved(i, places, size), size));
    ctx.globalAlpha = 1;
    drawFoldWords(ctx, w / 2, words);
  }

  /* Where protein i is now, and how it is turned: the mould goes to the one it touches with its flat side ahead,
     stays while it is copied and comes back; the copy, drawn to the mould, goes back to its place then too. */
  moved(i, places, size) {
    let [x, y] = places[i];
    let angle = -UP;                               // the middle one, flat side up: the first it touches is there
    let still = 0;                                 // 1 while they are together
    for (const { from, to, at, stay } of TOUCHES) {
      if (from !== i && to !== i) continue;
      const [dx, dy] = [places[to][0] - places[from][0], places[to][1] - places[from][1]];
      const far = Math.hypot(dx, dy);
      const towards = Math.atan2(dy, dx);
      const leaves = at + TRIP + stay;
      const back = ease(this.time, leaves, leaves + TRIP);
      let way;
      if (from === i) {
        way = (far - MEET * size) * (ease(this.time, at, at + TRIP) - back);
        // half a turn leaves the wrong shape as it was: the shorter way round is enough
        const turn = towards - angle;
        angle += (turn - Math.PI * Math.round(turn / Math.PI)) * ease(this.time, at - 0.3, at + 0.6 * TRIP);
      } else {
        way = -DRAWN * size * (part(this.time, ...changes(i)) - back);
        angle = towards;
      }
      x += (dx / far) * way;
      y += (dy / far) * way;
      still = Math.max(still, ease(this.time, at, at + TRIP) - back);
    }
    const [, wrong] = changes(i);
    const sway = 0.1 - 0.06 * ease(this.time, wrong - 1, wrong);   // a wrong one is stiffer
    return { x, y, angle: angle + sway * Math.sin(1.3 * this.time + i) * (1 - still) };
  }

  drawProtein(ctx, i, place, size) {
    const { points, done } = this.shape(i);
    const at = drawString(ctx, points, done, place, size);
    const since = this.time - changes(i)[1];       // the ring: this one is wrong now
    if (since <= 0 || since >= 1) return;
    const middle = [0, 1].map((v) => at.reduce((sum, p) => sum + p[v], 0) / BEADS);
    ctx.strokeStyle = css(GROWTH, 0.8 * (1 - since));
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(...middle, size * (1 + 0.3 * since), 0, Math.PI * 2);
    ctx.stroke();
  }
}
