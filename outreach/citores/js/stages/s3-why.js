/* Stage 3 · why 60 degrees: the proof, in four steps, on the triangle you - star - star.
     step 0   the reader tears the three corners off: together they make half a turn, 180 degrees
     step 1   the widest corner faces the longest side, whichever corner that is
     step 2   your corner is of 75 degrees. The reader tries to share the 105 that are left so that
              both of the others beat it, and it cannot be done. The one that loses faces one of
              your two sides, which is then shorter than the side between the stars
     step 3   the reader closes your corner until the others can win: at 180 / 3 = 60 degrees

   Points of the triangle are [x, y] with you at [0, 0], y up; the corners are, in this order,
   the star on the left, you, the star on the right. Angles are in degrees. */
import { CALM, clamp, mix, smoothStep } from '../math.js';
import { byId, createSteps, pointerPosition, setVisible, showKeyIdea } from '../dom.js';
import {
  COLOR, THEM, YOU, big, openCanvas, clear, dot, label, lyingPerson, penStroke, pencilLine, stroke, touchMark,
} from '../draw.js';
import { setText, t } from '../i18n.js';

const [TEAR, FACE, SHARE, CLOSE] = [0, 1, 2, 3];     // the steps
const [LEFT, ME, RIGHT] = [0, 1, 2];                 // the corners
const HUE = [COLOR.a1, YOU, COLOR.a2];
const START = [[-0.62, 0.86], [0, 0], [0.5, 0.62]];
const YOUR_ANGLE = 75;              // of step 2
const ARM = 0.78;                   // from you to a star when steps 2 and 3 begin
const SHORTEST_ARM = 0.3;
const LONGEST_ARM = 1.05;
const NARROWEST = 9;                // degrees: no corner closes more than this, or it could not be touched
const FLY_SECONDS = CALM ? 0.01 : 1.1;
const GRAB_REACH = 52;              // px
const TAP = 8;                      // px a finger may move and still be tapping
const DEGREE = Math.PI / 180;

const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
const length = ([x, y]) => Math.hypot(x, y);
const directionOf = ([x, y]) => Math.atan2(y, x);

/* The three angles of a triangle. */
function anglesOf(points) {
  return points.map((point, i) => {
    const [a, b] = [minus(points[(i + 1) % 3], point), minus(points[(i + 2) % 3], point)];
    return Math.acos(clamp((a[0] * b[0] + a[1] * b[1]) / (length(a) * length(b)), -1, 1)) / DEGREE;
  });
}

/* The same in whole degrees, that still add up to 180: the last one takes what is left. */
function wholeAngles(angles) {
  const [left, me] = [Math.round(angles[LEFT]), Math.round(angles[ME])];
  return [left, me, 180 - left - me];
}

