/* Stage 4 · waves.
   Step 0: a tap is a spark, and the spark becomes a ring. The finger cuts the ring, and its loose
   ends curl up into spirals that never stop.
   Steps 1 to 4: the same model in a heart. A point near the top sparks at a steady pace, a beat; the
   reader cuts a ring, and the spiral that curls up takes over; "defibrillate" fires every cell at
   once, the spiral goes out, and the beat comes back.
   Every step moves on only when the reader presses "next".
   "back" takes back first what the reader has done in the step (../undo.js); then it empties the picture: the step
   before comes as it was first seen, with no cut and no shock. */
import { byId, createFullView, createSteps, figureBox, setHighlighted, setVisible } from '../dom.js';
import { t } from '../i18n.js';
import { TAU } from '../math.js';
import { createUndo } from '../undo.js';
import { createOpenWorld } from '../worlds/open-world.js';
import { WAVES } from '../worlds/looks.js';
import { createWaves } from '../worlds/waves.js';

const SPARK = 4;             // the radius of a spark, in cells
const CUT = 3.5;             // and of the finger that cuts
const BEAT = 2.6;            // seconds between the sparks that go off by themselves until the first touch
const CURLED = 3;            // seconds after the last cut at which the ends have curled
const LOOK = 0.25;           // seconds between one look at the waves and the next (lookAtWaves)
const FRESH = 1;             // seconds after a stroke in which its loose ends are looked for,
const NEAR = 25;             // and how far from it, in cells: what a wave runs in that time
const HEART_BEAT = 2.4;      // seconds between the beats of the heart: a spiral of this model turns
                             // about twice as fast (180 steps of the model, 1.2 s)
const SHOCK = 0.9;           // what the shock does to every cell: it fires (u at least this)
const LAST_STEP = 4;
const MARGIN = 0.06;         // of the figure, left free around the heart
const STILL = 0.6;           // seconds the figure keeps still before the heart is laid in it
const MOVED = 16;            // px: the heart is laid again only if the figure asks it to move this much,
const RESIZED = 0.05;        // or to grow or shrink by this part of its size
/* A window of a computer: its figure has all the height, and on the whole screen the captions are under it. */
const computer = window.matchMedia('(orientation: landscape) and (min-width: 861px) and (min-height: 521px)');

/* A heart, the usual curve of the drawings: x = 16 sin³ s, y = −(13 cos s − 5 cos 2s − 2 cos 3s − cos 4s),
   for s from 0 to 2π; it spans x from −16 to 16 and y from about −12 to 17. */
const HEART = Array.from({ length: 120 }, (_, n) => {
  const s = (TAU * n) / 120;
  return [16 * Math.sin(s) ** 3, -(13 * Math.cos(s) - 5 * Math.cos(2 * s) - 2 * Math.cos(3 * s) - Math.cos(4 * s))];
});
const HEART_TOP = -12.1;
const HEART_HEIGHT = 29.1;
const PACEMAKER = [-6, -6.5];   // the point that beats, in the units of the curve: high in the left lobe

