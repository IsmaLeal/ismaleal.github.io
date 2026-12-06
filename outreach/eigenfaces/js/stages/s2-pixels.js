/* Stage 2 · a photo is many numbers; a face is a point, told step by step.
   Step 0  a photo of only 3 dots: three grey squares, each with its number (how light it is,
           0 black … 255 white) and its slider, and the photo as a point of the box of
           stage 1, with a 3-dot photo at each corner. Key idea of stage 1: each slider that
           moves on its own is a dimension
   Step 1  a real face: the reader zooms in until its dots show as little squares, each with
           its number inside, and drags the photo to move around it
   Step 2  each dot has a slider of its own: the reader moves the one of the marked dot, taps
           another dot and moves its slider; only that dot changes. Key idea: one number per
           dot, each dot a dimension
   Step 3  on the cheek, a dot and its four neighbours have almost the same number; the reader
           taps other dots (at an edge, such as the eye's, the numbers jump). This prepares
           stage 4, where neighbouring dots go together
   Step 4  zoomed all the way out: the photo is 64 dots wide and 80 tall, about 5000 dots,
           about 5000 dimensions
   Step 5  three dots of the face get the three sliders of step 0, and the face is a point of
           the same box; the other dots are directions that do not fit in a drawing. Key idea:
           a face is a point in a space of about 5000 dimensions
   Step 6  free play: another face, zoom, move around, tap a dot and change it

   Two figures. Steps 0 and 5: a photo and its box, side by side or one above the other,
   whichever gives the box more room; the box is drawn by s1-box.js, as in stage 1. The other
   steps: the whole photo, small, at the left, with a frame on the part that the large view
   at the right enlarges, as the sound page shows a piece of a recording.

   The faces are real photos, cut out and lined up by the data build (samples in ../faces.js).
   The reader changes a copy of the photo, and every step starts from the photo as it is. */
import { TAU, clamp, seededRandom } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, fillRect, outlineRect, pencilLine, arrow, label, labelWidth,
  pulseAt,
} from '../draw.js';
import {
  byId, setVisible, setHighlighted, pointerPosition, showKeyIdea, createSteps,
} from '../dom.js';
import { t } from '../i18n.js';
import { loadFaces } from '../faces.js';
import { STARTING_TURN, fitBox, drawBox, labelBeside } from './s1-box.js';

const STEP_THREE = 0;
const STEP_ZOOM = 1;
const STEP_DOT = 2;
const STEP_NEIGHBOURS = 3;
const STEP_COUNT = 4;
const STEP_POINT = 5;
const STEP_PLAY = 6;

const WHITE = 255;   // the number of a white dot; a black one is 0

/* The three sliders of steps 0 and 5. The slider of an axis is the element of index.html with
   id 's2' + id, on a line with id 's2' + id + 'l'; its name is the text 's2' + id. */
const DOT_AXES = [
  { id: 'dot1', color: COLOR.a1 },
  { id: 'dot2', color: COLOR.a2 },
  { id: 'dot3', color: COLOR.a3 },
];
const MARK_COLOR = COLOR.a1;        // the marked dot, and the name of its slider
const NEIGHBOUR_COLOR = COLOR.a2;   // step 3: the four neighbours of the marked dot
const FRAME_COLOR = COLOR.curve;    // the frame on the whole photo, and the measures of step 4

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
const EDGE_DIFFERENCE = 40;    // step 3: neighbours that differ by more than this, an edge
const SMOOTH_SEARCH = 4;       // step 3 starts on the smoothest dot this near the cheek's

/* Layout */
const LABEL_ROOM = 22;         // px above a figure for its name
const HINT_ROOM = 24;          // px under the large view for "drag the photo", "tap a dot"
const GAP = 24;                // px between the whole photo and the large view
const PHOTO_SHARE = 0.36;      // steps 0 and 5: the part of the figure, across or down,
                               // that the photo takes; the box has the rest
const END_NAME_ROOM = 14;      // px above and below the box for the names of its two ends
const NAME_ROOM = 22;          // px under a photo for the names under it
const MEASURE_HALF_WIDTH = 9;  // step 4: px from a measure to the edge of its text

