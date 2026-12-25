/* The fireworks of the last stage. fire() sends a rocket from a term of the equations to a region of the brain, and
   there it bursts. From that region a wave of light of the same colour goes through the brain along its connections:
   each region is reached by the shortest way through the main fibres (fibres.js), and lights up when the wave gets
   there. It is a drawing on the real connections, not a run of the model.
   lights() gives the light of every region now, which cortex.js paints on the surface; draw() paints the rest over the
   brain, on a canvas of its own. */
import { css } from "./colour.js";

const LONGEST = 2.4;               // seconds from the burst until the wave has reached the last region
const RISE = 0.45;                 // seconds that a rocket flies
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

/* When a wave that begins at `from` gets to each region, in seconds. ways[i]: [[the region at the other end, seconds]]. */
function arrivals(ways, from) {
  const at = new Float64Array(ways.length).fill(Infinity);
  const open = new Set(ways.keys());
  at[from] = 0;
  while (open.size) {
    let i = -1;
    for (const k of open) if (i < 0 || at[k] < at[i]) i = k;
    open.delete(i);
    for (const [j, cost] of ways[i]) at[j] = Math.min(at[j], at[i] + cost);
  }
  return at;
}

export class Fireworks {
  /* brain: the Brain that they go over; calm: no rockets and no sparks, only the light of the regions. */
  constructor(brain, calm) {
    Object.assign(this, { brain, calm, rockets: [], waves: [], sparks: [], flashes: [], count: 0 });
    this.curves = brain.fibres.curves.slice(0, brain.fibres.mainCount).map((curve) => ({
      ...curve, cost: Math.hypot(...curve.a.map((v, k) => v - curve.b[k])) * (1.6 - curve.strength),
    }));
    this.ways = brain.regions.map(() => []);
    for (const { i, j, cost } of this.curves) {
      this.ways[i].push([j, cost]);
      this.ways[j].push([i, cost]);
    }
  }

  clear() {
    for (const list of [this.rockets, this.waves, this.sparks, this.flashes]) list.length = 0;
  }

  get busy() { return this.rockets.length + this.waves.length + this.sparks.length + this.flashes.length > 0; }

  /* from: where the rocket leaves, [x, y]; region: where it bursts. */
  fire(region, colour, from) {
    if (this.calm) this.burst(region, colour);
    else this.rockets.push({ region, colour, from, t: 0, side: (Math.random() - 0.5) * 0.5 });
  }

  spark(x, y, vx, vy, colour, life, size, crackle = false) {
    if (this.sparks.length >= MOST_SPARKS) return;
    this.sparks.push({ x, y, vx, vy, colour, life, size, crackle, t: 0, beat: Math.random() * 6 });
  }

  burst(region, colour) {
    if (this.waves.length >= MOST_WAVES) this.waves.shift();
    const at = arrivals(this.ways, region);
    const last = Math.max(...at.filter(Number.isFinite));
    this.waves.push({ colour, at: at.map((s) => (s / last) * LONGEST), t: 0, reached: new Set([region]) });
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
    for (const rocket of this.rockets) rocket.t += seconds / RISE;
    const there = this.rockets.filter((rocket) => rocket.t >= 1);
    this.rockets = this.rockets.filter((rocket) => rocket.t < 1);
    for (const { region, colour } of there) this.burst(region, colour);

    const middle = [brain.width / 2 + brain.panX, brain.height / 2 + brain.panY];
    for (const wave of this.waves) {
      wave.t += seconds;
      wave.at.forEach((at, i) => {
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
    this.waves = this.waves.filter((wave) => wave.t < LONGEST + 5 * GLOW);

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
    for (const { colour, at, t } of this.waves) {
      at.forEach((when, i) => {
        const since = t - when;
        if (!(since > 0)) return;
        const much = Math.min(1, since / 0.1) * Math.exp(-since / GLOW);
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
    const between = (p, q, s) => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];

    if (this.waves.length) {
      const drawn = this.curves.map(({ a, bend, b }) => [flat(a), flat(bend), flat(b)]);
      for (const { colour, at, t } of this.waves) {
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
    for (const { region, colour, from, t, side } of this.rockets) {
      const [x1, y1] = brain.screen[region];
      const bend = [(from[0] + x1) / 2 + side * (y1 - from[1]), (from[1] + y1) / 2 - side * (x1 - from[0])];
      const where = (s) => between(between(from, bend, s), between(bend, [x1, y1], s), s);
      const eased = 1 - (1 - t) ** 1.7;
      for (let k = 0; k < 16; k += 1) {
        const s = eased - k * 0.024;
        if (s < 0) break;
        drawGlow(ctx, colour, ...where(s), base * (1.9 - 0.09 * k), 0.95 * (1 - k / 16));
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
