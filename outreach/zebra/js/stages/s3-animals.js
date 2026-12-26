/* Stage 3 · animals. The pattern grows on a silhouette: an emperor angelfish, a zebra, a cheetah,
   a giraffe or a fingertip. A ring shows what to try (a stroke down the head, a stroke along the
   back, a tap on the pad); the stripes start from wherever the reader's finger passes, across the stroke.
   Once something has grown, the caption says what is known about that animal.

   The angelfish starts half grown. Once its stripes have grown, a button makes it grow to twice its
   length: the picture is stretched with it, the stripes move apart, and new ones grow in the gaps.

   The cheetah and the giraffe are told step by step, with ← back and next →; the reader decides
   when each step comes, and a new caption flashes (createSteps in ../dom.js):
     0  the cheetah, empty: a tap drops small drops all over it. Spots grow on the body, rings on the tail
     1  a ring on the tail: rings there, spots on the body, the same equation and the same numbers
     2  the room of one spot, a dashed circle, laid across the chest: several fit
     3  the same circle on the tail: the tail is narrower than it
     4  real cheetahs, and Murray (1988)
     5  Murray's prediction: a spotted animal can have a striped tail, a striped one no spotted tail
     6  the giraffe, empty: the same equation, the gold fading more slowly; a touch sows it as the cheetah
     7  the giraffe sown again, and a slider that moves the numbers from the cheetah's to the
        giraffe's; letting go of it sows again
   "next" lights up once the picture shows what the step says, and goes on at any moment: on an empty cheetah
   or giraffe it sows the small drops first. "back" is there on every step but the first: from the slider it
   leads to the empty giraffe, and from there to the last step of the cheetah.
   On every animal, "back" takes back first what the reader has done (../undo.js), the choice of an animal too: from
   the first step of a story that was chosen, it leads to the animal that was there before. */
import { byId, createSteps, figureBox, setHighlighted, setPressed, setVisible, showGuide } from '../dom.js';
import { t } from '../i18n.js';
import { clamp, mix } from '../math.js';
import { FEED, SPREAD_V } from '../recipe.js';
import { LOOKS } from '../skin.js';
import { CHEETAH_TAIL, SHAPES, tailWidthAt } from '../shapes.js';
import { createUndo } from '../undo.js';

/* kill: how fast the dark (or light) substance fades on this animal, chosen by eye
   stripes: how many fit across the silhouette, at its full size
   size: the part of the figure that the silhouette takes at first (1 if left out)
   stroke: the stroke to try, as points in the units of the shape; one point is a tap
   word: the word beside it
   feed: the other number of the model (FEED of ../recipe.js if left out)
   spreadV: how fast the gold spreads (SPREAD_V of ../recipe.js if left out)
   stripePx: [least, most]: the pixels from one stripe to the next are kept between these
   apart: on the animals sown with small drops, how many stripe distances apart the drops are
     (SEED_APART if left out)
   sealed: nothing flows across the edge of the silhouette (see skin.show); if left out, the edge
           takes the gold away
   extend: with sealed, the cells just outside the silhouette copy those inside it, so that the
           drawing reaches its edge (see skin.show); it changes nothing else
   edge: how far beyond the drawn edge of the silhouette the model runs, in stripe distances
         (see skin.show; 1.5 cells if left out)
   seeds: the first touch drops small drops all over the silhouette, a stripe distance apart
   What to say of each one is in texts.js: s3see…, s3do…, s3c… and s3k…, and its name. */
