/* Stage 6 · how many stars can have you as their nearest neighbour? No two of them can look less
   than 60 degrees apart: one of the two would have the other nearer than you. So the question is how
   many directions fit around you, 60 degrees from one another.
     step 0   on paper: six, and a seventh does not fit
     step 1   in the whole sky: the reader guesses, and adds them one by one. Twelve fit (the kissing
              number of three dimensions; proved by Schütte and van der Waerden in 1953)
     step 2   the true sky: each star near you, joined to its nearest neighbour. Of the 4965, none
              has you
   Each star carries a cap that reaches 30 degrees around it: two caps overlap when the stars are less
   than 60 degrees apart. Lilac: you are its nearest; gold: it has another one nearer. */
import { CALM, clamp, mix, smoothStep, TAU } from '../math.js';
import { byId, createSteps, pointerPosition, setVisible, showKeyIdea } from '../dom.js';
import {
  COLOR, THEM, YOU, atMost, big, openCanvas, clear, dot as drawDot, label, labelWidth, lyingPerson, stroke,
} from '../draw.js';
import { t } from '../i18n.js';
import { loadStars, TINTS } from '../stars.js';
import { createCrowd } from '../crowd.js';
import { createLabelPlacer } from '../constellations.js';
import { add, cameraAt, combine, cross, dot, normalize, scale, turnAbout, turnLooking } from '../space.js';

const [PAPER, SKY, TRUE] = [0, 1, 2];      // the steps
const FIT = [6, 12];                       // how many fit on paper and in the sky
const GUESSES = [8, 12, 13, 20];
const SETTLE_SECONDS = 1.7;                // they have made room, or they have not
const TOUCHING = 59.6;                     // degrees: nearer than this, the caps overlap
const CAP = 30 * Math.PI / 180;
const CAP_POINTS = 48;
const SPIN = CALM ? 0 : 0.12;              // radians per second, until the reader turns the globe
const ORBIT = 0.008;                       // radians per px dragged
const TAP = 8;                             // px
const NEARBY = 30;                         // light years: the stars of step 2
const JOIN_SECONDS = CALM ? 0.01 : 3;
const NAMED = ['Sirius', 'Procyon', 'Vega', 'Altair', 'Fomalhaut', 'Rigil Kentaurus'];   // the first ones have the preference
const PERSON = 34;

