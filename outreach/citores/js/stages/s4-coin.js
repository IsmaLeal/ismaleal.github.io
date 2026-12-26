/* Stage 4 · two stars that almost touch: close to each other, or is one far behind? One new thing
   at a time:
     step 0   a pair that looks glued together, and one of the two is far behind
     step 1   another that looks just the same, and the two are true neighbours: looking does not tell
     step 2   the reader pulls the star behind away: from twice as far on, you are closer to one
     step 3   pairs taken at random, each leaving a dot: like the toss of a coin. The first one by
              one; from then on another, or ten at once, and the reader may go on whenever they like
     step 4   every pair like those of the whole sky, counted: half and half
     step 5   a slider pulls the pairs apart: from 60 degrees on it is always you, as in stage 2
   The pairs of steps 3 and 4 look 1 to 2 degrees apart, as those of steps 0 and 1 do. The counts
   are of every pair of the 4965 stars (../../data/stars.json). */
import { CALM, clamp, mix, smoothStep } from '../math.js';
import { byId, createSteps, pointerPosition, setVisible, showKeyIdea } from '../dom.js';
import {
  COLOR, THEM, YOU, isSideBySide, onComputer, openCanvas, clear, dot as drawDot, stroke, touchMark,
} from '../draw.js';
import { t } from '../i18n.js';
import { loadStars } from '../stars.js';
import { createPairView } from '../pairview.js';
import { createHundred, drawScissors, rowsHeight } from '../hundred.js';

const [FIRST, SECOND, PULL, TOSS, COUNT, SLIDE] = [0, 1, 2, 3, 4, 5];   // the steps
const PAIRS = [['Alula Australis', 'Alula Borealis'], ['Ain', 'δ3 Tau']];
const GLUED = 1;                // degrees: the pairs taken at random look between this and one more apart
const ENOUGH_TOSSES = 6;        // from this many on the key idea is said, and the next step leads
const MOST_TOSSES = 21;         // the dots of the row: the first pair and two times ten
const BURST = 10;               // the pairs that one touch takes at once
const TOLD_SECONDS = CALM ? 0.01 : 2.8;     // the ray goes to both stars, and the verdict
const TOSS_SECONDS = CALM ? 0.01 : 1.2;
const BURST_SECONDS = CALM ? 0.01 : 0.26;   // each pair of the ten
const PULL_SPAN = 3.2;          // how far the star can be pulled, in distances of the near one
const PULL_LARGEST = 3;
const PULL_OPENS = CALM ? 1000 : 3;         // per second: how quickly the side view makes room for it
const TOSS_SPAN = 2.15;         // the side view reaches at least this many distances of the near star
const GRAB_REACH = 64;          // px

