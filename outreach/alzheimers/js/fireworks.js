/* The fireworks of the last stage. fire() sends a rocket from a term of the equations to a region of the brain, and
   there it bursts. What comes after the burst is a run of the model with clearance (equation (10) of the report, fullStep
   in model.js) that begins in that region: each region lights up as its protein grows, and then its light goes out. The
   lights along the fibres are a drawing: each one leaves a region when the run gets there, and reaches the next one when
   the run does.
   lights() gives the light of every region now, which cortex.js paints on the surface; draw() paints the rest over the
   brain, on a canvas of its own. */
import { css } from "./colour.js";
import { fullStep, PARAMS } from "./model.js";
import { lightOf } from "./region.js";

const FIRST = 0.5;                 // seconds from the burst until the run gets to the second region: that part is played faster
const REST = 3;                    // seconds from there to the last region, at an even pace
const EVERY = 4;                   // steps of the model between two that are kept
const RISE = 0.45;                 // seconds that a rocket flies
const HALF = 0.4;                  // of the time of a rocket that is stopped on its way
const GLOW = 1.1;                  // seconds: how long the light of a region lasts
const TAIL = 0.42;                 // of a fibre: the tail of the light that goes along it
const MOST_WAVES = 7;
const MOST_SPARKS = 1500;
const FALL = 95;                   // px / s²: the sparks fall
const DRAG = 2.1;                  // 1 / s: and the air stops them
const KINDS = ["ball", "ring", "two", "crackle"];

/* A soft light of one colour, painted once for each colour. */
const glows = new Map();
function glowOf(colour) {
  const key = colour.join();
  if (!glows.has(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    const fill = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    const light = colour.map((v) => v + (255 - v) * 0.55);
    for (const [at, stop] of [[0, css(light)], [0.12, css(light, 0.85)], [0.3, css(colour, 0.38)], [0.6, css(colour, 0.09)], [1, css(colour, 0)]]) fill.addColorStop(at, stop);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 64, 64);
    glows.set(key, canvas);
  }
  return glows.get(key);
}

export function drawGlow(ctx, colour, x, y, r, alpha) {
  if (alpha <= 0.01) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(glowOf(colour), x - r, y - r, 2 * r, 2 * r);
}

const between = (p, q, s) => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
const eased = (t) => 1 - (1 - t) ** 1.7;

/* The run of the model that begins in one region: { levels: [the light of every region, every EVERY steps], at: when each region
   has half of its light, in seconds, stepAt(t): how many steps the run has done after t seconds }. */
function runFrom(region, { L, volumes }) {
  const n = volumes.length;
  const state = { c: new Float64Array(n), l: new Float64Array(n).fill(PARAMS.l0) };
  state.c[region] = PARAMS.c0;
  const levels = [];
  const half = new Array(n).fill(null);
  half[region] = 0;
  for (let k = 0; k < 3000; k += 1) {
    if (k % EVERY === 0) levels.push(Float32Array.from(state.c, lightOf));
    if (levels[levels.length - 1].every((v) => v > 0.97)) break;
    fullStep(L, volumes, state);
    state.c.forEach((c, i) => { if (half[i] === null && lightOf(c) > 0.5) half[i] = k + 1; });
  }
  const last = Math.max(...half);
  const second = 0.95 * Math.min(...half.filter((_, i) => i !== region));
  return {
    levels,
    at: half.map((k) => (k < second ? (FIRST * k) / second : FIRST + (REST * (k - second)) / (last - second))),
    stepAt: (t) => (t < FIRST ? (second * t) / FIRST : second + ((last - second) * (t - FIRST)) / REST),
  };
}

export class Fireworks {
  /* brain: the Brain that they go over; world: that of main.js; calm: no rockets and no sparks, only the light of the regions. */
  constructor(brain, world, calm) {
    Object.assign(this, { brain, world, calm, runs: new Map(), rockets: [], waves: [], sparks: [], flashes: [], count: 0 });
    this.curves = brain.fibres.curves.slice(0, brain.fibres.mainCount);
  }

  clear() {
    for (const list of [this.rockets, this.waves, this.sparks, this.flashes]) list.length = 0;
    this.waiting = null;
  }

  get busy() { return this.rockets.length + this.waves.length + this.sparks.length + this.flashes.length > 0; }

  /* from: where the rocket leaves, [x, y]; region: where it bursts. onHalf([x, y]): it stops half way, and waits for release(). */
  fire(region, colour, from, onHalf = null) {
    if (!this.runs.has(region)) this.runs.set(region, runFrom(region, this.world));
    if (!this.calm) this.rockets.push({ region, colour, from, t: 0, side: (Math.random() - 0.5) * 0.5, onHalf, held: false });
    else if (onHalf) { this.waiting = { region, colour }; onHalf(this.brain.screen[region]); } else this.burst(region, colour);
  }

  release() {
    for (const rocket of this.rockets) Object.assign(rocket, { held: false, onHalf: null });
    if (this.waiting) this.burst(this.waiting.region, this.waiting.colour);
    this.waiting = null;
  }