const ANIMALS = {
  fish: {
    kill: 0.060, stripes: 30, size: 0.46, word: 's3stroke', 
    stroke: [[184, 370], [184, 690]],
  },
  zebra: {
    kill: 0.0595, stripes: 28, word: 's3stroke', 
    stroke: [[470, 115], [690, 195], [845, 210], [1000, 185], [1150, 160], [1300, 170], [1385, 205]],
  },
  /* kill and feed: round spots that stay where they start, about 0.7 stripe distances wide. Found
     by trying, on a wide patch: at kill 0.064 the spots stretch into short stripes; with the feed of
     the other animals, no kill gives round spots that stay.
     sealed, edge 0: nothing flows across the drawn edge. A spot can sit on such an edge as half a
     spot, about 0.37 stripe distances deep; the tail (TAIL_WIDTH in ../shapes.js, 0.29 stripe
     distances) is narrower than that, so no spot fits on it beside one edge: each spot touches both
     and stretches across, a band from one drawn edge to the other. extend: the picture then reaches
     the drawn edge, with no skin left at either end of a band.
     stripes: 22, so that such a tail is still 5 px wide on a phone (with 28 it would be 4 px, and
     its rings 4 px squares).
     Measured on a copy of the engine and of its picture (the gold above the drawing threshold,
     across the drawn tail), 20 random sowings on the grid of a phone (390 px wide) and 20 on that of
     a desktop (1280 px); a mark counts as a band if it covers the whole drawn width for at least 3/4
     of its length. Every mark on the tail was a band in all 20 on the phone and all 20 on the
     desktop; with the open edge a fifth of a stripe distance outside, 28 stripes and a tail 30
     wide, in none of them. With 28 stripes, a tail 18 wide that thins to 14 gave 19 and 15 of 20:
     where it is widest, half spots come back. Bands end up about 2.4 stripe distances apart, fewer
     than the drops that fall on the tail: 1 to 6 bands, most often 4 or 5 */
  cheetah: {
    kill: 0.065, feed: 0.05, sealed: true, extend: true, edge: 0, seeds: true, stripes: 22, word: 's3tap', 
    stroke: [[640, 352]],
  },
  /* kill, feed and spreadV: from each small drop the gold spreads out like a stain and fills the body;
     where two stains meet they stop a little apart, and a thin line without gold stays between
     them: a net, one patch per drop. Found by trying for this page (no source). On a line, with
     the gold spreading 1.4 to 1.6 times as fast as elsewhere (spreadV 0.112 to 0.128) and kill
     0.0582 to 0.0586, two stains that meet stop 6 to 10 cells apart, from far or near. On a patch,
     at scale 2.04 (see stripePx) and with spreadV 0.12: at kill 0.0584 and 0.0585 a net that
     stays (over 100 000 steps a few neighbouring patches still join); with spreadV 0.112 at kill
     0.0586, or 0.128 at 0.0582, most stains join; 0.128 at 0.0583, the drops die. At scale 1 or
     1.5 the stains join: so the grid is kept at scale 2.04 on every screen.
     stripePx: pixels from one stripe to the next, between these two, a share of the silhouette
     as wide as fits (14 px at most, so that a stripe is 9 cells of at most 1.6 px; 9 at least, so
     that a cell is at least 1 px): a stripe of 9 cells is scale (9 / 6.3)² = 2.04 in skin.js;
     apart: the drops are this many stripe distances apart, on every screen */
  giraffe: {
    kill: 0.0584, feed: 0.045, spreadV: 0.12, sealed: true, seeds: true, stripes: 50, stripePx: [9, 14], apart: 4,
    word: 's3tap', 
    stroke: [[560, 712]],
  },
  finger: {
    kill: 0.060, stripes: 18, word: 's3tap', 
    stroke: [[400, 500]],
  },
};

const SETTLED = 1;           // seconds after which the page has stopped moving, and what grows by itself can be sown
const HINT_SECONDS = 2.6;    // one pass of the ring along the stroke, and a short rest

/* The angelfish grows to twice its length, by GROW_STEPS stretches over GROW_SECONDS. */
const GROWN = 2;
const GROW_STEPS = 14;
const GROW_SECONDS = 3.5;

/* The steps of the cheetah and the giraffe. */
const TOUCH = 0;
const TAIL = 1;
const CHEST = 2;
const NARROW = 3;
const REAL = 4;
const PREDICTION = 5;
const GIRAFFE = 6;
const PLAY = 7;
/* Seconds after the first touch until the pattern has grown: on the half-grown angelfish (its button
   to grow waits until then), the spots of the cheetah, the net of the giraffe. */
const GROWN_SECONDS = { fish: 12, cheetah: 4, giraffe: 8 };
/* Where the circles of step 2 and 3 go, in the units of the cheetah: the middle of its chest,
   and a point of its tail (one of CHEETAH_TAIL in ../shapes.js); and how deep the chest is there. */