export default function setup() {
  const view = openCanvas('c4');
  const { ctx, element } = view;
  const key = byId('s4key');
  const slider = byId('s4angle');
  const sliderLine = byId('s4anglel');
  const themButton = byId('s4them');
  const meButton = byId('s4me');
  const tossButton = byId('s4toss');
  const tenButton = byId('s4ten');
  const countButton = byId('s4count');

  let stars = null;
  let failed = false;
  let pairs = null;             // see createPairView
  let hundred = null;           // see createHundred
  let time = 0;

  const shown = PAIRS.map(() => ({ pair: null, guess: '', reveal: 0 }));    // steps 0 and 1
  let pulled = null;            // step 2: the second pair, with the far star where the reader puts it
  let pullSpan = 1;             // the distance that fills the side view, eased
  let crossed = false;          // has the colour changed?
  let grabbed = null;           // px from the finger to the star
  let tosses = [];              // step 3: the pairs taken so far
  let reveal = 1;               // of the last one
  let queued = 0;               // pairs of the ten still to take
  let hurried = false;          // is the last one of a ten?
  let coinSaid = false;         // enough pairs have come out: it is like a coin
  let counting = false;         // step 4
  let chosen = GLUED;           // step 5: where the slider is; the slider itself moves before the page is told
  let moved = false;            //         has it been moved?
  let reachedAll = false;       // has it been to 60 degrees?

  const degree = () => chosen;

  const steps = createSteps('s4', SLIDE, (step) => {
    grabbed = null;
    if (step === SLIDE && hundred) {
      counting = true;
      hundred.skip();
    }
    view.stale = true;
    update();
  }, (step) => {
    // the step as the reader first found it (see createSteps)
    if (!stars) return;
    if (step <= SECOND) Object.assign(shown[step], { guess: '', reveal: 0 });
    else if (step === PULL) {
      pulled = { ...shown[SECOND].pair };
      [pullSpan, crossed] = [1, false];
    } else if (step === TOSS) {
      tosses = [];
      [reveal, queued, hurried, coinSaid] = [1, 0, false, false];
    } else if (step === COUNT) {
      counting = false;
      hundred.restart();
    }
  });

  /* Out of every 100 pairs this far apart, in how many you are closer to one of the two. Below
     60 degrees it is never every one of them, and the rounding must not say so. */
  function countYou(at) {
    const share = 100 * stars.shareYou(at);
    return at >= 60 ? 100 : Math.min(99, Math.round(share));
  }

  /* A pair at random among all those between GLUED and GLUED + 1 degrees apart: two stars at
     random, again and again, until they are that far apart. */
  function takePair() {
    for (;;) {
      const i = Math.floor(Math.random() * stars.count);
      const j = Math.floor(Math.random() * stars.count);
      if (i === j) continue;
      const angle = stars.angle(i, j);
      if (angle >= GLUED && angle < GLUED + 1) return pairs.pairOf(i, j);
    }
  }

  /* ---------- what the reader is told ---------- */

  const isTold = (step) => shown[step].reveal >= 1;
  const isTossing = () => reveal < 1 || queued > 0;

  /* Has the reader done what this step asks? */
  function isDone(step) {
    if (step === FIRST || step === SECOND) return isTold(step);
    if (step === PULL) return crossed;
    if (step === TOSS) return tosses.length > 0 && !isTossing();     // one pair is enough to go on
    if (step === COUNT) return Boolean(hundred?.counted());
    return reachedAll;
  }

  function tossCaption() {
    if (tosses.length === 0) return t('s4c3');
    const out = tosses.length - (reveal < 1 ? 1 : 0);          // those whose answer is known
    if (out === 0 || (reveal < 1 && !hurried)) return t('s4cTossing');
    if (out === 1 && !isTossing()) return t('s4cFirst')(tosses[0].yours);
    const yours = tosses.slice(0, out).filter((pair) => pair.yours).length;
    return t('s4cTosses')(yours, out - yours, out >= ENOUGH_TOSSES && !isTossing());
  }

  function caption() {
    if (failed) return t('failed');
    if (!stars) return t('loading');
    const { step } = steps;
    if (step === FIRST || step === SECOND) {
      const { guess, pair } = shown[step];
      if (!guess) return t(`s4c${step}`);
      if (!isTold(step)) return t('s4cFar');
      return t(`s4c${step}told`)((guess === 'me') === pair.yours);
    }
    if (step === PULL) {
      if (!crossed) return t('s4c2');
      return t(pulled.yours ? 's4c2you' : 's4c2them');
    }
    if (step === TOSS) return tossCaption();
    if (step === COUNT) {
      if (!counting) return t('s4c4')(stars.pairCount(GLUED));
      return hundred.counted() ? t('s4c4told')(Math.round(stars.pairCount(GLUED) / 100)) : t('s4cCounting');
    }
    if (!moved) return t('s4c5');
    if (degree() >= 60) return t('s4cAll');
    return t(`${degree() === 0 ? 's4cTouching' : 's4cMore'}${reachedAll ? 'Done' : ''}`);
  }

  function keyIdea() {
    if (!stars) return '';
    if (steps.step === SLIDE) return degree() >= 60 ? 's4k5' : '';
    if (steps.step === TOSS) return coinSaid ? 's4k3' : '';
    if (!isDone(steps.step) || steps.step === FIRST) return '';
    return `s4k${steps.step}`;
  }

  function update() {
    const { step } = steps;
    const asking = Boolean(stars) && step <= SECOND && !shown[step].guess;
    const canToss = Boolean(stars) && step === TOSS && tosses.length < MOST_TOSSES;
    const canTakeTen = canToss && tosses.length > 0;
    if (step === TOSS && tosses.length >= ENOUGH_TOSSES && !isTossing()) coinSaid = true;
    const canCount = Boolean(stars) && step === COUNT && !counting;
    const done = Boolean(stars) && isDone(step);
    setVisible(themButton, asking);
    setVisible(meButton, asking);
    // back, the two answers and next: on a small phone the row is tighter (class crowded in ../../citores.css)
    steps.backButton.parentNode.classList.toggle('crowded', asking && step === SECOND);
    setVisible(tossButton, canToss);
    tossButton.textContent = t(tosses.length === 0 ? 's4toss' : 's4tossAgain');
    tossButton.disabled = queued > 0;
    setVisible(tenButton, canTakeTen);
    tenButton.disabled = queued > 0;
    setVisible(countButton, canCount);
    setVisible(sliderLine, Boolean(stars) && step === SLIDE);
    if (asking) steps.lead(themButton, meButton);
    else if (step === TOSS && isTossing()) steps.lead();
    else if (canTakeTen && !coinSaid) steps.lead(tenButton);
    else if (done && step < SLIDE) steps.lead(steps.nextButton);
    else if (canToss) steps.lead(tossButton);
    else if (canCount) steps.lead(countButton);
    else if (stars && step === SLIDE && !moved) steps.lead(sliderLine);
    else steps.lead();
    showKeyIdea(key, keyIdea());
    steps.see(step >= COUNT ? 's4seeDots' : 's4seePair');
    const isWatching = (step <= SECOND && !asking) || (step === TOSS && isTossing()) || (step === COUNT && counting);
    steps.say(caption(), Boolean(stars) && !done && !isWatching);
  }

  /* ---------- the controls ---------- */

  function answer(guess) {
    steps.did();
    shown[steps.step].guess = guess;
    update();
  }
  themButton.addEventListener('click', () => answer('them'));
  meButton.addEventListener('click', () => answer('me'));
  function toss(isHurried) {
    if (tosses.length >= MOST_TOSSES) return;
    tosses.push(takePair());
    reveal = 0;
    hurried = isHurried;
  }
  tossButton.addEventListener('click', () => {
    steps.did();
    toss(false);                 // a tap in a hurry does not wait for the one before
    update();
  });
  tenButton.addEventListener('click', () => {
    steps.did();
    queued = Math.min(BURST, MOST_TOSSES - tosses.length) - 1;      // one comes out now, the others after it
    toss(true);
    update();
  });
  countButton.addEventListener('click', () => {
    steps.did();
    counting = true;
    update();
  });
  slider.addEventListener('input', () => {
    steps.did();
    chosen = Number(slider.value);
    moved = true;
    if (degree() >= 60) reachedAll = true;
    update();
  });

  steps.undoes({
    get: () => ({
      shown, pulled, pullSpan, crossed, tosses, reveal, queued, hurried, coinSaid, counting, chosen, moved, reachedAll,
      hundred: hundred?.keep(),
    }),
    set(kept) {
      shown.forEach((one, i) => Object.assign(one, kept.shown[i]));
      ({
        pulled, pullSpan, crossed, tosses, reveal, queued, hurried, coinSaid, counting, chosen, moved, reachedAll,
      } = kept);
      hundred.putBack(kept.hundred);
      slider.value = chosen;
      grabbed = null;
      update();
    },
  });

  /* ---------- pulling the star behind ---------- */

  function pullTo(x) {
    const { side } = pairs.place(false);
    const far = (x - pairs.headX(side)) / pairs.lengthOf(side) * PULL_SPAN * pulled.near;
    const wasFar = pulled.far;
    pulled.far = clamp(far, shown[SECOND].pair.far, PULL_LARGEST * pulled.near);
    if (Math.abs(pulled.far - wasFar) > 1e-6 * pulled.near) steps.did();
    // closer to the near one than they are to each other? By the law of cosines:
    const wasYours = pulled.yours;
    pulled.yours = pulled.far > 2 * pulled.near * Math.cos(pulled.angle * Math.PI / 180);
    if (pulled.yours) crossed = true;
    if (pulled.yours !== wasYours) update();
  }
  element.addEventListener('pointerdown', (event) => {
    if (!stars || steps.step !== PULL) return;
    const { side } = pairs.place(false);
    const [x, y] = pointerPosition(element, event);
    const [starX] = pairs.onSide(side, pulled, PULL_SPAN * pulled.near, 1);
    if (Math.abs(y - side.y) > GRAB_REACH) return;
    element.setPointerCapture?.(event.pointerId);
    // near the star the drag is relative; anywhere else on the line the star comes to the finger
    grabbed = Math.abs(x - starX) < GRAB_REACH / 2 ? starX - x : 0;
    pullTo(x + grabbed);
  });
  element.addEventListener('pointermove', (event) => {
    if (grabbed !== null) pullTo(pointerPosition(element, event)[0] + grabbed);
  });
  for (const end of ['pointerup', 'pointercancel']) {
    element.addEventListener(end, () => {
      grabbed = null;
    });
  }

  /* ---------- drawing ---------- */

  const colorOf = (pair) => (pair.yours ? YOU : THEM);

  function drawShown(dt) {
    const one = shown[steps.step];
    if (one.guess && one.reveal < 1) {
      one.reveal = Math.min(1, one.reveal + dt / TOLD_SECONDS);
      if (one.reveal === 1) update();
    }
    const place = pairs.place(false);
    pairs.drawWindow(place.window, one.pair, { names: true, color: one.reveal === 1 ? colorOf(one.pair) : COLOR.a1 });
    pairs.drawSide(place.side, one.pair, { reveal: one.reveal, span: one.pair.far, names: true });
  }

  function drawPulled(dt) {
    const { near, far } = pulled;
    pullSpan = mix(pullSpan, PULL_SPAN, 1 - Math.exp(-dt * PULL_OPENS));
    const place = pairs.place(false);
    const span = pullSpan * near;
    const pull = (far / near - 1) / (PULL_LARGEST - 1);
    pairs.drawWindow(place.window, pulled, { color: colorOf(pulled), dim: pull });
    pairs.drawSide(place.side, pulled, { reveal: 1, span, double: crossed ? 1 : 0 });
    if (!crossed && grabbed === null && pullSpan > 0.9 * PULL_SPAN) {
      touchMark(ctx, ...pairs.onSide(place.side, pulled, span, 1), t('dragMe'), time);
    }
  }

  function drawTosses(dt) {
    if (reveal < 1) {
      reveal = Math.min(1, reveal + dt / (hurried ? BURST_SECONDS : TOSS_SECONDS));
      if (reveal === 1) {
        if (queued > 0) {
          queued -= 1;
          toss(true);
        }
        update();
      }
    }
    const place = pairs.place(true);
    const pair = tosses.at(-1);
    if (pair) {
      const isOut = reveal === 1;
      pairs.drawWindow(place.window, pair, {
        light: smoothStep(4 * reveal), color: isOut ? colorOf(pair) : COLOR.a1, apart: true,
      });
      pairs.drawSide(place.side, pair, {
        reveal, span: Math.max(pair.far, TOSS_SPAN * pair.near), double: smoothStep(4 * reveal - 3),
      });
    } else {
      pairs.drawWindow(place.window, shown[SECOND].pair, { light: 0.35 });
    }
    // a dot for each, in the colour of whoever was closer
    const { left, width, y } = place.dots;
    const step = Math.min(onComputer() ? 40 : 30, width / MOST_TOSSES);
    for (let i = 0; i < MOST_TOSSES; i++) {
      const x = left + width / 2 + step * (i - (MOST_TOSSES - 1) / 2);
      const isLast = i === tosses.length - 1;
      if (i < tosses.length && !(isLast && reveal < 1)) drawDot(ctx, x, y, 0.36 * step, colorOf(tosses[i]));
      else stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.4 }, () => ctx.arc(x, y, 0.32 * step, 0, 2 * Math.PI));
    }
  }

  function drawHundred(dt) {
    const { width, height } = view;
    const isSliding = steps.step === SLIDE;
    const at = isSliding ? degree() : GLUED;
    const wasCounted = hundred.counted();
    let area = { x: 0, y: 0, width, height };
    if (isSliding) {
      const isWide = isSideBySide(width, height, 1.25);
      // on a computer the dots are as wide as the figure, and you and the two stars have what is left
      const upper = onComputer() ? clamp(1 - (rowsHeight(width) + 8) / height, 0.44, 0.6) : 0.44;
      const half = isWide ? width / 2 : height * upper;
      drawScissors(view, isWide ? { x: 0, y: 0, width: half - 12, height } : { x: 0, y: 0, width, height: half }, at);
      area = isWide
        ? { x: half + 12, y: 0, width: half - 12, height } : { x: 0, y: half + 8, width, height: height - half - 8 };
    }
    hundred.draw(dt, area, countYou(at), counting);
    if (hundred.counted() !== wasCounted) update();
  }

  function draw(dt) {
    time += dt;
    clear(view);
    if (!stars) return;
    if (steps.step <= SECOND) drawShown(dt);
    else if (steps.step === PULL) drawPulled(dt);
    else if (steps.step === TOSS) drawTosses(dt);
    else drawHundred(dt);
  }
  // the figure changes size while the text above it folds away: it must not go blank meanwhile
  view.redraw = () => draw(0);

  steps.goTo(FIRST);
  loadStars().then((loaded) => {
    stars = loaded;
    pairs = createPairView(view, stars);
    hundred = createHundred(view);
    PAIRS.forEach((names, i) => {
      shown[i].pair = pairs.pairOf(...names.map(stars.find));
    });
    pulled = { ...shown[SECOND].pair };
    slider.value = chosen;
    update();
  }, () => {
    failed = true;
    update();
  });

  return {
    view,
    draw,
    translate: update,
    done: () => reachedAll,
    guided: () => steps.guided && !failed,      // without the stars the next step cannot be reached
  };
}
