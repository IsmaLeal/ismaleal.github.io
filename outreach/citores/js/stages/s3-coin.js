/* Stage 3 · every pair of the sky. The whole sky as a transparent ball seen from outside, with
   100 pairs of stars taken at random among all those that look a given angle apart, and 100 dots
   that say out of every 100 such pairs in how many you are closer to one of the two.
   The dots count every pair of the 4965 stars (../../data/stars.json), not only the 100 drawn.
     first    the reader guesses for pairs 1 to 2 degrees apart, and the colours come out
     then     a slider pulls the pairs apart, up to 90 degrees */
import { CALM, TAU, clamp, smoothStep } from '../math.js';
import { byId, createLead, pointerPosition, setVisible, showKeyIdea } from '../dom.js';
import {
  COLOR, THEM, YOU, openCanvas, clear, dot as drawDot, label, labelWidth, stroke,
} from '../draw.js';
import { t } from '../i18n.js';
import { loadStars, TINTS } from '../stars.js';
import { cross, dot, normalize, scale } from '../space.js';

const DEGREE = Math.PI / 180;
const PAIRS = 100;
const FIRST = 1;                 // the first question: pairs from 1 to 2 degrees apart
const REVEAL_SECONDS = CALM ? 0.01 : 2.6;
const SPIN = CALM ? 0 : 4 * DEGREE;     // per second
const RINGED = 5;                // degrees: a pair closer than this is too small to see: it gets a ring
const GROUPS = [0, 1, 2];        // how the stars of the ball are drawn: faint, middling, bright
const GROUP_LIMITS = [4.8, 3.2]; // magnitudes between one group and the next

