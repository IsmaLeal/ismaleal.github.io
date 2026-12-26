/* Stage 3 · why 60 degrees: the proof, in four steps, on the triangle you - star - star.
     step 0   the reader touches the three corners: each one flies to the half turn, and together
              they fill it, 180 degrees
     step 1   the reader moves the stars freely. The shortest side is drawn thick, and it always faces
              the narrowest corner; for the short side to be the one between the stars, the narrowest
              corner has to be yours
     step 2   your corner is of 70 degrees. One star is pinned and the other slides along a track that
              starts at you, so your corner stays as it is and the two stars share the 110 degrees
              that are left: what one gets the other loses, and both cannot be wider than yours
     step 3   the reader closes your corner with the slider until both of the others are wider:
              below 180 / 3 = 60 degrees

   What each step asks is one sentence that stays as it is while the reader plays: the figure answers,
   not the text. The sentence changes only with the finger up: when the step has been done and, in
   step 1, when what it says is no longer what is seen. Its room is kept from the start, so that the
   figure never moves under a finger.

   The figure has two parts: the triangle, and the half turn with a piece for each corner (first
   yours, then that of the star on the left, then that of the star on the right). The half turn is
   over the triangle on an upright screen and on a computer, and at its left on a wide and low one: where the hand that moves a
   star does not cover it.

   Points of the triangle are [x, y] with you at [0, 0], y up; the corners are, in this order,
   the star on the left, you, the star on the right. Angles are in degrees. */
import { CALM, TAU, clamp, mix, smoothStep } from '../math.js';
import { byId, createSteps, pointerPosition, setVisible, showKeyIdea } from '../dom.js';
import {
  COLOR, THEM, YOU, atMost, big, openCanvas, clear, dot, isSideBySide, label, lyingPerson, onComputer,
  pencilLine, pulseAt, stroke,
} from '../draw.js';
import { currentLanguage, t } from '../i18n.js';

const [TEAR, FACE, SHARE, CLOSE] = [0, 1, 2, 3];     // the steps
const [LEFT, ME, RIGHT] = [0, 1, 2];                 // the corners
const HUE = [COLOR.a1, YOU, COLOR.a2];
const START = [[-0.62, 0.86], [0, 0], [0.5, 0.62]];
const YOUR_ANGLE = 70;              // of step 2, and where step 3 begins
const PINNED_ARM = 0.75;            // step 2: from you to the star that stays
const TRACK = [0.36, 1.25];         // step 2: from you to the star that slides, nearest and farthest
const ARM = 0.8;                    // step 3: from you to each star
const HIGHEST = 1.08;               // no star goes higher than this
const NARROWEST = 9;                // degrees: no corner closes more than this, or it could not be touched
const SAME = 0.5;                   // degrees: two corners this close are as wide as each other
const FLY_SECONDS = CALM ? 0.01 : 1.9;       // a corner, from the triangle to the half turn
const MORPH_SECONDS = CALM ? 0.01 : 1.4;     // the triangle, from the shape of a step to that of another
const GLOW_SECONDS = CALM ? 0.01 : 0.35;     // the thick side, from one side to another
const HINT_SECONDS = 15;            // step 1: of trying before the figure shows where to go
const GIVE_UP_SECONDS = 30;         // step 2: of trying before letting the star go counts as done
const GRAB_REACH = 52;              // px
const TRACK_REACH = 40;             // px from the track that still touch it
const TRACK_WIDTH = 24;             // px
const DEGREE = Math.PI / 180;
/* The screens where the text is over the figure, or beside it with little room: there the key idea
   is not shown apart, the caption says it (see "stage 3" in ../../citores.css, which has the same list). */
const STACKED = '(orientation: portrait), (max-width: 860px), (max-height: 520px)';

const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
const length = ([x, y]) => Math.hypot(x, y);
const directionOf = ([x, y]) => Math.atan2(y, x);
const copyOf = (points) => points.map((point) => [...point]);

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

/* Which corners are the narrowest: one, or those that tie. */
function narrowestOf(angles) {
  const least = Math.min(...angles);
  return angles.map((angle) => angle - least < SAME);
}

/* A star at this distance from you, on the left (side -1) or on the right (1), when your corner is of
   `angle` degrees and the two stars are as far from straight up as each other. */
function starAt(side, distance, angle) {
  const half = angle / 2 * DEGREE;
  return [side * distance * Math.sin(half), distance * Math.cos(half)];
}