const CHEST_AT = [450, 372];
const CHEST_DEPTH = 250;
const TAIL_POINT = 3;
const TAIL_AT = CHEETAH_TAIL[TAIL_POINT];
/* The ends of the slider of step 7: kill at the cheetah's end and at the giraffe's. */
const SLIDER_KILL = [ANIMALS.cheetah.kill, ANIMALS.giraffe.kill];
const SLIDER_FEED = [ANIMALS.cheetah.feed, ANIMALS.giraffe.feed];
const SLIDER_SPREAD = [ANIMALS.cheetah.spreadV ?? SPREAD_V, ANIMALS.giraffe.spreadV];
/* The small drops of the cheetah: tries at random places, kept at least this many stripe distances apart. */
const SEED_TRIES = 6000;
const SEED_APART = 0.9;

/* The point `along` (0 to 1) of the way through a line of points. */
function pointAlong(points, along) {
  if (points.length === 1) return points[0];
  const place = clamp(along, 0, 1) * (points.length - 1);
  const from = Math.min(points.length - 2, Math.floor(place));
  return [0, 1].map((axis) => mix(points[from][axis], points[from + 1][axis], place - from));
}

/* Pixels from one stripe to the next on `name` shown `shownWidth` pixels wide. */
function stripeOf(name, shownWidth) {
  const wanted = shownWidth / ANIMALS[name].stripes;
  return ANIMALS[name].stripePx ? clamp(wanted, ...ANIMALS[name].stripePx) : wanted;
}

/* A number as the reader's language writes it, with one decimal. */
const decimal = (number) => (t('s2mcomma') === ',' ? number.toFixed(1).replace('.', ',') : number.toFixed(1));