const FOLLOW_PER_SECOND = 10;  // how fast the drawing follows a slider or a move
const GLOW_SECONDS = 1.2;      // an edge of the box glows this long after its slider moved
const TURN_PER_PX = 0.008;     // radians the box turns per px dragged
const MOST_PITCH = 1.3;        // radians the box may tip forwards or backwards
const FAN_COUNT = 26;          // step 5: faint directions drawn besides the box's three

function grey(value) {
  const level = Math.round(WHITE * value);
  return `rgb(${level}, ${level}, ${level})`;
}

function isInside(region, x, y) {
  return x >= region.x && x <= region.x + region.width
    && y >= region.y && y <= region.y + region.height;
}

/* Step 5: the directions besides the box's three, drawn faint from the corner where every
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
  const anotherButton = byId('s2another');
  const undoButton = byId('s2undo');
  const dotAxes = DOT_AXES.map((axis) => ({
    ...axis,
    name: 's2' + axis.id,
    slider: byId('s2' + axis.id),
    line: byId('s2' + axis.id + 'l'),
  }));

  let faces = null;          // the face data, once loaded (see ../faces.js)
  let loadFailed = false;
  let sampleIndex = 0;       // the face on show: an index of faces.samples
  let photo = null;          // its dots as they are now, each 0..1, row by row from the top
  const picture = document.createElement('canvas');   // the photo, one pixel per dot

  // steps 0 and 5: the point of the box, three numbers from 0 to 1
  const threeDots = dotAxes.map(({ slider }) => Number(slider.value) / WHITE);   // step 0
  let pointDrawn = [...threeDots];   // follows the point smoothly
  let markedDots = [];       // step 5: the three dots of the face that have the sliders, [x, y]
  const turn = { ...STARTING_TURN };
  let lit = { axis: -1, since: -Infinity };   // the slider of the box moved last, and when
  const corners = {};        // where each corner of the box fell when last drawn, by its
                             // numbers: '000', '100', …; for the fan of step 5

  // the large view
  let zoomSet = 0;           // from 0 (the whole photo) to 1 (closest), as the slider says
  let zoomDrawn = 0;         // follows zoomSet smoothly
  let aim = [0, 0];          // the place [x, y], in dots, that the view heads for
  let aimDrawn = [0, 0];     // follows aim smoothly
  let marked = null;         // the marked dot, [x, y]; null for none
  let countShown = 0;        // step 4: how much the measures of the photo show, 0 to 1

  let time = 0;              // seconds, the clock of the figure
  const done = new Set();    // done by the reader in this step: axis ids, 'drag', 'another'
  const changedDots = new Set();   // step 2: the dots the reader has changed, as indices
  let taps = 0;              // step 3: how many dots the reader has tapped
  let tappedEdge = false;    // step 3: the dot tapped last is at an edge
  let draggedPx = 0;         // how far the reader has dragged the photo, in this step
  let dragging = '';         // '', 'turn', 'overview' or 'large'
  let press = null;          // while the pointer is down on the large view: { x, y, moved }
  let lastPointer = [0, 0];
  let lastLayout = null;     // the layout of the last frame with the large view, for the pointer
  let lastView = null;       // the large view of that frame (see largeView); null in steps 0, 5

  /* ---------- the photo ---------- */

  function sample() {
    return faces.samples[sampleIndex];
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

  /* Copies the photo into `picture`, one pixel per dot. */
  function paintPicture() {
    const pictureCtx = picture.getContext('2d');
    const image = pictureCtx.createImageData(faces.width, faces.height);
    photo.forEach((value, index) => {
      const level = Math.round(WHITE * value);
      image.data.set([level, level, level, 255], 4 * index);
    });
    pictureCtx.putImageData(image, 0, 0);
  }

  function restorePhoto() {
    photo = sample().pixels.slice();
    paintPicture();
  }

  function setDot(at, value) {
    photo[indexOf(at)] = value;
    paintPicture();
  }

  /* The slider of the marked dot shows the number of that dot. */
  function showMarkedNumber() {
    if (faces && marked) markedSlider.value = numberOf(marked);
  }

  function neighboursOf([x, y]) {
    return [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(isDot);
  }

  function largestNeighbourDifference(at) {
    const own = numberOf(at);
    return Math.max(...neighboursOf(at).map((other) => Math.abs(numberOf(other) - own)));
  }

  /* The dot within SMOOTH_SEARCH dots of `at` whose neighbours differ from it the least. */
  function smoothestDotNear([x0, y0]) {
    let smoothest = [x0, y0];
    let leastDifference = Infinity;
    for (let y = y0 - SMOOTH_SEARCH; y <= y0 + SMOOTH_SEARCH; y++) {
      for (let x = x0 - SMOOTH_SEARCH; x <= x0 + SMOOTH_SEARCH; x++) {
        if (!isDot([x, y])) continue;
        const difference = largestNeighbourDifference([x, y]);
        if (difference < leastDifference) {
          smoothest = [x, y];
          leastDifference = difference;
        }
      }
    }
    return smoothest;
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
     three), 'zoom', 'drag', 'marked' (move the slider of the marked dot), 'tap', 'another',
     'next', or '' for nothing in particular. */
  function nextAction(step) {
    if (step === STEP_THREE) {
      const untouched = dotAxes.find(({ id }) => !done.has(id));
      return untouched ? untouched.id : 'next';
    }
    if (!faces) return '';
    if (step === STEP_ZOOM) {
      if (!numbersShown()) return 'zoom';
      return done.has('drag') ? 'next' : 'drag';
    }
    if (step === STEP_DOT) {
      if (changedDots.size === 0) return 'marked';
      if (changedDots.size > 1) return 'next';
      return changedDots.has(indexOf(marked)) ? 'tap' : 'marked';
    }
    if (step === STEP_NEIGHBOURS) return taps > 0 ? 'next' : 'tap';
    if (step === STEP_COUNT) return isZoomedOut() ? 'next' : 'zoom';
    if (step === STEP_POINT) return dotAxes.some(({ id }) => done.has(id)) ? 'next' : 'dots';
    return done.has('another') ? '' : 'another';
  }

  function keyIdeaFor(step, action) {
    if (step === STEP_THREE && action !== 'dot1') return 's1k1';
    if (step === STEP_DOT && changedDots.size > 0) return 's2k1';
    if (step === STEP_POINT && action === 'next') return 's2k2';
    if (step === STEP_PLAY) return 's2k2';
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
    setHighlighted(anotherButton, action === 'another');
    setHighlighted(steps.nextButton, action === 'next');
    showKeyIdea(keyIdea, keyIdeaFor(step, action));
  }

  function captionFor(step, action) {
    if (step === STEP_THREE) {
      return t({ dot1: 's2c0', dot2: 's2c0b', dot3: 's2c0c', next: 's2c0d' }[action]);
    }
    if (!faces) return t(loadFailed ? 's2nodata' : 'loading');
    if (step === STEP_ZOOM) {
      if (action === 'zoom') return t('s2c1')(sample().name);
      return t(action === 'drag' ? 's2c1b' : 's2c1c');
    }
    if (step === STEP_DOT) {
      if (changedDots.size === 0) return t('s2c2');
      if (action === 'tap') return t('s2c2b');
      return t(action === 'marked' ? 's2c2c' : 's2c2d');
    }
    if (step === STEP_NEIGHBOURS) {
      if (taps === 0) return t('s2c3');
      return t(tappedEdge ? 's2c3edge' : 's2c3alike');
    }
    if (step === STEP_COUNT) {
      if (action === 'zoom') return t('s2c4');
      return t('s2c4b')(faces.width, faces.height, aboutDotCount());
    }
    if (step === STEP_POINT) {
      return action === 'dots' ? t('s2c5') : t('s2c5b')(aboutDotCount());
    }
    return t('s2c6');
  }

  function showCaption() {
    const step = steps.step;
    steps.say(captionFor(step, nextAction(step)));
  }

  function showControls(step) {
    const withBox = step === STEP_THREE || step === STEP_POINT;
    for (const { line } of dotAxes) setVisible(line, withBox);
    setVisible(zoomLine, !withBox);
    setVisible(markedLine, step === STEP_DOT || step === STEP_PLAY);
    setVisible(anotherButton, step === STEP_PLAY);
    setVisible(undoButton, step === STEP_PLAY);
  }

  /* Readies the figure for a step that has just begun. comingForward: the reader comes from
     an earlier step (or the faces have just loaded). */
  function prepareStep(step, comingForward) {
    if (step === STEP_THREE) {
      dotAxes.forEach(({ slider }, index) => {
        slider.value = Math.round(WHITE * threeDots[index]);
      });
    }
    if (!faces) return;
    restorePhoto();
    const { large } = zoomLayout();
    if (step === STEP_ZOOM && comingForward) {
      setZoom(0);
      aim = [...faces.template.left];   // zooming in heads for an eye
    }
    if (step === STEP_DOT || step === STEP_NEIGHBOURS) {
      setZoom(Math.max(zoomSet, zoomShowingNumbers(large)));
    }
    if (step === STEP_DOT || step === STEP_PLAY) {
      const scale = scaleAt(zoomSet, scaleRange(large));
      marked = centreFor(aim, scale, large).map(Math.floor);
    }
    if (step === STEP_NEIGHBOURS) {
      marked = smoothestDotNear(faces.pixelPairs.a);
      aim = marked.map((value) => value + 0.5);
    }
    if (step === STEP_POINT) {
      markedDots.forEach((at, index) => {
        dotAxes[index].slider.value = numberOf(at);
      });
    }
    showMarkedNumber();
  }

  const steps = createSteps('s2', STEP_PLAY, (step, previousStep) => {
    done.clear();
    changedDots.clear();
    taps = 0;
    tappedEdge = false;
    draggedPx = 0;
    lit = { axis: -1, since: -Infinity };
    showControls(step);
    prepareStep(step, previousStep < step);
  });

  /* ---------- pointer: turning the box, moving around the photo, tapping a dot ---------- */

  function canTurn() {
    return steps.step === STEP_THREE || (steps.step === STEP_POINT && faces !== null);
  }

  function canTap() {
    const step = steps.step;
    return step === STEP_DOT || step === STEP_NEIGHBOURS || step === STEP_PLAY;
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
    if (steps.step === STEP_NEIGHBOURS) {
      taps++;
      tappedEdge = largestNeighbourDifference(at) > EDGE_DIFFERENCE;
    }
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

  /* The photo with its top left corner at (originX, originY), `scale` px per dot, inside
     `region` only: each dot a square of its grey; lines between the dots once they are big
     enough to show them; and in each dot its number, once it fits. */
  function drawPhoto(originX, originY, scale, region) {
    const across = faces.width * scale;
    const down = faces.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(region.x, region.y, region.width, region.height);
    ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(picture, originX, originY, across, down);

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
          const value = photo[indexOf([x, y])];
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

  /* The name of the person under a photo drawn in `region`; one word per line if it does not
     fit on one. */
  function drawName(region, align = 'left') {
    const { name } = sample();
    const fitsOnOneLine = labelWidth(ctx, name, 12) <= region.width + GAP - 6;
    const x = align === 'center' ? region.x + region.width / 2 : region.x;
    (fitsOnOneLine ? [name] : name.split(' ')).forEach((line, index) => {
      label(ctx, line, x, region.y + region.height + 16 + 14 * index, {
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
    label(ctx, t('s2whole'), x, LABEL_ROOM - 8, { size: 12, alpha: 0.8 });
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

  /* The outline of a dot of the large view, `inset` px inside its edge; on a dot too small to
     find, a ring around it too. */
  function outlineDot(large, [x, y], color, inset) {
    const { scale } = large;
    const left = large.originX + x * scale;
    const top = large.originY + y * scale;
    outlineRect(ctx, left + inset, top + inset, scale - 2 * inset, scale - 2 * inset, {
      color, width: 2.5,
    });
    if (scale < 12) {
      stroke(ctx, { color, width: 2 }, () => {
        ctx.arc(left + scale / 2, top + scale / 2, 9, 0, TAU);
      });
    }
  }

  /* Step 3, above the large view: which outline is which. */
  function drawNeighbourLegend(large) {
    const y = LABEL_ROOM - 8;
    let x = large.x;
    for (const [key, color] of [['s2thisdot', MARK_COLOR], ['s2neighbours', NEIGHBOUR_COLOR]]) {
      outlineRect(ctx, x, y - 10, 11, 11, { color, width: 2 });
      label(ctx, t(key), x + 17, y, { size: 12, color, alpha: 0.95 });
      x += 17 + labelWidth(ctx, t(key), 12) + 20;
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

  /* Step 4: how many dots across and how many down, as measures beside the photo: above it,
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
    if (step === STEP_NEIGHBOURS) drawNeighbourLegend(large);
    else label(ctx, t('s2enlarged'), large.x, LABEL_ROOM - 8, { size: 12, alpha: 0.8 });

    if (marked && canTap()) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(large.x, large.y, large.width, large.height);
      ctx.clip();
      if (step === STEP_NEIGHBOURS) {
        for (const neighbour of neighboursOf(marked)) {
          outlineDot(large, neighbour, NEIGHBOUR_COLOR, 2);
        }
      }
      outlineDot(large, marked, MARK_COLOR, 0);
      ctx.restore();
    }
    if (countShown > 0.01) drawCount(large);

    const action = nextAction(step);
    if (action === 'drag') drawHint(large, t('s2dragme'));
    if (action === 'tap') drawHint(large, t('s2tapme'));
  }

  /* ---------- drawing: the steps with the box ---------- */

  /* Steps 0 and 5: { photoRegion, boxRegion }, each { x, y, width, height }, side by side or
     one above the other, whichever gives the box more room. Above and below the box region,
     END_NAME_ROOM for the names of the box's two ends, which stand there as the box starts. */
  function boxLayout() {
    const { width, height } = view;
    const photoWidth = width * PHOTO_SHARE;
    const photoHeight = height * PHOTO_SHARE;
    const sideBySide = {
      photoRegion: { x: 0, y: 0, width: photoWidth, height },
      boxRegion: {
        x: photoWidth,
        y: END_NAME_ROOM,
        width: width - photoWidth,
        height: height - 2 * END_NAME_ROOM,
      },
    };
    const aboveBelow = {
      photoRegion: { x: 0, y: 0, width, height: photoHeight },
      boxRegion: {
        x: 0,
        y: photoHeight + END_NAME_ROOM,
        width,
        height: height - photoHeight - 2 * END_NAME_ROOM,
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

  /* Step 0: the photo of 3 dots, big, each dot with its number inside and its name under. */
  function drawThreeDots(region) {
    const side = Math.min(region.width * 0.8 / 3, region.height - LABEL_ROOM - NAME_ROOM - 10,
      120);
    const left = region.x + (region.width - 3 * side) / 2;
    const top = region.y + LABEL_ROOM + (region.height - LABEL_ROOM - NAME_ROOM - side) / 2;
    label(ctx, t('s2photo3'), region.x + region.width / 2, top - 10, {
      size: 14, align: 'center', alpha: 0.85,
    });
    // under a dot too narrow for its name, the number of its name alone, in the same colour
    const namesFit = dotAxes.every(({ name }) => labelWidth(ctx, t(name), 13) <= side - 4);
    dotAxes.forEach((axis, index) => {
      const value = pointDrawn[index];
      const x = left + side * index;
      fillRect(ctx, x, top, side, side, grey(value));
      label(ctx, `${Math.round(WHITE * value)}`, x + side / 2, top + side / 2, {
        size: clamp(0.3 * side, 12, 28),
        color: value > LIGHT_DOT ? COLOR.bg : COLOR.ink,
        align: 'center',
        base: 'middle',
        alpha: 1,
      });
      label(ctx, namesFit ? t(axis.name) : `${index + 1}`, x + side / 2, top + side + 18, {
        size: 13, color: axis.color, align: 'center', alpha: 1,
      });
    });
    stroke(ctx, { color: COLOR.bg, width: 2 }, () => {
      for (const x of [left + side, left + 2 * side]) {
        ctx.moveTo(x, top);
        ctx.lineTo(x, top + side);
      }
    });
    outlineRect(ctx, left, top, 3 * side, side, { color: COLOR.ink, alpha: 0.8, width: 1.5 });
  }

  /* Step 5: the face, with a ring of its slider's colour around each of the three dots that
     have a slider, and the person's name under it. */
  function drawMarkedFace(region) {
    const room = { ...region, y: region.y + LABEL_ROOM, height: region.height - LABEL_ROOM };
    const scale = Math.min(0.9 * room.width / faces.width,
      (room.height - NAME_ROOM - 14) / faces.height);
    const originX = room.x + (room.width - faces.width * scale) / 2;
    const originY = room.y + (room.height - NAME_ROOM - 14 - faces.height * scale) / 2;
    const photoRegion = {
      x: originX, y: originY, width: faces.width * scale, height: faces.height * scale,
    };
    drawPhoto(originX, originY, scale, photoRegion);
    drawName(photoRegion, 'center');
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

  /* How far, in px, the name of a corner goes from the corner: past its 3-dot photo. */
  function cornerNameGap() {
    return 4.2 * cornerDotSide() + 6;
  }

  /* The mark of a corner of the box: a 3-dot photo with every dot black or white, as the
     corner says. With nameEnds, the two ends of the box are named. Keeps where the corner
     falls, and which way is out of the box there, in `corners`. */
  function drawCornerPhoto(corner, at, outward, alpha, nameEnds) {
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
    let name = '';
    if (corner.every((value) => value === 0)) name = 's2allblack';
    if (corner.every((value) => value === 1)) name = 's2allwhite';
    if (name && nameEnds) {
      labelBeside(ctx, t(name), at, outward, cornerNameGap(), { size: 13, alpha });
    }
    corners[corner.join('')] = { at, outward };
  }

  /* The box of steps 0 and 5 in its region, as drawBox of s1-box.js takes it. */
  function boxIn(boxRegion) {
    return { ...fitBox(boxRegion, cornerRoom(), 1), ...turn, depth: 1 };
  }

  /* The box with the point of the three numbers. nameEnds: name its two ends. */
  function drawDotBox(box, pointName, nameEnds) {
    drawBox(ctx, box, {
      axes: dotAxes.map((axis) => ({ name: t(axis.name), color: axis.color })),
      glowAxis: lit.axis,
      glow: clamp(1 - (time - lit.since) / GLOW_SECONDS, 0, 1),
      point: pointDrawn,
      pointColor: COLOR.curve,
      pointName,
      drawCorner: (corner, at, outward, alpha) => {
        drawCornerPhoto(corner, at, outward, alpha, nameEnds);
      },
    });
  }

  /* Step 5, under the box: faint directions from the corner where every number is 0, besides
     the box's three: the directions of the other dots, which do not fit in a drawing. They go
     from the corners as the box was last drawn: one frame late while the box turns, too
     little to see. */
  function drawFan(box) {
    const origin = corners['000'];
    if (!origin) return;
    const axisEnds = [corners['100'].at, corners['010'].at, corners['001'].at];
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
  }

  /* Step 5: the name of the fan, where the name of the corner it leaves from goes in step 0. */
  function drawFanName() {
    const { at, outward } = corners['000'];
    labelBeside(ctx, t('s2more')(aboutDotCount()), at, outward, cornerNameGap(), {
      size: 13, alpha: 0.85, italic: true,
    });
  }

  /* The three numbers of the box: step 0, the 3-dot photo; step 5, the three marked dots of
     the face. */
  function boxPoint() {
    if (steps.step === STEP_POINT && faces) return markedDots.map((at) => photo[indexOf(at)]);
    return threeDots;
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
    const target = boxPoint();
    pointDrawn = pointDrawn.map((value, index) => value + (target[index] - value) * follow);
    const counting = step === STEP_COUNT && isZoomedOut();
    countShown += ((counting ? 1 : 0) - countShown) * follow;

    const withBox = step === STEP_THREE || step === STEP_POINT;
    lastLayout = faces && !withBox ? zoomLayout() : null;
    lastView = lastLayout ? largeView(lastLayout.large) : null;
    updateTouchAction();
    showCaption();
    showGuidance();
    clear(view);

    if (withBox && (step === STEP_THREE || faces)) {
      const { photoRegion, boxRegion } = boxLayout();
      const box = boxIn(boxRegion);
      if (step === STEP_THREE) {
        drawThreeDots(photoRegion);
        drawDotBox(box, t('s2thisphoto'), true);
      } else {
        drawMarkedFace(photoRegion);
        drawFan(box);
        drawDotBox(box, t('s2thisface'), false);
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
      prepareStep(steps.step, true);   // the step on show may be one that needs the faces
    }).catch(() => {
      loadFailed = true;
    });
  }

  dotAxes.forEach((axis, index) => {
    axis.line.querySelector('.name').style.color = axis.color;   // as its edge in the box
    axis.slider.addEventListener('input', () => {
      const value = Number(axis.slider.value) / WHITE;
      if (steps.step === STEP_POINT && faces) setDot(markedDots[index], value);
      else threeDots[index] = value;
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
  anotherButton.addEventListener('click', () => {
    if (!faces) return;
    sampleIndex = (sampleIndex + 1) % faces.samples.length;
    restorePhoto();
    showMarkedNumber();
    done.add('another');
  });
  undoButton.addEventListener('click', () => {
    if (!faces) return;
    restorePhoto();
    showMarkedNumber();
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  steps.goTo(STEP_THREE);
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