/* A colour of the palette, '#RRGGBB', with this opacity. */
function faded(hex, alpha) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function setup() {
  const view = openCanvas('c3');
  const { ctx, element } = view;
  const key = byId('s3key');
  const caption = byId('s3cap');
  const slider = byId('s3angle');
  const sliderLine = byId('s3anglel');
  const stacked = window.matchMedia(STACKED);

  let points = copyOf(START);         // the triangle as it is drawn
  let morph = null;                   // { from, u }: on its way to the shape of the step, u from 0 to 1
  let torn = [false, false, false];   // step 0
  let flown = [0, 0, 0];              // how far each corner has flown to the half turn, from 0 to 1
  const free = copyOf(START);         // step 1: where the reader has left the stars
  let along = PINNED_ARM;             // step 2: from you to the star on the track
  let glow = [0, 0, 0];               // how much each corner shows as the narrowest, from 0 to 1
  let press = null;                   // the finger on the figure: { corner, offset } or { along, x, y }
  let attention = 0;                  // the reader has touched where nothing moves: what does move, flashes
  let time = 0;
  // what the reader has done
  let faceMoved = false;              // step 1: a star has been moved
  let faceDone = false;               //         the finger is up, with the short side between the stars
  let faceTrying = 0;                 //         seconds since the first move
  let shareMoved = false;             // step 2: the star has been slid
  const beaten = new Set();           //         the stars that have been as wide as you, or wider
  let shareDone = false;              //         both have, and the finger is up
  let shareTrying = 0;
  let yours = YOUR_ANGLE;             // step 3: your corner, where the slider is; the slider itself moves before the page is told
  let won = false;                    //         it has been closed below 60, and let go

  /* The triangle of a step. */
  function shapeOf(step) {
    if (step === TEAR) return START;
    if (step === FACE) return free;
    if (step === SHARE) return [starAt(-1, PINNED_ARM, YOUR_ANGLE), [0, 0], starAt(1, along, YOUR_ANGLE)];
    return [starAt(-1, ARM, yours), [0, 0], starAt(1, ARM, yours)];
  }

  /* Between two triangles: each star turns around you and comes nearer or goes away, so that the
     one on the left stays on the left all the way. */
  function between(from, to, u) {
    return from.map((point, i) => {
      if (i === ME) return [0, 0];
      const [distance, direction] = [mix(length(point), length(to[i]), u), mix(directionOf(point), directionOf(to[i]), u)];
      return [distance * Math.cos(direction), distance * Math.sin(direction)];
    });
  }

  const steps = createSteps('s3', CLOSE, (step, previousStep) => {
    press = null;
    const apart = shapeOf(step).map((point, i) => length(minus(point, points[i])));
    if (step !== previousStep && Math.max(...apart) > 1e-6) morph = { from: copyOf(points), u: 0 };
    if (step > TEAR) {
      torn = [true, true, true];
      flown = [1, 1, 1];
    }
    if (step === CLOSE && !won) {
      yours = YOUR_ANGLE;
      slider.value = yours;
    }
    update();
  }, (step) => {
    // the step as the reader first found it (see createSteps)
    if (step === TEAR) {
      torn = [false, false, false];
      flown = [0, 0, 0];
    } else if (step === FACE) {
      START.forEach((point, i) => {
        free[i] = [...point];
      });
      [faceMoved, faceDone, faceTrying] = [false, false, 0];
    } else if (step === SHARE) {
      along = PINNED_ARM;
      beaten.clear();
      [shareMoved, shareDone, shareTrying] = [false, false, 0];
    }
  });

  /* ---------- what the reader is told ---------- */

  function isDone(step) {
    if (step === TEAR) return flown.every((u) => u === 1);
    if (step === FACE) return faceDone;
    if (step === SHARE) return shareDone;
    return won;
  }

  /* What a step asks, and what it says once done: the key idea itself where it is not shown apart. */
  const asked = (step) => t(`s3c${step}`);
  function answered(step) {
    if (stacked.matches) return t(`s3k${step}`);
    return t(step === FACE && !narrowestOf(anglesOf(free))[ME] ? 's3c1lilac' : `s3c${step}done`);
  }

  /* The caption keeps, from the start of a step, the room of the longer of its two sentences. */
  let reserved = '';
  function reserve() {
    const { step } = steps;
    const width = caption.offsetWidth;
    const now = [step, currentLanguage(), width, stacked.matches].join(' ');
    if (now === reserved || width === 0) return;
    reserved = now;
    const probe = caption.cloneNode(false);
    probe.removeAttribute('id');
    probe.removeAttribute('aria-live');
    probe.style.cssText = `position: absolute; visibility: hidden; min-height: 0; width: ${width}px;`;
    probe.dataset.turn = t('yourTurn');
    caption.parentNode.appendChild(probe);
    let tallest = 0;
    for (const [text, isAsking] of [[asked(step), true], [answered(step), false]]) {
      probe.textContent = text;
      probe.classList.toggle('ask', isAsking);
      tallest = Math.max(tallest, probe.getBoundingClientRect().height);
    }
    probe.remove();
    caption.style.minHeight = `${Math.ceil(tallest)}px`;
  }

  function update() {
    const { step } = steps;
    const done = isDone(step);
    setVisible(sliderLine, step === CLOSE);
    byId('s3value').textContent = t('degrees')(yours);
    if (done && step < CLOSE) steps.lead(steps.nextButton);
    else if (step === CLOSE && !done) steps.lead(sliderLine);
    else steps.lead();
    showKeyIdea(key, done ? `s3k${step}` : '');
    reserve();
    steps.say(done ? answered(step) : asked(step), !done);
  }

  slider.addEventListener('input', () => {
    steps.did();
    yours = Number(slider.value);
    update();
  });
  slider.addEventListener('change', () => {       // the slider has been let go
    if (yours < 60) won = true;
    update();
  });
  stacked.addEventListener?.('change', update);
  window.addEventListener('resize', reserve);
  // the letters of the page arrive after the first measure, and are not as wide as those before
  document.fonts?.ready.then(() => {
    reserved = '';
    reserve();
  });

  steps.undoes({
    get: () => ({
      torn, flown, free, along, morph, glow, faceMoved, faceDone, faceTrying, shareMoved, beaten, shareDone, shareTrying,
      yours, won,
    }),
    set(kept) {
      ({
        torn, flown, along, morph, glow, faceMoved, faceDone, faceTrying, shareMoved, shareDone, shareTrying, yours, won,
      } = kept);
      kept.free.forEach((point, i) => {
        free[i] = point;
      });
      beaten.clear();
      for (const star of kept.beaten) beaten.add(star);
      slider.value = yours;
      press = null;
      attention = 0;
      update();
    },
  });

  /* ---------- where things are on the canvas ---------- */

  /* The triangle and the half turn (pie: its centre, on its straight side, and its radius).
     reach: how far to each side a star may go, in the units of the triangle. */
  function layout() {
    const { width, height } = view;
    const foot = big(20) + 12;          // "you", under the ground
    if (isSideBySide(width, height, 1.15)) {
      const radius = Math.min(0.2 * width, 0.42 * height, atMost(200));
      const unit = Math.min(0.3 * width, (height - foot - 26) / 1.12);
      const ground = (height - foot + 1.1 * unit) / 2;
      const [x, pieX] = [0.655 * width, 0.22 * width];
      return {
        x, ground, unit, pie: { x: pieX, y: ground, radius },
        reach: [(x - pieX - radius - 14) / unit, (width - x - 14) / unit],
      };
    }
    const top = big(26) + 4;            // the marks over the half turn
    const note = big(15) + 14;          // the line under it
    const radius = Math.min(0.25 * height, 0.37 * width, atMost(170));
    const room = height - foot - top - radius - note - 14;
    const unit = Math.min(room / 1.1, 0.44 * width);
    const spare = room - 1.1 * unit;
    return {
      x: width / 2, ground: height - foot - spare / 3, unit,
      pie: { x: width / 2, y: top + radius + spare / 3, radius },
      reach: [(width / 2 - 14) / unit, (width / 2 - 14) / unit],
    };
  }
  const toCanvas = (place, [x, y]) => [place.x + x * place.unit, place.ground - y * place.unit];
  /* Along the track, on the canvas: one step away from you. */
  const trackWay = [Math.sin(YOUR_ANGLE / 2 * DEGREE), -Math.cos(YOUR_ANGLE / 2 * DEGREE)];

  /* ---------- fingers and mouse ---------- */

  function cornerAt(place, [x, y], corners) {
    const gaps = corners.map((corner) => length(minus(toCanvas(place, points[corner]), [x, y])));
    const nearest = gaps.indexOf(Math.min(...gaps));
    return gaps[nearest] < GRAB_REACH ? corners[nearest] : -1;
  }

  /* Step 1: a star goes anywhere over the ground. */
  function moveStar(corner, x, y) {
    const place = layout();
    const old = free[corner];
    free[corner] = [
      clamp((x - place.x) / place.unit, -place.reach[0], place.reach[1]),
      clamp((place.ground - y) / place.unit, 0.06, HIGHEST),
    ];
    const angles = anglesOf(free);
    // a star does not go over the other, nor over you, nor through the line between them
    if (Math.min(...angles) < NARROWEST || directionOf(free[LEFT]) <= directionOf(free[RIGHT])) {
      free[corner] = old;
      return;
    }
    faceMoved = true;
    steps.did();
  }

  /* Step 1: is the short side the one between the stars? */
  function isGold() {
    const angles = anglesOf(free);
    return angles[ME] < Math.min(angles[LEFT], angles[RIGHT]) - SAME;
  }

  /* Step 2: the star goes along its track only, so your corner stays as it is. */
  function slideStar(distance) {
    along = clamp(distance, ...TRACK);
    shareMoved = true;
    steps.did();
    const whole = wholeAngles(anglesOf(shapeOf(SHARE)));
    for (const star of [LEFT, RIGHT]) {
      if (whole[star] >= whole[ME]) beaten.add(star);
    }
  }

  element.addEventListener('pointerdown', (event) => {
    const { step } = steps;
    if (morph || step === CLOSE) return;
    const place = layout();
    const [x, y] = pointerPosition(element, event);
    if (step === SHARE) {
      const star = toCanvas(place, points[RIGHT]);
      // where on the track the finger is, and how far from it
      const fromYou = minus([x, y], toCanvas(place, [0, 0]));
      const reached = clamp((fromYou[0] * trackWay[0] + fromYou[1] * trackWay[1]) / place.unit, ...TRACK);
      const gap = length(minus([x, y], toCanvas(place, starAt(1, reached, YOUR_ANGLE))));
      if (length(minus(star, [x, y])) < GRAB_REACH) press = { along, x, y };
      else if (gap < TRACK_REACH) {
        slideStar(reached);          // the star comes to the finger
        press = { along, x, y };
      }
    } else {
      const corner = cornerAt(place, [x, y], step === TEAR ? [LEFT, ME, RIGHT] : [LEFT, RIGHT]);
      if (corner >= 0) press = { corner, offset: minus(toCanvas(place, points[corner]), [x, y]) };
    }
    if (press) element.setPointerCapture?.(event.pointerId);
    else attention = 1;
  });
  element.addEventListener('pointermove', (event) => {
    if (!press) return;
    const [x, y] = pointerPosition(element, event);
    if (steps.step === FACE) moveStar(press.corner, x + press.offset[0], y + press.offset[1]);
    else if (steps.step === SHARE) {
      const moved = (x - press.x) * trackWay[0] + (y - press.y) * trackWay[1];
      slideStar(press.along + moved / layout().unit);
    }
  });
  element.addEventListener('pointerup', () => {
    if (!press) return;
    const { step } = steps;
    if (step === TEAR && !torn[press.corner]) {
      torn[press.corner] = true;
      steps.did();
    }
    if (step === FACE && isGold()) faceDone = true;
    if (step === SHARE && !shareDone && (beaten.size === 2 || shareTrying > GIVE_UP_SECONDS)) {
      shareDone = true;
      steps.did();
    }
    press = null;
    update();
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

  /* The triangle, lit from the corner i towards the side it faces. */
  function beam(at, i, alpha) {
    const [a, b] = [at[(i + 1) % 3], at[(i + 2) % 3]];
    const light = ctx.createLinearGradient(...at[i], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    light.addColorStop(0, faded(HUE[i], 0.5 * alpha));
    light.addColorStop(1, faded(HUE[i], 0.05 * alpha));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...at[0]);
    ctx.lineTo(...at[1]);
    ctx.lineTo(...at[2]);
    ctx.closePath();
    ctx.fillStyle = light;
    ctx.fill();
    ctx.restore();
  }

  /* A small arrow head at (x, y) that points along `way`, a direction on the canvas. */
  function arrowHead(x, y, way, size, color, alpha) {
    const [ux, uy] = way;
    stroke(ctx, { color, alpha, width: 2.4, cap: 'round', join: 'round' }, () => {
      ctx.moveTo(x - size * (ux - uy), y - size * (uy + ux));
      ctx.lineTo(x, y);
      ctx.lineTo(x - size * (ux + uy), y - size * (uy - ux));
    });
  }

  /* "This moves": a ring that beats around (x, y) and, until the reader has moved it, the word:
     over the ring, or at its left and a little higher (isAside), clear of the track. */
  function ring(x, y, word, isAside = false) {
    const beat = pulseAt(time);
    stroke(ctx, { color: COLOR.a1, width: 2, alpha: Math.min(1, 0.95 - 0.5 * beat + attention) }, () => {
      ctx.arc(x, y, 17 + 5 * beat + 16 * attention * (1 - attention), 0, TAU);
    });
    if (!word) return;
    label(ctx, word, isAside ? x - 30 : x, isAside ? y - 22 : y - 17 - big(22), {
      size: 16, color: COLOR.a1, align: isAside ? 'right' : 'center', base: 'middle', alpha: 1, halo: true,
    });
  }

  /* Is this corner wider than yours (1), as wide (0) or narrower (-1)? A tick, an equals sign or a
     cross in a small disc at (x, y). */
  function verdict(x, y, kind) {
    const r = big(9.5);
    if (kind > 0) dot(ctx, x, y, r, COLOR.ink);
    else stroke(ctx, { color: COLOR.ink, width: 1.5, alpha: 0.75 }, () => ctx.arc(x, y, r, 0, TAU));
    stroke(ctx, { color: kind > 0 ? COLOR.bg : COLOR.ink, width: 2.4, alpha: kind > 0 ? 1 : 0.8, cap: 'round', join: 'round' }, () => {
      if (kind > 0) {
        ctx.moveTo(x - 0.48 * r, y + 0.04 * r);
        ctx.lineTo(x - 0.12 * r, y + 0.42 * r);
        ctx.lineTo(x + 0.5 * r, y - 0.38 * r);
      } else if (kind < 0) {
        ctx.moveTo(x - 0.38 * r, y - 0.38 * r);
        ctx.lineTo(x + 0.38 * r, y + 0.38 * r);
        ctx.moveTo(x + 0.38 * r, y - 0.38 * r);
        ctx.lineTo(x - 0.38 * r, y + 0.38 * r);
      } else {
        ctx.moveTo(x - 0.42 * r, y - 0.2 * r);
        ctx.lineTo(x + 0.42 * r, y - 0.2 * r);
        ctx.moveTo(x - 0.42 * r, y + 0.2 * r);
        ctx.lineTo(x + 0.42 * r, y + 0.2 * r);
      }
    });
  }

  /* Step 1, for a reader who does not find it: a place for the star on the right where the short side
     is the one between the stars. */
  function goldenPlace(place) {
    const far = length(free[LEFT]);
    const toLeft = directionOf(free[LEFT]);
    for (const turn of [-90, -60, -120, -30, -150]) {
      const way = toLeft + turn * DEGREE;
      const spot = [free[LEFT][0] + 0.45 * far * Math.cos(way), free[LEFT][1] + 0.45 * far * Math.sin(way)];
      const angles = anglesOf([free[LEFT], [0, 0], spot]);
      const fits = spot[0] < place.reach[1] && spot[1] > 0.06 && spot[1] < HIGHEST && directionOf(spot) < toLeft;
      if (fits && angles[ME] < Math.min(angles[LEFT], angles[RIGHT]) - 3 && Math.min(...angles) > NARROWEST) return spot;
    }
    return null;
  }

  function draw(dt) {
    time += dt;
    const { step } = steps;
    attention = Math.max(0, attention - dt / 0.8);
    torn.forEach((isTorn, i) => {
      if (!isTorn || flown[i] === 1) return;
      flown[i] = Math.min(1, flown[i] + dt / FLY_SECONDS);
      if (flown[i] === 1) update();
    });
    if (morph) {
      morph.u = Math.min(1, morph.u + dt / MORPH_SECONDS);
      points = between(morph.from, shapeOf(step), smoothStep(morph.u));
      if (morph.u === 1) morph = null;
    } else points = copyOf(shapeOf(step));
    if (step === FACE && faceMoved && !faceDone) faceTrying += dt;
    if (step === SHARE && shareMoved && !shareDone) shareTrying += dt;

    clear(view);
    const place = layout();
    if (place.unit <= 0 || place.pie.radius <= 0) return;     // no room yet, while the page takes shape
    const { pie } = place;
    const at = points.map((point) => toCanvas(place, point));
    const angles = anglesOf(points);
    const whole = wholeAngles(angles);
    const narrowest = step === TEAR ? [false, false, false] : narrowestOf(angles);
    glow = glow.map((value, i) => clamp(value + (narrowest[i] ? 1 : -1) * dt / GLOW_SECONDS, 0, 1));
    const tied = Math.max(1, narrowest.filter(Boolean).length);
    const settled = morph ? 0 : 1;      // what can be touched shows once the triangle is in its place

    // the ground, and the half turn waiting for its corners
    stroke(ctx, { color: COLOR.ink, width: 1.3, alpha: 0.4 }, () => {
      ctx.moveTo(place.x - 0.9 * place.unit, place.ground);
      ctx.lineTo(place.x + 0.9 * place.unit, place.ground);
    });
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.45, dash: [4, 5] }, () => ctx.arc(pie.x, pie.y, pie.radius, Math.PI, 0));
    pencilLine(ctx, pie.x - pie.radius - 8, pie.y, pie.x + pie.radius + 8, pie.y, COLOR.ink, 0.6);
    label(ctx, t('s3half'), pie.x, pie.y + big(15) + 5, { size: 15, align: 'center', alpha: 0.8 });

    // the narrowest corner lights the triangle towards the side it faces
    for (let i = 0; i < 3; i++) {
      if (glow[i] > 0.02) beam(at, i, glow[i] / tied);
    }

    // step 2: the track of the star that slides
    if (step === SHARE && settled) {
      const [near, far] = TRACK.map((distance) => toCanvas(place, starAt(1, distance, YOUR_ANGLE)));
      const tilt = Math.atan2(trackWay[1], trackWay[0]);
      const slot = () => {
        ctx.arc(...far, TRACK_WIDTH / 2, tilt - Math.PI / 2, tilt + Math.PI / 2);
        ctx.arc(...near, TRACK_WIDTH / 2, tilt + Math.PI / 2, tilt - Math.PI / 2);
        ctx.closePath();
      };
      ctx.save();
      ctx.beginPath();
      slot();
      ctx.fillStyle = faded(COLOR.ink, 0.1);
      ctx.fill();
      ctx.restore();
      stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.6 }, slot);
      stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.75, dash: [2, 7], cap: 'round' }, () => {
        ctx.moveTo(...at[RIGHT]);
        ctx.lineTo(...far);
      });
    }

    // the sides: each faces a corner. The shortest one is thick: gold if it is the one between the
    // stars, lilac if it starts at you
    const allEqual = narrowest.every(Boolean);
    for (let i = 0; i < 3; i++) {
      const [from, to] = [at[(i + 1) % 3], at[(i + 2) % 3]];
      stroke(ctx, { color: COLOR.ink, width: 1.5, alpha: 0.75 }, () => {
        ctx.moveTo(...from);
        ctx.lineTo(...to);
      });
      // (not with the broad nib of the other stages: along its own direction it draws thin, and
      // here the track of step 2 runs that way)
      if (glow[i] > 0.02) {
        stroke(ctx, { color: i === ME || allEqual ? THEM : YOU, width: 6, alpha: glow[i], cap: 'round' }, () => {
          ctx.moveTo(...from);
          ctx.lineTo(...to);
        });
      }
    }

    // the corners: in the triangle, and those touched, on their way to the half turn or there.
    // In the half turn, from the left: yours, that of the star on the left, that of the star on the right
    const radius = Math.min(0.2 * place.unit, onComputer() ? Math.max(46, 0.15 * place.unit) : 46);
    const starts = [angles[RIGHT], angles[RIGHT] + angles[LEFT], 0].map((angle) => angle * DEGREE);
    points.forEach((point, i) => {
      const [a, b] = [(i + 1) % 3, (i + 2) % 3].map((other) => directionOf(minus(points[other], point)));
      const turned = Math.atan2(Math.sin(b - a), Math.cos(b - a));      // from a to b, the short way
      const from = turned > 0 ? a : b;
      const shine = step === FACE ? mix(0.5, 1, glow[i]) : 1;
      const cut = radius * (angles[i] < 25 ? 1.35 : 1);
      wedge(...at[i], cut, from, angles[i], HUE[i], shine);
      if (!torn[i]) return;
      const u = smoothStep(flown[i]);
      const turnLeft = Math.atan2(Math.sin(starts[i] - from), Math.cos(starts[i] - from));
      const lift = 0.12 * place.unit * Math.sin(Math.PI * u);
      wedge(mix(at[i][0], pie.x, u) + lift, mix(at[i][1], pie.y, u), mix(cut, pie.radius, u), from + turnLeft * u, angles[i], HUE[i], shine);
      if (u < 1) return;
      const middle = starts[i] + angles[i] * DEGREE / 2;
      const away = pie.radius * (angles[i] < 22 ? 0.84 : 0.64);
      label(ctx, `${whole[i]}°`, pie.x + away * Math.cos(middle), pie.y - away * Math.sin(middle), {
        size: angles[i] < 22 ? 14 : 20, align: 'center', base: 'middle', alpha: 1,
      });
      // steps 2 and 3: is this corner wider than yours?
      if (i === ME || step < SHARE || !settled) return;
      const out = pie.radius + big(9.5) + 6;
      verdict(pie.x + out * Math.cos(middle), pie.y - out * Math.sin(middle), Math.sign(whole[i] - whole[ME]));
    });

    lyingPerson(ctx, at[ME][0], place.ground, 44, YOU);
    label(ctx, t('you'), at[ME][0], place.ground + big(20), { size: 16, color: YOU, align: 'center' });
    for (const i of [LEFT, RIGHT]) {
      const moves = step === FACE || (step === SHARE && i === RIGHT);
      if (moves || step === TEAR) dot(ctx, ...at[i], 12, HUE[i], 0.18);
      dot(ctx, ...at[i], moves || step === TEAR ? 6 : 5, COLOR.ink);
    }

    // what to touch, and how it moves: a star with four arrows goes anywhere, the one on the track
    // has two, along it
    if (press || !settled) return;
    const sway = 3 * pulseAt(time);
    if (step === TEAR) {
      // yours first, and only that one says the word: over a star there may be no room for it
      const next = [ME, LEFT, RIGHT].find((corner) => !torn[corner]);
      const isFirst = !torn.some(Boolean);
      if (next !== undefined && flown.every((u) => u === 0 || u === 1)) ring(...at[next], isFirst ? t('touchMe') : '');
    } else if (step === FACE) {
      for (const i of [LEFT, RIGHT]) {
        for (const way of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          arrowHead(at[i][0] + (25 + sway) * way[0], at[i][1] + (25 + sway) * way[1], way, 5.5, COLOR.a1, 0.95);
        }
      }
      if (!faceMoved || attention > 0) ring(...at[RIGHT], faceMoved ? '' : t('dragMe'));
      const spot = faceTrying > HINT_SECONDS && !faceDone ? goldenPlace(place) : null;
      if (spot) {
        const [x, y] = toCanvas(place, spot);
        stroke(ctx, { color: THEM, width: 2, alpha: 0.6 + 0.4 * pulseAt(time), dash: [4, 4] }, () => ctx.arc(x, y, 15, 0, TAU));
        label(ctx, t('s3here'), x, y - 22, { size: 15, color: THEM, align: 'center', alpha: 1, halo: true });
      }
    } else if (step === SHARE) {
      // the arrow towards the end of the track that has not been tried is the brighter one
      const tried = [beaten.has(RIGHT), beaten.has(LEFT)];        // near you, far from you
      [-1, 1].forEach((side, k) => {
        const way = [side * trackWay[0], side * trackWay[1]];
        const bright = shareDone || !tried[k] ? 1 : 0.4;
        arrowHead(at[RIGHT][0] + (29 + sway) * way[0], at[RIGHT][1] + (29 + sway) * way[1], way, 7, COLOR.a1, bright);
      });
      if (!shareMoved || attention > 0) ring(...at[RIGHT], shareMoved ? '' : t('dragMe'), true);
    }
  }

  view.redraw = () => {
    reserve();
    draw(0);
  };
  slider.value = YOUR_ANGLE;
  steps.goTo(TEAR);
  return { view, draw, translate: update, done: () => won, guided: () => steps.guided };
}
