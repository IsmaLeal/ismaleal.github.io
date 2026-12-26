/* Stage 4 · the long side of a cloud of points: the eigenvector.
   Step 0  two neighbouring dots of a cheek, A and B, picked out on a face and shown enlarged.
           The reader flips through the faces: each one leaves a point on a map, the brightness
           of A across and that of B up. The points make a cloud shaped like a cigar, long one
           way and narrow the other; a pencil oval outlines it, with its long side and its short
           side. The long side runs along the line where A and B are equally bright: neighbours
           look alike
   Step 1  an arrow through the middle of the cloud, which the reader turns by dragging. Each
           point drops onto the arrow the shortest way (in the code, its shadow): one number per
           face, the spot where it lands. A meter says how far apart the points land; the
           further apart, the better that number tells faces apart. They land furthest apart
           when the arrow lies exactly along the long side of the cloud: in maths, an eigenvector
   Step 2  a point of the map is a photo of two dots: the reader drags a point along the arrow
           and watches A and B grow lighter together. So the arrow itself is a photo: what it
           does to each dot. Stage 5 does the same with three dots, and then with all of them

   The figure: at the left (at the top in a narrow figure), the face with its two dots, and the
   two dots enlarged: that face's photo of two dots. Beside it, the map, where the face on show
   is ringed and, once the cloud is whole, its oval. From step 1 on, a meter under the map says
   how spread out the shadows are; full means as spread out as they can be, and then the long
   side of the oval turns the colour of the full meter.

   The words are fixed: "el lado largo de la nube" / "the long side of the cloud" is the
   direction this stage is about, and the next stages call it that too.

   The data are real (faces.pixelPairs): the brightness of the two dots in 2000 face photos.
   The faces that flip by are faces.samples, real photos too; their points are the first
   points of the cloud. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, fillRect, outlineRect, pencilLine, label, labelWidth, pulseAt,
} from '../draw.js';
import {
  byId, setVisible, setHighlighted, pointerPosition, showKeyIdea, createSteps, seeAndDo,
  onPointerMoves,
} from '../dom.js';
import { t, setText } from '../i18n.js';
import { loadFaces } from '../faces.js';
import {
  AXIS_ROOM, TITLE_ROOM, ARROW_COLOR, describeCloud, lineGap, shadowOf, pointAlong, arrowReach,
  toCanvas, fromCanvas, isOverMap, drawMapFrame, nameSameLine, drawPoints, drawOval,
  nameOvalSides, ringPoint, drawAddress,
  drawArrowWithShadows,
} from './s4-map.js';

const STEP_NEIGHBOURS = 0;
const STEP_TURN = 1;
const STEP_PICTURE = 2;

/* Flipping through the faces: the first ones slowly, then faster and faster; after the photos
   of faces.samples, the points of all the other faces fall in. */
const FIRST_FACE_SECONDS = 1.6;    // the first two faces stay this long each
const FASTER = 0.65;               // then each face stays this much of the time of the one before
const FASTEST_FACE_SECONDS = 0.22;
const ADDRESS_SHARE = 0.6;         // of a face's time, the part in which its point is placed
const RAIN_SECONDS = 2.5;          // for the points of all the other faces
const OVAL_SECONDS = 1;            // then the oval of the cloud comes in

const SNAP = 4 * Math.PI / 180;    // an arrow turned this near the best direction goes to it
const WALK_SEEN = 0.6;             // share of the arrow the reader must walk along in step 2
const RAY_EVERY = 3;               // every this many photos of faces.samples, a point shows
                                   // the line to its shadow