export default function setup() {
  const view = openCanvas('c3');
  const { ctx, element } = view;
  const key = byId('s3key');
  const slider = byId('s3angle');
  const sliderLine = byId('s3anglel');

  let points = START.map((point) => [...point]);
  let torn = [false, false, false];
  let flown = [0, 0, 0];              // how far each corner has flown to the half turn, from 0 to 1
  let widest = LEFT;                  // step 1: the widest corner when the step began
  let changed = false;                // step 1: has it been another?
  const lost = new Set();             // step 2: the corners that have been the narrower one
  let won = false;                    // step 3: have the stars won?
  let press = null;                   // { corner, offset, x, y, moved }
  let time = 0;

  const widestCorner = () => {
    const angles = anglesOf(points);
    return angles.indexOf(Math.max(...angles));
  };

  /* Your corner opens to `angle`, with the two stars at the same distance. */
  function openTo(angle) {
    const half = angle / 2 * DEGREE;
    points = [[-ARM * Math.sin(half), ARM * Math.cos(half)], [0, 0], [ARM * Math.sin(half), ARM * Math.cos(half)]];
  }

  const steps = createSteps('s3', CLOSE, (step) => {
    press = null;
    if (step === TEAR || step === FACE) {
      points = START.map((point) => [...point]);
      widest = widestCorner();
    } else openTo(step === SHARE ? YOUR_ANGLE : Number(slider.value));
    if (step > TEAR) torn = [true, true, true];
    update();
  });

  /* ---------- what the reader is told ---------- */

  function isDone(step) {
    if (step === TEAR) return torn.every(Boolean) && flown.every((u) => u === 1);
    if (step === FACE) return changed;
    if (step === SHARE) return lost.size === 2;
    return won;
  }

  function caption() {
    const { step } = steps;
    const angles = wholeAngles(anglesOf(points));
    if (step === TEAR) {
      const missing = torn.filter((one) => !one).length;
      if (missing === 3) return t('s3c0');
      return isDone(step) ? t('s3c0done') : t('s3c0some')(missing);
    }
    if (step === FACE) return t(changed ? 's3c1done' : 's3c1');
    if (step === SHARE) {
      if (lost.size === 2) return t('s3c2done');
      return lost.size === 0 ? t('s3c2') : t('s3c2some')(Math.min(angles[LEFT], angles[RIGHT]));
    }
    const yours = Number(slider.value);
    const each = (180 - yours) / 2;
    if (yours === 60) return t('s3cTie');
    if (yours < 60) return t('s3cThem')(each);
    return t(won || yours !== YOUR_ANGLE ? 's3cYou' : 's3c3')(each, yours);
  }

  function update() {
    const { step } = steps;
    const done = isDone(step);
    setVisible(sliderLine, step === CLOSE);
    byId('s3value').textContent = t('degrees')(Number(slider.value));
    setVisible(steps.nextButton, step < CLOSE);
    steps.nextButton.disabled = !done;
    if (done && step < CLOSE) steps.lead(steps.nextButton);
    else if (step === CLOSE && !won) steps.lead(sliderLine);
    else steps.lead();
    showKeyIdea(key, done ? `s3k${step}` : '');
    setText(byId('s3see'), step === TEAR ? 's3see' : 's3seeBoth');
    steps.say(caption(), !done && !(step === TEAR && torn.every(Boolean)));
  }

  slider.addEventListener('input', () => {
    const yours = Number(slider.value);
    openTo(yours);
    if (yours < 60) won = true;
    update();
  });

  /* ---------- where things are on the canvas ---------- */

  /* The triangle, and the half turn where the corners go: beside it, or under it when upright. */
  function layout() {
    const { width, height } = view;
    if (width > 1.15 * height) {
      const unit = Math.min(0.3 * width, (height - 74) / 1.12);
      const radius = Math.min(0.19 * width, 0.42 * height, 190);
      const ground = height / 2 + 0.52 * unit;
      return { x: 0.31 * width, ground, unit, half: { x: 0.79 * width, y: Math.min(ground, height / 2 + 0.6 * radius), radius } };
    }
    const radius = Math.min(0.27 * height, 0.36 * width, 150);
    const room = height - radius - 34;
    const unit = Math.min((room - 62) / 1.08, 0.45 * width);
    return { x: width / 2, ground: room - 32, unit, half: { x: width / 2, y: height - 6, radius } };
  }
  const toCanvas = (place, [x, y]) => [place.x + x * place.unit, place.ground - y * place.unit];

  /* ---------- fingers and mouse ---------- */

  function cornerAt(place, [x, y]) {
    const gaps = points.map((point) => length(minus(toCanvas(place, point), [x, y])));
    const nearest = gaps.indexOf(Math.min(...gaps));
    return gaps[nearest] < GRAB_REACH ? nearest : -1;
  }

  function moveStar(corner, x, y) {
    const place = layout();
    const reachX = (view.width - 2 * Math.abs(place.x - view.width / 2)) / 2 / place.unit;
    const old = points[corner];
    let next = [clamp((x - place.x) / place.unit, -reachX, reachX), clamp((place.ground - y) / place.unit, 0.05, 1.08)];
    if (steps.step === SHARE) {
      // along its own direction only: your corner stays as it is
      const half = (corner === LEFT ? -1 : 1) * YOUR_ANGLE / 2 * DEGREE;
      const along = clamp(next[0] * Math.sin(half) + next[1] * Math.cos(half), SHORTEST_ARM, LONGEST_ARM);
      next = [along * Math.sin(half), along * Math.cos(half)];
    }
    points[corner] = next;
    const angles = anglesOf(points);
    // a star does not go over the other, nor over you, nor through the line between them
    if (Math.min(...angles) < NARROWEST || directionOf(points[LEFT]) <= directionOf(points[RIGHT])) {
      points[corner] = old;
      return;
    }
    if (steps.step === FACE && widestCorner() !== widest) changed = true;
    if (steps.step === SHARE && Math.abs(angles[LEFT] - angles[RIGHT]) > 6) {
      lost.add(angles[LEFT] < angles[RIGHT] ? LEFT : RIGHT);
    }
    update();
  }

  element.addEventListener('pointerdown', (event) => {
    if (steps.step === CLOSE) return;
    const place = layout();
    const [x, y] = pointerPosition(element, event);
    const corner = cornerAt(place, [x, y]);
    if (corner < 0) return;
    element.setPointerCapture?.(event.pointerId);
    press = { corner, offset: minus(toCanvas(place, points[corner]), [x, y]), x, y, moved: false };
  });
  element.addEventListener('pointermove', (event) => {
    if (!press) return;
    const [x, y] = pointerPosition(element, event);
    if (Math.hypot(x - press.x, y - press.y) > TAP) press.moved = true;
    if (press.moved && press.corner !== ME) moveStar(press.corner, x + press.offset[0], y + press.offset[1]);
  });
  element.addEventListener('pointerup', () => {
    if (press && !press.moved && steps.step === TEAR) {
      torn[press.corner] = true;
      update();
    }
    press = null;
  });
  element.addEventListener('pointercancel', () => {
    press = null;
  });

  /* ---------- drawing ---------- */

  /* A piece of a disc: corner at (x, y), from the angle `from`, counterclockwise, `angle` wide. */
  function wedge(x, y, radius, from, angle, color, alpha) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, radius, -from, -(from + angle * DEGREE), true);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.34 * alpha;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.95 * alpha;
    ctx.stroke();
    ctx.restore();
  }

  function draw(dt) {
    time += dt;
    torn.forEach((isTorn, i) => {
      if (!isTorn || flown[i] === 1) return;
      flown[i] = Math.min(1, flown[i] + dt / FLY_SECONDS);
      if (flown[i] === 1) update();
    });
    clear(view);
    const place = layout();
    if (place.unit <= 0 || place.half.radius <= 0) return;     // no room yet, while the page takes shape
    const { half } = place;
    const { step } = steps;
    const at = points.map((point) => toCanvas(place, point));
    const angles = anglesOf(points);
    const whole = wholeAngles(angles);
    const top = angles.indexOf(Math.max(...angles));

    // the ground, and the half turn waiting for its corners
    stroke(ctx, { color: COLOR.ink, width: 1.3, alpha: 0.4 }, () => {
      ctx.moveTo(place.x - 0.9 * place.unit, place.ground);
      ctx.lineTo(place.x + 0.9 * place.unit, place.ground);
    });
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.45, dash: [4, 5] }, () => ctx.arc(half.x, half.y, half.radius, Math.PI, 0));
    pencilLine(ctx, half.x - half.radius - 10, half.y, half.x + half.radius + 10, half.y, COLOR.ink, 0.6);
    label(ctx, '180°', half.x, half.y - half.radius - 10, { size: 16, align: 'center', alpha: 0.85 });

    // the sides: each faces a corner. The longest one in the colour of the widest corner
    const verdictStep = step >= SHARE;
    const shortest = angles.indexOf(Math.min(...angles));
    const isTie = Math.max(...angles) - Math.min(...angles) < 0.5;
    for (let i = 0; i < 3; i++) {
      const [from, to] = [at[(i + 1) % 3], at[(i + 2) % 3]];
      const isYours = i !== ME;
      let color = null;
      if (step === FACE && i === top) color = HUE[i];
      if (verdictStep && (i === shortest || isTie)) color = isYours && !isTie ? YOU : THEM;
      if (step === CLOSE && !isTie && shortest !== ME && isYours) color = YOU;    // both are equally short
      if (color) penStroke(ctx, [from[0], to[0]], [from[1], to[1]], color, 6.5);
      else {
        stroke(ctx, { color: COLOR.ink, width: 1.5, alpha: 0.75 }, () => {
          ctx.moveTo(...from);
          ctx.lineTo(...to);
        });
      }
    }

    // the corners: in the triangle, and those torn off, on their way to the half turn or there
    const radius = Math.min(0.2 * place.unit, 46);
    const starts = [angles[ME] + angles[RIGHT], angles[RIGHT], 0].map((angle) => angle * DEGREE);
    points.forEach((point, i) => {
      const [a, b] = [(i + 1) % 3, (i + 2) % 3].map((other) => directionOf(minus(points[other], point)));
      const turned = Math.atan2(Math.sin(b - a), Math.cos(b - a));      // from a to b, the short way
      const from = turned > 0 ? a : b;
      const isDim = step === FACE && i !== top;
      const cut = radius * (angles[i] < 25 ? 1.35 : 1);
      wedge(...at[i], cut, from, angles[i], HUE[i], isDim ? 0.35 : 1);
      if (!torn[i]) return;
      const u = smoothStep(flown[i]);
      const turnLeft = Math.atan2(Math.sin(starts[i] - from), Math.cos(starts[i] - from));
      const lift = 40 * Math.sin(Math.PI * u);
      wedge(mix(at[i][0], half.x, u), mix(at[i][1], half.y, u) - lift, mix(cut, half.radius, u), from + turnLeft * u, angles[i], HUE[i], isDim ? 0.5 : 1);
      if (u < 1) return;
      const middle = starts[i] + angles[i] * DEGREE / 2;
      const away = half.radius * (angles[i] < 22 ? 0.84 : 0.64);
      label(ctx, `${whole[i]}°`, half.x + away * Math.cos(middle), half.y - away * Math.sin(middle), {
        size: angles[i] < 22 ? 14 : 20, align: 'center', base: 'middle', alpha: 1,
      });
    });

    lyingPerson(ctx, at[ME][0], place.ground, 44, YOU);
    label(ctx, t('you'), at[ME][0], place.ground + big(20), { size: 16, color: YOU, align: 'center' });
    for (const i of [LEFT, RIGHT]) {
      dot(ctx, ...at[i], 12, HUE[i], 0.18);
      dot(ctx, ...at[i], 6, COLOR.ink);
    }

    // what to touch, or to drag
    if (press) return;
    if (step === TEAR) {
      const next = torn.findIndex((one) => !one);
      if (next >= 0 && flown.every((u) => u === 0 || u === 1)) touchMark(ctx, ...at[next], t('touchMe'), time, 20);
    } else if (step === FACE && !changed) touchMark(ctx, ...at[RIGHT], t('dragMe'), time, 17);
    else if (step === SHARE && lost.size < 2) touchMark(ctx, ...at[RIGHT], t('dragMe'), time, 17);
  }

  view.redraw = () => draw(0);
  slider.value = YOUR_ANGLE;
  steps.goTo(TEAR);
  return { view, draw, translate: update, done: () => won };
}