export default function setup(skin) {
  const growButton = byId('s3grow');
  const slider = byId('s3spots');
  const sliderBox = slider.closest('label');
  const buttons = {
    fish: byId('s3fish'), zebra: byId('s3zebra'), cheetah: byId('s3cheetah'), giraffe: byId('s3giraffe'), finger: byId('s3finger'),
  };
  let active = false;
  let seconds = 0;
  let name = 'fish';
  let drawn = false;        // has the reader touched this silhouette since it was last empty?
  let sinceDrawn = 0;       // seconds since the first touch on this silhouette
  let size = 1;             // of the silhouette, as a part of the figure
  let growing = 0;          // stretches of the angelfish still to come
  let grown = false;        // has the angelfish grown since it was last empty?
  let played = false;       // has the reader moved the slider of step 7?
  let letGo = false;        // and let go of it?
  let regrows = false;      // the small drops of placeAgain() are still to fall
  let begunAt = TOUCH;      // the step at which the reader came into the story: that of the cheetah, or of the giraffe
  let along = slider.value; // where the slider is: it moves by itself, before the page is told
  let waiting = false;      // "next" does not light up yet: the pattern of the step is still to grow

  const toldStepByStep = () => name === 'cheetah' || name === 'giraffe';

  const steps = createSteps('s3', PLAY, (step, previous) => {
    const animal = step >= GIRAFFE ? 'giraffe' : 'cheetah';
    // the cheetah and the giraffe each grow from empty; the steps on one of them keep its picture
    if (animal !== name || (step === TOUCH && previous !== TOUCH) || (step === GIRAFFE && previous !== PLAY)) {
      name = animal;
      if (active) place();
      // back from the giraffe to a later step of the cheetah: the cheetah grows again by itself
      if (active && step > TOUCH && step < GIRAFFE) sow();
    }
    // the slider and "next" take each other's place, and the figure may move with them:
    // the giraffe grows again, by itself, in its new place
    if (active && (step === PLAY || (step === GIRAFFE && previous === PLAY))) {
      place();
      if (step === PLAY) applySlider();
      sow();
    }
    showGuidance();
  });

  const showBack = () => setVisible(steps.backButton, undo.any || (toldStepByStep() && steps.step > TOUCH));
  const undo = createUndo('s3', {
    steps,
    onChange: showBack,
    take: () => ({
      step: steps.step, name, drawn, sinceDrawn, size, growing, grown, played, letGo, regrows, seconds, begunAt, along,
      picture: skin.keep({ empty: !drawn }),
    }),
    put({ picture, step, ...kept }) {
      ({ name, drawn, sinceDrawn, size, growing, grown, played, letGo, regrows, seconds, begunAt, along } = kept);
      slider.value = along;
      steps.putBack(step);
      if (skin.putBack(picture)) showGuidance();
      else placeAgain();
    },
    drop: ({ picture }) => skin.forget(picture),
  });

  /* What "back" and "next" do (steps.move, createSteps in ../dom.js). On from an empty cheetah or giraffe: the
     small drops that the first touch would have sown. Back to the giraffe: empty, as it was first seen, and the
     slider where it was at first. */
  steps.move = (step, back) => {
    if (!back && !drawn && active) sow();
    if (back && step === GIRAFFE) slider.value = along = slider.defaultValue;
    steps.goTo(step);
    if (back && step === begunAt) undo.reopen();
    if (back && step === GIRAFFE && active) place();
  };

  /* Has the picture grown, so that the step can be read against it, or the angelfish grow? */
  const ready = () => drawn && sinceDrawn > GROWN_SECONDS[name];

  /* How many of the circles of steps 2 and 3 fit across the chest, and across the tail where its circle is. */
  const spotsAcross = (units) => units * ANIMALS.cheetah.stripes / SHAPES.cheetah.width;

  /* What the reader sees, what to do and the key idea. */
  function showGuidance() {
    const step = steps.step;
    if (!drawn && (!toldStepByStep() || step === TOUCH || step === GIRAFFE)) {
      showGuide('s3', `s3see${name}`, `s3do${name}`);
    } else if (name === 'fish') {
      const now = grown ? 'grown' : growing > 0 ? 'growing' : 'fish';
      showGuide('s3', `s3c${now}`, grown ? 's3doother' : growing > 0 ? 's3dowatch' : ready() ? 's3dogrow' : 's3dowait', grown ? 's3kgrown' : 's3k');
    } else if (!toldStepByStep()) {
      showGuide('s3', `s3c${name}`, 's3doother', `s3k${name}`);
    } else {
      const see = { [CHEST]: ['s3c2', Math.floor(spotsAcross(CHEST_DEPTH))], [NARROW]: ['s3c3', decimal(spotsAcross(tailWidthAt(TAIL_POINT)))] }[step];
      const todo = step === PLAY ? (letGo ? 's3doother' : 's3do7') : ready() || (step !== TOUCH && step !== GIRAFFE) ? 'doNext' : 's3dowait';
      showGuide('s3', see ?? `s3c${step}`, todo, `s3k${step}`, true);
    }
    for (const [animal, button] of Object.entries(buttons)) setPressed(button, animal === name);
    byId('s3again').disabled = !drawn;
    setVisible(growButton, name === 'fish' && drawn && !grown);
    growButton.disabled = growing > 0 || !ready();
    setHighlighted(growButton, name === 'fish' && !grown && !growButton.disabled);
    // the back / next of the steps, only on the cheetah and the giraffe
    showBack();
    setVisible(steps.nextButton, toldStepByStep() && step < PLAY);
    waiting = (step === TOUCH || step === GIRAFFE) && !ready();
    setHighlighted(steps.nextButton, toldStepByStep() && step < PLAY && !waiting);
    setVisible(sliderBox, toldStepByStep() && step === PLAY);
    setHighlighted(slider, step === PLAY && !played);
    slider.setAttribute('aria-label', t('s3knob'));
    // in the middle of a story the row of animals steps aside on a small screen (../zebra.css)
    byId('s3').classList.toggle('story', toldStepByStep() && step > TOUCH && step < GIRAFFE);
  }

  /* Puts the silhouette in the figure, empty. */
  function place() {
    drawn = false;
    sinceDrawn = 0;
    grown = false;
    growing = 0;
    regrows = false;
    seconds = 0;
    showGuidance();     // the words and the controls first: the figure is what they leave
    size = ANIMALS[name].size ?? 1;
    show();
    skin.wipe();
  }

  /* The silhouette again, after another stage or on a screen of another size. In the steps that speak of what has
     grown on it, it grows again by itself. */
  function placeAgain() {
    place();
    undo.trim((kept) => !kept.drawn && kept.name === name && kept.step === steps.step);
    regrows = toldStepByStep() && steps.step !== TOUCH && steps.step !== GIRAFFE;
    if (regrows && steps.step === PLAY) applySlider();
  }

  /* The silhouette at its size, in the middle of the figure; the stripes as far apart as at its full size. */
  /* The width of the silhouette at its full size in the figure, in pixels. */
  function fullWidth() {
    const [, , width, height] = figureBox('s3');
    const shape = SHAPES[name];
    return shape.width * Math.min(width / shape.width, height / shape.height);
  }

  function show() {
    const [left, top, width, height] = figureBox('s3');
    const shownWidth = fullWidth();
    skin.show({
      kill: ANIMALS[name].kill,
      feed: ANIMALS[name].feed ?? FEED,
      spreadV: ANIMALS[name].spreadV ?? SPREAD_V,
      sealed: Boolean(ANIMALS[name].sealed),
      extend: Boolean(ANIMALS[name].extend),
      edge: ANIMALS[name].edge ?? null,
      stripe: stripeOf(name, shownWidth),
      look: LOOKS[name],
      shape: {
        name,
        box: [left + width * (1 - size) / 2, top + height * (1 - size) / 2, width * size, height * size],
      },
    });
  }

  /* Small drops all over the silhouette, at random places, none nearer another than SEED_APART
     stripe distances: as many as fit, the narrow tail too. */
  const pen = document.createElement('canvas').getContext('2d');
  function sow() {
    const shape = SHAPES[name];
    // the stripe distance, in the units of the silhouette
    const stripe = stripeOf(name, fullWidth()) * shape.width / fullWidth();
    const apart = (ANIMALS[name].apart ?? SEED_APART) * stripe;
    const kept = [];
    for (let i = 0; i < SEED_TRIES; i++) {
      const x = Math.random() * shape.width;
      const y = Math.random() * shape.height;
      if (!pen.isPointInPath(shape.path, x, y)) continue;
      if (kept.some(([keptX, keptY]) => Math.hypot(x - keptX, y - keptY) < apart)) continue;
      kept.push([x, y]);
    }
    for (const [x, y] of kept) skin.seed(...skin.onShape(x, y));
    drawn = true;
  }

  /* The middle of the figure, in pixels: the angelfish grows around it. */
  function middle() {
    const [left, top, width, height] = figureBox('s3');
    return [left + width / 2, top + height / 2];
  }

  /* The number of the slider of step 7, and the colours: the cheetah's at one end, the giraffe's at the other. */
  function applySlider() {
    const place = Number(slider.value);
    const look = Object.fromEntries(Object.entries(LOOKS.giraffe).map(([key, value]) => [key,
      typeof value === 'number' ? mix(LOOKS.cheetah[key], value, place)
        : value.map((channel, i) => mix(LOOKS.cheetah[key][i], channel, place))]));
    skin.show({
      kill: mix(SLIDER_KILL[0], SLIDER_KILL[1], place),
      feed: mix(SLIDER_FEED[0], SLIDER_FEED[1], place),
      spreadV: mix(SLIDER_SPREAD[0], SLIDER_SPREAD[1], place),
      look,
    });
  }

  for (const [animal, button] of Object.entries(buttons)) {
    button.addEventListener('click', () => {
      const first = { cheetah: TOUCH, giraffe: GIRAFFE }[animal] ?? steps.step;
      if (animal === name && !drawn && steps.step === first) return;     // it is there already, as at first
      undo.mark({ choice: animal !== name });
      if (animal !== name) begunAt = first;
      name = animal;
      if (toldStepByStep()) steps.goTo(first);
      if (active) place();
    });
  }
  byId('s3again').addEventListener('click', () => {
    if (!active) return;
    undo.mark();
    if (name === 'giraffe') steps.goTo(GIRAFFE);
    else if (name === 'cheetah') steps.goTo(TOUCH);
    place();
  });
  growButton.addEventListener('click', () => {
    if (!active || name !== 'fish' || grown || growing > 0) return;
    undo.mark();
    growing = GROW_STEPS;
    seconds = 0;
    showGuidance();
  });
  slider.addEventListener('input', () => {
    undo.mark();
    along = slider.value;
    played = true;
    applySlider();
    showGuidance();
  });
  // when the reader lets go, the picture starts again from small drops, with the new numbers:
  // a pattern grown with some numbers does not always turn into the one that others give
  slider.addEventListener('change', () => {
    if (!active) return;
    undo.mark();
    letGo = true;
    skin.wipe();
    sow();
    showGuidance();
  });
  window.addEventListener('resize', () => { if (active) placeAgain(); });
  // on the cheetah and the giraffe the finger drops nothing itself: its first touch sows the small drops
  skin.listen(byId('s3').querySelector('.play'), () => (ANIMALS[name].seeds ? 'sow' : 'drop'), (tool, distance, from, to) => {
    if (tool === 'drop' && !drawn && !skin.canGrow(from.x, from.y) && !skin.canGrow(to.x, to.y)) return;    // beside the animal
    if (ANIMALS[name].seeds && !drawn) sow();
    drawn = true;
    showGuidance();
  }, (tool, from, to) => {
    if (tool === 'sow' ? !drawn : skin.canGrow(from.x, from.y) || skin.canGrow(to.x, to.y)) undo.mark();
  });

  /* What to try: a dashed line with a ring that runs along it, or a ring to tap; and a word above. */
  function drawHint() {
    const points = ANIMALS[name].stroke.map(([x, y]) => skin.onShape(x, y));
    if (points.length > 1) skin.dashes(points);
    const along = (seconds % HINT_SECONDS) / (HINT_SECONDS - 0.6);
    skin.callOut(...pointAlong(points, along), '', seconds);
    const top = Math.min(...points.map(([, y]) => y));
    const middleX = (Math.min(...points.map(([x]) => x)) + Math.max(...points.map(([x]) => x))) / 2;
    skin.word(t(ANIMALS[name].word), middleX, top - 32);
  }

  /* The room of one spot: a dashed circle as wide as from one spot to the next, at a point of the
     cheetah, with a word beside it. */
  function drawRoom([x, y], word) {
    const [centreX, centreY] = skin.onShape(x, y);
    const room = skin.onShape(SHAPES.cheetah.width / ANIMALS.cheetah.stripes, 0)[0] - skin.onShape(0, 0)[0];
    const { marks } = skin;
    marks.save();
    marks.beginPath();
    marks.arc(centreX, centreY, room / 2, 0, 2 * Math.PI);
    // a dark line under the dashes: the circle shows on the spots and between them
    marks.strokeStyle = '#002147';
    marks.lineWidth = 4.5;
    marks.stroke();
    marks.strokeStyle = '#FEAC9E';
    marks.lineWidth = 2.5;
    marks.setLineDash([4, 3]);
    marks.stroke();
    marks.restore();
    if (word) skin.word(word, centreX, centreY - room / 2 - 22);
  }

  /* The steps of the chest: circles one above another, from the top of the chest to its foot. */
  function drawChest() {
    const count = Math.floor(spotsAcross(CHEST_DEPTH));
    const room = SHAPES.cheetah.width / ANIMALS.cheetah.stripes;
    for (let i = 0; i < count; i++) {
      drawRoom([CHEST_AT[0], CHEST_AT[1] + (i - (count - 1) / 2) * room], i === 0 ? t('s3room') : '');
    }
  }

  showGuidance();
  return {
    enter() {
      active = true;
      placeAgain();
    },
    leave() {
      active = false;
      skin.show({ feed: FEED, spreadV: SPREAD_V, sealed: false, extend: false, edge: null });
    },
    draw(dt) {
      if (!active) return;
      if (skin.held) dt = 0;       // what has just been put back waits for the words
      seconds += dt;
      if (drawn) sinceDrawn += dt;
      // the angelfish grows, a stretch at a time
      if (growing > 0 && seconds >= (GROW_STEPS - growing + 1) * GROW_SECONDS / GROW_STEPS) {
        const factor = GROWN ** (1 / GROW_STEPS);
        const fullSize = ANIMALS.fish.size * GROWN;
        size = Math.min(fullSize, size * factor);
        skin.stretch(factor, ...middle());
        show();
        growing -= 1;
        if (growing === 0) {
          size = fullSize;
          grown = true;
        }
        showGuidance();
      }
      if (regrows && (drawn || seconds > SETTLED)) {
        regrows = false;
        if (!drawn) sow();
        showGuidance();
      }
      if (!drawn && !regrows) drawHint();
      const step = steps.step;
      // "next" waits until the pattern has grown, and lights up then
      if (toldStepByStep() && (step === TOUCH || step === GIRAFFE) && waiting && ready()) showGuidance();
      if (name === 'fish' && !grown && growing === 0 && growButton.disabled && ready()) showGuidance();
      if (name !== 'cheetah') return;
      if (step === TAIL) skin.callOut(...skin.onShape(...TAIL_AT), t('s3look'), seconds);
      if (step === CHEST) drawChest();
      if (step === NARROW) {
        drawChest();
        drawRoom(TAIL_AT, '');
      }
    },
    translate: showGuidance,
    done: () => (name === 'fish' ? grown : toldStepByStep() ? steps.step === PLAY && played : drawn),
  };
}