/* The figure (see computeLayout). */
const NARROW = 560;                // px: a narrower figure may have the face above the map
const COLUMN_SHARE = 0.3;          // of the width, for the face and its dots at the left
const BAND_SHARE = 0.3;            // of the height, for the face and its dots at the top
const GAP = 22;                    // px between the face and the map
const PANEL_GAP = 16;              // px between the things next to the map
const METER_ROOM = 58;             // px under the map for the meter
const LINE_ROOM = 20;              // px for a line of text under the face
const DRAG_REACH = 40;             // px around a map in which a drag still counts
const TWO_DOTS_GAP = 0.25;         // between the two squares of a photo of two dots, in squares
const SMALLEST_TWO_DOTS = 12;      // px, the smallest side of such a square
const WORDS_APART = 72;            // px at least between the middles of two squares with words,
                                   // if the panel has the room
const WORD_SIZE = 12;              // px, the words under the squares

const PAIR_COLORS = [COLOR.a1, COLOR.a2];

/* A text in two lines, split at the space nearest its middle. */
function inTwoLines(text) {
  let best = -1;
  for (let at = text.indexOf(' '); at >= 0; at = text.indexOf(' ', at + 1)) {
    if (best < 0 || Math.abs(at - text.length / 2) < Math.abs(best - text.length / 2)) best = at;
  }
  return best < 0 ? [text] : [text.slice(0, best), text.slice(best + 1)];
}
const FOUND_COLOR = ARROW_COLOR;   // of the full meter, and of the long side the arrow lies on

