/* Stage 5 · the cloud of faces, for real, and its long sides. Told step by step.
   Stage 4 found the long side of a cloud on a map of two dots. Here the same thing happens in
   three dimensions, with every person of the data as a small oval portrait (../cloud.js).
   Step 0  three neighbouring dots of the cheek, A, B and C: each face is a point of a box, as
           in stages 1 and 2. The cloud is a cigar again, from the black corner of the box to
           the white one, and the rest of the box is empty
   Step 1  with every dot of the photo there is no box to draw; the cloud glides to the places
           that its three longest sides give (the first three numbers of each face in
           ../faces.js). The reader goes inside: each oval is somebody's face
   Step 2  the three longest sides, three arrows through the middle of the cloud. The reader
           picks one: the cloud turns until that arrow goes from left to right, and the mean
           face walks along it, by itself or with a slider. Walking along an arrow changes a
           whole face: the light, how wide the face is, the forehead. Stage 6 paints these
           arrows as pictures

   The figure: the cloud on its own canvas (WebGL) and, over it, one for the box, the arrows,
   the names and the faces that walk. The camera and the fingers are those of ../cloud-view.js.
   In every step the caption gives one instruction, and the control it names pulses. */
import { TAU, clamp, smoothStep } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, outlineRect, arrow, label, pulseAt, textSize,
} from '../draw.js';
import {
  byId, setVisible, setPressed, setHighlighted, showKeyIdea, createSteps, refill,
} from '../dom.js';
import { t, setText } from '../i18n.js';
import { loadFaces } from '../faces.js';
import { turnAbout, combine } from '../cloud.js';
import { createCloudView, drawBand } from '../cloud-view.js';
import { drawPicture } from './s8-pictures.js';

const STEP_BOX = 0;
const STEP_ALL = 1;
const STEP_SIDES = 2;

const BOX = 9;                     // the side of the box of three dots, in the units of the cloud
const BOX_RANGE = 0.66;            // the brightness from one side of the box to the other: from
                                   // the darkest that a dot of the cheek gets to the lightest
const BOX_FAR = 21;                // the camera's distance that shows the whole box …
const CLOUD_FAR = 15;              // … and the whole cloud
const BOX_FACE = 0.3;              // height of a face in the box, in the units of the cloud …
const CLOUD_FACE = 0.36;           // … and in the cloud
const ENOUGH_TURN = 0.5;           // radians of dragging before the caption goes on
const REACH = 2.6;                 // an arrow goes this many spreads to each side of the middle
const WALK = 2.5;                  // the face walks this many spreads to each side
const WALK_STOPS = 20;             // places where the walking face stops, to each side
const WALK_WAIT = 1.2;             // seconds before the face sets off by itself …
const WALK_SECONDS = 6;            // … and that its walk there and back takes
const SHAPE = 0.8;                 // width / height of a face picture
const PAD = 10;

const DOT_NAMES = ['A', 'B', 'C'];
const AXIS_COLORS = [COLOR.a1, COLOR.a2, COLOR.a3];
const START_TURN = combine(turnAbout([1, 0, 0], 0.3), turnAbout([0, 1, 0], -0.55));
/* The turn that lays each of the three sides from left to right. */
const SIDE_TURNS = [
  [0, 0, 0, 1], [-0.5, -0.5, -0.5, 0.5], [0, Math.SQRT1_2, 0, Math.SQRT1_2],
];

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

