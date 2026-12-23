/* A row of points that the reader shapes by hand: the level u at each place x. The optional maths of
   stage 2 look at it in six ways (`view`), one for each step:
     "slope"     between two neighbours, how much the level rises in one step: the derivative;
     "bend"      at a point, how the slope changes from its left to its right: the second derivative;
     "mean"      the same number as an arrow from each point to the middle of its two neighbours;
     "run"       every point moves as its arrow says, and the row evens out;
     "equation"  the pieces of du/dt = D d²u/dx², each with its own arrows (`piece`);
     "glasses"   the same row drawn as the glasses and pipes of stage 2, with arrows and no numbers.
   The levels change by lineStep() of line.js with the growth switched off: the sum of model.js on a chain.
   The points are one step apart, so a slope is a difference and nothing has to be divided. */
import { CHANGE, concColour, css, INK, SPREAD } from "./colour.js";
import { signedText, tr } from "./dom.js";
import { lineStep, secondDifference } from "./line.js";
import { atMost, arrow, drawGlass, FONT, prepare, text, wordSize } from "./vessel.js";

const POINTS = 11;
const EVEN = 0.012;          // levels closer than this count as equal
const LONGEST_STEP = 0.04;   // seconds: a late frame does not make the sum jump
const SAFE = 0.2;            // the largest D x dt of one step of the sum
const KEY_STEP = 0.05;       // what an arrow key moves a level
export const SPEED = 2;      // D, in steps squared per second, until the reader changes it
const BLINK = 1 / (2 * SPEED); // seconds: the yellow arrows are what a point moves in this long

/* The shapes that a step begins with: the level of point i. */
export const SHAPES = {
  ramp: (i) => 0.15 + 0.07 * i,
  bump: (i) => 0.2 + 0.6 * Math.exp(-((i - 5) ** 2) / 3),
  step: (i) => (i < 5 ? 0.8 : 0.15),
};

/* Words that may lie over a line of the drawing: with a rim of the colour of the page, so that they read. */
function label(ctx, words, x, y, options) {
  ctx.font = `${wordSize(options.size)}px ${FONT}`;
  ctx.textAlign = options.align || "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0,33,71,0.85)";
  ctx.lineWidth = 5;
  ctx.strokeText(words, x, y);
  text(ctx, words, x, y, options);
}

