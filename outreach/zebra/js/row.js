/* One row of cells of the picture, seen from the side: the toy of the optional maths of stage 2
   (stages/s2-maths.js).

   The same sums as the engines (engine-cpu.js), on one row: every cell has two neighbours, where in
   the picture it has eight, and "spreads" means moving towards their mean. Each piece of the equations
   can be switched on alone, so that the reader sees what that piece does:
     spread   u += D_u (mean of the neighbours − u)        v += D_v (mean of the neighbours − v)
     react    u −= u v²                                    v += u v²
     feed     u += F (1 − u)
     fade                                                  v −= (F + k) v
   The canvas shows u (the other substance) as a pale blue line, v (the gold) as a filled golden one,
   and under them the row as the picture shows it. Arrows, in the colour of the piece shown, are how much
   that piece moves each cell up or down: their length is the piece, times a gain of its own. */
import { DROP_EATEN, DROP_V, SPREAD_U } from './recipe.js';
import { clamp, mix } from './math.js';
import { t } from './i18n.js';

export const CELLS = 120;
const ARROW_EVERY = 4;         // cells between two arrows
const TEXT_FONT = '"Berenis ADF Pro", Georgia, serif';

/* The colours: of the two substances, of the four pieces (as in zebra.css, "the optional maths"),
   and of the row as the picture shows it (LOOKS.gold of skin.js). */
export const COLOURS = {
  u: '#8FB8DE',
  v: '#CDC87A',
  spread: '#9BD69C',
  react: '#FEAC9E',
  feed: '#8FB8DE',
  fade: '#B5BCC9',
};
const WATER = [11, 61, 110];
const GOLD = [205, 200, 122];
const NAVY = [0, 33, 71];

const smooth = (from, to, value) => {
  const s = clamp((value - from) / (to - from), 0, 1);
  return s * s * (3 - 2 * s);
};