export default function setup(skin, view) {
  const again = byId('s4again');
  const shock = byId('s4shock');
  const fullView = createFullView('s4', byId('s4full'));
  const model = createWaves();
  let active = false;
  let seconds = 0;
  let nextBeat = 0;
  let taps = 0;
  let lastTap = null;       // [x, y], in pixels
  let tappedAt = 0;         // seconds
  let cut = 0;              // pixels, since the grid was laid or the last shock
  let sinceCut = 0;         // seconds
  let stroke = null;        // the box of the last stroke that cut, in cells: [left, top, right, bottom]
  let loose = false;        // a cut has left loose ends
  let spiral = false;       // and they have curled
  let calm = false;         // no wave is left in the figure
  let nextLook = 0;         // seconds
  let shocked = false;      // the reader has stopped a spiral with "defibrillate", and has not made another
  let beats = 0;            // of the heart, since it was laid
  let lastBeat = -10;       // seconds, when the heart last beat
  let place = null;         // where the heart is: { x, y, zoom }, the top middle in pixels and pixels per unit
  let asked = null;         // the place that the figure asks for
  let askedFor = 0;         // seconds for which the figure has asked for that same place
  let outside = null;       // 255 in the cells outside the heart
  let placedOn = '';        // the screen when the heart was placed (screenNow)

  const inHeart = () => steps.step > 0;

  function middle() {
    const [left, top, width, height] = figureBox('s4');
    return [left + width / 2, top + height / 2];
  }

  /* The heart's place, in pixels, for the figure as it is now. */
  function heartFor([left, top, width, height]) {
    const zoom = (1 - 2 * MARGIN) * Math.min(width / 32, height / HEART_HEIGHT);
    return { x: left + width / 2, y: top + height / 2 - (HEART_HEIGHT / 2) * zoom, zoom };
  }
  const toScreen = ([x, y]) => [place.x + place.zoom * x, place.y + place.zoom * (y - HEART_TOP)];

  function tracePath(context) {
    context.beginPath();
    HEART.forEach((point, n) => context[n ? 'lineTo' : 'moveTo'](...toScreen(point)));
    context.closePath();
  }

  /* The cells outside the heart, for a grid with cells this wide in pixels: all of them until the
     heart has a place. */
  function cellsOutside(columns, rows, side) {
    const bytes = new Uint8Array(columns * rows).fill(255);
    if (!place) return bytes;
    const canvas = document.createElement('canvas');
    canvas.width = columns;
    canvas.height = rows;
    const context = canvas.getContext('2d');
    context.scale(1 / side, 1 / side);
    tracePath(context);
    context.fill();
    const { data } = context.getImageData(0, 0, columns, rows);
    for (let i = 0; i < bytes.length; i++) if (data[4 * i + 3] > 127) bytes[i] = 0;
    return bytes;
  }

  const world = createOpenWorld({
    skin, view, model, look: WAVES, stepsPerSecond: 150,
    cell: (width, height) => Math.max(2, Math.sqrt((width * height) / 110000)),
    closed(columns, rows, side) {
      if (!inHeart()) return null;
      outside = cellsOutside(columns, rows, side);
      return outside;
    },
    onStart(resized) {
      if (resized) undo.clear();       // the step is as at first
      taps = 0;
      forgetCut();
      calm = false;
      nextLook = 0;
      nextBeat = 0;
      seconds = 0;
      shocked = false;
      beats = 0;
      lastBeat = -10;
    },
  });

  const spark = (x, y) => model.spark(x / world.side, y / world.side, SPARK);

  function forgetCut() {
    cut = 0;
    loose = false;
    spiral = false;
  }

  /* What the finger has done to the waves: a stroke that has crossed none leaves no loose ends. Waves also break by
     themselves, beside words that change: only ends that appear near the stroke, soon after it, are the reader's. */
  function lookAtWaves() {
    if (seconds < nextLook) return;
    nextLook = seconds + LOOK;
    const [left, top, width, height] = figureBox('s4');
    calm = !model.fires(left / world.side, top / world.side, (left + width) / world.side, (top + height) / world.side);
    if (cut === 0 || spiral) return;
    if (loose) loose = model.hasLooseEnd();
    else loose = sinceCut < FRESH && model.hasLooseEnd([stroke[0] - NEAR, stroke[1] - NEAR, stroke[2] + NEAR, stroke[3] + NEAR]);
    spiral = loose && sinceCut > CURLED;
    if (loose) shocked = false;
  }

  /* The shock: every cell of the heart fires at once, whatever it was doing. */
  function defibrillate() {
    const fired = model.first;
    for (let i = 0; i < fired.length; i++) if (!outside?.[i]) fired[i] = Math.max(fired[i], SHOCK);
    shocked = shocked || spiral;
    forgetCut();
  }

  /* A new heart, not yet placed: placeHeart() lays it once the figure keeps still. */
  function startHeart() {
    place = null;
    asked = null;
    placedOn = '';
    if (active) world.lay();
  }

  const steps = createSteps('s4', LAST_STEP, (step, previousStep) => {
    if (step === 0 || previousStep === 0) {
      if (step > 0) startHeart();
      else if (active) world.lay();
    }
    showGuidance();
  });

  const undo = createUndo('s4', {
    steps,
    take: () => ({
      seconds, nextBeat, taps, lastTap, tappedAt, cut, sinceCut, stroke, loose, spiral, calm, nextLook, shocked, beats, lastBeat,
      place, asked, askedFor, outside, placedOn, world: world.keep(),
    }),
    put(kept) {
      if (!world.putBack(kept.world)) return;      // on a screen of another size nothing is kept (onStart)
      ({ seconds, nextBeat, taps, lastTap, tappedAt, cut, sinceCut, stroke, loose, spiral, calm, nextLook, shocked, beats, lastBeat } = kept);
      ({ place, asked, askedFor, outside, placedOn } = kept);
      showGuidance();
    },
  });

  /* Does a touch at this point, in pixels, do anything? Outside the heart there is nothing. */
  const touches = ({ x, y }) => !inHeart() || outside?.[Math.floor(y / world.side) * model.columns + Math.floor(x / world.side)] === 0;

  steps.move = (part, back) => {
    const spoilt = part === 2 && loose;    // on to the beat, with a spiral that hides it: the heart begins again
    steps.goTo(part);
    if ((!back && !spoilt) || part === 0) return;       // back to step 0, the grid has just been laid
    forgetCut();
    shocked = false;
    if (active) world.lay();
    showGuidance();
  };

  /* What the reader sees, what to do now and the key idea; "next" lights up once the step has been seen. */
  function showGuidance() {
    const step = steps.step;
    let line;                  // [what to see, what to do, key idea]
    if (step === 0) {
      line = spiral ? ['s4c2', 'doNext', 's4k'] : loose ? ['s4c1b', 's4dowatch']
        : taps > 0 ? ['s4c1', calm ? 's4do0' : 's4do1'] : ['s4c0', 's4do0'];
    } else if (step === 1) {
      line = ['s4c3', beats >= 2 ? 'doNext' : 's4dobeat', 's4k1'];
    } else if (step === 2) {
      line = ['s4c4', beats >= 2 ? 'doNext' : 's4dobeat', ''];
    } else if (step === 3) {
      line = spiral ? ['s4c6', 'doNext', 's4k2'] : loose ? ['s4c1b', 's4dowatch'] : ['s4c5', 's4do1'];
    } else {
      line = shocked ? ['s4c9', 'doGoOn', 's4k3'] : spiral ? ['s4c8', 's4doshock', 's4k2b'] : loose ? ['s4c1b', 's4dowatch'] : ['s4c7', 's4do1'];
    }
    if (fullView.full && line[1] === 'doGoOn') line[1] = 's4doleave';
    steps.guide(...line);
    const lead = line[1] === 'doNext';
    setHighlighted(steps.nextButton, lead);
    setVisible(shock, step === LAST_STEP);
    setHighlighted(shock, step === LAST_STEP && spiral);
    again.disabled = step === 0 && taps === 0 && cut === 0;
    setHighlighted(again, false);
  }

  world.listen(byId('s4').querySelector('.play'), (x, y) => {
    if (touches({ x, y })) undo.mark();
    spark(x, y);
    taps += 1;
    lastTap = [x, y];
    tappedAt = seconds;
  }, (from, to) => {
    if (touches(from) || touches(to)) undo.mark();
    const [ax, ay, bx, by] = [from.x, from.y, to.x, to.y].map((pixels) => pixels / world.side);
    model.cut(ax, ay, bx, by, CUT);
    const piece = [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
    stroke = cut === 0 || sinceCut > FRESH ? piece : piece.map((edge, i) => (i < 2 ? Math.min : Math.max)(edge, stroke[i]));
    cut += Math.hypot(to.x - from.x, to.y - from.y);
    sinceCut = 0;
    spiral = false;
  });
  again.addEventListener('click', () => {
    undo.mark();
    world.lay();
  });
  shock.addEventListener('click', () => {
    undo.mark();
    defibrillate();
  });

  /* The heart is laid once the figure has kept still: while the first paragraph folds away, the
     figure grows. Laying it again empties it, and the spiral would go with it: so once laid, the heart
     stays where it is until the screen changes size (on a computer, also until the whole screen is taken or left),
     whatever the captions and buttons do. */
  const screenNow = () => `${skin.width} ${skin.height}${computer.matches && fullView.full ? ' full' : ''}`;
  function placeHeart(dt) {
    if (placedOn === screenNow()) return;
    const wanted = heartFor(figureBox('s4'));
    const same = (a, b) => a && b && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1
      && Math.abs(a.zoom / b.zoom - 1) < 0.002;
    const near = (a, b) => b && Math.abs(a.zoom / b.zoom - 1) < RESIZED
      && Math.hypot(a.x - b.x, a.y - b.y) < MOVED;
    if (same(wanted, asked)) askedFor += dt;
    else [asked, askedFor] = [wanted, 0];
    if (askedFor < STILL) return;
    placedOn = screenNow();
    if (near(wanted, place)) return;
    if (place) undo.clear();           // the heart begins again somewhere else
    place = wanted;
    world.lay();
  }

  /* Where to cut the ring: a dashed line from the last spark outwards, towards the middle of the figure. It goes
     with the ring, which has to be crossed: where the ring has passed there is nothing to cut. */
  function showCut([x, y]) {
    const [middleX] = middle();
    const [left, , width] = figureBox('s4');
    const side = x > middleX ? -1 : 1;
    const room = side > 0 ? left + width - x : x - left;
    let ring = 0;            // pixels from the spark
    while (ring < room && !model.fires((x + side * ring) / world.side, y / world.side, (x + side * ring) / world.side, y / world.side)) ring += world.side;
    if (ring >= room - 20) return;
    const start = Math.max(14, ring - 68);
    const end = Math.min(start + 136, room);
    skin.dashes([[x + side * start, y], [x + side * end, y]]);
    skin.word(t('s4oncut'), x + side * (start + end) / 2, y - 24);
  }

  /* The heart's outline, and the point that beats: it glows when it sparks. */
  function drawHeart() {
    if (!place) return;
    const { marks } = skin;
    marks.save();
    tracePath(marks);
    marks.strokeStyle = 'rgba(254, 172, 158, 0.35)';
    marks.lineWidth = 1.5;
    marks.stroke();
    const [x, y] = toScreen(PACEMAKER);
    const glow = Math.max(0, 1 - (seconds - lastBeat) / 0.5);
    marks.fillStyle = `rgba(254, 172, 158, ${0.5 + 0.5 * glow})`;
    marks.beginPath();
    marks.arc(x, y, 4 + 4 * glow, 0, TAU);
    marks.fill();
    marks.restore();
  }

  steps.goTo(0);
  return {
    enter() {
      active = true;
      world.enter();
      showGuidance();
    },
    leave() {
      active = false;
      world.leave();
      fullView.leave();
    },
    draw(dt) {
      if (!world.active) return;
      if (skin.held) dt = 0;           // what has just been put back waits for the words
      seconds += dt;
      sinceCut += dt;
      if (inHeart()) {
        placeHeart(dt);
        if (place && seconds > nextBeat) {
          spark(...toScreen(PACEMAKER));
          nextBeat = seconds + HEART_BEAT;
          lastBeat = seconds;
          beats += 1;
        }
        world.draw(dt);
        drawHeart();
      } else {
        const [x, y] = middle();
        if (taps === 0 && cut === 0 && seconds > nextBeat) {
          spark(x, y);
          nextBeat = seconds + BEAT;
        }
        world.draw(dt);
        if (taps === 0 && cut === 0) skin.callOut(x, y, t('s4tap'), seconds);
        if (taps > 0 && !loose && !spiral && lastTap && seconds - tappedAt > 0.8) showCut(lastTap);
      }
      lookAtWaves();
      showGuidance();
    },
    translate: showGuidance,
    done: () => steps.step === LAST_STEP && shocked,
  };
}
