/* Stage 2 · a photo is many numbers; a face is a point, told step by step.
   Step 0  a real face: the reader zooms in until its dots show as little squares, each with
           its number inside (how light it is, 0 black … 255 white), and drags the photo to
           move around it
   Step 1  each dot has a slider of its own: the reader moves the one of the marked dot, taps
           another dot and moves its slider; each dot changes without the others. Key idea:
           each dot is a dimension
   Step 2  zoomed all the way out: the photo is 64 dots wide and 80 tall, about 5000 dots,
           about 5000 dimensions
   Step 3  three dots of the face get a slider each, and the face is a point of the box of
           stage 1, with a 3-dot photo at each corner; the other dots are directions that do
           not fit in a drawing. Key idea: a face is a point in a space of about 5000
           dimensions. No "next" here: a button adds another face, and pulses once a slider
           has moved
   Step 4  another face (the other of the two that stage 3 blends) is another point of the
           box, and a slider takes a point from one face to the other (the slider of stage 3:
           the same two names at its ends, the same click into its middle). In the middle it is
           the average of the two: on each dot, the number in the middle. Key idea: the
           average of two faces is the point halfway between them. Stage 3 does the same with
           every dot of the photos

   Two figures. Steps 3 and 4: the face, or the two, and the box, side by side or one above
   the other, whichever gives the box more room; the box is drawn by s1-box.js, as in stage 1.
   The other steps:
   the whole photo, small, at the left, with a frame on the part that the large view at the
   right enlarges, as the sound page shows a piece of a recording.

   The faces are real photos, cut out and lined up by the data build (samples in ../faces.js).
   The reader changes a copy of the photo, and every step starts from the photo as it is. */
import { TAU, clamp, seededRandom } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, fillRect, outlineRect, pencilLine, arrow, dot, label,
  labelWidth, pulseAt,
} from '../draw.js';
import {
  byId, setVisible, setHighlighted, pointerPosition, showKeyIdea, createSteps, seeAndDo,
  clickIntoMiddle, onPointerMoves, refill,
} from '../dom.js';
import { t } from '../i18n.js';
import { loadFaces } from '../faces.js';
import { STARTING_TURN, fitBox, project, drawBox, labelBeside } from './s1-box.js';

const STEP_ZOOM = 0;
const STEP_DOT = 1;
const STEP_COUNT = 2;
const STEP_POINT = 3;
const STEP_MEAN = 4;

const WHITE = 255;   // the number of a white dot; a black one is 0
const OTHER_FACE = 'Tiger Woods';   // step 4: the other face, if the data has it; stage 3
                                    // blends the same two people
const MIX_MIDDLE = [0.4, 0.6];   // step 4: let go between these, the slider between the two
                                 // faces clicks into its middle, as stage 3's

/* The three sliders of step 3. The slider of an axis is the element of index.html with
   id 's2' + id, on a line with id 's2' + id + 'l'; its name is the text 's2' + id. */
const DOT_AXES = [
  { id: 'dot1', color: COLOR.a1 },
  { id: 'dot2', color: COLOR.a2 },
  { id: 'dot3', color: COLOR.a3 },
];
const MARK_COLOR = COLOR.a1;        // the marked dot, and the name of its slider
const FRAME_COLOR = COLOR.curve;    // the frame on the whole photo, and the measures of step 2

/* The large view */
const ZOOM_STEPS = 100;        // the zoom slider goes from 0 (far) to this (close)
const FIT_SHARE = 0.86;        // fully zoomed out, the photo takes this much of the view
const CLOSEST_DOTS = 7;        // fully zoomed in, about this many dots fit across the view
const NUMBERS_FROM = 22;       // px per dot from which the numbers start to show…
const NUMBERS_FULL = 30;       // … and from which they show fully
const GRID_FROM = 4;           // px per dot from which lines between the dots start to show…
const GRID_FULL = 14;          // … and from which they show fully
const LIGHT_DOT = 0.55;        // the number of a dot lighter than this is written dark
const GESTURE_STARTS = 6;      // px a pointer must move before a press counts as a drag
const DRAG_SEEN = 40;          // px dragged after which the reader has moved around the photo

/* Layout */
const LABEL_ROOM = 22;         // px above a figure for its name
const HINT_ROOM = 24;          // px under the large view for "drag the photo", "tap a dot"
const GAP = 24;                // px between the whole photo and the large view
const PHOTO_SHARE = 0.36;      // steps 3 and 4: the part of the figure, across or down, that
                               // the photos take; the box has the rest…
const NARROW_PHOTO_SHARE = 0.28;   // … across, in a figure narrower than NARROW (a phone held
const NARROW = 480;            // upright, px): there the box is short of width
const FAN_NAME_ROOM = 14;      // step 3: px under the box for the name of the fan
const NAME_ROOM = 22;          // px under a photo for the name of the person
const MEASURE_HALF_WIDTH = 9;  // step 2: px from a measure to the edge of its text

const FOLLOW_PER_SECOND = 10;  // how fast the drawing follows a slider or a move
const GLOW_SECONDS = 1.2;      // an edge of the box glows this long after its slider moved
const TURN_PER_PX = 0.008;     // radians the box turns per px dragged
const MOST_PITCH = 1.3;        // radians the box may tip forwards or backwards
const FAN_COUNT = 26;          // step 3: faint directions drawn besides the box's three
const END_COLOR = COLOR.ink;   // step 4: the two faces in the box, and their names
const NAMED_ENDS_FROM = 200;   // step 4: px of side from which the box has room for the names

function isInside(region, x, y) {
  return x >= region.x && x <= region.x + region.width
    && y >= region.y && y <= region.y + region.height;
}