export function createRow(canvas) {
  const ctx = canvas.getContext('2d');
  let u = new Float64Array(CELLS).fill(1);
  let v = new Float64Array(CELLS);
  let uNext = new Float64Array(CELLS);
  let vNext = new Float64Array(CELLS);

  const row = {
    /* the pieces switched on */
    pieces: { spread: false, react: false, feed: false, fade: false },
    /* the numbers of the pieces */
    spreadV: 0.08,
    feed: 0.035,
    kill: 0.06,
    /* which curves the pieces shown move: the other is drawn faint */
    moves: { u: true, v: true },
    /* the piece whose arrows are drawn, and their gain; null for none */
    arrows: null,
    gain: 1,
    top: 1.1,                  // the value at the top of the drawing
    steps: 0,                  // steps of the sums since the row was last set
    get u() { return u; },
    get v() { return v; },
  };

  const mean = (array, i) => 0.5 * (array[Math.max(0, i - 1)] + array[Math.min(CELLS - 1, i + 1)]);

  /* What the piece adds to u and to v in one step, at cell i. */
  function piece(name, i) {
    const here = v[i];
    switch (name) {
      case 'spread': return [SPREAD_U * (mean(u, i) - u[i]), row.spreadV * (mean(v, i) - here)];
      case 'react': { const bite = u[i] * here * here; return [-bite, bite]; }
      case 'feed': return [row.feed * (1 - u[i]), 0];
      case 'fade': return [0, -(row.feed + row.kill) * here];
      default: return [0, 0];
    }
  }

  /* One step of the sums with the pieces switched on. The ends of the row have a neighbour at their
     own level, as the edges of the picture do (fillBorder in engine-cpu.js). */
  row.step = (count) => {
    const on = Object.keys(row.pieces).filter((name) => row.pieces[name]);
    for (let n = 0; n < count; n++) {
      for (let i = 0; i < CELLS; i++) {
        let du = 0;
        let dv = 0;
        for (const name of on) {
          const [a, b] = piece(name, i);
          du += a;
          dv += b;
        }
        uNext[i] = u[i] + du;
        vNext[i] = v[i] + dv;
      }
      [u, uNext] = [uNext, u];
      [v, vNext] = [vNext, v];
    }
    row.steps += count;
  };

  /* The largest change that one step of the pieces switched on makes, over the row. */
  row.change = () => {
    let most = 0;
    for (let i = 0; i < CELLS; i++) {
      for (const name of Object.keys(row.pieces)) {
        if (!row.pieces[name]) continue;
        const [a, b] = piece(name, i);
        most = Math.max(most, Math.abs(a), Math.abs(b));
      }
    }
    return most;
  };

  /* The row as at the start: the other everywhere, no gold. */
  row.clear = () => {
    u.fill(1);
    v.fill(0);
    row.steps = 0;
  };

  /* The row as it is, and that row again (undo.js). */
  row.keep = () => ({ u: u.slice(), v: v.slice(), steps: row.steps });
  row.putBack = (kept) => {
    ({ u, v } = kept);
    row.steps = kept.steps;
  };

  /* A drop of the picture (DROP_EATEN, DROP_V of recipe.js), at cell `at`, `width` cells wide. */
  row.drop = (at, width = 8) => {
    const first = Math.round(at - width / 2);
    for (let i = Math.max(0, first); i < Math.min(CELLS, first + width); i++) {
      u[i] = 1 - DROP_EATEN;
      v[i] = DROP_V;
    }
  };

  /* A smooth bump, `width` cells wide, added to u or v (`height` may be negative: a hollow). */
  row.bump = (which, at, width, height) => {
    const array = which === 'u' ? u : v;
    for (let i = 0; i < CELLS; i++) {
      const x = (i - at) / (width / 2);
      if (Math.abs(x) < 1) array[i] = Math.max(0, array[i] + height * 0.5 * (1 + Math.cos(Math.PI * x)));
    }
  };

  /* The golden patches: how many there are, the share of the row where v is above 0.2, and the
     largest v. A patch starts where v rises above 0.2 and ends only where it falls below 0.05: a
     patch with a dent in its middle, still gold all along in the strip, counts as one. */
  row.patches = () => {
    let count = 0;
    let covered = 0;
    let most = 0;
    let inside = false;
    for (let i = 0; i < CELLS; i++) {
      if (!inside && v[i] > 0.2) { inside = true; count += 1; }
      if (inside && v[i] < 0.05) inside = false;
      if (v[i] > 0.2) covered += 1;
      most = Math.max(most, v[i]);
    }
    return { count, share: covered / CELLS, most };
  };

  /* ---------- the drawing ---------- */

  let width = 0;
  let height = 0;
  const box = { left: 0, right: 0, top: 0, bottom: 0, stripTop: 0, stripBottom: 0 };

  function fit() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return false;
    if (Math.round(rect.width * ratio) !== canvas.width || Math.round(rect.height * ratio) !== canvas.height) {
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.height * ratio);
    }
    ctx.setTransform(canvas.width / rect.width, 0, 0, canvas.height / rect.height, 0, 0);
    width = rect.width;
    height = rect.height;
    const strip = clamp(height * 0.09, 8, 14);
    Object.assign(box, {
      left: 24, right: width - 6, top: 28, bottom: height - strip - 8,
      stripTop: height - strip - 2, stripBottom: height - 2,
    });
    return true;
  }

  /* The cell under a point of the canvas, in CSS pixels from its left edge. */
  row.cellAt = (x) => clamp(Math.floor(((x - box.left) / (box.right - box.left)) * CELLS), 0, CELLS - 1);

  const xOf = (i) => box.left + ((i + 0.5) / CELLS) * (box.right - box.left);
  const yOf = (value) => box.bottom - (value / row.top) * (box.bottom - box.top);

  function curve(array, colour, faint, fill) {
    ctx.beginPath();
    for (let i = 0; i < CELLS; i++) {
      const y = yOf(Math.min(array[i], row.top));
      if (i === 0) ctx.moveTo(box.left, y);
      ctx.lineTo(xOf(i), y);
    }
    ctx.lineTo(box.right, yOf(Math.min(array[CELLS - 1], row.top)));
    ctx.globalAlpha = faint ? 0.3 : 1;
    if (fill) {
      ctx.save();
      ctx.lineTo(box.right, box.bottom);
      ctx.lineTo(box.left, box.bottom);
      ctx.closePath();
      ctx.globalAlpha *= 0.28;
      ctx.fillStyle = colour;
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = colour;
    ctx.lineWidth = fill ? 2.4 : 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function arrow(x, from, to, colour) {
    const length = to - from;
    if (Math.abs(length) < 3) return;
    const head = Math.min(5, Math.abs(length) * 0.5) * Math.sign(length);
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, from);
    ctx.lineTo(x, to - head);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, to);
    ctx.lineTo(x - 3.5, to - head);
    ctx.lineTo(x + 3.5, to - head);
    ctx.closePath();
    ctx.fill();
  }

  /* The row as the picture shows it: gold where v is high (as in paint() of engine-cpu.js), and
     a ground that darkens where the other is used up. */
  function strip() {
    const cellWidth = (box.right - box.left) / CELLS;
    for (let i = 0; i < CELLS; i++) {
      const gold = smooth(0.055, 0.125, v[i]);
      const ground = 0.55 * smooth(0.02, 0.45, 1 - u[i]);
      const colour = [0, 1, 2].map((c) => Math.round(mix(mix(NAVY[c], WATER[c], ground), GOLD[c], gold)));
      ctx.fillStyle = `rgb(${colour.join(',')})`;
      ctx.fillRect(box.left + i * cellWidth, box.stripTop, cellWidth + 0.6, box.stripBottom - box.stripTop);
    }
  }

  row.draw = () => {
    if (!fit()) return;
    ctx.clearRect(0, 0, width, height);
    ctx.font = `17px ${TEXT_FONT}`;
    ctx.textBaseline = 'middle';

    // the axis: 0 and 1, and a dotted line at 1, where the other is full
    ctx.strokeStyle = 'rgba(244, 239, 230, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.left, box.top - 4);
    ctx.lineTo(box.left, box.bottom);
    ctx.lineTo(box.right, box.bottom);
    ctx.stroke();
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(box.left, yOf(1));
    ctx.lineTo(box.right, yOf(1));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(244, 239, 230, 0.7)';
    ctx.textAlign = 'right';
    ctx.fillText('1', box.left - 5, yOf(1));
    ctx.fillText('0', box.left - 5, box.bottom);

    // the names of the two lines
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOURS.u;
    ctx.globalAlpha = row.moves.u ? 1 : 0.5;
    const first = t('s2mu');
    ctx.fillText(first, box.left + 6, 11);
    ctx.fillStyle = COLOURS.v;
    ctx.globalAlpha = row.moves.v ? 1 : 0.5;
    ctx.fillText(t('s2mv'), box.left + 6 + ctx.measureText(first).width + 22, 11);
    ctx.globalAlpha = 1;

    curve(v, COLOURS.v, !row.moves.v, true);
    curve(u, COLOURS.u, !row.moves.u, false);

    if (row.arrows) {
      const most = 0.42 * (box.bottom - box.top);
      const scale = (row.gain / row.top) * (box.bottom - box.top);
      for (let i = ARROW_EVERY >> 1; i < CELLS; i += ARROW_EVERY) {
        const [du, dv] = piece(row.arrows, i);
        for (const [value, change] of [[u[i], du], [v[i], dv]]) {
          const from = yOf(Math.min(value, row.top));
          arrow(xOf(i), from, from - clamp(change * scale, -most, most), COLOURS[row.arrows]);
        }
      }
    }
    strip();
  };

  return row;
}
