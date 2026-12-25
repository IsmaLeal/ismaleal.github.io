/* The matrix of the weights as anybody knows a matrix: a square of numbers between two brackets. All of them
   are there, so whole they are tiny: it opens close to its first corner, where they can be read, and goes away
   until the 83 x 83 fit. Then it is brought near with the wheel, two fingers, or the buttons (zoomBy, whole),
   and moved by two fingers, or by the mouse. A tap chooses a number, and so does a finger that goes over the
   numbers, one after another, as on the picture of the matrix (matrix.js): this.row, this.column. */
import { COLUMN, css, INK, POINTED, ROW } from "./colour.js";
import { language, lessMotion, numberText } from "./dom.js";
import { prepare } from "./vessel.js";

const FACE = "\"Times New Roman\", Times, \"Liberation Serif\", serif";   // its figures are all of one height
const NEAREST = 16;                // the closest view, in times the whole
const OPENING = 9;                 // how close it opens
const WAIT_MS = 900;
const AWAY_MS = 2600;
const PICTURE = 2000;              // the side of the picture of all the numbers, in pixels: 6889 words are
                                   // too many to write in every frame
const WRITTEN = 3;                 // from this zoom on, the numbers in view are written one by one
export const SWEPT = 16;                  // the side of a cell while the view goes along a row (sweep), in CSS pixels
const READ = 30;                   // the side of a cell whose number can be read, in CSS pixels
const MARK_MS = 1100;              // the mark of the diagonal comes
const UNMARK_MS = 350;             // and goes
const TAP_MOVE = 8;                // a pointer that moves less than this has tapped, in CSS pixels
const LIT = [250, 230, 128];

const ease = (s) => s * s * (3 - 2 * s);
/* From 0 to 1 at the same pace nearly all the way, so that every number has its moment: only its first and last
   tenths are slower. */
const RAMP = 0.1;
const steady = (s) => {
  const area = 1 - RAMP;
  if (s < RAMP) return (s * s) / (2 * RAMP * area);
  if (s > 1 - RAMP) return 1 - ((1 - s) * (1 - s)) / (2 * RAMP * area);
  return (s - RAMP / 2) / area;
};

/* A weight as short as it goes: 0 | 0,42 | 0,004 | 2·10⁻⁵ */
function short(w) {
  if (w === 0) return "0";
  if (w >= 0.995) return "1";
  if (w >= 0.0095) return numberText(w, 2);
  if (w >= 0.00095) return numberText(w, 3);
  const [figure, power] = w.toExponential(0).split("e-");
  return `${figure}·10⁻${"⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(power)]}`;
}

/* The size of the type of a number, in cells: a short one is larger. */
const sizeOf = (words) => (words.length <= 4 ? 0.48 : words.length === 5 ? 0.38 : 0.31);

export class NumberMatrix {
  /* A: the weights; onChange(): the reader has chosen a number. */
  constructor(canvas, A, onChange) {
    this.canvas = canvas;
    this.A = A;
    this.n = A.length;
    this.onChange = onChange;
    this.row = null;
    this.column = null;
    this.still = false;        // the page does not scroll under a finger here, not even with the whole matrix
    this.alone = false;        // the chosen number is lit without its row
    this.own = false;          // the chosen row, and the column of the chosen number, have colours of their own (ROW, COLUMN)
    this.bands = [0, 0];       // with `own`: how much of the row and of the column those colours cover, 0 to 1
    this.pointed = null;       // while the view goes along a row (sweep): the column the arrow is on, in a frame
    this.diagonal = null;      // while the whole diagonal is marked: { at: where it began, share: how far it has got, light }, 0 to 1
    this.marking = 0;          // counts the times that mark has come or gone: one that is overtaken stops
    this.zoom = 1;
    this.panX = 0;                 // how far the middle of the matrix is from that of the canvas
    this.panY = 0;
    this.side = 1;                 // of the whole matrix at zoom 1
    this.flight = 0;               // counts the flights: one that is overtaken stops
    this.pointers = new Map();
    this.picture = null;
    this.waiting = false;          // to be seen, for the opening
    new IntersectionObserver((entries) => {
      if (this.waiting && entries.some((e) => e.isIntersecting)) this.goAway();
    }, { threshold: 0.4 }).observe(canvas);
    this.bind();
  }