/* Step 3: the directions besides the box's three, drawn faint from the corner where every
   number is 0. Each is a mix of the three axes with at least one of them taken backwards, so
   that it leaves the box; reach: how long it is drawn, in sides of the box. */
function makeFan() {
  const random = seededRandom(5);
  const fan = [];
  while (fan.length < FAN_COUNT) {
    const mix = [random(), random(), random()].map((value) => 2 * value - 1);
    if (mix.some((amount) => amount < 0)) fan.push({ mix, reach: 0.4 + 0.4 * random() });
  }
  return fan;
}
const FAN = makeFan();

export default function setup() {
  const view = openCanvas('c2');
  const { ctx, element: canvas } = view;
  const keyIdea = byId('s2key');
  const zoomLine = byId('s2zooml');
  const zoomSlider = byId('s2zoom');
  const markedLine = byId('s2markedl');
  const markedSlider = byId('s2marked');
  const addButton = byId('s2add');
  const mixLine = byId('s2mixl');
  const mixSlider = byId('s2mix');
  const dotAxes = DOT_AXES.map((axis) => ({
    ...axis,
    name: 's2' + axis.id,
    slider: byId('s2' + axis.id),
    line: byId('s2' + axis.id + 'l'),
  }));

  let faces = null;          // the face data, once loaded (see ../faces.js)
  let loadFailed = false;
  let photo = null;          // the dots of the face on show as they are now, each 0..1,
                             // row by row from the top
  const picture = document.createElement('canvas');   // the photo, one pixel per dot
  let other = null;          // step 4: the other face, one of faces.samples
  const otherPicture = document.createElement('canvas');   // its photo, one pixel per dot

  // step 3: the box
  let markedDots = [];       // the three dots of the face that have the sliders, [x, y]
  let pointDrawn = [0, 0, 0];   // the point of the box, following their numbers (0 to 1)
  const turn = { ...STARTING_TURN };
  let lit = { axis: -1, since: -Infinity };   // the slider of the box moved last, and when
  const corners = {};        // where each corner of the box fell when last drawn, by its
                             // numbers: '000', '100', …; for the fan
  let mix = 0;               // step 4: from 0 (the other face) to 1 (the face on show), as
                             // the slider of stage 3 goes
  let sawMean = false;       // step 4: the reader has left the slider in the middle
  let atMean = false;        // step 4: … and it is there since it was last let go

  // the large view
  let zoomSet = 0;           // from 0 (the whole photo) to 1 (closest), as the slider says
  let zoomDrawn = 0;         // follows zoomSet smoothly
  let aim = [0, 0];          // the place [x, y], in dots, that the view heads for
  let aimDrawn = [0, 0];     // follows aim smoothly
  let marked = null;         // the marked dot, [x, y]; null for none
  let countShown = 0;        // step 2: how much the measures of the photo show, 0 to 1

  let time = 0;              // seconds, the clock of the figure
  const done = new Set();    // done by the reader in this step: axis ids, 'drag', 'mix', 'numbers'
                             // (step 0: they have shown), 'count' (step 2: it has shown)
  const dotsSet = new Map();   // the numbers (0..1) that the reader has given to dots, by index
  const changedDots = new Set();   // step 1: the dots the reader has changed, as indices
  let draggedPx = 0;         // how far the reader has dragged the photo, in this step
  let dragging = '';         // '', 'turn', 'overview' or 'large'
  let press = null;          // while the pointer is down on the large view: { x, y, moved }
  let lastPointer = [0, 0];
  let lastLayout = null;     // the layout of the last frame with the large view, for the pointer
  let lastView = null;       // the large view of that frame (see largeView); null in the
                             // steps with the box

  /* ---------- the photo ---------- */

  /* The face on show. */
  function sample() {
    return faces.samples[0];
  }

  function indexOf([x, y]) {
    return y * faces.width + x;
  }

  function isDot([x, y]) {
    return x >= 0 && y >= 0 && x < faces.width && y < faces.height;
  }

  function numberOf(at) {
    return Math.round(WHITE * photo[indexOf(at)]);
  }

  /* Copies a photo (its dots, each 0..1) into a canvas, one pixel per dot. */
  function paintPicture(pixels, into) {
    const pictureCtx = into.getContext('2d');
    const image = pictureCtx.createImageData(faces.width, faces.height);
    pixels.forEach((value, index) => {
      const level = Math.round(WHITE * value);
      image.data.set([level, level, level, 255], 4 * index);
    });
    pictureCtx.putImageData(image, 0, 0);
  }

  function restorePhoto() {
    photo = sample().pixels.slice();
    dotsSet.clear();
    paintPicture(photo, picture);
  }

  function setDot(at, value) {
    photo[indexOf(at)] = value;
    dotsSet.set(indexOf(at), value);
    paintPicture(photo, picture);
  }

  /* The slider of the marked dot shows the number of that dot. */
  function showMarkedNumber() {
    if (faces && marked) markedSlider.value = numberOf(marked);
  }

  /* The sliders of step 3 show the numbers of their dots. */
  function showDotNumbers() {
    markedDots.forEach((at, index) => {
      dotAxes[index].slider.value = numberOf(at);
    });
  }

  /* The numbers of the three dots that have the sliders of step 3, each 0 to 1, in a photo. */
  function markedNumbers(pixels = photo) {
    return markedDots.map((at) => pixels[indexOf(at)]);
  }

  /* Step 4: the point of the box that the slider between the two faces says. */
  function mixedNumbers() {
    const to = markedNumbers();
    return markedNumbers(other.pixels).map((from, index) => from + (to[index] - from) * mix);
  }

  /* About how many dots a photo has, rounded to the thousand. */
  function aboutDotCount() {
    return Math.round(faces.width * faces.height / 1000) * 1000;
  }

  /* ---------- the large view: where things go ---------- */

  /* Where things go in the steps with the large view: the whole photo, small, at the left
     (overview, with its px per dot), and the large view at the right (large). */
  function zoomLayout() {
    const { width, height } = view;
    const overviewWidth = clamp(width * 0.2, 64, 140);
    return {
      overview: {
        x: 0,
        y: LABEL_ROOM,
        width: overviewWidth,
        height: faces.height * overviewWidth / faces.width,
        scale: overviewWidth / faces.width,
      },
      large: {
        x: overviewWidth + GAP,
        y: LABEL_ROOM,
        width: width - overviewWidth - GAP,
        height: height - LABEL_ROOM - HINT_ROOM,
      },
    };
  }

  /* px per dot in the large view: from fit, with the whole photo in view, to closest. */
  function scaleRange(large) {
    const fit = FIT_SHARE * Math.min(large.width / faces.width, large.height / faces.height);
    const closest = Math.max(2 * fit, NUMBERS_FULL + 6, Math.min(large.width, large.height)
      / CLOSEST_DOTS);
    return { fit, closest };
  }

  function scaleAt(zoom, { fit, closest }) {
    return fit * (closest / fit) ** zoom;
  }

  /* The zoom from which the numbers of the dots show fully. */
  function zoomShowingNumbers(large) {
    const { fit, closest } = scaleRange(large);
    return clamp(Math.log((NUMBERS_FULL + 1) / fit) / Math.log(closest / fit), 0, 1);
  }

  /* The place [x, y], in dots, at the middle of the large view when it heads for `place` at
     this scale: as near `place` as the view can be without showing past an edge of the photo
     (or the middle of the photo, along a side where all of it is in view). */
  function centreFor(place, scale, large) {
    const size = [faces.width, faces.height];
    const half = [large.width / 2 / scale, large.height / 2 / scale];
    return place.map((value, axis) => (size[axis] <= 2 * half[axis]
      ? size[axis] / 2
      : clamp(value, half[axis], size[axis] - half[axis])));
  }

  /* The large view as drawn now: its region, its px per dot (scale), and where the top left
     corner of the photo falls (originX, originY). */
  function largeView(large) {
    const scale = scaleAt(zoomDrawn, scaleRange(large));
    const [middleX, middleY] = centreFor(aimDrawn, scale, large);
    return {
      ...large,
      scale,
      originX: large.x + large.width / 2 - middleX * scale,
      originY: large.y + large.height / 2 - middleY * scale,
    };
  }

  function dotAt(large, x, y) {
    const at = [
      Math.floor((x - large.originX) / large.scale),
      Math.floor((y - large.originY) / large.scale),
    ];
    return isDot(at) ? at : null;
  }

  function numbersShown() {
    return lastView !== null && lastView.scale >= NUMBERS_FULL;
  }

  function isZoomedOut() {
    return zoomSet === 0 && zoomDrawn === 0;
  }

  function setZoom(zoom) {
    zoomSet = zoom;
    zoomSlider.value = Math.round(zoom * ZOOM_STEPS);
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: an axis id or 'dots' (move that slider, or one of the
     three), 'zoom', 'drag', 'marked' (move the slider of the marked dot), 'tap', 'add' (press
     the button that adds a face), 'mix' (move the slider between the two faces), 'next', or
     '' for nothing in particular. */
  function nextAction(step) {
    if (!faces) return '';
    if (step === STEP_ZOOM) {
      if (done.has('numbers') && done.has('drag')) return 'next';
      return numbersShown() ? 'drag' : 'zoom';
    }
    if (step === STEP_DOT) {
      if (changedDots.size === 0) return 'marked';
      if (changedDots.size > 1) return 'next';
      return changedDots.has(indexOf(marked)) ? 'tap' : 'marked';
    }
    if (step === STEP_COUNT) return done.has('count') ? 'next' : 'zoom';
    if (step === STEP_POINT) return dotAxes.some(({ id }) => done.has(id)) ? 'add' : 'dots';
    return sawMean ? '' : 'mix';
  }

  function keyIdeaFor(step, action) {
    if (step === STEP_DOT && action === 'next') return 's2k1';
    if (step === STEP_POINT && action === 'add') return 's2k2';
    if (step === STEP_MEAN) return sawMean ? 's2k3' : 's2k2';
    return '';
  }

  /* Makes pulse the one control to touch next, and shows the key idea. Called every frame. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction(step);
    for (const axis of dotAxes) {
      setHighlighted(axis.line, action === axis.id || action === 'dots');
    }
    setHighlighted(zoomLine, action === 'zoom');
    setHighlighted(markedLine, action === 'marked');
    setHighlighted(mixLine, action === 'mix');
    const leads = steps.lead(action === 'add' || action === 'next'
      || (action === '' && steps.isLast()));
    // the button that adds a face is the way on from the box: there from the start of the step,
    // it pulses once a slider has moved
    setVisible(addButton, step === STEP_POINT);
    setHighlighted(addButton, step === STEP_POINT && leads);
    showKeyIdea(keyIdea, keyIdeaFor(step, action));
  }

  function captionFor(step, action) {
    if (!faces) return t(loadFailed ? 's2nodata' : 'loading');
    if (step === STEP_ZOOM) {
      if (action === 'zoom') return t('s2c0')(sample().name);
      if (action === 'drag') return t('s2c0b');
      return numbersShown() ? t('s2c0c') : seeAndDo(t('s2c0')(sample().name), t('s2c0c'));
    }
    if (step === STEP_DOT) {
      if (changedDots.size === 0) return t('s2c1');
      if (action === 'tap') return t('s2c1b');
      return t(action === 'marked' ? 's2c1c' : 's2c1d');
    }
    if (step === STEP_COUNT) {
      if (action === 'zoom') return t('s2c2');
      return t('s2c2b')(faces.width, faces.height, aboutDotCount());
    }
    if (step === STEP_POINT) {
      return action === 'dots' ? t('s2c3') : t('s2c3b')(aboutDotCount());
    }
    if (sawMean) {
      const [from, to] = [other.pixels, photo].map((pixels) => Math.round(WHITE
        * pixels[indexOf(markedDots[0])]));
      const text = t('s2c4c')(from, to, Math.round((from + to) / 2));
      return atMean ? text : seeAndDo(t('s2c4b'), text);
    }
    return t(done.has('mix') ? 's2c4b' : 's2c4');
  }

  function showCaption() {
    const step = steps.step;
    steps.say(captionFor(step, nextAction(step)));
  }

  function showControls(step) {
    for (const { line } of dotAxes) setVisible(line, step === STEP_POINT);
    setVisible(zoomLine, step < STEP_POINT);
    setVisible(markedLine, step === STEP_DOT);
    setVisible(mixLine, step === STEP_MEAN);
    // from the box to the other face the reader goes with the button that adds it
    setVisible(steps.nextButton, step !== STEP_POINT);
  }

  /* Readies the figure for a step that has just begun. comingForward: the reader comes from
     an earlier step (or the faces have just loaded). */
  function prepareStep(step, comingForward) {
    if (!faces) return;
    restorePhoto();
    const { large } = zoomLayout();
    if (step === STEP_ZOOM && comingForward) {
      setZoom(0);
      aim = [...faces.template.left];   // zooming in heads for an eye
    }
    if (step === STEP_DOT) setZoom(Math.max(zoomSet, zoomShowingNumbers(large)));
    if (step === STEP_DOT) {
      const scale = scaleAt(zoomSet, scaleRange(large));
      marked = centreFor(aim, scale, large).map(Math.floor);
    }
    if (step === STEP_POINT) {
      showDotNumbers();
      pointDrawn = markedNumbers();
    }
    if (step === STEP_MEAN) {
      mix = 0;
      mixSlider.value = 0;
      pointDrawn = mixedNumbers();
    }
    showMarkedNumber();
  }

  const steps = createSteps('s2', STEP_MEAN, (step, previousStep) => {
    done.clear();
    sawMean = false;
    atMean = false;
    changedDots.clear();
    draggedPx = 0;
    lit = { axis: -1, since: -Infinity };
    showControls(step);
    prepareStep(step, previousStep < step);
  });

  /* ---------- pointer: turning the box, moving around the photo, tapping a dot ---------- */

  function canTurn() {
    return steps.step >= STEP_POINT && faces !== null;
  }

  function canTap() {
    return steps.step === STEP_DOT;
  }

  function isZoomedIn() {
    return lastView !== null && lastView.scale > 1.05 * scaleRange(lastView).fit;
  }

  function turnBy(acrossPx, downPx) {
    turn.yaw += acrossPx * TURN_PER_PX;
    turn.pitch = clamp(turn.pitch + downPx * TURN_PER_PX, -MOST_PITCH, MOST_PITCH);
  }

  function countDrag(px) {
    if (!isZoomedIn()) return;
    draggedPx += px;
    if (draggedPx > DRAG_SEEN) done.add('drag');
  }

  /* Drags the photo in the large view by this many px. */
  function moveBy(acrossPx, downPx) {
    const { scale } = lastView;
    const [middleX, middleY] = centreFor(aimDrawn, scale, lastView);
    aim = centreFor([middleX - acrossPx / scale, middleY - downPx / scale], scale, lastView);
    aimDrawn = [...aim];
    countDrag(Math.hypot(acrossPx, downPx));
  }

  /* A press on the whole photo: the large view heads for that place. */
  function aimAtOverview(x, y) {
    const { overview } = lastLayout;
    const place = [(x - overview.x) / overview.scale, (y - overview.y) / overview.scale];
    aim = [clamp(place[0], 0, faces.width), clamp(place[1], 0, faces.height)];
  }

  function tapDot(x, y) {
    const at = dotAt(lastView, x, y);
    if (!at) return;
    marked = at;
    showMarkedNumber();
  }

  function cursorAt(x, y) {
    if (canTurn()) return 'grab';
    if (!lastView) return '';
    if (isInside(lastLayout.overview, x, y)) return 'pointer';
    if (!isInside(lastView, x, y)) return '';
    if (canTap() && dotAt(lastView, x, y)) return 'pointer';
    return isZoomedIn() ? 'grab' : '';
  }

  function onPointerDown(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (canTurn()) {
      dragging = 'turn';
    } else if (!lastView) {
      return;
    } else if (isInside(lastLayout.overview, x, y)) {
      dragging = 'overview';
      aimAtOverview(x, y);
    } else if (isInside(lastView, x, y)) {
      dragging = 'large';
      press = { x, y, moved: false };
    } else {
      return;
    }
    lastPointer = [x, y];
    canvas.setPointerCapture(event.pointerId);   // the drag goes on outside the canvas
    event.preventDefault();
  }

  function onPointerMove(event) {
    const [x, y] = pointerPosition(canvas, event);
    const acrossPx = x - lastPointer[0];
    const downPx = y - lastPointer[1];
    lastPointer = [x, y];
    if (dragging === 'turn') {
      turnBy(acrossPx, downPx);
    } else if (dragging === 'overview') {
      aimAtOverview(x, y);
      countDrag(Math.hypot(acrossPx, downPx));
    } else if (dragging === 'large') {
      if (Math.hypot(x - press.x, y - press.y) >= GESTURE_STARTS) press.moved = true;
      if (press.moved) moveBy(acrossPx, downPx);
    } else {
      canvas.style.cursor = cursorAt(x, y);
    }
  }

  function onPointerUp() {
    if (dragging === 'large' && !press.moved && canTap()) tapDot(press.x, press.y);
    dragging = '';
    press = null;
  }

  /* A drag on the figure turns the box, or moves around the zoomed photo: there, a drag must
     not scroll the page. */
  function updateTouchAction() {
    const wanted = canTurn() || (lastView !== null && zoomSet > 0) ? 'none' : '';
    if (canvas.style.touchAction !== wanted) canvas.style.touchAction = wanted;
  }

  /* ---------- drawing: the photo ---------- */

  /* A photo with its top left corner at (originX, originY), `scale` px per dot, inside
     `region` only: each dot a square of its grey; lines between the dots once they are big
     enough to show them; and in each dot its number, once it fits. The photo is the one on
     show, or the one with these dots (pixels), painted in this canvas (painted). */
  function drawPhoto(originX, originY, scale, region, pixels = photo, painted = picture) {
    const across = faces.width * scale;
    const down = faces.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(region.x, region.y, region.width, region.height);
    ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(painted, originX, originY, across, down);

    // the dots in the region: columns firstX to lastX, rows firstY to lastY
    const firstX = Math.max(0, Math.floor((region.x - originX) / scale));
    const lastX = Math.min(faces.width - 1,
      Math.floor((region.x + region.width - originX) / scale));
    const firstY = Math.max(0, Math.floor((region.y - originY) / scale));
    const lastY = Math.min(faces.height - 1,
      Math.floor((region.y + region.height - originY) / scale));

    const gridAlpha = clamp((scale - GRID_FROM) / (GRID_FULL - GRID_FROM), 0, 1);
    if (gridAlpha > 0) {
      stroke(ctx, { color: COLOR.bg, alpha: 0.8 * gridAlpha, width: 1 }, () => {
        for (let x = firstX; x <= lastX + 1; x++) {
          ctx.moveTo(originX + x * scale, originY + firstY * scale);
          ctx.lineTo(originX + x * scale, originY + (lastY + 1) * scale);
        }
        for (let y = firstY; y <= lastY + 1; y++) {
          ctx.moveTo(originX + firstX * scale, originY + y * scale);
          ctx.lineTo(originX + (lastX + 1) * scale, originY + y * scale);
        }
      });
    }

    const numbersAlpha = clamp((scale - NUMBERS_FROM) / (NUMBERS_FULL - NUMBERS_FROM), 0, 1);
    if (numbersAlpha > 0) {
      const size = Math.min(22, 0.36 * scale);
      for (let y = firstY; y <= lastY; y++) {
        for (let x = firstX; x <= lastX; x++) {
          const value = pixels[indexOf([x, y])];
          label(ctx, `${Math.round(WHITE * value)}`, originX + (x + 0.5) * scale,
            originY + (y + 0.5) * scale, {
            size,
            color: value > LIGHT_DOT ? COLOR.bg : COLOR.ink,
            align: 'center',
            base: 'middle',
            alpha: numbersAlpha,
          });
        }
      }
    }
    outlineRect(ctx, originX, originY, across, down, { color: COLOR.ink, alpha: 0.6, width: 1.2 });
    ctx.restore();
  }

  /* The name of a person under their photo, drawn in `region`; one word per line if it does
     not fit on one. */
  function drawName(region, align = 'left', { name } = sample()) {
    const fitsOnOneLine = labelWidth(ctx, name, 12) <= region.width + GAP - 6;
    const x = align === 'center' ? region.x + region.width / 2 : region.x;
    (fitsOnOneLine ? [name] : name.split(' ')).forEach((line, index) => {
      label(ctx, line, x, region.y + region.height + 16 + 17 * index, {
        size: 12, align, alpha: 0.85,
      });
    });
  }

  /* ---------- drawing: the steps with the large view ---------- */

  /* The whole photo, small, with its name; a frame on the part that the large view shows,
     and two lines from the frame to that part. */
  function drawOverview({ overview }, large) {
    const { x, y, scale } = overview;
    drawPhoto(x, y, scale, overview);
    // a narrow figure has room for one of the two titles: the one of the large view
    if (labelWidth(ctx, t('s2whole'), 12) < large.x - x - 8) {
      label(ctx, t('s2whole'), x, LABEL_ROOM - 8, { size: 12, alpha: 0.8 });
    }
    drawName(overview);

    // the part of the photo in the large view, in dots: from (fromX, fromY) to (toX, toY)
    const fromX = clamp((large.x - large.originX) / large.scale, 0, faces.width);
    const fromY = clamp((large.y - large.originY) / large.scale, 0, faces.height);
    const toX = clamp((large.x + large.width - large.originX) / large.scale, 0, faces.width);
    const toY = clamp((large.y + large.height - large.originY) / large.scale, 0, faces.height);
    const frameRight = x + toX * scale;
    outlineRect(ctx, x + fromX * scale, y + fromY * scale, (toX - fromX) * scale,
      (toY - fromY) * scale, { color: FRAME_COLOR, width: 1.6 });
    const shownLeft = large.originX + fromX * large.scale;
    pencilLine(ctx, frameRight, y + fromY * scale, shownLeft, large.originY + fromY * large.scale,
      FRAME_COLOR, 0.4);
    pencilLine(ctx, frameRight, y + toY * scale, shownLeft, large.originY + toY * large.scale,
      FRAME_COLOR, 0.4);
  }

  /* The outline of the marked dot of the large view; on a dot too small to find, a ring around
     it too. */
  function outlineMarked(large) {
    const { scale } = large;
    const left = large.originX + marked[0] * scale;
    const top = large.originY + marked[1] * scale;
    outlineRect(ctx, left, top, scale, scale, { color: MARK_COLOR, width: 2.5 });
    if (scale < 12) {
      stroke(ctx, { color: MARK_COLOR, width: 2 }, () => {
        ctx.arc(left + scale / 2, top + scale / 2, 9, 0, TAU);
      });
    }
  }

  /* A measure from (x0, y0) to (x1, y1): an arrow head at each end, and its text across the
     middle, turned to run along it when it is upright. */
  function drawMeasure(x0, y0, x1, y1, text, alpha) {
    const middleX = (x0 + x1) / 2;
    const middleY = (y0 + y1) / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    arrow(ctx, middleX, middleY, x0, y0, FRAME_COLOR, 1.4);
    arrow(ctx, middleX, middleY, x1, y1, FRAME_COLOR, 1.4);
    ctx.translate(middleX, middleY);
    if (x0 === x1) ctx.rotate(-Math.PI / 2);
    const textWidth = labelWidth(ctx, text, 13) + 12;
    fillRect(ctx, -textWidth / 2, -MEASURE_HALF_WIDTH, textWidth, 2 * MEASURE_HALF_WIDTH,
      COLOR.bg, alpha);
    label(ctx, text, 0, 0, {
      size: 13, color: FRAME_COLOR, align: 'center', base: 'middle', alpha,
    });
    ctx.restore();
  }

  /* Step 2: how many dots across and how many down, as measures beside the photo: above it,
     and at its right, or at its left where the right has no room. */
  function drawCount(large) {
    const right = large.originX + faces.width * large.scale;
    const bottom = large.originY + faces.height * large.scale;
    const aboveY = large.originY - 12;
    const roomAtRight = right + 12 + MEASURE_HALF_WIDTH <= large.x + large.width;
    const besideX = roomAtRight ? right + 12 : large.originX - 12;
    drawMeasure(large.originX, aboveY, right, aboveY, t('s2dots')(faces.width), countShown);
    drawMeasure(besideX, large.originY, besideX, bottom, t('s2dots')(faces.height), countShown);
  }

  /* "Touch this" on the figure: a text that pulses under the large view. */
  function drawHint(large, text) {
    label(ctx, text, large.x + large.width / 2, large.y + large.height + HINT_ROOM - 6, {
      size: 14, color: COLOR.a1, align: 'center', alpha: 0.5 + 0.5 * pulseAt(steps.seconds),
    });
  }

  function drawZoomFigure(layout, large) {
    const step = steps.step;
    drawOverview(layout, large);
    drawPhoto(large.originX, large.originY, large.scale, large);
    label(ctx, t('s2enlarged'), large.x, LABEL_ROOM - 8, { size: 12, alpha: 0.8 });

    if (marked && canTap()) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(large.x, large.y, large.width, large.height);
      ctx.clip();
      outlineMarked(large);
      ctx.restore();
    }
    if (countShown > 0.01) drawCount(large);

    const action = nextAction(step);
    if (action === 'drag') drawHint(large, t('s2dragme'));
    if (action === 'tap') drawHint(large, t('s2tapme'));
  }

  /* ---------- drawing: the step with the box ---------- */

  /* Steps 3 and 4: { photoRegion, boxRegion }, each { x, y, width, height }, side by side or one
     above the other, whichever gives the box more room. Under the box region, FAN_NAME_ROOM
     for the name of the fan, which stands there as the box starts. */
  function boxLayout() {
    const { width, height } = view;
    const photoWidth = width * (width < NARROW ? NARROW_PHOTO_SHARE : PHOTO_SHARE);
    const photoHeight = height * PHOTO_SHARE;
    const sideBySide = {
      photoRegion: { x: 0, y: 0, width: photoWidth, height },
      boxRegion: {
        x: photoWidth, y: 0, width: width - photoWidth, height: height - FAN_NAME_ROOM,
      },
    };
    const aboveBelow = {
      photoRegion: { x: 0, y: 0, width, height: photoHeight },
      boxRegion: {
        x: 0, y: photoHeight, width, height: height - photoHeight - FAN_NAME_ROOM,
      },
    };
    const boxSide = ({ boxRegion }) => fitBox(boxRegion, cornerRoom(), 1).side;
    return boxSide(sideBySide) >= boxSide(aboveBelow) ? sideBySide : aboveBelow;
  }

  /* The side, in px, of a dot of the 3-dot photos at the corners of the box. */
  function cornerDotSide() {
    return clamp(Math.min(view.width, view.height) * 0.016, 5, 9);
  }

  /* How far, in px, the 3-dot photo of a corner reaches out from the corner. */
  function cornerRoom() {
    return 4 * cornerDotSide();
  }

  /* px per dot of a face drawn in `region` with its name under it. */
  function markedFaceScale(region) {
    return Math.min(0.9 * region.width / faces.width,
      (region.height - LABEL_ROOM - NAME_ROOM - 14) / faces.height);
  }

  /* A face in `region`, with a ring of its slider's colour around each of the three dots that
     have a slider, and the person's name under it. The face is the one on show, or this one
     (face, of faces.samples) with its photo painted in this canvas (painted). */
  function drawMarkedFace(region, face = sample(), painted = picture) {
    const room = { ...region, y: region.y + LABEL_ROOM, height: region.height - LABEL_ROOM };
    const scale = markedFaceScale(region);
    const originX = room.x + (room.width - faces.width * scale) / 2;
    const originY = room.y + (room.height - NAME_ROOM - 14 - faces.height * scale) / 2;
    const photoRegion = {
      x: originX, y: originY, width: faces.width * scale, height: faces.height * scale,
    };
    drawPhoto(originX, originY, scale, photoRegion, face.pixels, painted);
    drawName(photoRegion, 'center', face);
    markedDots.forEach(([x, y], index) => {
      const centreX = originX + (x + 0.5) * scale;
      const centreY = originY + (y + 0.5) * scale;
      const radius = Math.max(1.2 * scale, 7);
      const { color } = dotAxes[index];
      stroke(ctx, { color, width: 2 }, () => ctx.arc(centreX, centreY, radius, 0, TAU));
      label(ctx, `${index + 1}`, centreX + radius + 3, centreY - radius + 3, {
        size: 13, color, alpha: 1,
      });
    });
  }

  /* The mark of a corner of the box: a 3-dot photo with every dot black or white, as the
     corner says. Keeps where the corner falls, and which way is out of the box there, in
     `corners`. */
  function drawCornerPhoto(corner, at, outward, alpha) {
    const side = cornerDotSide();
    const middleX = at.x + outward.x * 2.2 * side;
    const middleY = at.y + outward.y * 2.2 * side;
    corner.forEach((value, index) => {
      fillRect(ctx, middleX + (index - 1.5) * side, middleY - side / 2, side, side,
        value ? '#FFFFFF' : '#000000', alpha);
    });
    outlineRect(ctx, middleX - 1.5 * side, middleY - side / 2, 3 * side, side, {
      color: COLOR.ink, alpha: 0.8 * alpha, width: 1,
    });
    corners[corner.join('')] = { at, outward };
  }

  /* The box in its region, as drawBox of s1-box.js takes it. */
  function boxIn(boxRegion) {
    return { ...fitBox(boxRegion, cornerRoom(), 1), ...turn, depth: 1 };
  }

  /* The box with the point of the three marked dots, and the name of that point. Returns
     where the point falls on the screen. */
  function drawDotBox(box, pointName) {
    return drawBox(ctx, box, {
      axes: dotAxes.map((axis) => ({ name: t(axis.name), color: axis.color })),
      glowAxis: lit.axis,
      glow: clamp(1 - (time - lit.since) / GLOW_SECONDS, 0, 1),
      point: pointDrawn,
      pointColor: COLOR.curve,
      pointName,
      drawCorner: drawCornerPhoto,
    });
  }

  /* Step 4: the two faces, in the order of the slider, side by side or one above the other,
     whichever draws them larger. */
  function drawTwoFaces(region) {
    const halfWidth = { ...region, width: region.width / 2 };
    const halfHeight = { ...region, height: region.height / 2 };
    const sideBySide = markedFaceScale(halfWidth) >= markedFaceScale(halfHeight);
    const first = sideBySide ? halfWidth : halfHeight;
    const second = sideBySide
      ? { ...first, x: first.x + first.width }
      : { ...first, y: first.y + first.height };
    drawMarkedFace(first, other, otherPicture);
    drawMarkedFace(second);
  }

  /* Step 4: a name beside a point of the box, `direction` (a unit vector) away from it, on a
     ground that hides the names of the axes under it. */
  function nameBeside(text, at, direction, look) {
    const gap = 14;
    const width = labelWidth(ctx, text, look.size) + 8;
    const sideways = Math.abs(direction.x) > 0.5 ? Math.sign(direction.x) : 0;   // as labelBeside
    fillRect(ctx, at.x + direction.x * gap + (sideways - 1) * width / 2 - sideways * 4,
      at.y + direction.y * gap - look.size * 0.7, width, look.size * 1.4, COLOR.bg, 0.8);
    labelBeside(ctx, text, at, direction, gap, look);
  }

  /* Step 4: the two faces as points of the box, each with its name on the side away from the
     other where the box has room for names, and the line between them, which the point of the
     slider travels. Returns a unit vector across that line, pointing left on the screen. */
  function drawEnds(box) {
    const [from, to] = [other.pixels, photo].map((pixels) => project(box,
      markedNumbers(pixels)));
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const away = { x: (from.x - to.x) / length, y: (from.y - to.y) / length };
    stroke(ctx, { color: END_COLOR, alpha: 0.8, width: 1.6 }, () => {
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
    });
    const ends = [
      { at: from, face: other, outward: away },
      { at: to, face: sample(), outward: { x: -away.x, y: -away.y } },
    ];
    for (const { at, face, outward } of ends) {
      dot(ctx, at.x, at.y, 5, END_COLOR);
      if (box.side < NAMED_ENDS_FROM) continue;
      nameBeside(face.name, at, outward, { size: 13, color: END_COLOR, alpha: 1 });
    }
    return away.y > 0 ? { x: -away.y, y: away.x } : { x: away.y, y: -away.x };
  }

  /* Under the box: faint directions from the corner where every number is 0, besides
     the box's three: the directions of the other dots, which do not fit in a drawing. They go
     from the corners as the box was last drawn: one frame late while the box turns, too
     little to see. Inside the box region only, off the photo. */
  function drawFan(box, region) {
    const origin = corners['000'];
    if (!origin) return;
    const axisEnds = [corners['100'].at, corners['010'].at, corners['001'].at];
    ctx.save();
    ctx.beginPath();
    ctx.rect(region.x, region.y, region.width, region.height + FAN_NAME_ROOM);
    ctx.clip();
    stroke(ctx, { color: COLOR.ink, alpha: 0.3, width: 1, dash: [3, 4] }, () => {
      for (const { mix, reach } of FAN) {
        let acrossPx = 0;
        let downPx = 0;
        mix.forEach((amount, axis) => {
          acrossPx += amount * (axisEnds[axis].x - origin.at.x);
          downPx += amount * (axisEnds[axis].y - origin.at.y);
        });
        const length = Math.hypot(acrossPx, downPx) || 1;
        ctx.moveTo(origin.at.x, origin.at.y);
        ctx.lineTo(origin.at.x + acrossPx / length * reach * box.side,
          origin.at.y + downPx / length * reach * box.side);
      }
    });
    ctx.restore();
  }

  /* The name of the fan, beyond its corner and that corner's 3-dot photo. */
  function drawFanName() {
    const { at, outward } = corners['000'];
    labelBeside(ctx, t('s2more')(aboutDotCount()), at, outward, cornerRoom() + 8, {
      size: 13, alpha: 0.85, italic: true,
    });
  }

  /* ---------- drawing ---------- */

  function draw(dt) {
    time += dt;
    steps.seconds += dt;
    const step = steps.step;
    const follow = Math.min(1, FOLLOW_PER_SECOND * dt);
    zoomDrawn += (zoomSet - zoomDrawn) * follow;
    if (Math.abs(zoomSet - zoomDrawn) < 0.002) zoomDrawn = zoomSet;
    aimDrawn = aimDrawn.map((value, axis) => value + (aim[axis] - value) * follow);
    const counting = step === STEP_COUNT && isZoomedOut();
    if (counting) done.add('count');
    countShown += ((counting ? 1 : 0) - countShown) * follow;

    const withBox = step >= STEP_POINT;
    lastLayout = faces && !withBox ? zoomLayout() : null;
    lastView = lastLayout ? largeView(lastLayout.large) : null;
    if (zoomSet > 0 && numbersShown()) done.add('numbers');
    updateTouchAction();
    showCaption();
    showGuidance();
    clear(view);

    if (withBox && faces) {
      const target = step === STEP_MEAN ? mixedNumbers() : markedNumbers();
      pointDrawn = pointDrawn.map((value, index) => value + (target[index] - value) * follow);
      const { photoRegion, boxRegion } = boxLayout();
      const box = boxIn(boxRegion);
      if (step === STEP_MEAN) {
        drawTwoFaces(photoRegion);
        const across = drawEnds(box);
        const at = drawDotBox(box, '');
        if (mix === 0.5) {   // the name of the point goes beside the line, clear of the names
          nameBeside(t('s2mean'), at, across, { size: 14, color: COLOR.curve, alpha: 1 });
        }
      } else {
        drawMarkedFace(photoRegion);
        drawFan(box, boxRegion);
        drawDotBox(box, t('s2thisface'));
        drawFanName();
      }
    } else if (lastView) {
      drawZoomFigure(lastLayout, lastView);
    }
  }

  /* ---------- start ---------- */

  function startLoading() {
    loadFailed = false;
    loadFaces().then((loaded) => {
      faces = loaded;
      picture.width = faces.width;
      picture.height = faces.height;
      const [eyeX, eyeY] = faces.template.left;
      markedDots = [
        [Math.floor(eyeX - 0.5), Math.floor(eyeY - 0.5)],   // in the eye
        faces.pixelPairs.a,       // on the cheek
        faces.pixelPairs.far.a,   // on the forehead
      ];
      aim = [faces.width / 2, faces.height / 2];
      aimDrawn = [...aim];
      other = faces.samples.find(({ name }) => name === OTHER_FACE) || faces.samples[1];
      otherPicture.width = faces.width;
      otherPicture.height = faces.height;
      paintPicture(other.pixels, otherPicture);
      byId('s2mixfrom').textContent = other.name;
      byId('s2mixto').textContent = sample().name;
      steps.begins();
      prepareStep(steps.step, true);   // the step on show may be one that needs the faces
    }).catch(() => {
      loadFailed = true;
    });
  }

  dotAxes.forEach((axis, index) => {
    axis.line.querySelector('.name').style.color = axis.color;   // as its edge in the box
    axis.slider.addEventListener('input', () => {
      if (!faces) return;
      setDot(markedDots[index], Number(axis.slider.value) / WHITE);
      lit = { axis: index, since: time };
      done.add(axis.id);
    });
  });
  markedLine.querySelector('.name').style.color = MARK_COLOR;   // as the outline of the dot
  markedSlider.addEventListener('input', () => {
    if (!faces || !marked) return;
    setDot(marked, Number(markedSlider.value) / WHITE);
    changedDots.add(indexOf(marked));
  });
  zoomSlider.addEventListener('input', () => {
    zoomSet = Number(zoomSlider.value) / ZOOM_STEPS;
  });
  addButton.addEventListener('click', () => steps.goTo(STEP_MEAN));
  mixSlider.addEventListener('input', () => {
    if (!faces) return;
    mix = Number(mixSlider.value) / Number(mixSlider.max);
    done.add('mix');
  });
  // a slider let go near the middle clicks into it: the average is seen
  clickIntoMiddle(mixSlider, MIX_MIDDLE, (inMiddle) => {
    atMean = inMiddle;
    if (!faces || !atMean) return;
    mix = 0.5;
    sawMean = true;
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  onPointerMoves(canvas, onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  steps.undoes({
    draw,
    get: () => ({
      zoomSet, aim, marked, turn, mix, sawMean, atMean, done, changedDots, dotsSet, quiet: { draggedPx },
    }),
    set(kept) {
      setZoom(kept.zoomSet);
      ({ aim, marked, mix, sawMean, atMean } = kept);
      ({ draggedPx } = kept.quiet);
      Object.assign(turn, kept.turn);
      refill(done, kept.done);
      refill(changedDots, kept.changedDots);
      mixSlider.value = Math.round(mix * Number(mixSlider.max));
      lit = { axis: -1, since: -Infinity };
      dragging = '';
      press = null;
      if (!faces) return;
      restorePhoto();
      for (const [index, value] of kept.dotsSet) {
        photo[index] = value;
        dotsSet.set(index, value);
      }
      paintPicture(photo, picture);
      showDotNumbers();
      showMarkedNumber();
    },
  });
  steps.goTo(STEP_ZOOM);
  startLoading();

  return {
    view,
    draw,
    enter() {   // after a failed load, try again when the reader comes back
      if (loadFailed) startLoading();
    },
    translate() {
      showCaption();
    },
  };
}