export default function setup() {
  const view = openCanvas('c6');
  const { ctx, element } = view;
  const key = byId('s6key');
  const addButton = byId('s6add');
  const againButton = byId('s6again');
  const joinButton = byId('s6join');
  const guessButtons = GUESSES.map((number) => byId(`s6g${number}`));

  const crowds = [createCrowd(true), createCrowd(false)];
  const since = [0, 0];            // seconds since the last star came in, on paper and in the sky
  const settled = [true, true];
  const finished = [false, false]; // has the one that does not fit been tried?
  let guess = 0;
  let stars = null;
  let failed = false;
  let near = [];                   // step 2: { place, partner, star }, places in light years
  let joining = false;
  let joined = 0;                  // from 0 to 1
  let turn = turnLooking([0.75, 0.5, -0.35], [0, 0, 1]);
  let spun = false;                // has the reader turned the globe?
  let press = null;
  const placer = createLabelPlacer();

  const steps = createSteps('s6', TRUE, () => {
    press = null;
    update();
  }, (step) => {
    // the step as the reader first found it (see createSteps)
    crowds[step].clear();
    [since[step], settled[step], finished[step]] = [0, true, false];
    if (step === SKY) guess = 0;
  });

  /* ---------- what the reader is told ---------- */

  const isOver = (step) => crowds[step].places.length > FIT[step];

  function isDone(step) {
    return step === TRUE ? joined === 1 : finished[step];
  }

  function caption() {
    const { step } = steps;
    if (step === TRUE) {
      if (!stars) return t(failed ? 'failed' : 'loading');
      if (joined === 1) return t('s6c2done');
      return joining ? t('s6cJoining') : t('s6c2');
    }
    const count = crowds[step].places.length;
    if (step === SKY && !guess) return t('s6cGuess');
    if (count === 0) return t(`s6c${step}`);
    if (isOver(step)) return settled[step] ? t(`s6c${step}over`)(guess) : t('s6cPushing');
    if (count === FIT[step]) return t(`s6c${step}full`);
    return t('s6cCount')(count);
  }

  steps.undoes({
    get: () => ({
      crowds: crowds.map((crowd) => crowd.keep()), since, settled, finished, guess, joining, joined, turn, spun,
      names: placer.keep(),
    }),
    set(kept) {
      crowds.forEach((crowd, i) => crowd.putBack(kept.crowds[i]));
      ({ guess, joining, joined, turn, spun } = kept);
      for (const step of [PAPER, SKY]) {
        [since[step], settled[step], finished[step]] = [kept.since[step], kept.settled[step], kept.finished[step]];
      }
      placer.putBack(kept.names);
      press = null;
      update();
    },
  });

  function update() {
    const { step } = steps;
    const done = isDone(step);
    const guessing = step === SKY && !guess;
    const canAdd = step !== TRUE && !guessing && !isOver(step);
    const canJoin = step === TRUE && Boolean(stars) && !joining;
    guessButtons.forEach((button) => setVisible(button, guessing));
    setVisible(addButton, canAdd);
    setVisible(againButton, step !== TRUE && isOver(step) && settled[step]);
    setVisible(joinButton, canJoin);
    if (guessing) steps.lead(...guessButtons);
    else if (canAdd) steps.lead(addButton);
    else if (done && step < TRUE) steps.lead(steps.nextButton);
    else if (canJoin) steps.lead(joinButton);
    else steps.lead();
    // with a star to put the row has more buttons: until next leads, back is only its arrow too (class short in ../../citores.css)
    steps.backButton.classList.toggle('short', canAdd || (step !== TRUE && !done));
    // back, the four guesses and next: on a small phone the row is tighter (class crowded in ../../citores.css)
    steps.backButton.parentNode.classList.toggle('crowded', guessing);
    showKeyIdea(key, done ? `s6k${step}` : '');
    steps.see(`s6see${step}`);
    steps.say(caption(), guessing || canAdd || canJoin);
  }

  /* ---------- the controls ---------- */

  function addStar(place) {
    const { step } = steps;
    if (step === TRUE || (step === SKY && !guess) || isOver(step)) return;
    steps.did();
    crowds[step].add(place);
    since[step] = 0;
    settled[step] = false;
    if (CALM) crowds[step].step(SETTLE_SECONDS + 0.6);
    update();
  }

  guessButtons.forEach((button, i) => {
    button.textContent = GUESSES[i];
    button.addEventListener('click', () => {
      steps.did();
      guess = GUESSES[i];
      update();
    });
  });
  // the button puts it on the side of the globe that is seen, not always on the same place
  addButton.addEventListener('click', () => {
    if (steps.step === PAPER) {
      const angle = TAU * Math.random();
      addStar([Math.cos(angle), Math.sin(angle), 0]);
      return;
    }
    const { right, up, forward } = axes();
    const [x, y] = [0.9 * (Math.random() - 0.5), 0.9 * (Math.random() - 0.5)];
    addStar(add(scale(forward, -1), add(scale(right, x), scale(up, y))));
  });
  againButton.addEventListener('click', () => {
    steps.did();
    crowds[steps.step].clear();
    update();
  });
  joinButton.addEventListener('click', () => {
    steps.did();
    joining = true;
    update();
  });

  /* ---------- the globe on the canvas ---------- */

  const axes = () => cameraAt([0, 0, 0], turn, 1, 0, 0);

  function layout() {
    const below = steps.step === TRUE ? big(20) : 0;
    const radius = Math.max(40, Math.min(view.width / 2 - 16, (view.height - below) / 2 - 8, atMost(330)));
    return { x: view.width / 2, y: (view.height - below) / 2, radius };
  }

  element.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) return;
    const [x, y] = pointerPosition(element, event);
    element.setPointerCapture?.(event.pointerId);
    press = { x, y, lastX: x, lastY: y, moved: false };
  });
  element.addEventListener('pointermove', (event) => {
    if (!press || !event.isPrimary) return;
    const [x, y] = pointerPosition(element, event);
    if (!press.moved && Math.hypot(x - press.x, y - press.y) < TAP) return;
    press.moved = true;
    if (steps.step !== PAPER) {
      steps.did();
      spun = true;
      turn = combine(turn, combine(turnAbout([0, 1, 0], -ORBIT * (x - press.lastX)), turnAbout([1, 0, 0], -ORBIT * (y - press.lastY))));
    }
    [press.lastX, press.lastY] = [x, y];
  });
  element.addEventListener('pointerup', () => {
    if (press && !press.moved) {
      const place = layout();
      const [x, y] = [(press.x - place.x) / place.radius, (place.y - press.y) / place.radius];
      const gap = Math.hypot(x, y);
      if (gap > 0.05 && steps.step === PAPER) addStar([x, y, 0]);
      else if (gap < 1 && steps.step === SKY) {
        const { right, up, forward } = axes();
        addStar(add(scale(forward, -Math.sqrt(1 - gap * gap)), add(scale(right, x), scale(up, y))));
      }
    }
    press = null;
  });
  element.addEventListener('pointercancel', () => {
    press = null;
  });

  /* ---------- drawing ---------- */

  const colorOf = (crowd, i) => (crowd.nearest(i) < TOUCHING ? THEM : YOU);

  function drawYou({ x, y }) {
    lyingPerson(ctx, x + 0.37 * PERSON, y + 0.12 * PERSON, PERSON, YOU);
    label(ctx, t('you'), x + 0.37 * PERSON, y + 8 + big(14), { size: 15, color: YOU, align: 'center', halo: true });
  }

  /* How many there are, in the corner that the circle leaves free. */
  function drawCount({ x, y, radius }, count, color) {
    if (count > 0) label(ctx, `${count}`, Math.max(2, x - radius - big(24)), y - radius + big(34), { size: 42, color, alpha: 1 });
  }

  function drawPaper() {
    const place = layout();
    const { x, y, radius } = place;
    const crowd = crowds[PAPER];
    crowd.places.forEach((one, i) => {
      const color = colorOf(crowd, i);
      const middle = Math.atan2(-one[1], one[0]);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, radius, middle - CAP, middle + CAP);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.22;
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.9;
      ctx.stroke();
      ctx.restore();
    });
    stroke(ctx, { color: COLOR.ink, width: 1.3, alpha: 0.5 }, () => ctx.arc(x, y, radius, 0, TAU));
    crowd.places.forEach((one) => {
      const [sx, sy] = [x + 0.86 * radius * one[0], y - 0.86 * radius * one[1]];
      drawDot(ctx, sx, sy, 11, COLOR.ink, 0.18);
      drawDot(ctx, sx, sy, 5, COLOR.ink);
    });
    drawYou(place);
    drawCount(place, crowd.places.length, isOver(PAPER) ? THEM : YOU);
  }

  /* The part of a cap on the near side of the globe (side 1) or on the far one (side -1). The points
     of its edge that are on the other side go to the limb, which closes the part. */
  function capPath(center, side, { x, y, radius }, { right, up, forward }) {
    const aside = normalize(cross(center, Math.abs(center[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const other = cross(center, aside);
    let isThere = false;
    ctx.beginPath();
    for (let i = 0; i < CAP_POINTS; i++) {
      const angle = TAU * i / CAP_POINTS;
      const point = add(scale(center, Math.cos(CAP)), scale(
        add(scale(aside, Math.cos(angle)), scale(other, Math.sin(angle))), Math.sin(CAP)));
      let [px, py] = [dot(point, right), dot(point, up)];
      if (-side * dot(point, forward) < 0) {
        const size = Math.hypot(px, py);
        [px, py] = [px / size, py / size];
      } else isThere = true;
      ctx.lineTo(x + radius * px, y - radius * py);
    }
    ctx.closePath();
    return isThere;
  }

  function drawGlobe() {
    const place = layout();
    const { x, y, radius } = place;
    const crowd = crowds[SKY];
    const seen = axes();
    const shade = ctx.createRadialGradient(x - 0.35 * radius, y - 0.4 * radius, 0.1 * radius, x, y, radius);
    shade.addColorStop(0, 'rgba(244, 239, 230, 0.10)');
    shade.addColorStop(1, 'rgba(0, 20, 44, 0.55)');
    ctx.save();
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.restore();
    const colors = crowd.places.map((_, i) => colorOf(crowd, i));
    for (const side of [-1, 1]) {
      crowd.places.forEach((one, i) => {
        if (capPath(one, side, place, seen)) {
          ctx.save();
          ctx.fillStyle = colors[i];
          ctx.globalAlpha = side > 0 ? 0.3 : 0.08;
          ctx.fill();
          ctx.strokeStyle = colors[i];
          ctx.lineWidth = side > 0 ? 1.8 : 1;
          ctx.globalAlpha = side > 0 ? 0.95 : 0.3;
          ctx.stroke();
          ctx.restore();
        }
        if (-side * dot(one, seen.forward) < 0) return;
        const [sx, sy] = [x + radius * dot(one, seen.right), y - radius * dot(one, seen.up)];
        stroke(ctx, { color: colors[i], width: 1, alpha: side > 0 ? 0.45 : 0.2 }, () => {
          ctx.moveTo(x, y);
          ctx.lineTo(sx, sy);
        });
        drawDot(ctx, sx, sy, 10, COLOR.ink, side > 0 ? 0.2 : 0.06);
        drawDot(ctx, sx, sy, side > 0 ? 4.8 : 3, COLOR.ink, side > 0 ? 1 : 0.4);
      });
      if (side < 0) drawYou(place);
    }
    stroke(ctx, { color: COLOR.ink, width: 1.3, alpha: 0.5 }, () => ctx.arc(x, y, radius, 0, TAU));
    drawCount(place, crowd.places.length, isOver(SKY) ? THEM : YOU);
  }

  function drawTrue(dt) {
    const place = layout();
    const { x, y, radius } = place;
    if (joining && joined < 1) {
      joined = Math.min(1, joined + dt / JOIN_SECONDS);
      if (joined === 1) update();
    }
    const seen = axes();
    const spot = (one) => [x + radius / NEARBY * dot(one, seen.right), y - radius / NEARBY * dot(one, seen.up)];
    const ahead = (one) => clamp(0.5 - dot(one, seen.forward) / NEARBY / 2, 0, 1);    // 1, on the near side
    stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.25, dash: [3, 6] }, () => ctx.arc(x, y, radius, 0, TAU));
    label(ctx, t('s6around')(NEARBY), x, y + radius + big(16), { size: 14, italic: true, align: 'center', alpha: 0.8 });
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius + 6, 0, TAU);
    ctx.clip();
    near.forEach(({ place: from, partner }, i) => {
      const u = smoothStep(joined * 2.2 - 1.2 * i / near.length);
      if (u <= 0) return;
      const [[x0, y0], [x1, y1]] = [spot(from), spot(partner)];
      stroke(ctx, { color: THEM, width: 2, alpha: mix(0.35, 0.95, ahead(from)), cap: 'round' }, () => {
        ctx.moveTo(x0, y0);
        ctx.lineTo(mix(x0, x1, u), mix(y0, y1, u));
      });
    });
    ctx.restore();
    drawYou(place);
    for (const { place: one, star } of near) {
      const [sx, sy] = spot(one);
      const front = ahead(one);
      drawDot(ctx, sx, sy, 8, COLOR.ink, 0.16 * front);
      drawDot(ctx, sx, sy, mix(2, 4.2, front), TINTS[stars.tint[star]], mix(0.5, 1, front));
    }
    // the names, where they do not fall on you or on one another
    placer.start(dt, [0, 0, view.width, view.height], [[x - 8, y - big(8), x + PERSON, y + big(24)]]);
    for (const name of NAMED) {
      const { place: one } = near.find(({ star }) => stars.catalogueName(star) === name);
      const [sx, sy] = spot(one);
      const text = stars.name(stars.find(name));
      const light = placer.place(name, [sx + 8, sy - big(18), sx + 8 + labelWidth(ctx, text, 14), sy - 4]);
      if (light > 0) label(ctx, text, sx + 8, sy - 7, { size: 14, italic: true, alpha: light * mix(0.5, 1, ahead(one)), halo: true });
    }
  }

  function draw(dt) {
    clear(view);
    const { step } = steps;
    if (!spun && step !== PAPER) turn = combine(turnAbout([0, 0, 1], SPIN * dt), turn);
    if (step === TRUE) {
      if (stars) drawTrue(dt);
      return;
    }
    if (!CALM) crowds[step].step(dt);
    if (!settled[step]) {
      since[step] += dt;
      if (since[step] > SETTLE_SECONDS) {
        settled[step] = true;
        if (isOver(step)) finished[step] = true;
        update();
      }
    }
    if (step === PAPER) drawPaper();
    else drawGlobe();
  }
  view.redraw = () => draw(0);

  steps.goTo(PAPER);
  loadStars().then((loaded) => {
    stars = loaded;
    const placeOf = (i) => [stars.x[i], stars.y[i], stars.z[i]];
    for (let i = 0; i < stars.count; i++) {
      if (stars.distance[i] < NEARBY) near.push({ star: i, place: placeOf(i), partner: placeOf(stars.neighbour(i)) });
    }
    near.sort((a, b) => stars.distance[a.star] - stars.distance[b.star]);
    update();
  }, () => {
    // without the stars, the two first steps stay
    failed = true;
    update();
  });

  return { view, draw, translate: update, done: () => joined === 1, guided: () => steps.guided };
}