  /* Close to the first corner; from there it goes away as soon as it is on the screen. */
  open() {
    this.row = null;
    this.column = null;
    this.alone = false;
    this.flight += 1;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.settle();
    if (lessMotion()) return;
    this.zoom = OPENING;
    this.panX = Infinity;          // keepInside() brings it to the corner
    this.panY = Infinity;
    this.keepInside();
    this.draw();
    this.waiting = true;
    // already on the screen: the observer only tells of changes
    const box = this.canvas.getBoundingClientRect();
    if (box.height > 0 && box.top + box.height * 0.4 < window.innerHeight && box.bottom > 0) this.goAway();
  }

  goAway() {
    this.waiting = false;
    this.flyTo(1, AWAY_MS, WAIT_MS);
  }

  whole(ms = 700, frame = undefined) { this.waiting = false; this.flyTo(1, ms, 0, frame); }

  /* The view in which a cell is `cell` pixels wide and the number of row i and column j is in the middle, or as
     near to it as the edges of the matrix let it: its zoom, and its moves in sides of the whole matrix. */
  spot(i, j, cell) {
    const zoom = Math.max(1, Math.min(NEAREST, (cell * this.n) / this.side));
    const most = (zoom - 1) / 2;
    const inside = (k) => Math.max(-most, Math.min(most, zoom * (0.5 - (k + 0.5) / this.n)));
    return { zoom, x: inside(j), y: inside(i) };
  }
  put(zoom, x, y) { this.zoom = zoom; this.panX = x * this.side; this.panY = y * this.side; }

  /* The view in which the row i is gone along, with column j in it (sweep). */
  along(i, j) { return this.spot(i, j, SWEPT); }

