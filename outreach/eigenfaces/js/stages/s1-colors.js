/* Stage 1 · a face with sliders, then a colour with sliders: what a dimension is.
   Step 0  a face drawn with the pen and one slider, how far apart the eyes are: the face changes
   Step 1  a second slider, the smile, and next to the face a map: eyes across, smile up, the
           face a dot on it. A slider moves the dot one way only; dragging the dot moves the
           sliders. Key idea: each slider that moves on its own is a dimension
   Step 2  a third slider, the nose: the map opens into a box, which the reader turns by
           dragging, with a small face at each of its 8 corners, every slider at one end or
           the other. Key idea: a face is a point of this box
   Step 3  a screen does the same with colours: a swatch with its three numbers, three sliders
           (red, green, blue), and the colour as a point of a cube with its colour at each corner
   Step 4  is any point of these boxes not a colour, not a face? The reader asks for random
           points of the cube, then of the box of faces: a colour every time, a face every time
           (stage 3 asks the same of the space of photos, and gets static). Then free play.
           Key idea: any point of the box is a face

   The figure: the face, or the swatch, and the map or box, side by side or one above the
   other, whichever gives the box more room. In the box, the edge of a slider glows while the
   slider moves, and dashed lines go from the corner where every number is 0 to the point,
   along each edge in turn as far as its number: the point's address. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, fillRect, outlineRect, dot, label, pulseAt, textSize, labelWidth,
} from '../draw.js';
import {
  byId, setVisible, setHighlighted, pointerPosition, showKeyIdea, createSteps, onPointerMoves, refill,
} from '../dom.js';
import { t } from '../i18n.js';
import { drawFace } from './s1-face.js';
import { STARTING_TURN, fitBox, drawBox, labelBeside } from './s1-box.js';

const STEP_EYES = 0;
const STEP_SMILE = 1;
const STEP_NOSE = 2;
const STEP_COLOR = 3;
const STEP_PLAY = 4;

const BLUE = '#9DC4F5';   // the palette has no blue; this one reads well on the navy ground

/* The axes of the two spaces of the stage. The slider of an axis is the element of index.html
   with id 's1' + id, on a line with id 's1' + id + 'l'; its name is the text 's1' + id. */
const FACE_AXES = [
  { id: 'eyes', color: COLOR.a3 },
  { id: 'smile', color: COLOR.a1 },
  { id: 'nose', color: COLOR.a2 },
];
const COLOR_AXES = [
  { id: 'red', color: COLOR.a1 },
  { id: 'green', color: COLOR.a2 },
  { id: 'blue', color: BLUE },
];

/* The caption of each step, by what the reader should do next (see nextAction). */
const CAPTIONS = [
  { eyes: 's1c0', next: 's1c0b' },
  { smile: 's1c1', dot: 's1c1b', next: 's1c1c' },
  { nose: 's1c2', turn: 's1c2b', next: 's1c2c' },
  { red: 's1c3', green: 's1c3g', blue: 's1c3b', next: 's1c3d' },
  { color: 's1c4', coloragain: 's1c4b', face: 's1c4c', faceagain: 's1c4d', '': 's1c4e' },
];

const FOLLOW_PER_SECOND = 12;  // how fast the drawing follows a slider
const SLIDE_PER_SECOND = 5;    // how fast the face moves aside for the map
const OPEN_PER_SECOND = 2.5;   // how fast the map opens into a box
const GLOW_SECONDS = 1.2;      // an edge glows this long after its slider last moved
const TURN_PER_PX = 0.008;     // radians the box turns per px dragged
const MOST_PITCH = 1.3;        // radians the box may tip forwards or backwards
const TURN_SEEN = 60;          // px dragged after which the reader has turned the box
const FACE_SHARE = 0.36;       // the part of the figure, across or down, that the face takes…
const NARROW_FACE_SHARE = 0.26;   // … across, in a figure narrower than NARROW (a phone held
const NARROW = 480;            // upright, px): there the box is short of width
const COLOR_CORNER_ROOM = 28;  // px around a corner of the cube for its dot and its name
const HINT_ROOM = 26;          // px kept under the box for the line that says to drag it
const RANDOM_ENOUGH = 2;       // random points of a space after which "every time" is fair

function between(from, to, amount) {
  return from + (to - from) * amount;
}

/* A colour of the cube, [red, green, blue] each from 0 to 1, as CSS understands it. */
function cssColor(rgb) {
  const [red, green, blue] = rgb.map((value) => Math.round(255 * value));
  return `rgb(${red}, ${green}, ${blue})`;
}

