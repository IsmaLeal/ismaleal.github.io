/* The chart of the Braak stages: the mean concentration of each stage over the time of the model, and a mark
   on the line of 0.1 where the median region of the stage reaches it. The whole run is there from the
   beginning, faint; the part already played is bright, with a point of light at its head. */
import { css, INK } from "./colour.js";
import { numberText, tr } from "./dom.js";
import { TMAX } from "./model.js";
import { wordSize } from "./vessel.js";

export const STAGE_ORDER = ["II", "III", "IV", "V", "VI"];   // his Braak groups, without "rest of brain"
const COLOURS = [[254, 172, 158], [155, 214, 156], [225, 175, 237], [205, 200, 122], [143, 184, 222]];
const Y_MAX = 0.4;
const REACHED = 0.1;       // the concentration that counts as "the protein is here"

/* For each stage: the mean of its regions at every step; and the median, over its regions (seeds
   excluded), of the first time at which the concentration of the region is 0.1. */
function summary(run, regions, seeds) {
  return STAGE_ORDER.map((stage, s) => {
    const members = regions.map((r, i) => i).filter((i) => regions[i].braak === stage);
    const mean = run.c.map((c) => members.reduce((sum, i) => sum + c[i], 0) / members.length);
    const times = members.filter((i) => !seeds.includes(i))
      .map((i) => run.c.findIndex((c) => c[i] >= REACHED))
      .filter((k) => k >= 0)
      .map((k) => run.t[k])
      .sort((a, b) => a - b);
    const m = times.length;
    const mark = m === 0 ? null : (times[Math.floor((m - 1) / 2)] + times[Math.ceil((m - 1) / 2)]) / 2;
    return { stage, colour: COLOURS[s], mean, mark };
  });
}

export class BraakChart {
  /* run: a result of simulate() (model.js); seeds: the regions where it begins. */
  constructor(canvas, run, regions, seeds) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.time = run.t;
    this.lines = summary(run, regions, seeds);
  }

  /* Draw with the first k steps played. */
  draw(k) {
    const { canvas, ctx, time, lines } = this;
    const dpr = window.devicePixelRatio || 1;
    const box = canvas.getBoundingClientRect();
    const w = Math.max(10, Math.round(box.width));
    const h = Math.max(10, Math.round(box.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const size = wordSize(Math.min(16, w / 32));
    ctx.font = `${size}px "Berenis ADF Pro", Georgia, serif`;
    // the key: its title and the names of the stages, in one line, or in two where they do not fit
    const title = tr("chartStage");
    const long = (words) => words.reduce((sum, word) => sum + ctx.measureText(word).width, 0);
    const names = lines.map(({ stage }) => stage);
    const full = size * (1 + 1.5 * lines.length);             // the air between the words
    const split = long([title, ...names]) + 0.7 * full > w;
    const pad = { l: size * 2.6, r: 12, t: size * (split ? 3.7 : 2.6), b: size * (h > 190 ? 2.9 : 1.6) };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const x = (t) => pad.l + (t / TMAX) * pw;
    const y = (v) => pad.t + ph - (v / Y_MAX) * ph;
    ctx.lineJoin = "round";

    // the scales
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 1;
    for (const v of [0, 0.1, 0.2, 0.3, 0.4]) {
      ctx.strokeStyle = css(INK, v === 0 ? 0.4 : 0.1);
      ctx.beginPath();
      ctx.moveTo(pad.l, y(v));
      ctx.lineTo(w - pad.r, y(v));
      ctx.stroke();
      if (ph < size * 6 && (v === 0.1 || v === 0.3)) continue;
      ctx.fillStyle = css(INK, 0.7);
      ctx.fillText(numberText(v, 1), pad.l - 7, y(v));
    }
    ctx.textBaseline = "top";
    for (const t of [0, 25, 50, 75, 100]) {
      if (pw < size * 9 && (t === 25 || t === 75)) continue;
      ctx.textAlign = t === 100 ? "right" : "center";
      ctx.fillText(String(t), t === 100 ? w - pad.r : x(t), y(0) + 5);
    }
    if (h > 190) {
      ctx.textAlign = "right";
      ctx.fillText(tr("time"), w - pad.r, y(0) + 5 + size * 1.25);
    }

    // each name in its colour. On a narrow chart it starts at the edge, with less air
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = css(INK, 0.7);
    const words = long(split ? names : [title, ...names]);
    const air = split ? full - size : full;
    const row = split ? size * 1.15 : 0;
    const start = words + air > w - pad.l ? 2 : pad.l;
    const gap = size * Math.min(1, (w - start - words) / air);
    ctx.fillText(title, start, size * 0.9);
    let lx = split ? start + size * 0.3 : start + ctx.measureText(title).width + gap;
    for (const { stage, colour } of lines) {
      ctx.fillStyle = css(colour);
      ctx.beginPath();
      ctx.arc(lx, row + size * 0.85, size * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(stage, lx + size * 0.45, row + size * 0.9);
      lx += gap * 1.5 + ctx.measureText(stage).width;
    }

    // the moment of the run
    ctx.strokeStyle = css(INK, 0.28);
    ctx.beginPath();
    ctx.moveTo(x(time[k]), pad.t);
    ctx.lineTo(x(time[k]), y(0));
    ctx.stroke();

    const trace = (mean, to) => {
      const step = Math.max(1, Math.floor(mean.length / pw));
      ctx.beginPath();
      ctx.moveTo(x(0), y(mean[0]));
      for (let j = step; j < to; j += step) ctx.lineTo(x(time[j]), y(mean[j]));
      ctx.lineTo(x(time[to]), y(mean[to]));
    };
    for (const { colour, mean } of lines) {
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = css(colour, 0.22);
      trace(mean, mean.length - 1);
      ctx.stroke();
    }
    for (const { colour, mean, mark } of lines) {
      if (k > 0) {
        trace(mean, k);
        ctx.strokeStyle = css(colour, 0.16);
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.strokeStyle = css(colour);
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.fillStyle = css(colour, 0.25);
      ctx.beginPath();
      ctx.arc(x(time[k]), y(mean[k]), 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = css(colour);
      ctx.beginPath();
      ctx.arc(x(time[k]), y(mean[k]), 3.4, 0, Math.PI * 2);
      ctx.fill();
      if (mark !== null && mark <= time[k]) {
        // a diamond with a dark edge, so that it can be told from the line
        ctx.save();
        ctx.translate(x(mark), y(REACHED));
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = css(colour);
        ctx.strokeStyle = "rgba(0,33,71,0.95)";
        ctx.lineWidth = 2;
        ctx.fillRect(-4.5, -4.5, 9, 9);
        ctx.strokeRect(-4.5, -4.5, 9, 9);
        ctx.restore();
      }
    }
  }
}