  /* From the whole matrix: near row i in `near` ms, along it from left to right and back in ms, one number after
     another in a frame (this.pointed), and there it stays, at the left end. After each picture of the way,
     frame(close, at): how much of the way near the row is done, from 0 to 1, and the place along the row, in
     cells from its left end; then() at the end.
     On its way to the right it stops at the number of the diagonal, and calls hold(goOn): it waits there for goOn().
     With hold null it does not stop there. */
  sweep(i, near, ms, frame, hold, then) {
    this.waiting = false;
    this.flight += 1;
    const flight = this.flight;
    this.draw();
    const land = () => {
      const to = this.along(i, 0);
      this.pointed = null;
      this.put(to.zoom, to.x, to.y);
      this.settle();
      frame(1, 0.5);
      then();
    };
    const stand = () => {          // on the diagonal
      const [left, right] = [this.along(i, 0), this.along(i, this.n - 1)];
      this.put(left.zoom, left.x + ((right.x - left.x) * i) / (this.n - 1), left.y);
      this.pointed = i;
      this.draw();
      frame(1, i + 0.5);
    };
    if (lessMotion() && !hold) { land(); return; }
    if (lessMotion()) { stand(); hold(() => { if (flight === this.flight) land(); }); return; }
    let start = performance.now();
    let held = false;
    const tick = (now) => {
      if (flight !== this.flight) { this.pointed = null; return; }
      const time = Math.max(0, now - start);
      if (time >= near + ms) { land(); return; }
      const left = this.along(i, 0);
      const right = this.along(i, this.n - 1);
      const close = ease(Math.min(1, time / near));
      let at = 0.5;
      if (time < near) {
        const zoom = left.zoom ** close;
        const way = left.zoom > 1 ? (zoom - 1) / (left.zoom - 1) : 0;
        this.put(zoom, left.x * way, left.y * way);
      } else {
        const f = (time - near) / ms;
        const way = steady(f < 0.5 ? 2 * f : 2 - 2 * f);
        this.put(left.zoom, left.x + (right.x - left.x) * way, left.y);
        at = 0.5 + way * (this.n - 1);
        this.pointed = Math.floor(at);
        if (hold && !held && (this.pointed >= i || f >= 0.5)) {
          held = true;
          stand();
          hold(() => { start += performance.now() - now; requestAnimationFrame(tick); });
          return;
        }
      }
      this.draw();
      frame(close, at);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* Near the number of row i and column j, as near as its row needs to be read, or until a cell is `cell` pixels
     wide; then(), once there; frame() after each picture of the way. */
  lookAt(i, j, ms = 900, then = null, cell = READ, frame = () => {}) {
    this.waiting = false;
    this.flight += 1;
    const flight = this.flight;
    this.draw();                   // the side, of a canvas that may have just come
    // Where the view ends, with the moves in sides of the whole matrix. It is asked for at every picture: on a
    // phone the words over the matrix change with the step, and the canvas gets another size on the way.
    const goal = () => this.spot(i, j, cell);
    const from = { zoom: this.zoom, x: this.panX / this.side, y: this.panY / this.side };
    const land = () => { const to = goal(); this.put(to.zoom, to.x, to.y); this.settle(); frame(); if (then) then(); };
    if (lessMotion()) { land(); return; }
    const start = performance.now();
    const tick = (now) => {
      if (flight !== this.flight) return;
      const f = Math.max(0, Math.min(1, (now - start) / ms));
      if (f === 1) { land(); return; }
      const s = ease(f);
      const to = goal();
      const zoom = from.zoom * (to.zoom / from.zoom) ** s;
      // the view moves as the zoom grows, not as the time goes: otherwise it runs ahead and leaves the matrix
      const way = Math.abs(to.zoom / from.zoom - 1) > 0.01 ? (zoom - from.zoom) / (to.zoom - from.zoom) : s;
      this.put(zoom, from.x + (to.x - from.x) * way, from.y + (to.y - from.y) * way);
      this.draw();
      frame();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* To another zoom; the zoom changes by the same factor in every moment; frame() after each picture. */
  flyTo(zoom, ms, wait = 0, frame = () => {}) {
    this.flight += 1;
    const flight = this.flight;
    const from = { zoom: this.zoom, x: this.panX, y: this.panY };
    const land = () => { this.zoom = zoom; this.panX = 0; this.panY = 0; this.settle(); frame(); };
    if (lessMotion() || from.zoom === zoom) { land(); return; }
    const start = performance.now() + wait;
    const tick = (now) => {
      if (flight !== this.flight) return;
      const f = Math.max(0, Math.min(1, (now - start) / ms));
      if (f === 1) { land(); return; }
      if (f > 0) {
        this.zoom = from.zoom * (zoom / from.zoom) ** ease(f);
        const left = (this.zoom - zoom) / (from.zoom - zoom);
        this.panX = from.x * left;
        this.panY = from.y * left;
        this.draw();
        frame();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* The page scrolls under a finger while the whole matrix shows; near, the finger moves the matrix. */
  settle() {
    this.keepInside();
    this.canvas.style.touchAction = this.zoom > 1 || this.still ? "none" : "pan-y";
    this.canvas.style.cursor = this.zoom > 1 ? "grab" : "pointer";
    this.draw();
  }

  keepInside() {
    const most = Math.max(0, (this.side * (this.zoom - 1)) / 2);
    this.panX = Math.max(-most, Math.min(most, this.panX));
    this.panY = Math.max(-most, Math.min(most, this.panY));
  }

  /* Nearer or further by `factor`, around the point (px, py) of the canvas. */
  zoomAt(px, py, factor) {
    this.stop();
    const zoom = Math.max(1, Math.min(NEAREST, this.zoom * factor));
    const [cx, cy] = [px - this.width / 2, py - this.height / 2];
    this.panX = cx - ((cx - this.panX) * zoom) / this.zoom;
    this.panY = cy - ((cy - this.panY) * zoom) / this.zoom;
    this.zoom = zoom;
    this.settle();
  }

  zoomBy(factor) { this.zoomAt(this.width / 2, this.height / 2, factor); }

  stop() { this.waiting = false; this.flight += 1; }

  bind() {
    const c = this.canvas;
    const local = (x, y) => { const box = c.getBoundingClientRect(); return [x - box.left, y - box.top]; };
    const middle = () => {
      const [a, b] = [...this.pointers.values()];
      return { at: local((a.x + b.x) / 2, (a.y + b.y) / 2), gap: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    let tap = null;                // where the only pointer went down, while it may still be a tap
    c.addEventListener("pointerdown", (event) => {
      this.stop();
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      tap = this.pointers.size === 1 ? [event.clientX, event.clientY] : null;
      c.setPointerCapture(event.pointerId);
    });
    c.addEventListener("pointermove", (event) => {
      const p = this.pointers.get(event.pointerId);
      if (!p || this.pointers.size > 2) return;
      if (tap && Math.hypot(event.clientX - tap[0], event.clientY - tap[1]) < TAP_MOVE) return;
      tap = null;
      const before = this.pointers.size === 2 ? middle() : null;
      const [dx, dy] = [event.clientX - p.x, event.clientY - p.y];
      p.x = event.clientX;
      p.y = event.clientY;
      if (before) {
        const now = middle();
        this.panX += now.at[0] - before.at[0];
        this.panY += now.at[1] - before.at[1];
        if (before.gap > 0) this.zoomAt(...now.at, now.gap / before.gap);
      } else if (event.pointerType === "touch" || this.zoom === 1) {
        // one finger goes over the numbers and chooses them; the mouse too while the whole matrix shows
        this.pick(...local(event.clientX, event.clientY));
      } else {
        this.panX += dx;
        this.panY += dy;
        this.settle();
      }
    });
    const release = (event) => {
      if (!this.pointers.delete(event.pointerId)) return;
      if (tap && event.type === "pointerup") this.pick(...local(...tap));
      tap = null;
    };
    c.addEventListener("pointerup", release);
    c.addEventListener("pointercancel", release);
    c.addEventListener("wheel", (event) => {
      event.preventDefault();
      this.zoomAt(...local(event.clientX, event.clientY), Math.exp(-event.deltaY * 0.0015));
    }, { passive: false });
  }

  pick(px, py) {
    const { x, y, cell } = this.box();
    const [i, j] = [Math.floor((py - y) / cell), Math.floor((px - x) / cell)];
    if (i < 0 || j < 0 || i >= this.n || j >= this.n || (i === this.row && j === this.column)) return;
    this.row = i;
    this.column = j;
    this.draw();
    this.onChange();
  }

  /* Where the matrix is on the canvas now. */
  box() {
    const side = this.side * this.zoom;
    return {
      side, cell: side / this.n,
      x: this.width / 2 + this.panX - side / 2, y: this.height / 2 + this.panY - side / 2,
    };
  }

  /* How wide the colour of a row or of a column is, and how strong: thin, it needs more to be seen. */
  band() {
    const { cell } = this.box();
    return { wide: Math.max(cell, 4), strong: cell < 10 ? 0.65 : 0.42 };
  }

  /* The numbers of the rows i0..i1 and the columns j0..j1, for a first cell at (x, y). */
  write(ctx, x, y, cell, [i0, i1], [j0, j1]) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // by size: setting the font is slow
    for (const size of [0.48, 0.38, 0.31]) {
      ctx.font = `${size * cell}px ${FACE}`;
      for (let i = i0; i <= i1; i += 1) {
        for (let j = j0; j <= j1; j += 1) {
          const words = this.words[i][j];
          if (sizeOf(words) !== size) continue;
          ctx.fillStyle = css(INK, words === "0" ? 0.5 : 1);
          ctx.fillText(words, x + (j + 0.5) * cell, y + (i + 0.5) * cell);
        }
      }
    }
  }

  /* The mark of the diagonal: from the number of row i it runs both ways, to the two ends; or, with null, it fades. */
  markDiagonal(i) {
    this.marking += 1;
    const marking = this.marking;
    const comes = i !== null;
    if (!comes && !this.diagonal) return;
    if (comes) this.diagonal = { at: i, share: 0, light: 1 };
    const mark = this.diagonal;
    const start = performance.now();
    const show = (f) => {
      if (comes) mark.share = ease(f); else mark.light = 1 - f;
      if (!comes && f === 1) this.diagonal = null;
      this.draw();
    };
    if (lessMotion()) { show(1); return; }
    const tick = (now) => {
      if (marking !== this.marking) return;
      const f = Math.max(0, Math.min(1, (now - start) / (comes ? MARK_MS : UNMARK_MS)));
      show(f);
      if (f < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* A band around the numbers of the diagonal, and its zeros as bright as any number. */
  drawDiagonal(ctx, w, h) {
    const { x, y, cell } = this.box();
    const { at, share, light } = this.diagonal;
    // it runs over what is on the canvas; then it is whole
    const far = share === 1 ? this.n : share * (Math.max(w, h) / cell + 1);
    const [from, to] = [Math.max(0, at - far), Math.min(this.n - 1, at + far)];
    const spot = (k) => [x + (k + 0.5) * cell, y + (k + 0.5) * cell];
    const half = Math.max(5, cell * 0.62);
    ctx.beginPath();
    ctx.arc(...spot(from), half, 0.75 * Math.PI, 1.75 * Math.PI);
    ctx.arc(...spot(to), half, -0.25 * Math.PI, 0.75 * Math.PI);
    ctx.closePath();
    ctx.fillStyle = css(POINTED, 0.25 * light);
    ctx.fill();
    ctx.strokeStyle = css(POINTED, light);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = `${0.6 * cell}px ${FACE}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = css(INK, light);
    for (let k = Math.ceil(from); k <= to; k += 1) ctx.fillText("0", ...spot(k));
  }

  /* The chosen row and the column of the chosen number, each in its colour. That of the column comes down over what
     is on the canvas; that of the row is there whole, or not yet (s0-brain.js brings it). */
  drawBands(ctx, h) {
    const { x, y, side, cell } = this.box();
    const { wide, strong } = this.band();
    const [across, down] = this.bands;
    if (across === 1) {
      ctx.fillStyle = css(ROW, strong);
      ctx.fillRect(x, y + (this.row + 0.5) * cell - wide / 2, side, wide);
    }
    if (this.column === null) return;
    if (down > 0) {
      const [from, to] = [Math.max(0, y), Math.min(h, y + side)];
      const end = down === 1 ? y + side : from + (to - from) * down;
      ctx.fillStyle = css(COLUMN, strong);
      ctx.fillRect(x + (this.column + 0.5) * cell - wide / 2, y, wide, end - y);
    }
    ctx.clearRect(x + this.column * cell, y + this.row * cell, cell, cell);       // where they cross, only the yellow of the fibre
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const { n } = this;
    this.width = w;
    this.height = h;
    this.side = Math.max(n, Math.min(w * 0.92, h - 8));
    if (this.spoken !== language()) {     // 0,42 in Spanish, 0.42 in English
      this.spoken = language();
      this.words = this.A.map((row) => row.map(short));
      this.picture = null;
    }
    const { x, y, side, cell } = this.box();
    if (this.row !== null) {
      if (this.own) this.drawBands(ctx, h);
      else if (this.column === null) {  // a row chosen whole: seen also when the whole matrix is small
        const tall = Math.max(cell, 4);
        ctx.fillStyle = css(LIT, 0.5);
        ctx.fillRect(x, y + (this.row + 0.5) * cell - tall / 2, side, tall);
      } else if (!this.alone) {
        ctx.fillStyle = css(INK, 0.16);
        ctx.fillRect(x, y + this.row * cell, side, cell);
      }
    }
    if (this.row !== null && this.column !== null) {       // a row may be chosen whole, with no number in it
      ctx.fillStyle = css(LIT, 0.3);
      ctx.fillRect(x + this.column * cell, y + this.row * cell, cell, cell);
      ctx.strokeStyle = css(LIT);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + (this.column + 0.5) * cell, y + (this.row + 0.5) * cell, Math.max(7, cell * 0.62), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.zoom < WRITTEN) {
      if (!this.picture) {
        this.picture = document.createElement("canvas");
        this.picture.width = PICTURE;
        this.picture.height = PICTURE;
        this.write(this.picture.getContext("2d"), 0, 0, PICTURE / n, [0, n - 1], [0, n - 1]);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      // so small, the strokes are thinner than a pixel and grow dim: written over themselves they come back
      for (let k = 0; k < (this.zoom < 1.8 ? 3 : 1); k += 1) ctx.drawImage(this.picture, x, y, side, side);
    } else {
      const seen = (from, room) => [Math.max(0, Math.floor(-from / cell)), Math.min(n - 1, Math.floor((room - from) / cell))];
      this.write(ctx, x, y, cell, seen(y, h), seen(x, w));
    }
    if (this.diagonal) this.drawDiagonal(ctx, w, h);
    if (this.row !== null && this.pointed !== null) {
      ctx.strokeStyle = css(POINTED);
      ctx.lineWidth = 3;
      ctx.strokeRect(x + this.pointed * cell - 1, y + this.row * cell - 1, cell + 2, cell + 2);
    }
    // the brackets
    const gap = Math.max(3, cell * 0.2);
    const arm = Math.max(5, cell * 0.5);
    ctx.strokeStyle = css(INK, 0.95);
    ctx.lineWidth = Math.min(3, Math.max(1.6, cell * 0.06));
    ctx.beginPath();
    for (const [edge, out] of [[x, -1], [x + side, 1]]) {
      ctx.moveTo(edge + out * (gap - arm), y - 2);
      ctx.lineTo(edge + out * gap, y - 2);
      ctx.lineTo(edge + out * gap, y + side + 2);
      ctx.lineTo(edge + out * (gap - arm), y + side + 2);
    }
    ctx.stroke();
  }
}