export default function setup() {
  const view = openCanvas('c1');
  const { ctx, element: canvas } = view;
  const keyIdea = byId('s1key');
  const randomFaceButton = byId('s1randomface');
  const randomColorButton = byId('s1randomcolor');

  /* A space: its axes, each with its slider and the line that holds it; its point, as set by
     the sliders and as drawn (which follows the set one smoothly); and how its box is turned,
     which the reader changes. Each number of the point goes from 0 to 1: its slider's value
     over its max. The sliders start where index.html puts them. */
  function makeSpace(axes) {
    const withSliders = axes.map((axis) => ({
      ...axis,
      name: 's1' + axis.id,
      slider: byId('s1' + axis.id),
      line: byId('s1' + axis.id + 'l'),
    }));
    const set = withSliders.map(({ slider }) => Number(slider.value) / Number(slider.max));
    return { axes: withSliders, set, drawn: [...set], turn: { ...STARTING_TURN } };
  }
  const faces = makeSpace(FACE_AXES);
  const colors = makeSpace(COLOR_AXES);

  let opening = 0;      // the face's map: 0 a flat square (steps 0 and 1), 1 a box
  let aside = 0;        // 0: the face alone in the middle of the figure; 1: moved aside
  let freeView = 'color';   // step 4: the space on show, 'face' or 'color'
  let lit = { space: null, axis: -1, since: -Infinity };   // the slider moved last, and when
  let time = 0;         // seconds, the clock of the figure
  const done = new Set();   // done by the reader in this step: axis ids, 'dot', 'turn'
  const asked = { color: 0, face: 0 };   // random points asked for in this step, by space
  let dragging = '';    // '', 'dot' (step 1) or 'turn'
  let lastPointer = [0, 0];   // while turning: where the pointer was at the last move
  let turnedPx = 0;     // how far the reader has dragged to turn, in this step
  let map = null;       // the face's map as last drawn (a box of s1-box.js), for the pointer

  function showsColors() {
    return steps.step === STEP_COLOR || (steps.step === STEP_PLAY && freeView === 'color');
  }

  function spaceOnShow() {
    return showsColors() ? colors : faces;
  }

  /* Sets a number of a space and moves its slider to match. */
  function setNumber(space, index, value) {
    const { slider } = space.axes[index];
    slider.value = Math.round(value * Number(slider.max));
    space.set[index] = Number(slider.value) / Number(slider.max);
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: an axis id (move that slider), 'dot', 'turn', 'next',
     'color' or 'face' (ask for a random one; with 'again', one more), or '' for nothing in
     particular. */
  function nextAction(step) {
    if (step === STEP_EYES) return done.has('eyes') ? 'next' : 'eyes';
    if (step === STEP_SMILE) {
      if (!done.has('smile')) return 'smile';
      return done.has('dot') ? 'next' : 'dot';
    }
    if (step === STEP_NOSE) {
      if (!done.has('nose')) return 'nose';
      return done.has('turn') ? 'next' : 'turn';
    }
    if (step === STEP_COLOR) {
      const untouched = COLOR_AXES.find(({ id }) => !done.has(id));
      return untouched ? untouched.id : 'next';
    }
    for (const space of ['color', 'face']) {
      if (asked[space] < RANDOM_ENOUGH) return asked[space] ? space + 'again' : space;
    }
    return '';
  }

  function keyIdeaFor(step, action) {
    if (step === STEP_SMILE && action !== 'smile') return 's1k1';
    if (step === STEP_NOSE) return action === 'next' ? 's1k2' : 's1k1';
    if (step === STEP_COLOR && action === 'next') return 's1k3';
    if (step === STEP_PLAY) return action ? 's1k1' : 's1k4';
    return '';
  }

  /* Makes pulse the one control to touch next, and shows the key idea. Called every frame. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction(step);
    for (const axis of [...faces.axes, ...colors.axes]) {
      setHighlighted(axis.line, action === axis.id);
    }
    steps.lead(action === 'next' || (action === '' && steps.isLast()));
    setHighlighted(randomColorButton, action.startsWith('color'));
    setHighlighted(randomFaceButton, action.startsWith('face'));
    showKeyIdea(keyIdea, keyIdeaFor(step, action));
  }

  function showCaption() {
    const step = steps.step;
    let action = nextAction(step);
    // a colour asked for after the first random face: the colour is on show, the face is asked for afresh
    if (action === 'faceagain' && freeView === 'color') action = 'face';
    steps.say(t(CAPTIONS[step][action]));
  }

  /* The sliders of the space on show, as many as the step has; the buttons of step 4, the one
     for faces once the colours have answered. */
  function showControls() {
    const step = steps.step;
    let faceSliders = 0;
    if (step <= STEP_NOSE) faceSliders = step + 1;
    if (step === STEP_PLAY && freeView === 'face') faceSliders = 3;
    faces.axes.forEach((axis, index) => setVisible(axis.line, index < faceSliders));
    colors.axes.forEach((axis) => setVisible(axis.line, showsColors()));
    setVisible(randomColorButton, step === STEP_PLAY);
    setVisible(randomFaceButton, step === STEP_PLAY && asked.color >= RANDOM_ENOUGH);
    // from step 1 on, the reader drags on the figure: there, a drag must not scroll the page
    canvas.style.touchAction = step === STEP_EYES ? '' : 'none';
  }

  const steps = createSteps('s1', STEP_PLAY, (step) => {
    done.clear();
    asked.color = 0;
    asked.face = 0;
    turnedPx = 0;
    freeView = 'color';
    showControls();
  });

  /* ---------- pointer: dragging the dot of the map (step 1), turning the box ---------- */

  function isOverMap(x, y) {
    if (!map) return false;
    const reach = map.side / 2 + 16;
    return Math.abs(x - map.x) <= reach && Math.abs(y - map.y) <= reach;
  }

  /* Step 1: the map is a flat square, eyes across and smile up. */
  function moveDotTo(x, y) {
    setNumber(faces, 0, clamp((x - map.x) / map.side + 0.5, 0, 1));
    setNumber(faces, 1, clamp((map.y - y) / map.side + 0.5, 0, 1));
    done.add('dot');
  }

  function turnBy(acrossPx, downPx) {
    const { turn } = spaceOnShow();
    turn.yaw += acrossPx * TURN_PER_PX;
    turn.pitch = clamp(turn.pitch + downPx * TURN_PER_PX, -MOST_PITCH, MOST_PITCH);
    turnedPx += Math.hypot(acrossPx, downPx);
    if (turnedPx > TURN_SEEN) done.add('turn');
  }

  function canGrabAt(x, y) {
    if (steps.step === STEP_EYES) return false;
    return steps.step !== STEP_SMILE || isOverMap(x, y);
  }

  function onPointerDown(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (!canGrabAt(x, y)) return;
    if (steps.step === STEP_SMILE) {
      dragging = 'dot';
      moveDotTo(x, y);
    } else {
      dragging = 'turn';
      lastPointer = [x, y];
    }
    canvas.setPointerCapture(event.pointerId);   // the drag goes on outside the canvas
    canvas.style.cursor = 'grabbing';
    event.preventDefault();
  }

  function onPointerMove(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (dragging === 'dot') {
      moveDotTo(x, y);
    } else if (dragging === 'turn') {
      turnBy(x - lastPointer[0], y - lastPointer[1]);
      lastPointer = [x, y];
    } else {
      canvas.style.cursor = canGrabAt(x, y) ? 'grab' : '';
    }
  }

  function onPointerUp() {
    dragging = '';
    canvas.style.cursor = '';
  }

  /* ---------- step 4: a random point of a space, which then goes on show ---------- */

  function showRandom(space, spaceView) {
    space.axes.forEach((axis, index) => setNumber(space, index, Math.random()));
    freeView = spaceView;
    asked[spaceView] += 1;
    showControls();
  }

  /* ---------- drawing ---------- */

  /* The small faces at the corners of the map: half the height of the head, in px. */
  function cornerFaceUnit() {
    return clamp(Math.min(view.width, view.height) * 0.03, 7, 16);
  }

  /* How far, in px, what marks a corner of the box of a space reaches out from the corner. */
  function cornerRoomOf(space) {
    return space === faces ? 2.9 * cornerFaceUnit() : COLOR_CORNER_ROOM;
  }

  /* The box of a space in the middle of a region, as drawBox of s1-box.js takes it.
     opened: 0 a flat square, 1 a box (see fitBox there). */
  function boxOf(space, region, opened) {
    return {
      ...fitBox(region, cornerRoomOf(space), opened),
      yaw: space.turn.yaw * opened,
      pitch: space.turn.pitch * opened,
      depth: opened,
    };
  }

  /* Where things go: { faceRegion, boxRegion }, each { x, y, width, height }: the face or the
     swatch, and the map or box of `space`, with HINT_ROOM under it. The two go side by side
     or one above the other, whichever gives the box more room. In step 0 the face has the
     whole figure; `aside` slides it to its own part. */
  function computeLayout(space) {
    const { width, height } = view;
    const faceWidth = width * (width < NARROW ? NARROW_FACE_SHARE : FACE_SHARE);
    const faceHeight = height * FACE_SHARE;
    const sideBySide = {
      faceRegion: { x: 0, y: 0, width: faceWidth, height },
      boxRegion: { x: faceWidth, y: 0, width: width - faceWidth, height: height - HINT_ROOM },
    };
    const aboveBelow = {
      faceRegion: { x: 0, y: 0, width, height: faceHeight },
      boxRegion: { x: 0, y: faceHeight, width, height: height - faceHeight - HINT_ROOM },
    };
    const boxSide = ({ boxRegion }) => boxOf(space, boxRegion, 1).side;
    const layout = boxSide(sideBySide) >= boxSide(aboveBelow) ? sideBySide : aboveBelow;
    const whole = { x: 0, y: 0, width, height };
    for (const key of Object.keys(whole)) {
      layout.faceRegion[key] = between(whole[key], layout.faceRegion[key], aside);
    }
    return layout;
  }

  function axesToDraw(space) {
    return space.axes.map((axis) => ({ name: t(axis.name), color: axis.color }));
  }

  /* The look of the glow of the slider that moved last, for drawBox of s1-box.js. */
  function glowIn(space) {
    if (lit.space !== space) return { glowAxis: -1, glow: 0 };
    return { glowAxis: lit.axis, glow: clamp(1 - (time - lit.since) / GLOW_SECONDS, 0, 1) };
  }

  /* "Touch this" on the figure: a ring that pulses around the dot, and a label under it. */
  function drawDragHint(at) {
    const pulse = pulseAt(steps.seconds);
    stroke(ctx, { color: COLOR.a1, alpha: 0.4 + 0.6 * pulse, width: 2 }, () => {
      ctx.arc(at.x, at.y, 13 + 4 * pulse, 0, TAU);
    });
    label(ctx, t('s1dragme'), at.x, at.y + 34, { size: 14, color: COLOR.a1, align: 'center' });
  }

  /* "Touch this" on the figure: a label that pulses under the box, in its HINT_ROOM. */
  function drawTurnHint(boxRegion) {
    const alpha = 0.5 + 0.5 * pulseAt(steps.seconds);
    const bottom = boxRegion.y + boxRegion.height + HINT_ROOM;
    label(ctx, `↔ ${t('s1turnme')}`, boxRegion.x + boxRegion.width / 2, bottom - 8, {
      size: 15, color: COLOR.a1, align: 'center', alpha,
    });
  }

  /* The face, and from step 1 on its map, which opens into a box in step 2. */
  function drawFaces({ faceRegion, boxRegion }) {
    const unit = Math.min(faceRegion.height / 2.5, faceRegion.width / 2.2);
    const middleX = faceRegion.x + faceRegion.width / 2;
    drawFace(ctx, middleX, faceRegion.y + faceRegion.height / 2 + 0.06 * unit, unit, faces.drawn);
    if (steps.step === STEP_EYES) {
      map = null;
      return;
    }

    const cornerUnit = cornerFaceUnit();
    map = boxOf(faces, boxRegion, opening);
    const at = drawBox(ctx, map, {
      axes: axesToDraw(faces),
      ...glowIn(faces),
      point: faces.drawn,
      pointColor: COLOR.curve,
      pointName: t('s1thisface'),
      // the face with every slider at the corner's ends; while the map is flat, its corners
      // are the faces with the nose of the drawn face
      drawCorner: (corner, cornerAt, outward, alpha) => {
        const gap = 1.7 * cornerUnit;
        const nose = between(faces.drawn[2], corner[2], opening);
        drawFace(ctx, cornerAt.x + outward.x * gap, cornerAt.y + outward.y * gap, cornerUnit,
          [corner[0], corner[1], nose], alpha);
      },
    });

    const action = nextAction(steps.step);
    if (action === 'dot') drawDragHint(at);
    if (action === 'turn') drawTurnHint(boxRegion);
  }

  /* The swatch of the colour, and its three numbers in a column, under it or beside it:
     wherever the swatch comes out bigger. */
  function drawSwatch(region) {
    const SIZE = textSize(17);
    const LINE = SIZE * 1.3;  // px between the lines of the numbers
    const widest = Math.max(...colors.axes.map((axis) => labelWidth(ctx, t(axis.name), SIZE, true)));
    const digits = labelWidth(ctx, '255', SIZE, true);
    const NUMBERS_WIDTH = widest + digits + 12;   // px for the column of numbers
    const GAP = 20;           // px between the swatch and the numbers
    const MOST = 260;         // px, the largest swatch
    const sideAbove = Math.min(region.width * 0.8, region.height - 3 * LINE - GAP - 10, MOST);
    const sideBeside = Math.min(region.width - NUMBERS_WIDTH - GAP - 10, region.height * 0.8, MOST);
    const beside = sideBeside > sideAbove;
    const side = Math.max(0, beside ? sideBeside : sideAbove);
    const left = region.x + (region.width - side - (beside ? GAP + NUMBERS_WIDTH : 0)) / 2;
    const top = region.y + (region.height - side - (beside ? 0 : GAP + 3 * LINE)) / 2;
    fillRect(ctx, left, top, side, side, cssColor(colors.drawn));
    outlineRect(ctx, left, top, side, side, { color: COLOR.ink, alpha: 0.8, width: 1.5 });

    // each line: the name, right-aligned, and the number, left-aligned, at both sides of x
    const column = beside ? left + side + GAP : left + (side - NUMBERS_WIDTH) / 2;
    const x = Math.max(region.x, column) + widest + 6;
    const firstY = beside ? top + side / 2 - LINE : top + side + GAP + LINE * 0.5;
    colors.axes.forEach((axis, index) => {
      const look = { size: SIZE, exact: true, color: axis.color, alpha: 1, base: 'middle' };
      const y = firstY + LINE * index;
      label(ctx, t(axis.name), x - 6, y, { ...look, align: 'right' });
      label(ctx, `${Math.round(255 * colors.drawn[index])}`, x + 6, y, look);
    });
  }

  /* The swatch and the cube of colours. */
  function drawColors({ faceRegion, boxRegion }) {
    drawSwatch(faceRegion);
    const cube = boxOf(colors, boxRegion, 1);
    drawBox(ctx, cube, {
      axes: axesToDraw(colors),
      ...glowIn(colors),
      point: colors.drawn,
      pointColor: cssColor(colors.drawn),
      pointName: t('s1thiscolor'),
      // a dot of the corner's colour; the two ends of the cube, black and white, are named
      drawCorner: (corner, at, outward, alpha) => {
        dot(ctx, at.x, at.y, 8, COLOR.ink, alpha);
        dot(ctx, at.x, at.y, 6.5, cssColor(corner), alpha);
        let name = '';
        if (corner.every((value) => value === 0)) name = 's1black';
        if (corner.every((value) => value === 1)) name = 's1white';
        if (name) labelBeside(ctx, t(name), at, outward, 18, { size: 14, alpha: 0.9 * alpha });
      },
    });
  }

  function draw(dt) {
    time += dt;
    steps.seconds += dt;
    const step = steps.step;
    const follow = Math.min(1, FOLLOW_PER_SECOND * dt);
    for (const space of [faces, colors]) {
      space.drawn = space.drawn.map((value, index) => value + (space.set[index] - value) * follow);
    }
    aside += ((step >= STEP_SMILE ? 1 : 0) - aside) * Math.min(1, SLIDE_PER_SECOND * dt);
    opening += ((step >= STEP_NOSE ? 1 : 0) - opening) * Math.min(1, OPEN_PER_SECOND * dt);
    showCaption();
    showGuidance();
    clear(view);
    const space = spaceOnShow();
    const layout = computeLayout(space);
    if (space === colors) drawColors(layout);
    else drawFaces(layout);
  }

  /* ---------- start ---------- */

  for (const space of [faces, colors]) {
    space.axes.forEach((axis, index) => {
      axis.line.querySelector('.name').style.color = axis.color;   // as its edge in the figure
      axis.slider.addEventListener('input', () => {
        space.set[index] = Number(axis.slider.value) / Number(axis.slider.max);
        lit = { space, axis: index, since: time };
        done.add(axis.id);
      });
    });
  }
  randomFaceButton.addEventListener('click', () => showRandom(faces, 'face'));
  randomColorButton.addEventListener('click', () => showRandom(colors, 'color'));
  canvas.addEventListener('pointerdown', onPointerDown);
  onPointerMoves(canvas, onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  steps.undoes({
    draw,
    scene: () => (showsColors() ? 'color' : 'face'),
    get: () => ({
      points: [faces, colors].map(({ set, turn }) => ({ set, turn })), freeView, asked, done,
      quiet: { turnedPx },
    }),
    set(kept) {
      [faces, colors].forEach((space, index) => {
        kept.points[index].set.forEach((value, axis) => setNumber(space, axis, value));
        Object.assign(space.turn, kept.points[index].turn);
      });
      freeView = kept.freeView;
      Object.assign(asked, kept.asked);
      refill(done, kept.done);
      turnedPx = kept.quiet.turnedPx;
      lit = { space: null, axis: -1, since: -Infinity };
      onPointerUp();
      showControls();
    },
  });
  steps.goTo(STEP_EYES);

  return {
    view,
    draw,
    translate() {
      showCaption();
    },
  };
}