export default function setup() {
  const view = openCanvas('c3');
  const { ctx, element } = view;
  const key = byId('s3key');
  const slider = byId('s3angle');
  const sliderLine = byId('s3anglel');
  const answers = [byId('s3few'), byId('s3half'), byId('s3most')];
  const captionElement = byId('s3cap');
  const lead = createLead('s3');

  let stars = null;
  let failed = false;
  let directions = [];        // of every star, unit vectors
  let groups = [];            // the stars of each of GROUPS
  let pairs = [];             // the pairs drawn: { from, to, yours }
  let answer = '';            // '', 's3few', 's3half' or 's3most'
  let moved = false;          // has the slider been moved?
  let reachedAll = false;     // has it been to 60 degrees?
  let reveal = 0;             // how many of the colours are out, from 0 to 1
  let yaw = 2.2;
  let pitch = 0.45;
  let drag = null;

  const degree = () => Number(slider.value);

  /* Out of every 100 pairs this far apart, in how many you are closer to one of the two. Below
     60 degrees it is never every one of them, and the rounding must not say so. */
  function countYou() {
    const share = 100 * stars.shareYou(degree());
    return degree() >= 60 ? 100 : Math.min(99, Math.round(share));
  }

  /* Takes PAIRS pairs at random among all those between degree() and degree() + 1 apart: two
     stars at random, again and again, until the angle between them is the one wanted. */
  function drawLots() {
    const widest = Math.cos(degree() * DEGREE);
    const narrowest = Math.cos((degree() + 1) * DEGREE);
    pairs = [];
    while (pairs.length < PAIRS) {
      const i = Math.floor(Math.random() * stars.count);
      const j = Math.floor(Math.random() * stars.count);
      if (i === j) continue;
      const cosine = dot(directions[i], directions[j]);
      if (cosine > widest || cosine <= narrowest) continue;
      pairs.push({ from: directions[i], to: directions[j], yours: stars.youAreCloser(i, j) });
    }
  }

  /* ---------- what the reader is told ---------- */

  function caption() {
    if (failed) return t('failed');
    if (!stars) return t('loading');
    if (!answer) return t('s3c0');
    if (!moved) return t(answer === 's3half' ? 's3cYes' : 's3cNo');
    if (degree() >= 60) return t('s3cAll');
    return t(degree() === 0 ? 's3cTouching' : 's3cMore');
  }

  function update() {
    const asking = Boolean(stars) && !answer;
    for (const button of answers) setVisible(button, asking);
    setVisible(sliderLine, Boolean(answer));
    if (asking) lead(...answers);
    else if (stars && !moved) lead(sliderLine);
    else lead();
    showKeyIdea(key, !answer ? '' : degree() >= 60 ? 's3k1' : 's3k0');
    const text = caption();
    if (captionElement.textContent !== text) captionElement.textContent = text;
  }

  for (const button of answers) {
    button.addEventListener('click', () => {
      answer = button.id;
      reveal = 0;
      update();
    });
  }
  slider.addEventListener('input', () => {
    moved = true;
    reveal = 1;
    if (degree() >= 60) reachedAll = true;
    drawLots();
    update();
  });

  /* ---------- turning the ball ---------- */

  element.addEventListener('pointerdown', (event) => {
    drag = pointerPosition(element, event);
    element.setPointerCapture?.(event.pointerId);
  });
  element.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const [x, y] = pointerPosition(element, event);
    yaw -= 0.008 * (x - drag[0]);
    pitch = clamp(pitch + 0.008 * (y - drag[1]), -1.3, 1.3);
    drag = [x, y];
  });
  for (const end of ['pointerup', 'pointercancel']) {
    element.addEventListener(end, () => {
      drag = null;
    });
  }

  /* ---------- drawing ---------- */

  /* The ball beside the dots on a wide figure, above them on an upright one.
     Beside: a column with the range, the count, its two lines of words, the dots and the words
     for the other colour. Above: the range in the corner, and the count and the words in a line
     over the dots. */
  function layout() {
    const { width, height } = view;
    if (width > 1.25 * height) {
      const GAP = 36;
      const WORDS = 112;     // px of the column above and below the dots
      const step = Math.min(0.034 * width, (height - WORDS) / 10, 26);
      const radius = Math.min(height / 2 - 6, (width - 10 * step - GAP) / 2);
      const left = (width - 2 * radius - GAP - 10 * step) / 2;
      const dotsY = (height - 10 * step - WORDS) / 2 + WORDS - 26;
      return {
        radius, x: left + radius, y: height / 2, step, columns: 10,
        dotsX: left + 2 * radius + GAP, dotsY,
      };
    }
    const step = Math.min(16, width / 21);
    const radius = Math.min(width / 2 - 10, (height - 5 * step - 62) / 2);
    return {
      radius, x: width / 2, y: radius + 4, step, columns: 20,
      dotsX: width / 2 - 10 * step, dotsY: height - 5 * step,
    };
  }

  function ballAxes() {
    const back = [Math.cos(pitch) * Math.cos(yaw), Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch)];
    const right = normalize(cross([0, 0, 1], back));
    return { back, right, up: cross(back, right) };
  }

  function drawBall({ x: centerX, y: centerY, radius }) {
    const { back, right, up } = ballAxes();
    const place = (p) => [centerX + radius * dot(p, right), centerY - radius * dot(p, up)];
    stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.3 }, () => ctx.arc(centerX, centerY, radius, 0, TAU));
    ctx.save();
    for (const group of GROUPS) {
      const half = 0.5 + 0.45 * group;
      for (const front of [false, true]) {
        ctx.globalAlpha = (front ? 0.5 : 0.16) + 0.2 * group * (front ? 1 : 0.4);
        TINTS.forEach((color, tint) => {
          ctx.fillStyle = color;
          for (const p of groups[group][tint]) {
            if ((p[0] * back[0] + p[1] * back[1] + p[2] * back[2] > 0) !== front) continue;
            const sx = centerX + radius * (p[0] * right[0] + p[1] * right[1] + p[2] * right[2]);
            const sy = centerY - radius * (p[0] * up[0] + p[1] * up[1] + p[2] * up[2]);
            ctx.fillRect(sx - half, sy - half, 2 * half, 2 * half);
          }
        });
      }
    }
    ctx.restore();

    const ringed = degree() < RINGED;
    const shown = reveal * PAIRS;
    pairs.forEach(({ from, to, yours }, index) => {
      const color = index >= shown ? COLOR.ink : yours ? YOU : THEM;
      const angle = Math.acos(clamp(dot(from, to), -1, 1));
      const pieces = Math.ceil(angle / (6 * DEGREE));
      const points = Array.from({ length: pieces + 1 }, (_, i) => {
        const u = i / pieces;
        const a = scale(from, Math.sin((1 - u) * angle) / Math.sin(angle));
        const b = scale(to, Math.sin(u * angle) / Math.sin(angle));
        return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
      });
      for (const front of [false, true]) {
        stroke(ctx, { color, width: ringed ? 2.4 : 1.7, alpha: front ? 0.95 : 0.28 }, () => {
          for (let i = 0; i < pieces; i++) {
            if ((dot(points[i], back) + dot(points[i + 1], back) > 0) !== front) continue;
            ctx.moveTo(...place(points[i]));
            ctx.lineTo(...place(points[i + 1]));
          }
        });
      }
      if (ringed) {
        const [sx, sy] = place(points[Math.floor(pieces / 2)]);
        const front = dot(from, back) > 0;
        const size = Math.max(6, 0.6 * angle * radius + 4);
        stroke(ctx, { color, width: 1.4, alpha: front ? 0.9 : 0.25 }, () => ctx.arc(sx, sy, size, 0, TAU));
      }
    });
  }

  function drawDots({ step, columns, dotsX, dotsY }) {
    const yours = answer ? countYou() : 0;
    const shown = Math.floor(reveal * 100);
    for (let i = 0; i < 100; i++) {
      const x = dotsX + step * (i % columns + 0.5);
      const y = dotsY + step * (Math.floor(i / columns) + 0.5);
      if (!answer || i >= shown) {
        stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.35 }, () => ctx.arc(x, y, 0.32 * step, 0, TAU));
      } else drawDot(ctx, x, y, 0.36 * step, i < yours ? YOU : THEM);
    }
    const wide = columns === 10;
    const range = t('s3range')(degree());
    // the ball holds only 100 of the pairs: said in a corner that the ball leaves free
    const sample = { size: 13, italic: true, alpha: 0.75 };
    if (wide) {
      label(ctx, range, dotsX, dotsY - 72, { size: 19, alpha: 1 });
      label(ctx, t('s3sample'), 2, 13, sample);
    } else {
      label(ctx, range, 2, 15, { size: 19, alpha: 1 });
      label(ctx, t('s3sample'), view.width - 2, 13, { ...sample, align: 'right' });
    }
    if (!answer) return;
    const number = `${Math.min(yours, shown)}`;
    const others = smoothStep(2 * reveal - 1);
    if (wide) {
      label(ctx, number, dotsX, dotsY - 28, { size: 40, color: YOU, alpha: 1 });
      label(ctx, t('s3count'), dotsX + labelWidth(ctx, number, 40) + 8, dotsY - 28, { size: 15, color: YOU });
      label(ctx, t('s3you'), dotsX, dotsY - 8, { size: 15, color: YOU });
      label(ctx, t('s3them'), dotsX, dotsY + 10 * step + 19, { size: 15, color: THEM, alpha: others });
    } else {
      const after = dotsX + labelWidth(ctx, number, 34) + 8;
      label(ctx, number, dotsX, dotsY - 10, { size: 34, color: YOU, alpha: 1 });
      label(ctx, t('s3count'), after, dotsY - 25, { size: 15, color: YOU });
      label(ctx, t('s3you'), after, dotsY - 10, { size: 15, color: YOU });
      label(ctx, t('s3them'), dotsX + 20 * step, dotsY - 10, { size: 15, color: THEM, align: 'right', alpha: others });
    }
  }

  function draw(dt) {
    clear(view);
    if (!stars) return;
    if (!drag) yaw += SPIN * dt;
    if (answer && reveal < 1) reveal = Math.min(1, reveal + dt / REVEAL_SECONDS);
    const place = layout();
    drawBall(place);
    drawDots(place);
  }

  update();
  loadStars().then((loaded) => {
    stars = loaded;
    directions = Array.from(stars.distance, (distance, i) => [
      stars.x[i] / distance, stars.y[i] / distance, stars.z[i] / distance,
    ]);
    groups = GROUPS.map(() => TINTS.map(() => []));
    directions.forEach((direction, i) => {
      const group = GROUP_LIMITS.filter((limit) => stars.magnitude[i] < limit).length;
      groups[group][stars.tint[i]].push(direction);
    });
    slider.value = FIRST;
    drawLots();
    update();
  }, () => {
    failed = true;
    update();
  });

  return { view, draw, translate: update, done: () => reachedAll };
}