  /* Where a rocket is, or was, when it has done the share s of its way. */
  onWay({ region, from, side }, s) {
    const [x1, y1] = this.brain.screen[region];
    const bend = [(from[0] + x1) / 2 + side * (y1 - from[1]), (from[1] + y1) / 2 - side * (x1 - from[0])];
    return between(between(from, bend, s), between(bend, [x1, y1], s), s);
  }

  spark(x, y, vx, vy, colour, life, size, crackle = false) {
    if (this.sparks.length >= MOST_SPARKS) return;
    this.sparks.push({ x, y, vx, vy, colour, life, size, crackle, t: 0, beat: Math.random() * 6 });
  }

  burst(region, colour) {
    if (this.waves.length >= MOST_WAVES) this.waves.shift();
    this.waves.push({ colour, run: this.runs.get(region), t: 0, reached: new Set([region]) });
    if (this.calm) return;
    const [x, y] = this.brain.screen[region];
    const size = Math.min(this.brain.width, this.brain.height);
    const kind = KINDS[this.count % KINDS.length];
    this.count += 1;
    this.flashes.push({ region, colour, t: 0, r: size * 0.34 });
    const speed = size * 0.85;
    const other = colour.map((v) => v + (255 - v) * 0.65);
    const many = kind === "ring" ? 64 : 110;
    const tilt = Math.random() * Math.PI;
    for (let k = 0; k < many; k += 1) {
      const turn = Math.random() * Math.PI * 2;
      if (kind === "ring") {
        // a ring seen from one side, and a small ball inside it
        const inner = k % 4 === 0;
        const [a, b] = inner ? [Math.cos(turn) * 0.35, Math.sin(turn) * 0.35] : [Math.cos(turn), Math.sin(turn) * 0.38];
        this.spark(x, y, speed * (a * Math.cos(tilt) - b * Math.sin(tilt)), speed * (a * Math.sin(tilt) + b * Math.cos(tilt)), inner ? other : colour, 1.1 + Math.random() * 0.4, 1.9);
        continue;
      }
      // a ball seen from the front: directions spread evenly over a sphere
      const flat = Math.sqrt(1 - (Math.random() * 2 - 1) ** 2);
      const inside = kind === "two" && k % 2 === 0;
      const v = speed * flat * (inside ? 0.5 : 1) * (0.92 + Math.random() * 0.16);
      this.spark(x, y, v * Math.cos(turn), v * Math.sin(turn), inside ? other : colour, 0.9 + Math.random() * 0.7, 2, kind === "crackle");
    }
  }

  step(seconds) {
    const { brain } = this;
    for (const rocket of this.rockets) {
      if (rocket.held) continue;
      rocket.t += seconds / RISE;
      if (!rocket.onHalf || rocket.t < HALF) continue;
      Object.assign(rocket, { t: HALF, held: true });
      rocket.onHalf(this.onWay(rocket, eased(HALF)));
    }
    const there = this.rockets.filter((rocket) => rocket.t >= 1);
    this.rockets = this.rockets.filter((rocket) => rocket.t < 1);
    for (const { region, colour } of there) this.burst(region, colour);

    const middle = [brain.width / 2 + brain.panX, brain.height / 2 + brain.panY];
    for (const wave of this.waves) {
      wave.t += seconds;
      wave.run.at.forEach((at, i) => {
        if (at > wave.t || wave.reached.has(i)) return;
        wave.reached.add(i);
        if (this.calm) return;
        // the region that has just been reached throws a few sparks outwards
        const [x, y] = brain.screen[i];
        const out = Math.atan2(y - middle[1], x - middle[0]);
        for (let k = 0; k < 5; k += 1) {
          const turn = out + (Math.random() - 0.5) * 1.7;
          const v = brain.height * (0.12 + 0.3 * Math.random());
          this.spark(x, y, v * Math.cos(turn), v * Math.sin(turn), wave.colour, 0.4 + Math.random() * 0.5, 1.4);
        }
      });
    }
    this.waves = this.waves.filter((wave) => wave.t < FIRST + REST + 5 * GLOW);

    const slower = Math.exp(-DRAG * seconds);
    for (const s of this.sparks) {
      s.t += seconds;
      s.vx *= slower;
      s.vy = s.vy * slower + FALL * seconds;
      s.x += s.vx * seconds;
      s.y += s.vy * seconds;
    }
    const over = this.sparks.filter((s) => s.t >= s.life);
    this.sparks = this.sparks.filter((s) => s.t < s.life);
    for (const s of over) {
      if (!s.crackle) continue;
      for (let k = 0; k < 4; k += 1) {
        const turn = Math.random() * Math.PI * 2;
        this.spark(s.x, s.y, 90 * Math.cos(turn), 90 * Math.sin(turn), [255, 240, 205], 0.2 + Math.random() * 0.25, 1.3);
      }
    }
    for (const flash of this.flashes) flash.t += seconds;
    this.flashes = this.flashes.filter((flash) => flash.t < 0.7);
  }