export class Profile {
  /* onChange(what): "held" (the hand moves a point), "drop" (it lets go), "tick" (a moment of a run) or
     "even" (the run has nothing left to do). */
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.view = "slope";
    this.piece = null;         // of the equation: "change", "speed", "bend" or null
    this.speed = SPEED;
    this.u = Float64Array.from({ length: POINTS }, (v, i) => SHAPES.ramp(i));
    this.selected = 5;
    this.touched = false;      // since the last use(): until then one point says "take me"
    this.playing = false;
    this.held = null;
    this.plot = { x: 0, y: 0, w: 1, h: 1, step: 1 };
    this.bind();
  }

  /* Another view, and another shape if one is named (otherwise the reader's own stays). */
  use(view, shape = null) {
    this.view = view;
    this.piece = null;
    this.playing = false;
    this.touched = false;
    if (shape) this.shape(shape);
  }

  shape(name) {
    this.u = Float64Array.from({ length: POINTS }, (v, i) => SHAPES[name](i));
    this.selected = 5;
    this.playing = false;
    this.draw();
  }

  /* The slope of the piece to the right of the chosen point (to its left, for the last one). */
  segment() {
    return Math.min(this.selected, POINTS - 2);
  }

  slope(i = this.segment()) {
    return this.u[i + 1] - this.u[i];
  }

  /* The chosen point, kept away from the ends: a point with a neighbour on each side. */
  inner() {
    return Math.max(1, Math.min(POINTS - 2, this.selected));
  }

  /* How the slope changes at the chosen point: the one to its right minus the one to its left. */
  bend() {
    return secondDifference(this.u, this.inner());
  }

  total() {
    return this.u.reduce((sum, v) => sum + v, 0);
  }

  difference() {
    return Math.max(...this.u) - Math.min(...this.u);
  }

  bind() {
    const c = this.canvas;
    const levelAt = (clientY) => {
      const y = clientY - c.getBoundingClientRect().top;
      return Math.max(0, Math.min(1, 1 - (y - this.plot.y) / this.plot.h));
    };
    const move = (i, level) => {
      this.selected = i;
      this.touched = true;
      this.u[i] = level;
      this.draw();
      this.onChange("held");
    };
    // a finger anywhere takes the point of that column: no need to hit the point itself
    c.addEventListener("pointerdown", (event) => {
      if (this.held) return;
      const x = event.clientX - c.getBoundingClientRect().left;
      const i = Math.round((x - this.plot.x) / this.plot.step);
      if (i < -1 || i > POINTS) return;
      c.setPointerCapture(event.pointerId);
      this.held = { i: Math.max(0, Math.min(POINTS - 1, i)), id: event.pointerId };
      move(this.held.i, levelAt(event.clientY));
    });
    c.addEventListener("pointermove", (event) => {
      if (this.held && event.pointerId === this.held.id) move(this.held.i, levelAt(event.clientY));
    });
    const release = (event) => {
      if (!this.held || event.pointerId !== this.held.id) return;
      this.held = null;
      this.onChange("drop");
      if (this.playing) this.run();
    };
    c.addEventListener("pointerup", release);
    c.addEventListener("pointercancel", release);
    c.addEventListener("keydown", (event) => {
      const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      const up = { ArrowUp: KEY_STEP, ArrowDown: -KEY_STEP }[event.key];
      if (!side && !up) return;
      event.preventDefault();
      const i = Math.max(0, Math.min(POINTS - 1, this.selected + (side || 0)));
      move(i, Math.max(0, Math.min(1, this.u[i] + (up || 0))));
      this.onChange("drop");
    });
  }

  play() {
    this.playing = true;
    this.run();
  }

  /* The stage leaves the screen, or the reader stops it. */
  pause() {
    this.playing = false;
    this.running = false;
  }

  run() {
    if (this.running) return;
    this.running = true;
    let before = performance.now();
    const tick = (now) => {
      if (!this.playing || this.held) this.running = false;
      if (!this.running) return;
      const seconds = Math.min(LONGEST_STEP, Math.max(0, (now - before) / 1000));
      before = now;
      const pieces = Math.max(1, Math.ceil((this.speed * seconds) / SAFE));
      for (let k = 0; k < pieces; k += 1) this.u = lineStep(this.u, { D: this.speed, alpha: 0 }, 1, seconds / pieces);
      const even = this.difference() < EVEN;
      if (even) this.pause();
      this.draw();
      this.onChange(even ? "even" : "tick");
      if (this.running) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  draw() {
    const page = prepare(this.canvas);
    if (!page) return;
    const { ctx, w, h } = page;
    const across = Math.min(w - 44, atMost(700));
    const top = 30;
    const high = Math.max(60, Math.min(h - top - 34, atMost(400)));
    const plot = { x: (w - across) / 2 + 8, y: top + Math.max(0, (h - top - 34 - high) / 2), w: across, h: high, step: across / (POINTS - 1) };
    this.plot = plot;
    this.size = 16;
    const at = (i) => plot.x + i * plot.step;
    const up = (level) => plot.y + plot.h * (1 - level);
    this.at = at;
    this.up = up;

    // the floor, and what the two directions measure
    ctx.strokeStyle = css(INK, 0.3);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plot.x - 14, plot.y - 6);
    ctx.lineTo(plot.x - 14, up(0));
    ctx.lineTo(at(POINTS - 1) + 10, up(0));
    ctx.stroke();
    text(ctx, tr("profU"), plot.x - 22, plot.y - 18, { size: this.size, alpha: 0.75, align: "left" });
    if (this.view !== "glasses") text(ctx, tr("profX"), at(POINTS - 1) + 10, up(0) + 17, { size: this.size, alpha: 0.75, align: "right" });

    if (this.view === "glasses") { this.drawGlasses(ctx); return; }
    if (this.view === "run" || this.view === "equation") this.drawEvenLevel(ctx);
    this.drawRow(ctx);
    if (this.view === "slope") this.drawSlope(ctx);
    if (this.view === "bend") this.drawBend(ctx);
    if (this.view === "mean") this.drawMeans(ctx, false);
    if (this.view === "run") this.drawMeans(ctx, true);
    if (this.view === "equation") this.drawPieces(ctx);
    this.drawPoints(ctx);
  }

  /* The row: the line that joins the points, over a faint curtain. */
  drawRow(ctx) {
    const { at, up, u } = this;
    ctx.beginPath();
    ctx.moveTo(at(0), up(0));
    for (let i = 0; i < POINTS; i += 1) ctx.lineTo(at(i), up(u[i]));
    ctx.lineTo(at(POINTS - 1), up(0));
    ctx.closePath();
    const curtain = ctx.createLinearGradient(0, up(1), 0, up(0));
    curtain.addColorStop(0, css(concColour(1), 0.2));
    curtain.addColorStop(0.65, css(concColour(0.35), 0.12));
    curtain.addColorStop(1, css(concColour(0), 0.05));
    ctx.fillStyle = curtain;
    ctx.fill();
    ctx.strokeStyle = css(INK, 0.8);
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i < POINTS; i += 1) ctx.lineTo(at(i), up(u[i]));
    ctx.stroke();
  }

  drawPoints(ctx) {
    const { at, up, u } = this;
    for (let i = 0; i < POINTS; i += 1) {
      const chosen = i === this.selected;
      if (!this.touched && chosen) {
        ctx.fillStyle = css([254, 172, 158], 0.3);
        ctx.beginPath();
        ctx.arc(at(i), up(u[i]), 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = css(concColour(u[i]));
      ctx.strokeStyle = css(INK, chosen ? 1 : 0.55);
      ctx.lineWidth = chosen ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.arc(at(i), up(u[i]), chosen ? 7.5 : 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  /* One step to the right, and what the level rises in it. */
  drawSlope(ctx) {
    const { at, up, u, size } = this;
    const i = this.segment();
    const [x0, x1, y0, y1] = [at(i), at(i + 1), up(u[i]), up(u[i + 1])];
    // the piece, drawn on beyond its two points: the line whose slope it is
    const reach = 1.1;
    ctx.strokeStyle = css(INK, 0.4);
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(x0 - (x1 - x0) * reach, y0 - (y1 - y0) * reach);
    ctx.lineTo(x1 + (x1 - x0) * reach, y1 + (y1 - y0) * reach);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = css(INK, 0.9);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y0);
    ctx.stroke();
    arrow(ctx, x1, y0, x1, y1, CHANGE, 3);
    const below = y1 <= y0 ? 13 : -13;          // the words go on the side where the triangle is not
    label(ctx, "Δx = 1", (x0 + x1) / 2, y0 + below, { size: size * 0.92, alpha: 0.9 });
    label(ctx, `Δu = ${signedText(this.slope())}`, x1 + 9, (y0 + y1) / 2, { size, colour: CHANGE, align: "left" });
  }

  /* The piece on the left, drawn straight on: where the next point would be if nothing bent. The green
     arrow is how far the real one is from there: the slope on the right minus the slope on the left. */
  drawBend(ctx) {
    const { at, up, u, size } = this;
    const i = this.inner();
    const straight = 2 * u[i] - u[i - 1];
    ctx.strokeStyle = css(INK, 0.55);
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(at(i), up(u[i]));
    ctx.lineTo(at(i + 1), up(straight));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = css(INK, 0.7);
    ctx.beginPath();
    ctx.arc(at(i + 1), up(straight), 4, 0, Math.PI * 2);
    ctx.stroke();
    arrow(ctx, at(i + 1), up(straight), at(i + 1), up(u[i + 1]), SPREAD, 3.5);
    // the two slopes, each under its piece
    for (const k of [i - 1, i]) {
      const y = Math.max(up(u[k]), up(u[k + 1])) + 15;
      label(ctx, signedText(this.slope(k)), (at(k) + at(k + 1)) / 2, Math.min(y, up(0) - 9), { size, colour: CHANGE });
    }
    if (Math.abs(this.bend()) >= 0.005) {
      const side = i < POINTS - 3 ? 1 : -1;
      label(ctx, signedText(this.bend()), at(i + 1) + side * 10, (up(straight) + up(u[i + 1])) / 2, {
        size, colour: SPREAD, align: side > 0 ? "left" : "right",
      });
    }
  }

  /* From each point to the middle of its two neighbours: half of its second derivative. A point at an end
     has one neighbour: it is drawn only when the row runs (withEnds), where the wall counts as a neighbour
     at its own level. */
  drawMeans(ctx, withEnds) {
    const { at, up, u } = this;
    const i = this.inner();
    if (this.selected === i && !this.playing) {
      ctx.strokeStyle = css(INK, 0.6);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(at(i - 1), up(u[i - 1]));
      ctx.lineTo(at(i + 1), up(u[i + 1]));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (let k = withEnds ? 0 : 1; k < POINTS - (withEnds ? 0 : 1); k += 1) {
      const middle = u[k] + secondDifference(u, k) / 2;
      ctx.strokeStyle = css(SPREAD, 0.85);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(at(k), up(middle), 3.2, 0, Math.PI * 2);
      ctx.stroke();
      arrow(ctx, at(k), up(u[k]), at(k), up(middle), SPREAD, 3);
    }
  }

  /* The pieces of the equation. Green: the second derivative of each point. Yellow: what the point
     changes in a moment, which is the green one times D. */
  drawPieces(ctx) {
    const { at, up, u, piece } = this;
    const both = piece === "speed";
    for (let k = 0; k < POINTS; k += 1) {
      const bend = secondDifference(u, k);
      if (piece !== "change") arrow(ctx, at(k) - (both ? 5 : 0), up(u[k]), at(k) - (both ? 5 : 0), up(u[k] + bend / 2), SPREAD, 3);
      if (piece === "change" || both) {
        const change = Math.max(-1, Math.min(1, this.speed * bend * BLINK));
        arrow(ctx, at(k) + (both ? 5 : 0), up(u[k]), at(k) + (both ? 5 : 0), up(u[k] + change), CHANGE, 3);
      }
    }
  }

  /* Where every point ends: the level of all of them if the total were shared out. */
  drawEvenLevel(ctx) {
    const { at, up } = this;
    const level = this.total() / POINTS;
    ctx.strokeStyle = css(INK, 0.35);
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.moveTo(at(0), up(level));
    ctx.lineTo(at(POINTS - 1), up(level));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /* The same row as glasses joined by pipes. Under the two pipes of the chosen glass, an arrow for what
     comes in from each neighbour (or goes out to it), longer the larger the difference; in the glass, the green
     arrow to the mean of its two neighbours, which is where the two together take its level. */
  drawGlasses(ctx) {
    const { at, up, u, plot } = this;
    const wide = Math.min(46, plot.step * 0.62);
    const pipe = Math.max(5, Math.min(9, wide * 0.3));
    const low = up(0) - pipe - 3;       // where the pipes run
    for (let i = 0; i < POINTS - 1; i += 1) {
      const fill = ctx.createLinearGradient(at(i), 0, at(i + 1), 0);
      fill.addColorStop(0, css(concColour(u[i]), 0.5));
      fill.addColorStop(1, css(concColour(u[i + 1]), 0.5));
      ctx.fillStyle = fill;
      ctx.fillRect(at(i) + wide / 2 - 1, low - pipe / 2, plot.step - wide + 2, pipe);
    }
    for (let i = 0; i < POINTS; i += 1) {
      drawGlass(ctx, { x: at(i) - wide / 2, y: plot.y, w: wide, h: plot.h }, u[i], 0);
      if (i !== this.selected) continue;
      ctx.strokeStyle = css(INK, 0.95);
      ctx.lineWidth = 2;
      ctx.strokeRect(at(i) - wide / 2 - 4, plot.y - 16, wide + 8, plot.h + 20);
    }
    const i = this.selected;
    for (const k of [i - 1, i + 1].filter((j) => j >= 0 && j < POINTS)) {
      // under the pipe: towards the chosen glass when the neighbour has more
      const gain = u[k] - u[i];
      const [from, to] = gain >= 0 ? [at(k), at(i)] : [at(i), at(k)];
      const middle = (from + to) / 2;
      const reach = Math.min(1, 0.25 + Math.abs(gain) * 2) * plot.step * 0.5 * Math.sign(to - from);
      if (Math.abs(gain) >= 0.005) arrow(ctx, middle - reach, up(0) + 9, middle + reach, up(0) + 9, SPREAD, 3);
    }
    const bend = secondDifference(u, i);
    arrow(ctx, at(i), up(u[i]), at(i), up(u[i] + bend / 2), SPREAD, 3.5);
  }
}