export default function setup() {
  const view = openCanvas('c5');
  const { ctx, element: canvas } = view;
  const zoomControl = byId('s5zooml');
  const cloudView = createCloudView({
    cloudCanvas: byId('c5cloud'), canvas, zoomSlider: byId('s5zoom'),
  });
  const cloud = cloudView ? cloudView.cloud : null;

  const keyIdea = byId('s5key');
  const statusElement = byId('s5st');
  const allButton = byId('s5all');
  const sideButtons = [byId('s5side1'), byId('s5side2'), byId('s5side3')];
  const walkControl = byId('s5walkl');
  const walkSlider = byId('s5walk');

  let faces = null;
  let started = false;
  let failed = false;
  let dots = null;           // the three dots: { spot(coords), centre, axis, reach }; see useFaces
  let placedBy = '';         // what gives the places of the faces now: 'dots' or 'sides'
  let placedFor = 0;         // seconds since the places last changed
  let faceSize = BOX_FACE;
  let side = -1;             // step 2: the side on show, 0 to 2; -1 before the first
  const sidesSeen = new Set();   // the sides along which the face has walked
  let walked = 0;            // where the walking face is, -WALK_STOPS to WALK_STOPS
  let walkingAlone = null;   // seconds since the face set off by itself; null: the reader walks it

  /* ---------- the three dots ---------- */

  /* Where a face goes in the box: the brightness of its three dots, the middle of the box
     being the brightness of the mean face on all three. The brightness of a dot comes from the
     numbers of the face. */
  function describeDots() {
    const [ax, ay] = faces.pixelPairs.a;
    const places = [0, 1, 2].map((step) => ay * faces.width + ax + step);   // three in a row
    const rows = places.map((place) => (
      Float32Array.from({ length: faces.count }, (_, k) => faces.eigenface(k)[place])));
    const spot = (coords) => rows.map((row, axis) => {
      let brighter = 0;   // than the mean face
      for (let k = 0; k < row.length; k++) brighter += coords[k] * row[k];
      return BOX * clamp(brighter / BOX_RANGE, -0.5, 0.5);
    });

    // the long side of this cloud: its middle, its direction and how far the faces spread along it
    const spots = cloud.people().map((person) => spot(person.coords));
    const centre = [0, 1, 2].map((axis) => (
      spots.reduce((sum, place) => sum + place[axis], 0) / spots.length));
    let axis = [1, 1, 1];
    let spread = 0;
    for (let round = 0; round < 30; round++) {   // each round turns `axis` towards the long side
      const next = [0, 0, 0];
      for (const place of spots) {
        const along = place.reduce((sum, value, i) => sum + (value - centre[i]) * axis[i], 0);
        place.forEach((value, i) => { next[i] += along * (value - centre[i]); });
      }
      const length = Math.hypot(...next);
      spread = Math.sqrt(length / spots.length);
      axis = next.map((value) => value / length);
    }
    return { spot, centre, axis, reach: REACH * spread };
  }

  function placeBy(what) {
    if (placedBy === what) return;
    placedBy = what;
    placedFor = 0;
    if (what === 'dots') cloud.setSpots(dots.spot);
    else cloud.setTrio([0, 1, 2]);
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'turn' (on the figure), 'all', 'zoom', 'side0' … 'side2',
     'watch' (the face is walking), 'next', or ''. */
  function nextAction(step) {
    if (!faces) return '';
    if (step === STEP_BOX) return cloudView.turned < ENOUGH_TURN ? 'turn' : 'next';
    if (step === STEP_ALL) {
      if (placedBy === 'dots') return 'all';
      return cloudView.wentInside ? 'next' : 'zoom';
    }
    if (side >= 0 && !sidesSeen.has(side)) return 'watch';
    const unseen = [0, 1, 2].find((index) => !sidesSeen.has(index));
    return unseen === undefined ? 'next' : `side${unseen}`;
  }

  function captionOf(step) {
    if (!faces) return '';
    const action = nextAction(step);
    if (step === STEP_BOX) {
      return action === 'turn' ? t('s5c0')(cloud.people().length) : t('s5c0b');
    }
    if (step === STEP_ALL) return t({ all: 's5c1', zoom: 's5c1b', next: 's5c1c' }[action]);
    if (side < 0) return t('s5c2');
    let todo = t('s5c2done');
    if (action === 'watch') todo = t('s5c2watch');
    else if (action !== 'next') todo = t('s5c2other')(Number(action.slice(4)) + 1);
    return `${t(['s5c2a', 's5c2b', 's5c2c'][side])} | ${todo}`;
  }

  function showGuidance(step) {
    const action = nextAction(step);
    setHighlighted(allButton, action === 'all');
    setHighlighted(zoomControl, action === 'zoom');
    sideButtons.forEach((button, index) => {
      setHighlighted(button, action === `side${index}`);
      setPressed(button, side === index);
    });
    steps.lead(action === 'next');
    setVisible(allButton, step === STEP_ALL && placedBy === 'dots');
    setVisible(zoomControl, step === STEP_ALL && placedBy === 'sides');
    setVisible(walkControl, step === STEP_SIDES && side >= 0);

    let idea = '';
    if (step === STEP_BOX && action === 'next') idea = 's5k0';
    if (step === STEP_ALL && action === 'next') idea = 's5k1';
    if (step === STEP_SIDES && action === 'next') idea = 's5k2';
    showKeyIdea(keyIdea, idea);
  }

  /* Everything in its place for a step. */
  function arrange(step, previousStep) {
    const { wanted } = cloudView;
    wanted.target = [0, 0, 0];
    wanted.zoom = 0;
    side = -1;
    sidesSeen.clear();
    cloudView.still = false;
    cloudView.wentInside = false;   // going into the box is not going into the cloud of every dot
    // coming back from the sides, the cloud of step 1 is already the one of every dot
    placeBy(step === STEP_BOX || (step === STEP_ALL && previousStep < STEP_ALL) ? 'dots' : 'sides');
    if (step === STEP_BOX && previousStep !== STEP_ALL) wanted.turn = START_TURN;
  }

  const steps = createSteps('s5', STEP_SIDES, (step, previousStep) => {
    for (const button of sideButtons) setVisible(button, step === STEP_SIDES);
    if (faces) arrange(step, previousStep);
  });

  function showSide(index) {
    side = index;
    walked = 0;
    walkingAlone = calm.matches ? null : 0;
    walkSlider.value = '0';
    if (calm.matches) sidesSeen.add(index);
    Object.assign(cloudView.wanted, { turn: SIDE_TURNS[index], target: [0, 0, 0], zoom: 0 });
    cloudView.still = true;
  }

  /* The face that walks by itself: to the right end, to the left end, and back to the middle. */
  function walkAlone(dt) {
    if (walkingAlone === null) return;
    walkingAlone += dt;
    const share = clamp((walkingAlone - WALK_WAIT) / WALK_SECONDS, 0, 1);
    walked = Math.round(WALK_STOPS * Math.sin(TAU * share));
    walkSlider.value = String(Math.round(100 * walked / WALK_STOPS));   // the slider follows
    if (share === 1) {
      walkingAlone = null;
      sidesSeen.add(side);
    }
  }

  /* ---------- drawing ---------- */

  function line(from, to, style) {
    const [a, b] = [cloud.project(from), cloud.project(to)];
    if (!a || !b) return null;
    stroke(ctx, style, () => {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    });
    return [a, b];
  }

  /* An arrow of the cloud from one place to another, over a dark line so that it reads over
     the faces. Returns where its two ends are on the canvas. */
  function drawArrow(from, to, color, width, alpha = 1) {
    const ends = line(from, to, { color: COLOR.bg, width: width + 4, alpha: 0.55 * alpha, cap: 'round' });
    if (!ends) return null;
    ctx.save();
    ctx.globalAlpha = alpha;
    arrow(ctx, ends[0].x, ends[0].y, ends[1].x, ends[1].y, color, width);
    ctx.restore();
    return ends;
  }

  /* The box of three dots: its twelve edges; the three that start at the dark corner are the
     dots' own, each in its colour and with its name. `alpha` fades it out. */
  function drawBox(alpha) {
    const half = BOX / 2;
    const corner = (bits) => bits.map((bit) => (bit ? half : -half));
    for (let axis = 0; axis < 3; axis++) {
      for (const [u, v] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
        const from = [u, v];
        from.splice(axis, 0, 0);
        const to = [u, v];
        to.splice(axis, 0, 1);
        const own = u === 0 && v === 0;
        const ends = line(corner(from), corner(to), own
          ? { color: AXIS_COLORS[axis], width: 2.2, alpha }
          : { color: COLOR.ink, width: 1, alpha: 0.35 * alpha });
        if (own && ends && alpha > 0.5) {
          drawBand(view, t('s4brightness')(DOT_NAMES[axis]), ends[1].x, ends[1].y - 8, 13,
            AXIS_COLORS[axis]);
        }
      }
    }
    if (alpha <= 0.5) return;
    for (const [bits, key] of [[[0, 0, 0], 's5dark'], [[1, 1, 1], 's5light']]) {
      const spot = cloud.project(corner(bits));
      if (spot) drawBand(view, t(key), spot.x, spot.y + textSize(13) + 6, 13, COLOR.ink);
    }
  }

  /* In a corner, which dots the box is about: the mean face with the three dots marked. */
  function drawDots() {
    const height = clamp(view.height * 0.2, 70, 120);
    const width = height * SHAPE;
    drawPicture(ctx, faces.mean, faces, PAD, PAD, width, height);
    outlineRect(ctx, PAD, PAD, width, height, { color: COLOR.ink, width: 1, alpha: 0.5 });
    const [x, y] = faces.pixelPairs.a;
    const dot = Math.max(width / faces.width, 4);
    const left = PAD + (x + 1.5) * width / faces.width - 1.5 * dot;
    const top = PAD + (y + 0.5) * height / faces.height - dot / 2;
    AXIS_COLORS.forEach((color, index) => {
      outlineRect(ctx, left + index * dot, top, dot, dot, { color, width: 1.5 });
    });
    const nameY = PAD + height + textSize(13) + 2;
    let nameX = PAD;
    DOT_NAMES.forEach((name, index) => {
      label(ctx, name, nameX, nameY, { size: 15, color: AXIS_COLORS[index], alpha: 1 });
      nameX += textSize(15) * 1.1;
    });
  }

  /* Step 0: the long side of the cigar. */
  function drawCigarSide() {
    const { centre, axis, reach } = dots;
    const end = (sign) => centre.map((value, i) => value + sign * reach * axis[i]);
    const ends = drawArrow(end(-1), end(1), COLOR.curve, 2.4);
    if (!ends) return;
    drawBand(view, t('s4long'), (ends[0].x + ends[1].x) / 2, (ends[0].y + ends[1].y) / 2 - 14,
      14, COLOR.curve);
  }

  function drawDragHint() {
    const x = view.width / 2;
    const y = view.height - 32;
    const sway = calm.matches ? 0 : 26 * Math.sin(steps.seconds * 2);
    drawBand(view, t('s5dragme'), x, y, 15, COLOR.a1);
    stroke(ctx, { color: COLOR.a1, width: 2, alpha: 0.5 + 0.5 * pulseAt(steps.seconds) }, () => {
      ctx.arc(x + sway, y + 18, 6, 0, TAU);
    });
  }

  /* The mean face taken along a side: only that number changes. `stop`: see `walked`. */
  const walkingFaces = new Map();
  function walkingFace(k, stop) {
    const key = `${k},${stop}`;
    if (!walkingFaces.has(key)) {
      const coords = new Float32Array(faces.count);
      coords[k] = WALK * (stop / WALK_STOPS) * faces.spread[k];
      walkingFaces.set(key, faces.faceFrom(coords));
    }
    return walkingFaces.get(key);
  }

  /* How tall the faces at the bottom are: the two at the ends of the side, and the one that
     walks, larger, between them. */
  function stripHeight() {
    return clamp(Math.min(view.width * 0.3, view.height * 0.26), 84, 170);
  }

  /* Step 2: the three arrows; the one on show strong, with the place of the walking face on
     it, and at the bottom that face between the faces of the two ends. */
  function drawSides() {
    const end = (k, sign) => [0, 1, 2].map((axis) => (
      axis === k ? sign * REACH * faces.spread[k] : 0));
    for (let k = 0; k < 3; k++) {
      if (k === side) continue;
      const ends = drawArrow(end(k, -1), end(k, 1), AXIS_COLORS[k], 2, side < 0 ? 1 : 0.45);
      if (ends && side < 0) drawBand(view, `${k + 1}`, ends[1].x, ends[1].y - 10, 15, AXIS_COLORS[k]);
    }
    if (side < 0) return;
    const color = AXIS_COLORS[side];
    const ends = drawArrow(end(side, -1), end(side, 1), color, 2.8);
    const here = cloud.project(end(side, (WALK / REACH) * (walked / WALK_STOPS)));
    if (here) {
      stroke(ctx, { color: COLOR.bg, width: 6, alpha: 0.6 }, () => ctx.arc(here.x, here.y, 9, 0, TAU));
      stroke(ctx, { color: COLOR.curve, width: 2.6 }, () => ctx.arc(here.x, here.y, 9, 0, TAU));
    }

    const tall = stripHeight();
    const small = 0.62 * tall;
    const bottom = view.height - PAD;
    const picture = (stop, x, height, look) => {
      drawPicture(ctx, walkingFace(side, stop), faces, x, bottom - height, height * SHAPE, height);
      outlineRect(ctx, x, bottom - height, height * SHAPE, height, look);
    };
    picture(-WALK_STOPS, PAD, small, { color, width: 2 });
    picture(WALK_STOPS, view.width - PAD - small * SHAPE, small, { color, width: 2 });
    const middle = (view.width - tall * SHAPE) / 2;
    picture(walked, middle, tall, { color: COLOR.curve, width: 2.6 });
    if (ends) drawBand(view, t('s5side')(side + 1), ends[1].x, ends[1].y - 12, 15, color);
    // from the place on the arrow to its face
    if (here && here.y < bottom - tall - 16) {
      stroke(ctx, { color: COLOR.curve, width: 1, alpha: 0.8, dash: [5, 4] }, () => {
        ctx.moveTo(here.x, here.y + 9);
        ctx.lineTo(view.width / 2, bottom - tall);
      });
    }
  }

  function draw(dt) {
    steps.seconds += dt;
    placedFor += dt;
    const { step } = steps;
    clear(view);
    if (!cloud) {
      steps.say(t('s5nowebgl'));
      return;
    }
    if (step === STEP_SIDES && side >= 0) walkAlone(dt);
    steps.say(captionOf(step));
    showGuidance(step);
    if (!faces) {
      setText(statusElement, failed ? 's5nodata' : 'loading');
      return;
    }
    setText(statusElement, '');
    const inBox = placedBy === 'dots';
    const share = calm.matches ? 1 : 1 - Math.exp(-3.2 * dt);
    cloudView.far += ((inBox ? BOX_FAR : CLOUD_FAR) - cloudView.far) * share;
    faceSize += ((inBox ? BOX_FACE : CLOUD_FACE) - faceSize) * share;
    // the faces at the bottom of step 2 leave the cloud the room above them
    const lift = step === STEP_SIDES && side >= 0 ? (stripHeight() + PAD) / view.height : 0;
    cloudView.move(dt, lift);
    const light = smoothStep(steps.seconds + (step > 0 ? 1 : 0));   // out of the dark
    cloud.draw(dt, { size: faceSize, light });

    // the box is there while the faces are in it, and fades as they leave
    const boxAlpha = inBox ? smoothStep(placedFor) : 1 - smoothStep(placedFor);
    if (boxAlpha > 0.02) drawBox(boxAlpha);
    if (inBox) drawDots();
    if (step === STEP_BOX) {
      if (nextAction(step) === 'turn') drawDragHint();
      else drawCigarSide();
    }
    if (step === STEP_SIDES) drawSides();
  }

  /* ---------- start ---------- */

  function useFaces(loaded) {
    cloud.useFaces(loaded);
    faces = loaded;
    dots = describeDots();
    cloudView.far = BOX_FAR;
    cloudView.wanted.turn = START_TURN;
    cloud.camera.turn = START_TURN;
    steps.begins();
    arrange(steps.step, -1);
  }

  function startLoading() {
    if (!cloud || (started && !failed)) return;
    started = true;
    failed = false;
    loadFaces().then(useFaces, () => { failed = true; });
  }

  allButton.addEventListener('click', () => { if (faces) placeBy('sides'); });
  sideButtons.forEach((button, index) => button.addEventListener('click', () => {
    if (faces) showSide(index);
  }));
  walkSlider.addEventListener('input', () => {
    if (!faces || side < 0) return;
    walkingAlone = null;
    walked = Math.round(Number(walkSlider.value) * WALK_STOPS / 100);
    sidesSeen.add(side);
  });

  steps.undoes({
    draw,
    scene: () => `side ${side}`,
    get: () => ({ view: cloudView && cloudView.kept(), placedBy, side, sidesSeen, walked, walkingAlone }),
    set(kept) {
      if (!faces) return;
      placeBy(kept.placedBy);
      cloudView.putBack(kept.view);
      ({ side, walked, walkingAlone } = kept);   // a face that was walking by itself goes on
      refill(sidesSeen, kept.sidesSeen);
      walkSlider.value = String(Math.round(100 * walked / WALK_STOPS));
    },
  });
  steps.goTo(STEP_BOX);

  return { view, draw, enter: startLoading };
}