  /* The light of each region: red, green and blue one after another, and a fourth number that is not used. Where several
     waves meet, the strongest one gives its colour: the sum of all of them would be white. */
  lights() {
    const n = this.brain.regions.length;
    const all = new Float32Array(4 * n);
    const weight = new Float32Array(n);
    const most = new Float32Array(n);
    for (const { colour, run, t } of this.waves) {
      const { levels, at } = run;
      const k = Math.min(levels.length - 1, run.stepAt(t) / EVERY);
      const [before, after] = [levels[Math.floor(k)], levels[Math.ceil(k)]];
      at.forEach((when, i) => {
        const level = before[i] + (after[i] - before[i]) * (k % 1);
        const much = level * Math.exp(-Math.max(0, t - when) / GLOW);
        if (much < 0.002) return;
        const share = much ** 3;
        weight[i] += share;
        most[i] = Math.max(most[i], much);
        for (let k = 0; k < 3; k += 1) all[4 * i + k] += (share * colour[k]) / 255;
      });
    }
    for (let i = 0; i < n; i += 1) {
      if (weight[i] > 0) for (let k = 0; k < 3; k += 1) all[4 * i + k] *= most[i] / weight[i];
    }
    return all;
  }

  draw(ctx) {
    const { brain } = this;
    const base = Math.max(3.4, Math.min(brain.width, brain.height) / 62);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    const flat = (pos) => brain.place(pos);

    if (this.waves.length) {
      const drawn = this.curves.map(({ a, bend, b }) => [flat(a), flat(bend), flat(b)]);
      for (const { colour, run: { at }, t } of this.waves) {
        // along the fibres: the wave goes from the end it reaches first, as long as the fibre takes
        const heads = [];
        ctx.beginPath();
        this.curves.forEach(({ i, j }, k) => {
          const [first, second] = at[i] <= at[j] ? [i, j] : [j, i];
          const takes = Math.max(0.12, at[second] - at[first]);
          const s = (t - at[first]) / takes;
          if (!(s > 0) || s > 1 + TAIL) return;
          const [p, c, q] = first === i ? drawn[k] : [...drawn[k]].reverse();
          const [from, to] = [Math.max(0, s - TAIL), Math.min(1, s)];
          // the piece of the curve between `from` and `to`
          const start = between(between(p, c, from), between(c, q, from), from);
          const end = between(between(p, c, to), between(c, q, to), to);
          ctx.moveTo(...start);
          ctx.quadraticCurveTo(...between(between(p, c, from), between(c, q, from), to), ...end);
          if (s < 1) heads.push(end);
        });
        ctx.globalAlpha = 1;
        ctx.strokeStyle = css(colour, 0.2);
        ctx.lineWidth = base * 1.1;
        ctx.stroke();
        ctx.strokeStyle = css(colour, 0.6);
        ctx.lineWidth = base * 0.3;
        ctx.stroke();
        for (const [x, y] of heads) drawGlow(ctx, colour, x, y, base * 1.7, 0.95);
        at.forEach((when, i) => {
          const since = t - when;
          if (!(since > 0)) return;
          const [x, y, z] = brain.screen[i];
          const near = 0.5 + 0.5 * Math.max(-1, Math.min(1, z / 36));
          drawGlow(ctx, colour, x, y, base * brain.sizes[i] * (2.4 + 3.2 * Math.exp(-since * 5)), Math.min(1, since / 0.08) * Math.exp(-since / GLOW) * (0.35 + 0.65 * near));
        });
      }
    }
    for (const { region, colour, t, r } of this.flashes) {
      const [x, y] = brain.screen[region];
      drawGlow(ctx, colour, x, y, r * (0.5 + 0.5 * Math.min(1, t / 0.2)), Math.min(1, t / 0.06) * 0.85 * (1 - t / 0.7) ** 2);
    }
    for (const rocket of this.rockets) {
      for (let k = 0; k < 16; k += 1) {
        const s = eased(rocket.t) - k * 0.024;
        if (s < 0) break;
        drawGlow(ctx, rocket.colour, ...this.onWay(rocket, s), base * ((rocket.held ? 2.8 : 1.9) - 0.09 * k), 0.95 * (1 - k / 16));
      }
    }
    for (const { x, y, vx, vy, colour, life, size, t, beat } of this.sparks) {
      const left = 1 - t / life;
      const alpha = left < 0.45 ? (left / 0.45) * (0.65 + 0.35 * Math.sin(beat + t * 38)) : 1;
      ctx.globalAlpha = 0.6 * alpha;
      ctx.strokeStyle = css(colour);
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(x - vx * 0.05, y - vy * 0.05);
      ctx.lineTo(x, y);
      ctx.stroke();
      drawGlow(ctx, colour, x, y, size * 2.6, alpha);
    }
    ctx.restore();
  }
}