export default function setup() {
  const view = openCanvas('c4');
  const { ctx, element: canvas } = view;

  const keyIdea = byId('s4key');
  const statusElement = byId('s4st');
  const flipButton = byId('s4flip');

  let faces = null;           // from loadFaces(), once loaded
  let loading = false;        // loadFaces() has been asked and has not answered yet
  let pictures = [];          // the photos of faces.samples, as canvases to draw enlarged
  let pair = null;            // the two dots, { dots: [[x, y], [x, y]], names, cloud }: see pairOf
  let time = 0;               // seconds, the clock of the figure
  let flipStart = null;       // when the faces began to flip
  let angle = 0;              // the arrow, on the map (see s4-map.js)
  let turned = false;         // step 1: the reader has turned the arrow
  let found = false;          // step 1: … and has left it along the long side
  let walked = 0;             // step 2: how far along the arrow the point is, in brightness
  let walkedRange = [0, 0];   // step 2: the least and the most that `walked` has been
  let dragging = '';          // '', 'turn' or 'walk'
  let layout = null;          // where things were drawn in the last frame, for the pointer

  /* ---------- the data ---------- */

  /* A photo of faces.samples as a small canvas, one pixel per dot, to be drawn enlarged. */
  function pictureOf(pixels) {
    const picture = document.createElement('canvas');
    picture.width = faces.width;
    picture.height = faces.height;
    const context = picture.getContext('2d');
    const image = context.createImageData(faces.width, faces.height);
    pixels.forEach((brightness, index) => {
      const grey = Math.round(255 * clamp(brightness, 0, 1));
      image.data.set([grey, grey, grey, 255], 4 * index);
    });
    context.putImageData(image, 0, 0);
    return picture;
  }

  /* The two dots and their cloud: first the points of the photos that flip by, then those of
     the other faces of faces.pixelPairs. */
  function pairOf({ a, b, values }, names) {
    const at = (pixels, [x, y]) => pixels[y * faces.width + x];
    const flipping = faces.samples.map(({ pixels }) => [at(pixels, a), at(pixels, b)]);
    return { dots: [a, b], names, cloud: describeCloud([...flipping, ...values]) };
  }

  function load() {
    if (faces || loading) return;
    loading = true;
    setText(statusElement, '');
    loadFaces().then((loaded) => {
      faces = loaded;
      pictures = faces.samples.map(({ pixels }) => pictureOf(pixels));
      pair = pairOf(faces.pixelPairs, ['A', 'B']);
      steps.goTo(steps.step);   // the step starts again, now with the faces
    }, () => {
      setText(statusElement, 's4nodata');
    }).finally(() => {
      loading = false;
    });
  }

  /* How many faces fall in after the photos that flip by, as a round number. */
  function otherFaces() {
    const count = pair.cloud.points.length - faces.samples.length;
    return 100 * Math.round(count / 100);
  }

  /* ---------- flipping through the faces ---------- */

  /* When each photo of faces.samples comes on show, in seconds from the start of the flipping;
     one more entry at the end: when the other faces begin to fall in. */
  function flipSchedule() {
    const starts = [0];
    let seconds = FIRST_FACE_SECONDS;
    for (let face = 0; face < faces.samples.length; face++) {
      starts.push(starts[face] + seconds);
      if (face >= 1) seconds = Math.max(FASTEST_FACE_SECONDS, seconds * FASTER);
    }
    return starts;
  }

  /* What the map and the face show at this moment:
       face      the photo of faces.samples on show
       landed    how many points of the cloud are on the map
       ringed    the point of the face on show once it is on the map; -1 before
       address   while the point of the face is being placed: from 0 to 1, how far its
                 address has been drawn (see drawAddress in s4-map.js); null otherwise
       raining   the points of the other faces are falling in
       done      every point is on the map
       oval      from 0 to 1: how far the oval of the cloud has come in, once the cloud is whole
     After step 0 the map shows every point, its oval, and the last face. */
  function flipState() {
    const total = pair.cloud.points.length;
    const last = faces.samples.length - 1;
    const settled = { face: last, landed: total, ringed: last, address: null, raining: false };
    if (steps.step !== STEP_NEIGHBOURS) return { ...settled, done: true, oval: 1 };
    const unsettled = { raining: false, done: false, oval: 0 };
    if (flipStart === null) {
      return { face: 0, landed: 0, ringed: -1, address: null, ...unsettled };
    }

    const elapsed = time - flipStart;
    const starts = flipSchedule();
    const rainStart = starts[starts.length - 1];
    if (elapsed < rainStart) {
      let face = 0;
      while (elapsed >= starts[face + 1]) face++;
      const placingSeconds = ADDRESS_SHARE * (starts[face + 1] - starts[face]);
      const address = clamp((elapsed - starts[face]) / placingSeconds, 0, 1);
      const isPlaced = address >= 1;
      return {
        face, landed: face + (isPlaced ? 1 : 0), ringed: isPlaced ? face : -1, address,
        ...unsettled,
      };
    }
    const fallen = clamp((elapsed - rainStart) / RAIN_SECONDS, 0, 1);
    const others = total - faces.samples.length;
    const landed = faces.samples.length + Math.floor(others * fallen);
    const oval = clamp((elapsed - rainStart - RAIN_SECONDS) / OVAL_SECONDS, 0, 1);
    return { ...settled, landed, raining: fallen < 1, done: fallen >= 1, oval };
  }

  /* ---------- the arrow ---------- */

  function isAtBest() {
    return Math.abs(lineGap(angle, pair.cloud.bestAngle)) < 1e-6;
  }

  /* Points the arrow at the pointer; near the best direction, the arrow goes to it. */
  function turnArrowTo(x, y) {
    const { cloud } = pair;
    const [a, b] = fromCanvas(layout.map, x, y);
    const wanted = Math.atan2(b - cloud.centre[1], a - cloud.centre[0]);
    const gap = lineGap(wanted, cloud.bestAngle);
    angle = Math.abs(gap) < SNAP ? wanted - gap : wanted;
    turned = true;
  }

  /* Step 2: puts the point on the arrow where the pointer's shadow falls. */
  function walkTo(x, y) {
    const { cloud } = pair;
    const [tail, head] = arrowReach(cloud, angle);
    walked = clamp(shadowOf(cloud, angle, fromCanvas(layout.map, x, y)), tail, head);
    walkedRange = [Math.min(walkedRange[0], walked), Math.max(walkedRange[1], walked)];
  }

  function hasWalked() {
    const [tail, head] = arrowReach(pair.cloud, angle);
    return walkedRange[1] - walkedRange[0] > WALK_SEEN * (head - tail);
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'flip', 'turn', 'walk', 'next', or '' for nothing in
     particular. */
  function nextAction(step) {
    if (!faces) return '';
    if (step === STEP_NEIGHBOURS) {
      if (flipStart === null) return 'flip';
      return flipState().done ? 'next' : '';
    }
    if (step === STEP_TURN) return found || isAtBest() ? 'next' : 'turn';
    return hasWalked() ? 'next' : 'walk';
  }

  function keyIdeaFor(step, action) {
    if (action !== 'next') return '';
    return ['s4k0', 's4k2', 's4k3'][step];
  }

  /* Shows the text with this key on a button, unless it shows it already. */
  function labelButton(button, key) {
    if (button.dataset.i18n !== key) setText(button, key);
  }

  /* Makes pulse the one control to touch next, and shows the key idea. Called every frame.
     Turning the arrow and walking along it are drags on the figure: the figure says so. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction(step);
    setHighlighted(flipButton, action === 'flip');
    // an arrow that only passes the best direction, on its way round, has not been left there
    steps.lead(action === 'next' && dragging === '');
    flipButton.disabled = !faces;
    labelButton(flipButton, flipStart === null ? 's4flip' : 's4again');
    showKeyIdea(keyIdea, keyIdeaFor(step, action));
  }

  function captionOf(step) {
    const action = nextAction(step);
    if (step === STEP_NEIGHBOURS) {
      if (action === 'flip') return t('s4c0');
      return t(action === 'next' ? 's4c0c' : 's4c0b');
    }
    if (step === STEP_TURN) {
      if (isAtBest()) return t('s4c2c');
      if (found) return seeAndDo(t('s4c2b'), t('s4c2c'));   // turned away again
      return t(turned ? 's4c2b' : 's4c2');
    }
    return t(action === 'next' ? 's4c3b' : 's4c3');
  }

  function showCaption() {
    steps.say(faces ? captionOf(steps.step) : '');
  }

  const steps = createSteps('s4', STEP_PICTURE, (step) => {
    setVisible(flipButton, step === STEP_NEIGHBOURS);
    // from step 1 on, the reader drags on the figure: there, a drag must not scroll the page
    canvas.style.touchAction = step >= STEP_TURN ? 'none' : '';
    dragging = '';
    if (!faces) return;
    const best = pair.cloud.bestAngle;
    if (step === STEP_TURN) {
      angle = best - Math.PI / 2;   // across the cloud: the shadows spread the least
      turned = false;
      found = false;
    }
    if (step === STEP_PICTURE) {
      angle = best;
      walked = 0;
      walkedRange = [0, 0];
    }
  });

  /* ---------- pointer: turning the arrow, walking along it ---------- */

  function dragKind(x, y) {
    const step = steps.step;
    if (!layout || !faces || step < STEP_TURN) return '';
    if (!isOverMap(layout.map, x, y, DRAG_REACH)) return '';
    return step === STEP_PICTURE ? 'walk' : 'turn';
  }

  function dragTo(x, y) {
    if (dragging === 'walk') walkTo(x, y);
    else turnArrowTo(x, y);
  }

  function onPointerDown(event) {
    const [x, y] = pointerPosition(canvas, event);
    dragging = dragKind(x, y);
    if (!dragging) return;
    dragTo(x, y);
    canvas.setPointerCapture(event.pointerId);   // the drag goes on outside the canvas
    canvas.style.cursor = 'grabbing';
    event.preventDefault();
  }

  function onPointerMove(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (dragging) dragTo(x, y);
    else canvas.style.cursor = dragKind(x, y) ? 'grab' : '';
  }

  function onPointerUp() {
    if (dragging === 'turn' && isAtBest()) found = true;
    dragging = '';
    canvas.style.cursor = '';
  }

  /* ---------- drawing: where things go ---------- */

  /* Where things go:
       panel     { x, y, width, height }: the face and the photos of two dots
       across    true: the panel is a band at the top and its things go one beside another
                 (in a narrow figure that is tall enough); false: the panel is a column at the
                 left, things one under another
       map       a square, { left, top, size }, with room around it for its axes and its title
       meterTop  from step 1 on, the top of the meter under the map */
  function computeLayout() {
    const { width, height } = view;
    const inColumn = arrange({ x: 0, y: 0, width: clamp(width * COLUMN_SHARE, 96, 230), height },
      false);
    if (width >= NARROW) return inColumn;
    // a narrow figure has the face above the map, unless that leaves the map smaller than the
    // face at its left would: on a phone, where the browser's bars leave a short figure
    const inBand = arrange({ x: 0, y: 0, width, height: clamp(height * BAND_SHARE, 90, 170) },
      true);
    return inBand.map.size >= inColumn.map.size ? inBand : inColumn;
  }

  /* The layout with the panel at `panel`: a band at the top if `across`, else a column at the
     left. */
  function arrange(panel, across) {
    const { width, height } = view;
    const area = across
      ? { x: 0, y: panel.height + GAP, width, height: height - panel.height - GAP }
      : { x: panel.width + GAP, y: 0, width: width - panel.width - GAP, height };
    const meterRoom = steps.step >= STEP_TURN ? METER_ROOM : 0;
    const tallest = area.height - meterRoom - AXIS_ROOM - TITLE_ROOM;
    const size = Math.max(40, Math.min(area.width - AXIS_ROOM - 6, tallest));
    const top = area.y + TITLE_ROOM + (tallest - size) / 2;
    const map = { left: area.x + AXIS_ROOM + (area.width - AXIS_ROOM - size) / 2, top, size };
    return { panel, across, map, meterTop: top + size + AXIS_ROOM + 10 };
  }

  /* ---------- drawing: the face and the photos of two dots ---------- */

  /* The names and colours of the two dots and the title of their map, as s4-map.js takes them. */
  function look() {
    return { names: pair.names, colors: PAIR_COLORS, title: t('s4near') };
  }

  /* The side, in px, of a square of a photo of two dots. */
  function twoDotSide() {
    const { panel, across } = layout;
    if (across) return clamp(Math.min(panel.height - 60, panel.width * 0.11), 24, 48);
    return clamp(Math.min(panel.width * 0.3, panel.height * 0.1), 24, 56);
  }

  /* The things of the panel are blocks: { width, height, draw(x, y) }, drawn with their top
     left corner at (x, y). */

  /* A photo of two dots: two squares side by side, each as bright as its value and outlined
     in the colour of its dot, with the name of the dot under it; a title above, if any, and
     under each name a word, if any. In a panel's column too narrow for them, the title and
     the words go in two lines. draw returns the top middle of each square. */
  function twoDotsBlock(side, values, title = '', words = null) {
    const room = layout.across ? Infinity : layout.panel.width;
    const titleLines = !title ? []
      : labelWidth(ctx, title, 13) > room ? inTwoLines(title) : [title];
    const titleRoom = 18 * titleLines.length + (title ? 2 : 0);
    const widest = (lines, size) => Math.max(0,
      ...lines.map((line) => labelWidth(ctx, line, size)));
    let wordLines = words ? words.map((word) => [word]) : [];
    if (words && WORDS_APART + widest(words, WORD_SIZE) > room) wordLines = words.map(inTwoLines);
    const wordWidth = widest(wordLines.flat(), WORD_SIZE);
    const wordRows = Math.max(0, ...wordLines.map((lines) => lines.length));
    // between the middles of the squares: with words under them, room for the two words
    const apart = words
      ? Math.max((1 + TWO_DOTS_GAP) * side, Math.min(WORDS_APART, wordWidth + 10))
      : (1 + TWO_DOTS_GAP) * side;
    const gap = apart - side;
    const squaresWidth = 2 * side + gap;
    const width = Math.max(apart + Math.max(side, wordWidth), widest(titleLines, 13));
    return {
      width,
      height: titleRoom + side + 20 + 15 * wordRows,
      draw(x, y) {
        titleLines.forEach((line, index) => {
          label(ctx, line, x + width / 2, y + 12 + 18 * index, { size: 13, align: 'center' });
        });
        const squaresTop = y + titleRoom;
        return values.map((value, index) => {
          const squareX = x + (width - squaresWidth) / 2 + (side + gap) * index;
          const grey = Math.round(255 * clamp(value, 0, 1));
          const color = PAIR_COLORS[index];
          fillRect(ctx, squareX, squaresTop, side, side, `rgb(${grey}, ${grey}, ${grey})`);
          outlineRect(ctx, squareX, squaresTop, side, side, { color, width: 2 });
          const middle = squareX + side / 2;
          const below = squaresTop + side;
          label(ctx, pair.names[index], middle, below + 16, {
            size: 15, align: 'center', color, alpha: 1,
          });
          const wordLook = { size: WORD_SIZE, align: 'center', alpha: 0.85 };
          (wordLines[index] || []).forEach((line, row) => {
            label(ctx, line, middle, below + 32 + 15 * row, wordLook);
          });
          return [middle, squaresTop];
        });
      },
    };
  }

  /* The arrow as a photo of two dots: grey is a dot that walking along the arrow leaves as it
     is; a dot is lighter than grey as much as walking makes it lighter, darker as much as
     walking makes it darker. */
  function arrowPhotoBlock(side) {
    const direction = [Math.cos(angle), Math.sin(angle)];
    const words = direction.map((step) => {
      if (step > 0.2) return t('s4lighter');
      if (step < -0.2) return t('s4darker');
      return t('s4unchanged');
    });
    const values = direction.map((step) => 0.5 + 0.45 * step);
    return twoDotsBlock(side, values, t('s4arrow'), words);
  }

  /* The photo of a face, `scale` px per dot, with the two dots of the pair outlined in their
     colours and, under it, a line of text if any. draw returns, for each dot, the middle of the
     bottom of its outline. */
  function faceBlock(faceIndex, scale, line) {
    const width = faces.width * scale;
    const pictureHeight = faces.height * scale;
    return {
      width,
      height: pictureHeight + (line ? LINE_ROOM : 0),
      draw(x, y) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pictures[faceIndex], x, y, width, pictureHeight);
        ctx.restore();
        if (line) {
          label(ctx, line, x + width / 2, y + pictureHeight + 16, {
            size: 13, align: 'center', italic: true,
          });
        }
        return pair.dots.map(([dotX, dotY], index) => {
          const middleX = x + (dotX + 0.5) * scale;
          const middleY = y + (dotY + 0.5) * scale;
          const box = Math.max(scale, 5);   // a dot too small to see gets a bigger box
          outlineRect(ctx, middleX - box / 2, middleY - box / 2, box, box, {
            color: PAIR_COLORS[index], width: 1.6,
          });
          return [middleX, middleY + box / 2];
        });
      },
    };
  }

  /* The panel, for the step on show: the face, its two dots enlarged, each joined to its dot
     on the face by a line. In step 2 the face gives way to the photo of the point that walks
     along the arrow and, once it has walked, to the arrow's own photo. The face takes the room
     the rest leaves. In a column too short for them, the squares shrink until the photos fit. */
  function drawPanel() {
    const { panel, across } = layout;
    const step = steps.step;
    const along = across ? 'width' : 'height';
    const lengthOf = (list) => list.reduce((sum, block) => sum + block[along] + PANEL_GAP, 0);
    const faceIndex = step === STEP_PICTURE ? -1 : flipState().face;
    const photosOfTwoDots = (side) => {
      if (step !== STEP_PICTURE) return [twoDotsBlock(side, pair.cloud.points[faceIndex])];
      const list = [twoDotsBlock(1.3 * side, pointAlong(pair.cloud, angle, walked), t('s4point'))];
      if (hasWalked()) list.push(arrowPhotoBlock(side));
      return list;
    };
    const line = faceIndex >= 0 && flipState().raining ? t('s4more')(otherFaces()) : '';
    const lineRoom = line ? LINE_ROOM : 0;
    // the face is never smaller than one px per dot: the photos leave it that much of the column
    const faceRoom = faceIndex >= 0 ? faces.height + 8 + lineRoom : 0;
    let side = twoDotSide();
    let blocks = photosOfTwoDots(side);
    while (!across && side > SMALLEST_TWO_DOTS && lengthOf(blocks) + faceRoom > panel.height) {
      side = Math.max(SMALLEST_TWO_DOTS, side - 2);
      blocks = photosOfTwoDots(side);
    }

    if (faceIndex >= 0) {
      const room = (across ? panel.width : panel.height - 8 - lineRoom) - lengthOf(blocks);
      const scale = across
        ? Math.min((panel.height - 8 - lineRoom) / faces.height, room / faces.width)
        : Math.min((panel.width - 8) / faces.width, room / faces.height);
      blocks.unshift(faceBlock(faceIndex, Math.max(1, scale), line));
    }

    // one after another: down from the top of the column, or across the middle of the band
    let at = across ? panel.x + (panel.width - lengthOf(blocks) + PANEL_GAP) / 2 : panel.y + 4;
    const anchors = blocks.map((block) => {
      const x = across ? at : panel.x + (panel.width - block.width) / 2;
      const y = across ? panel.y + (panel.height - block.height) / 2 : at;
      at += block[along] + PANEL_GAP;
      return block.draw(x, y);
    });
    if (faceIndex >= 0) {
      const [dotsOnFace, squareTops] = anchors;
      dotsOnFace.forEach(([x, y], index) => {
        pencilLine(ctx, x, y, ...squareTops[index], PAIR_COLORS[index], 0.8);
      });
    }
  }

  /* ---------- drawing: the map ---------- */

  /* "Drag me" on the figure: a ring that pulses around (x, y), and a label under it (above it
     at the bottom of the figure), on a patch of background so that it reads over the cloud. */
  function drawDragHint(x, y) {
    const pulse = pulseAt(steps.seconds);
    stroke(ctx, { color: COLOR.a1, alpha: 0.4 + 0.6 * pulse, width: 2 }, () => {
      ctx.arc(x, y, 13 + 4 * pulse, 0, TAU);
    });
    const text = t('s4dragme');
    const halfWidth = labelWidth(ctx, text, 14) / 2 + 4;
    const labelX = clamp(x, halfWidth, view.width - halfWidth);
    const labelY = y + 44 < view.height ? y + 35 : y - 25;
    fillRect(ctx, labelX - halfWidth, labelY - 15, 2 * halfWidth, 20, COLOR.bg, 0.8);
    label(ctx, text, labelX, labelY, { size: 14, color: COLOR.a1, align: 'center', alpha: 1 });
  }

  /* How the oval of the cloud looks, `oval` as flipState gives it: the long side takes the
     colour of the full meter while the arrow lies along it. */
  function ovalLook(oval) {
    const isArrowAlong = steps.step >= STEP_TURN && isAtBest();
    return { alpha: oval, longColor: isArrowAlong ? FOUND_COLOR : COLOR.ink };
  }

  /* The map: its frame, the points on it, the name of the line of equal brightness, the oval
     of the cloud, the point of the face on show ringed and, while that point is being
     placed, its address. state: as flipState returns it. */
  function drawMap(map, { face, landed, ringed, address, oval }) {
    drawMapFrame(ctx, map, look(), t('s4brightness'));
    drawPoints(ctx, map, pair.cloud.points, landed);
    nameSameLine(ctx, map, t('s4same'));
    if (oval > 0) drawOval(ctx, map, pair.cloud, ovalLook(oval));
    if (address !== null) drawAddress(ctx, map, look(), pair.cloud.points[face], address);
    if (ringed >= 0) ringPoint(ctx, map, pair.cloud.points[ringed], COLOR.curve);
  }

  /* The names of the sides of the oval, over everything else on the map. */
  function nameSides(map, { oval }) {
    if (oval > 0) {
      nameOvalSides(ctx, map, pair.cloud, [t('s4long'), t('s4short')], ovalLook(oval));
    }
  }

  /* Under the map: how far apart the points land on the arrow, from not at all to as far as
     they can. Its name shrinks to fit over the meter. */
  function drawMeter(map, cloud) {
    const { left, size } = map;
    const top = layout.meterTop;
    const share = cloud.spreadAt(angle) / cloud.bestSpread;
    const color = isAtBest() ? FOUND_COLOR : COLOR.curve;
    let nameSize = 13;
    while (nameSize > 10 && labelWidth(ctx, t('s4spread'), nameSize) > size) nameSize--;
    label(ctx, t('s4spread'), left, top + 12, { size: nameSize, color });
    fillRect(ctx, left, top + 20, size, 10, COLOR.ink, 0.15);
    fillRect(ctx, left, top + 20, size * share, 10, color, 1);
    pencilLine(ctx, left + size, top + 16, left + size, top + 34, COLOR.ink, 0.9);
    label(ctx, t('s4most'), left + size, top + 46, { size: 12, align: 'right', alpha: 0.8 });
  }

  /* The points of every RAY_EVERY-th photo of faces.samples: they show the line to their
     shadow, so that the reader sees what a shadow is. */
  function rayPoints() {
    const indices = [];
    for (let index = 0; index < faces.samples.length; index += RAY_EVERY) indices.push(index);
    return indices;
  }

  function drawTheMap() {
    const step = steps.step;
    const { map } = layout;
    const state = flipState();
    // in step 2 the face is not on show: the point that walks along the arrow is
    drawMap(map, step === STEP_PICTURE ? { ...state, ringed: -1 } : state);
    if (step < STEP_TURN) {
      nameSides(map, state);
      return;
    }

    const { cloud } = pair;
    const [headX, headY] = drawArrowWithShadows(ctx, map, cloud, angle, rayPoints());
    nameSides(map, state);
    drawMeter(map, cloud);
    const action = nextAction(step);
    if (action === 'turn') drawDragHint(headX, headY);
    if (step === STEP_PICTURE) {
      const point = pointAlong(cloud, angle, walked);
      drawAddress(ctx, map, look(), point, 1);
      const [x, y] = toCanvas(map, point);
      stroke(ctx, { color: ARROW_COLOR, width: 2.4 }, () => ctx.arc(x, y, 7, 0, TAU));
      if (action === 'walk') drawDragHint(x, y);
    }
  }

  function draw(dt) {
    time += dt;
    steps.seconds += dt;
    showCaption();
    showGuidance();
    clear(view);
    if (!faces) {
      label(ctx, t('loading'), view.width / 2, view.height / 2, { size: 16, align: 'center' });
      return;
    }
    layout = computeLayout();
    drawPanel();
    drawTheMap();
  }

  /* ---------- start ---------- */

  flipButton.addEventListener('click', () => {
    flipStart = time;
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  onPointerMoves(canvas, onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  steps.undoes({
    draw,
    get: () => ({
      flipStart, angle, turned, found, walked, walkedRange,
      quiet: { flipped: flipStart === null ? 0 : time - flipStart },
    }),
    set(kept) {
      ({ angle, turned, found, walked, walkedRange } = kept);
      // faces that were flipping by go on from where they were
      flipStart = kept.flipStart === null ? null : time - kept.quiet.flipped;
      dragging = '';
      canvas.style.cursor = '';
    },
  });
  steps.goTo(STEP_NEIGHBOURS);
  load();

  return {
    view,
    draw,
    enter() {   // a load that failed is tried again when the reader comes back
      load();
    },
    translate() {
      showCaption();
    },
  };
}
