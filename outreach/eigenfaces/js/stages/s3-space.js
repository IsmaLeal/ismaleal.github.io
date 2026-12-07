/* Stage 3 · where the faces live, told step by step.
   Step 0  a random point of the space of photos: every dot gets a brightness at random. It is
           TV static, every time; beside it, stage 1's slider face set at random, which is a
           face every time. Key idea: almost every point of this space is static
   Step 1  two real faces and a slider between them: every dot goes from its brightness in one
           face to its brightness in the other. Halfway, a ghost: still face-like, nothing like
           the static. Key idea: faces live together
   Step 2  the average of more and more faces, dot by dot (1, 2, 3, 5 … all of them): it
           settles into one calm face. Key idea: the average face, the centre of the cloud of
           faces
   Step 3  who is in the cloud: everyone as a tile of a mosaic, as large as their number of
           photos (s3-mosaic.js), and the average face beside it; a tap shows who a tile is.
           The text column says, with the data's own shares, who the crowd is
   Step 4  free play: a tap on anyone and the face travels there, through the ghosts between;
           or to the average face, or to a random point

   Steps 0 to 2 have, beside the pictures, a sketch of the space of photos, which says it is a
   sketch: a square; a small cloud of dots, the faces; a coral dot for every random point
   drawn; in step 1 the two faces, the line between them and the mix on it; in step 2 the
   faces in the average, lit, and the average among them.

   Every picture of a face is drawn one square per dot. The faces are those of ../faces.js:
   evened out in light, grey outside a face-shaped oval. They load while the reader reads;
   step 0 needs none of them. */
import { TAU, clamp, smoothStep, seededRandom } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, outlineRect, fillRect, pencilLine, dot, label, labelWidth,
  pulseAt,
} from '../draw.js';
import {
  byId, setVisible, setHighlighted, pointerPosition, showKeyIdea, createSteps,
} from '../dom.js';
import { t } from '../i18n.js';
import { loadFaces } from '../faces.js';
import { FACE_WIDTH, FACE_HEIGHT } from '../align.js';
import { drawFace } from './s1-face.js';
import { createMosaic } from './s3-mosaic.js';

const STEP_STATIC = 0;
const STEP_BETWEEN = 1;
const STEP_AVERAGE = 2;
const STEP_CROWD = 3;
const STEP_PLAY = 4;

const DOTS = FACE_WIDTH * FACE_HEIGHT;
const PRESSES_TO_GO_ON = 3;        // step 0: random points drawn before "next" pulses
const MIDDLE = [0.35, 0.65];       // step 1: the slider counts as in the middle between these
const PAIR = ['Tiger Woods', 'Jennifer Aniston'];   // step 1, if the data has them
const AVERAGE_STOPS = [1, 2, 3, 5, 10, 30, 100, 300, 1000, 3000];   // and then every photo
const FEW_FACES = 10;              // step 2: up to this many, single faces still show
const THUMBNAILS = 6;              // step 2: the most faces drawn in the row of faces averaged
const ORDER_SEED = 7;              // the order in which step 2 takes the photos
const TRAVEL_SECONDS = 1.6;        // free play: a trip from one face to another
const PEN_FACE_START = [0.5, 0.75, 0.35];   // stage 1's slider face, as its sliders start

/* The sketch, in units of its side, x to the right and y down from its top left corner.
   The cloud is longer one way than the other, as clouds of real points are (stage 4). */
const SKETCH_SEED = 3;
const CLOUD_DOTS = 90;
const CLOUD_CENTRE = [0.64, 0.36];
const CLOUD_SPREAD = { long: 0.085, short: 0.03, angle: -0.6 };
const AWAY = 5;                    // a random point lands at least this many spreads from it
const MOST_RANDOM_DOTS = 40;

/* Layout, in px. */
const GAP = 16;                    // between the parts of the figure
const FRAME = 3;                   // a picture's frame reaches out this far from the picture
const LABEL_ROOM = 36;             // under a picture, for its label (up to two lines)
const TRIP_LABEL_ROOM = 52;        // under the face of free play: up to three lines
const SKETCH_LABEL_ROOM = 34;      // under the sketch, for its name
const LABEL_SIZE = 13;
const SMALLEST_LABEL = 10;         // a label too wide for its place shrinks down to this size
const NAMED_TILE = { w: 40, h: 40 };   // a tile this large or more shows its person's name

const STATIC_COLOR = COLOR.a1;
const A_COLOR = COLOR.a2;
const B_COLOR = COLOR.a3;
const AVERAGE_COLOR = COLOR.curve;   // the mix of step 1, the averages, the face of free play
const CHOSEN_COLOR = COLOR.a2;       // steps 3 and 4: the person tapped, and their tile

/* Splits a region into cells, side by side (across) or one under another, as large as these
   shares, with GAP between them. */
function split(region, shares, across) {
  const total = shares.reduce((sum, share) => sum + share, 0);
  const room = (across ? region.w : region.h) - GAP * (shares.length - 1);
  let start = across ? region.x : region.y;
  return shares.map((share) => {
    const size = room * share / total;
    const cell = across
      ? { x: start, y: region.y, w: size, h: region.h }
      : { x: region.x, y: start, w: region.w, h: size };
    start += size + GAP;
    return cell;
  });
}

/* The largest box of a face picture's shape in a cell, in its middle, with room for its frame
   and `room` px under it for a label. */
function pictureBox(cell, room = LABEL_ROOM) {
  const h = Math.max(0, Math.min(cell.h - room - 2 * FRAME,
    (cell.w - 2 * FRAME) * FACE_HEIGHT / FACE_WIDTH));
  const w = h * FACE_WIDTH / FACE_HEIGHT;
  return { x: cell.x + (cell.w - w) / 2, y: cell.y + (cell.h - room - h) / 2, w, h };
}

/* A point of the space of photos at random: every dot a brightness at random. */
function randomPicture() {
  return Float32Array.from({ length: DOTS }, () => Math.random());
}

/* Two pictures mixed, dot by dot, written into `into`: amount 0 gives `from`, 1 gives `to`. */
function blend(from, to, amount, into) {
  for (let i = 0; i < into.length; i++) into[i] = from[i] + (to[i] - from[i]) * amount;
  return into;
}

/* A count as a person would say it: two figures (5543 → 5500, 12 487 → 12 000). */
function roughly(count) {
  if (count < 100) return count;
  const unit = 10 ** (Math.floor(Math.log10(count)) - 1);
  return Math.round(count / unit) * unit;
}

/* A text in two lines, split at the space nearest its middle. */
function inTwoLines(text) {
  let best = -1;
  for (let at = text.indexOf(' '); at >= 0; at = text.indexOf(' ', at + 1)) {
    if (best < 0 || Math.abs(at - text.length / 2) < Math.abs(best - text.length / 2)) best = at;
  }
  return best < 0 ? [text] : [text.slice(0, best), text.slice(best + 1)];
}

/* Returns a function that draws a face picture (DOTS brightnesses, row by row from the top,
   0 black and 1 white; beyond that, held at the ends) in a box of a canvas, one square per
   dot. Every picture (every array of brightnesses) gets its own small canvas, as in the other
   stages: with one small canvas for all of them, Firefox showed Jennifer Aniston under Tiger
   Woods' name, flickering, and the average of step 2 flickered. */
function makePainter() {
  const smalls = new WeakMap();   // pixels → { small, smallContext, image }
  return (ctx, pixels, box) => {
    if (!smalls.has(pixels)) {
      const small = document.createElement('canvas');
      small.width = FACE_WIDTH;
      small.height = FACE_HEIGHT;
      const smallContext = small.getContext('2d');
      const image = smallContext.createImageData(FACE_WIDTH, FACE_HEIGHT);
      smalls.set(pixels, { small, smallContext, image });
    }
    const { small, smallContext, image } = smalls.get(pixels);
    const { data } = image;   // its bytes hold and round what is written into them
    for (let i = 0, at = 0; i < DOTS; i++, at += 4) {
      const grey = 255 * pixels[i];
      data[at] = grey;
      data[at + 1] = grey;
      data[at + 2] = grey;
      data[at + 3] = 255;
    }
    smallContext.putImageData(image, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, box.x, box.y, box.w, box.h);
    ctx.restore();
  };
}

/* The sketch of the space of photos:
     cloud     the dots of the cloud of faces, [x, y], in no particular order
     ends      the two faces of step 1: two dots near the two ends of the cloud
     isAway    whether a point lies far enough from the cloud to stand for a random point */
function makeSketch() {
  const random = seededRandom(SKETCH_SEED);
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(TAU * random());
  const [centreX, centreY] = CLOUD_CENTRE;
  const { long, short, angle } = CLOUD_SPREAD;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const cloud = Array.from({ length: CLOUD_DOTS }, () => {
    const along = long * normal();
    const across = short * normal();
    return [centreX + along * cos - across * sin, centreY + along * sin + across * cos];
  });
  // how many spreads a point is from the middle of the cloud, along it and across it
  const spreadsAway = ([x, y]) => [
    ((x - centreX) * cos + (y - centreY) * sin) / long,
    (-(x - centreX) * sin + (y - centreY) * cos) / short,
  ];
  const byAlong = [...cloud].sort((one, other) => spreadsAway(one)[0] - spreadsAway(other)[0]);
  const nearEnd = (fraction) => byAlong[Math.round(fraction * (CLOUD_DOTS - 1))];
  return {
    cloud,
    ends: [nearEnd(0.08), nearEnd(0.92)],
    isAway: (point) => Math.hypot(...spreadsAway(point)) > AWAY,
  };
}

export default function setup() {
  const view = openCanvas('c3');
  const { ctx, element: canvas } = view;

  const keyIdea = byId('s3key');
  const note = byId('s3note');            // who is in the cloud, from the data's own shares
  const randomButton = byId('s3random');
  const meanButton = byId('s3mean');
  const mixLine = byId('s3mixl');         // the slider between two faces, with their names
  const mixSlider = byId('s3mix');
  const fromName = byId('s3from');
  const toName = byId('s3to');
  const countLine = byId('s3countl');     // the slider of how many faces are averaged
  const countSlider = byId('s3count');
  const countReadout = byId('s3countval');

  const paint = makePainter();
  const sketch = makeSketch();

  let faces = null;            // the faces, once loaded (see ../faces.js)
  let loadFailed = false;
  // step 0
  let presses = 0;             // random points drawn in this step
  let noise = null;            // the newest random point, as a picture
  let penFace = [...PEN_FACE_START];
  const randomDots = [];       // where the random points drawn so far go in the sketch
  // step 1
  let pair = null;             // the two faces: { a, b }, each { name, pixels }
  let mix = 0;                 // 0 = face a, 1 = face b
  let mixTouched = false;
  let sawGhost = false;        // the reader has left the slider in the middle
  const mixed = new Float32Array(DOTS);
  // step 2
  let averages = null;         // see makeAverages
  let stop = 0;                // the slider's stop: the average of averages.counts[stop] photos
  let countTouched = false;
  // steps 3 and 4. A face on show there is { pixels, and a name or the key of a text that
  // names it, and its person if it is one }
  let mosaic = null;
  let chosen = null;           // step 3: the person tapped last
  let hovered = null;          // the tile under the mouse
  let shown = null;            // step 4: the face the last trip went to
  let trip = null;             // step 4, while the face travels: { from, to, seconds }
  const travelling = new Float32Array(DOTS);

  /* ---------- the faces ---------- */

  function averageFace() {
    return { pixels: faces.mean, key: 's3meanface' };
  }

  function personFace(person) {
    return { pixels: faces.faceFrom(person.coords), name: person.name, person };
  }

  function randomFace() {
    return { pixels: randomPicture(), key: 's3randomphoto' };
  }

  function nameOf(face) {
    return face.key ? t(face.key) : face.name;
  }

  /* Step 1: two real photos, evened out in light like every face of ../faces.js. */
  function makePair() {
    const { samples } = faces;
    const named = PAIR.map((name) => samples.find((sample) => sample.name === name));
    const [a, b] = named.every(Boolean) ? named : samples.slice(0, 2);
    const faceOf = (sample) => ({ name: sample.name, pixels: faces.normalized(sample.pixels) });
    return { a: faceOf(a), b: faceOf(b) };
  }

  /* Step 2: the photos of everyone in the cloud, in a fixed shuffled order, each photo as its
     person's face, and the average at each stop of the slider:
       counts      how many photos each stop averages: AVERAGE_STOPS, then every photo
       pictures    the average at each stop. The average of every photo is the mean face of
                   the data (up to the rounding of the stored numbers), so the last is the
                   mean face itself, the same picture as in step 3
       firstFaces  the first THUMBNAILS photos, for the row under the average */
  function makeAverages() {
    const owners = [];   // one entry per photo: the person in it
    for (const person of faces.people) {
      if (!person.usable) continue;
      for (let photo = 0; photo < person.images; photo++) owners.push(person);
    }
    const random = seededRandom(ORDER_SEED);
    for (let i = owners.length - 1; i > 0; i--) {   // shuffled (Fisher and Yates)
      const j = Math.floor(random() * (i + 1));
      [owners[i], owners[j]] = [owners[j], owners[i]];
    }
    const counts = [...AVERAGE_STOPS.filter((count) => count < owners.length), owners.length];
    const sums = new Float64Array(faces.count);
    let added = 0;
    const pictures = counts.map((count) => {
      if (count === owners.length) return faces.mean;
      for (; added < count; added++) {
        const { coords } = owners[added];
        for (let k = 0; k < faces.count; k++) sums[k] += coords[k];
      }
      return faces.faceFrom(Float32Array.from(sums, (sum) => sum / count));
    });
    const firstFaces = owners.slice(0, THUMBNAILS).map((person) => faces.faceFrom(person.coords));
    return { counts, pictures, firstFaces };
  }

  function useFaces(loaded) {
    faces = loaded;
    pair = makePair();
    averages = makeAverages();
    mosaic = createMosaic(faces);
    shown = averageFace();
    countSlider.max = averages.counts.length - 1;
    stop = Math.min(stop, averages.counts.length - 1);
    countSlider.value = stop;
    mixSlider.disabled = false;
    countSlider.disabled = false;
    fromName.textContent = pair.a.name;
    fromName.style.color = A_COLOR;
    toName.textContent = pair.b.name;
    toName.style.color = B_COLOR;
    showCount();
    showNote();
  }

  function load() {
    loadFailed = false;
    loadFaces().then(useFaces).catch(() => {
      loadFailed = true;
    });
  }

  /* ---------- what the reader does ---------- */

  /* Step 0: a random point of the space, and stage 1's slider face set at random. */
  function pickRandomPoint() {
    noise = randomPicture();
    penFace = penFace.map(() => Math.random());
    let point;
    do {
      point = [0.05 + 0.9 * Math.random(), 0.05 + 0.9 * Math.random()];
    } while (!sketch.isAway(point));
    randomDots.push(point);
    if (randomDots.length > MOST_RANDOM_DOTS) randomDots.shift();
    presses++;
  }

  /* Step 4: the face on show now, on its trip or at its end. */
  function pictureOnTrip() {
    if (!trip) return shown.pixels;
    return blend(trip.from.pixels, trip.to.pixels, smoothStep(trip.seconds / TRAVEL_SECONDS),
      travelling);
  }

  /* Step 4: the face travels from wherever it is now to `face`. */
  function travelTo(face) {
    let from = shown;
    if (trip) {
      const nearer = trip.seconds < TRAVEL_SECONDS / 2 ? trip.from : trip.to;
      from = { ...nearer, pixels: Float32Array.from(pictureOnTrip()) };
    }
    trip = { from, to: face, seconds: 0 };
  }

  function isAverageOfAll() {
    return averages !== null && stop === averages.counts.length - 1;
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'random', 'mix', 'count', 'tile', 'next', or '' for
     nothing in particular. */
  function nextAction(step) {
    if (step === STEP_STATIC) return presses >= PRESSES_TO_GO_ON ? 'next' : 'random';
    if (!faces) return '';
    if (step === STEP_BETWEEN) return sawGhost ? 'next' : 'mix';
    if (step === STEP_AVERAGE) return isAverageOfAll() ? 'next' : 'count';
    if (step === STEP_CROWD) return chosen ? 'next' : 'tile';
    return '';
  }

  /* Makes pulse the one control to touch next, and shows the key idea once the reader has
     seen what it says. Called every frame. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction(step);
    setHighlighted(randomButton, action === 'random');
    setHighlighted(mixLine, action === 'mix');
    setHighlighted(countLine, action === 'count');
    setHighlighted(steps.nextButton, action === 'next');

    let idea = '';
    if (step === STEP_STATIC && presses >= PRESSES_TO_GO_ON) idea = 's3k0';
    if (step === STEP_BETWEEN && sawGhost) idea = 's3k1';
    if (step === STEP_AVERAGE && isAverageOfAll()) idea = 's3k2';
    if (step === STEP_CROWD && chosen) idea = 's3k3';
    showKeyIdea(keyIdea, idea);
  }

  function staticCaption() {
    if (presses === 0) return t('s3c0');
    return t(presses < PRESSES_TO_GO_ON ? 's3c0b' : 's3c0c');
  }

  function betweenCaption() {
    if (sawGhost) return t('s3c1b');
    return t(mixTouched ? 's3c1mid' : 's3c1');
  }

  function averageCaption() {
    const count = averages.counts[stop];
    if (isAverageOfAll()) return t('s3c2all')(roughly(count));
    if (!countTouched || count === 1) return t('s3c2');
    if (count <= FEW_FACES) return t('s3c2few')(count);
    return t('s3c2many');
  }

  function crowdCaption() {
    if (!chosen) return t('s3c3')(roughly(mosaic.tiles().length || faces.people.length));
    return t('s3c3b')(chosen.name, t('s3photos')(chosen.person.images));
  }

  function showCaption() {
    const step = steps.step;
    let text = '';
    if (step === STEP_STATIC) text = staticCaption();
    else if (!faces) text = t(loadFailed ? 's3loadfail' : 'loading');
    else if (step === STEP_BETWEEN) text = betweenCaption();
    else if (step === STEP_AVERAGE) text = averageCaption();
    else if (step === STEP_CROWD) text = crowdCaption();
    else text = t('s3c4');
    steps.say(text);
  }

  function showCount() {
    if (!averages) {
      countReadout.textContent = '';
      return;
    }
    countReadout.textContent = isAverageOfAll() ? t('s3all') : `${averages.counts[stop]}`;
  }

  /* The note on who is in the cloud: of every 10 photos, how many show men, and white people,
     as the data measured them. */
  function showNote() {
    const about = faces && faces.about;
    if (!about || about.malePhotos === undefined || about.whitePhotos === undefined) {
      note.textContent = '';
      return;
    }
    note.textContent = t('s3note')(Math.round(10 * about.malePhotos),
      Math.round(10 * about.whitePhotos));
  }

  /* Every step starts afresh. Going back to step 0 forgets the random points; going on keeps
     them in the sketch. */
  const steps = createSteps('s3', STEP_PLAY, (step) => {
    if (step === STEP_STATIC) {
      presses = 0;
      noise = null;
      penFace = [...PEN_FACE_START];
      randomDots.length = 0;
    }
    mix = 0;
    mixSlider.value = 0;
    mixTouched = false;
    sawGhost = false;
    stop = 0;
    countSlider.value = 0;
    countTouched = false;
    chosen = null;
    trip = null;
    if (faces) shown = averageFace();
    showCount();
    setVisible(randomButton, step === STEP_STATIC || step === STEP_PLAY);
    setVisible(meanButton, step === STEP_PLAY);
    setVisible(mixLine, step === STEP_BETWEEN);
    setVisible(countLine, step === STEP_AVERAGE);
    setVisible(note, step >= STEP_CROWD);
  });

  /* ---------- drawing: pieces ---------- */

  /* A line of text at (x, y), shrunk down to SMALLEST_LABEL to fit maxWidth, and put in two
     lines if it still does not fit. Returns the y of the line that would come next. */
  function fittedLabel(text, x, y, maxWidth, options = {}) {
    let size = options.size || LABEL_SIZE;
    while (size > SMALLEST_LABEL && labelWidth(ctx, text, size) > maxWidth) size--;
    const lines = labelWidth(ctx, text, size) > maxWidth ? inTwoLines(text) : [text];
    lines.forEach((line, index) => {
      label(ctx, line, x, y + index * size * 1.2, { ...options, size });
    });
    return y + lines.length * size * 1.2;
  }

  /* Lines of text under a picture, in its middle, in this colour. */
  function labelsUnder(box, lines, color) {
    let y = box.y + box.h + 18;
    for (const line of lines) {
      y = fittedLabel(line, box.x + box.w / 2, y, box.w + 28, { color, align: 'center' });
    }
  }

  /* A face picture in its box, framed in a colour. */
  function drawPicture(pixels, box, color, alpha = 0.9) {
    paint(ctx, pixels, box);
    const out = FRAME - 1;
    outlineRect(ctx, box.x - out, box.y - out, box.w + 2 * out, box.h + 2 * out, {
      color, width: 1.6, alpha,
    });
  }

  /* A frame with nothing in it yet. */
  function drawEmptyFrame(box, color) {
    outlineRect(ctx, box.x, box.y, box.w, box.h, { color, width: 1.4, alpha: 0.6, dash: [5, 4] });
    label(ctx, '?', box.x + box.w / 2, box.y + box.h / 2, {
      size: Math.max(16, box.h * 0.25), color, align: 'center', base: 'middle', alpha: 0.6,
    });
  }

  function drawLoading(region) {
    label(ctx, t(loadFailed ? 's3loadfail' : 'loading'), region.x + region.w / 2,
      region.y + region.h / 2, { size: 15, align: 'center', italic: true, alpha: 0.7 });
  }

  /* ---------- drawing: steps 0 to 2 ---------- */

  /* The pictures, and the sketch beside them or, on a narrow figure, under them. */
  function sketchLayout() {
    const { width, height } = view;
    if (width >= height * 1.15) {
      const side = Math.min(height - SKETCH_LABEL_ROOM - 4, width * 0.28);
      return {
        pictures: { x: 0, y: 0, w: width - side - GAP, h: height },
        sketch: { x: width - side - 2, y: (height - side - SKETCH_LABEL_ROOM) / 2, side },
      };
    }
    const side = Math.min(width * 0.7, height * 0.4);
    return {
      pictures: { x: 0, y: 0, w: width, h: height - side - SKETCH_LABEL_ROOM - GAP },
      sketch: { x: (width - side) / 2, y: height - side - SKETCH_LABEL_ROOM, side },
    };
  }

  /* Step 0: stage 1's slider face, and the random photo. */
  function drawRandomPoint(region) {
    const [faceCell, noiseCell] = split(region, [1, 1], true);
    const faceBox = pictureBox(faceCell);
    const unit = Math.min(faceBox.w / 1.9, faceBox.h / 2.3);   // half the height of the head
    const middleY = faceBox.y + faceBox.h / 2 + 0.1 * unit;
    drawFace(ctx, faceBox.x + faceBox.w / 2, middleY, unit, penFace);
    labelsUnder(faceBox, [t('s3penface')], COLOR.ink);
    const noiseBox = pictureBox(noiseCell);
    if (noise) drawPicture(noise, noiseBox, STATIC_COLOR);
    else drawEmptyFrame(noiseBox, STATIC_COLOR);
    labelsUnder(noiseBox, [t('s3randomphoto')], STATIC_COLOR);
  }

  /* Under the mix of step 1: how much of each face it has, in the colours of the faces. */
  function drawShares(box) {
    const ofB = Math.round(100 * mix);
    const parts = [[`${100 - ofB} %`, A_COLOR], [' + ', COLOR.ink], [`${ofB} %`, B_COLOR]];
    const size = 14;
    const widths = parts.map(([text]) => labelWidth(ctx, text, size));
    let x = box.x + (box.w - widths.reduce((sum, width) => sum + width, 0)) / 2;
    parts.forEach(([text, color], index) => {
      label(ctx, text, x, box.y + box.h + 20, { size, color });
      x += widths[index];
    });
  }

  /* Step 1: face a, the mix, face b, the two faces level with the middle of the mix. */
  function drawBetween(region) {
    const [aCell, mixCell, bCell] = split(region, [1, 1.7, 1], true);
    const mixBox = pictureBox(mixCell);
    const middleY = mixBox.y + mixBox.h / 2;
    const [aBox, bBox] = [aCell, bCell].map((cell) => {
      const box = pictureBox(cell);
      return { ...box, y: middleY - box.h / 2 };
    });
    drawPicture(pair.a.pixels, aBox, A_COLOR);
    labelsUnder(aBox, [pair.a.name], A_COLOR);
    drawPicture(pair.b.pixels, bBox, B_COLOR);
    labelsUnder(bBox, [pair.b.name], B_COLOR);
    drawPicture(blend(pair.a.pixels, pair.b.pixels, mix, mixed), mixBox, AVERAGE_COLOR);
    drawShares(mixBox);
  }

  function averageName() {
    if (isAverageOfAll()) return t('s3meanface');
    const count = averages.counts[stop];
    return count === 1 ? t('s3one') : t('s3averageof')(count);
  }

  /* The row under the average of step 2: the first faces in it, joined by +, then, if there
     are more, a word that says so. */
  function drawAveraged(row) {
    const count = averages.counts[stop];
    const drawn = count <= THUMBNAILS ? count : THUMBNAILS - 1;
    const more = count > drawn;
    const plus = 16;   // px for a + between two faces
    const moreText = more ? t('s3andmore') : '';
    const moreWidth = more ? plus + labelWidth(ctx, moreText, LABEL_SIZE) : 0;
    const rowWidth = (faceWidth) => drawn * faceWidth + (drawn - 1) * plus + moreWidth;
    let faceHeight = row.h;
    let faceWidth = faceHeight * FACE_WIDTH / FACE_HEIGHT;
    if (rowWidth(faceWidth) > row.w) {
      faceWidth = Math.max(8, (row.w - moreWidth - (drawn - 1) * plus) / drawn);
      faceHeight = faceWidth * FACE_HEIGHT / FACE_WIDTH;
    }
    let x = row.x + (row.w - rowWidth(faceWidth)) / 2;
    const y = row.y + (row.h - faceHeight) / 2;
    const middle = row.y + row.h / 2;
    for (let i = 0; i < drawn; i++) {
      if (i > 0) {
        label(ctx, '+', x + plus / 2, middle, { size: 15, align: 'center', base: 'middle' });
        x += plus;
      }
      drawPicture(averages.firstFaces[i], { x, y, w: faceWidth, h: faceHeight }, COLOR.ink, 0.45);
      x += faceWidth;
    }
    if (more) {
      label(ctx, moreText, x + plus / 2, middle, {
        size: LABEL_SIZE, base: 'middle', italic: true, alpha: 0.85,
      });
    }
  }

  /* Step 2: the average, and under it the faces it averages. */
  function drawAverage(region) {
    const rowHeight = clamp(region.h * 0.2, 28, 64);
    const box = pictureBox({ ...region, h: region.h - rowHeight - 8 });
    drawPicture(averages.pictures[stop], box, AVERAGE_COLOR);
    labelsUnder(box, [averageName()], AVERAGE_COLOR);
    drawAveraged({ x: region.x, y: region.y + region.h - rowHeight, w: region.w, h: rowHeight });
  }

  /* The sketch of the space of photos, a square of `side` px with its top left at (x, y). */
  function drawSketch({ x, y, side }) {
    const step = steps.step;
    const at = ([across, down]) => [x + across * side, y + down * side];
    const small = { size: 12, alpha: 0.9 };
    outlineRect(ctx, x, y, side, side, { color: COLOR.ink, alpha: 0.55, width: 1.3 });
    fittedLabel(t('s3sketch'), x + side / 2, y + side + 18, side + 30, {
      size: 12, align: 'center', italic: true, alpha: 0.75,
    });

    // the cloud of faces; in step 2 the faces in the average are lit
    const lit = step === STEP_AVERAGE && averages ? Math.min(averages.counts[stop], CLOUD_DOTS) : 0;
    sketch.cloud.forEach((point, index) => {
      const [dotX, dotY] = at(point);
      if (index < lit) dot(ctx, dotX, dotY, 2.6, AVERAGE_COLOR, 0.95);
      else dot(ctx, dotX, dotY, 2, COLOR.ink, 0.75);
    });
    const [nameX, nameY] = at([CLOUD_CENTRE[0], CLOUD_CENTRE[1] + 2 * CLOUD_SPREAD.long]);
    label(ctx, t('s3cloud'), nameX, nameY, { ...small, align: 'center' });

    // the random points, the newest larger and named
    randomDots.forEach((point, index) => {
      const newest = index === randomDots.length - 1;
      const [dotX, dotY] = at(point);
      dot(ctx, dotX, dotY, newest ? 4 : 2.8, STATIC_COLOR, newest ? 1 : 0.7);
      if (!newest) return;
      // the name on the side of the dot away from the cloud; above or under the dot where
      // that side has no room
      const text = t('s3static');
      const room = labelWidth(ctx, text, small.size) + 12;
      const away = point[0] < CLOUD_CENTRE[0] ? -1 : 1;
      if (away < 0 ? dotX - room > x : dotX + room < x + side) {
        label(ctx, text, dotX + 9 * away, dotY + 4, {
          ...small, color: STATIC_COLOR, align: away < 0 ? 'right' : 'left',
        });
        return;
      }
      const nameX = clamp(dotX, x + room / 2, x + side - room / 2);
      const nameY = point[1] > CLOUD_CENTRE[1] ? dotY + 18 : dotY - 9;
      label(ctx, text, nameX, nameY, { ...small, color: STATIC_COLOR, align: 'center' });
    });

    if (step === STEP_BETWEEN) {
      const [aX, aY] = at(sketch.ends[0]);
      const [bX, bY] = at(sketch.ends[1]);
      pencilLine(ctx, aX, aY, bX, bY, AVERAGE_COLOR, 0.8);
      dot(ctx, aX, aY, 4.5, A_COLOR);
      dot(ctx, bX, bY, 4.5, B_COLOR);
      dot(ctx, aX + (bX - aX) * mix, aY + (bY - aY) * mix, 4, AVERAGE_COLOR);
    }

    if (lit > 0) {   // the average of the faces lit, among them
      let sumX = 0;
      let sumY = 0;
      for (let index = 0; index < lit; index++) {
        sumX += sketch.cloud[index][0];
        sumY += sketch.cloud[index][1];
      }
      const [averageX, averageY] = at([sumX / lit, sumY / lit]);
      stroke(ctx, { color: AVERAGE_COLOR, width: 2 }, () => {
        ctx.arc(averageX, averageY, 7, 0, TAU);
      });
      dot(ctx, averageX, averageY, 2.5, AVERAGE_COLOR);
      label(ctx, t('s3average'), averageX - 11, averageY - 10, {
        ...small, color: AVERAGE_COLOR, align: 'right',
      });
    }
  }

  /* ---------- drawing: steps 3 and 4 ---------- */

  /* The mosaic, and the panel of faces beside it or, on a narrow figure, under it. */
  function crowdLayout() {
    const { width, height } = view;
    if (width >= height * 1.1) {
      const panelWidth = clamp(width * 0.27, 110, 220);
      return {
        mosaic: { x: 0, y: 0, w: width - panelWidth - GAP, h: height },
        panel: { x: width - panelWidth, y: 0, w: panelWidth, h: height },
      };
    }
    const panelHeight = clamp(height * 0.36, 100, 230);
    return {
      mosaic: { x: 0, y: 0, w: width, h: height - panelHeight - GAP },
      panel: { x: 0, y: height - panelHeight, w: width, h: panelHeight },
    };
  }

  /* The names of the people whose tiles are large enough, on a dark band at the bottom of the
     tile; the surname alone where the whole name does not fit. */
  function drawTileNames() {
    const size = 11;
    for (const tile of mosaic.tiles()) {
      if (tile.w * tile.h < NAMED_TILE.w * NAMED_TILE.h) break;   // the rest are smaller still
      if (tile.w < NAMED_TILE.w || tile.h < NAMED_TILE.h) continue;
      let name = tile.person.name;
      if (labelWidth(ctx, name, size) > tile.w - 6) name = name.split(' ').pop();
      if (labelWidth(ctx, name, size) > tile.w - 6) continue;
      fillRect(ctx, tile.x, tile.y + tile.h - 16, tile.w - 1, 15, COLOR.bg, 0.75);
      label(ctx, name, tile.x + tile.w / 2, tile.y + tile.h - 5, { size, align: 'center' });
    }
  }

  /* "Touch this" on the figure: the tile pulses, and under it a label says to tap it. */
  function drawTapHint(tile) {
    const pulse = pulseAt(steps.seconds);
    outlineRect(ctx, tile.x + 1, tile.y + 1, tile.w - 3, tile.h - 3, {
      color: COLOR.a1, width: 2 + 2 * pulse, alpha: 0.5 + 0.5 * pulse,
    });
    const text = t('s3tapme');
    const width = labelWidth(ctx, text, 14) + 16;
    const x = tile.x + tile.w / 2;
    fillRect(ctx, x - width / 2, tile.y + tile.h + 3, width, 22, COLOR.bg, 0.85);
    label(ctx, text, x, tile.y + tile.h + 19, {
      size: 14, color: COLOR.a1, align: 'center', alpha: 1,
    });
  }

  function outlineTile(tile, color, width) {
    outlineRect(ctx, tile.x, tile.y, tile.w - 1, tile.h - 1, { color, width, alpha: 1 });
  }

  /* Step 3: the average face, and the person tapped last. */
  function drawCrowdPanel(panel) {
    const [meanCell, personCell] = split(panel, [1, 1], panel.w > panel.h);
    const meanBox = pictureBox(meanCell);
    drawPicture(faces.mean, meanBox, AVERAGE_COLOR);
    labelsUnder(meanBox, [t('s3meanface')], AVERAGE_COLOR);
    const personBox = pictureBox(personCell);
    if (!chosen) {
      drawEmptyFrame(personBox, CHOSEN_COLOR);
      return;
    }
    drawPicture(chosen.pixels, personBox, CHOSEN_COLOR);
    labelsUnder(personBox, [chosen.name, t('s3photos')(chosen.person.images)], CHOSEN_COLOR);
  }

  /* Step 4: the face, on its trip or at its end, and where it goes. */
  function drawTripPanel(panel) {
    const box = pictureBox(panel, TRIP_LABEL_ROOM);
    drawPicture(pictureOnTrip(), box, AVERAGE_COLOR);
    const lines = trip ? [t('s3fromto')(nameOf(trip.from), nameOf(trip.to))] : [nameOf(shown)];
    if (!trip && shown.person) lines.push(t('s3photos')(shown.person.images));
    labelsUnder(box, lines, AVERAGE_COLOR);
  }

  function drawCrowd() {
    const layout = crowdLayout();
    mosaic.place(layout.mosaic, Math.min(window.devicePixelRatio || 1, 2));
    mosaic.paint();
    mosaic.draw(ctx);
    drawTileNames();
    if (hovered) outlineTile(hovered, COLOR.ink, 1.5);
    const marked = steps.step === STEP_CROWD ? chosen : (trip || {}).to || shown;
    const markedTile = marked && marked.person ? mosaic.tileOf(marked.person) : null;
    if (markedTile) outlineTile(markedTile, CHOSEN_COLOR, 2.5);
    if (nextAction(steps.step) === 'tile') drawTapHint(mosaic.tiles()[0]);
    if (steps.step === STEP_CROWD) drawCrowdPanel(layout.panel);
    else drawTripPanel(layout.panel);
  }

  function draw(dt) {
    steps.seconds += dt;
    if (trip) {
      trip.seconds += dt;
      if (trip.seconds >= TRAVEL_SECONDS) {
        shown = trip.to;
        trip = null;
      }
    }
    showCaption();
    showGuidance();
    clear(view);
    const { width, height } = view;
    const step = steps.step;
    if (step >= STEP_CROWD) {
      if (faces) drawCrowd();
      else drawLoading({ x: 0, y: 0, w: width, h: height });
      return;
    }
    const layout = sketchLayout();
    if (step === STEP_STATIC) drawRandomPoint(layout.pictures);
    else if (!faces) drawLoading(layout.pictures);
    else if (step === STEP_BETWEEN) drawBetween(layout.pictures);
    else drawAverage(layout.pictures);
    drawSketch(layout.sketch);
  }

  /* ---------- pointer: steps 3 and 4, the tiles of the mosaic ---------- */

  function tileUnder(event) {
    if (!mosaic || steps.step < STEP_CROWD) return null;
    const [x, y] = pointerPosition(canvas, event);
    return mosaic.tileAt(x, y);
  }

  canvas.addEventListener('pointerdown', (event) => {
    const tile = tileUnder(event);
    if (!tile) return;
    const face = personFace(tile.person);
    if (steps.step === STEP_CROWD) chosen = face;
    else travelTo(face);
  });
  canvas.addEventListener('pointermove', (event) => {
    hovered = tileUnder(event);
    canvas.style.cursor = hovered ? 'pointer' : '';
  });
  canvas.addEventListener('pointerleave', () => {
    hovered = null;
  });

  /* ---------- start ---------- */

  randomButton.addEventListener('click', () => {
    if (steps.step !== STEP_PLAY) pickRandomPoint();
    else if (faces) travelTo(randomFace());
  });
  meanButton.addEventListener('click', () => {
    if (faces) travelTo(averageFace());
  });
  mixSlider.addEventListener('input', () => {
    mix = Number(mixSlider.value) / Number(mixSlider.max);
    mixTouched = true;
  });
  // the ghost counts as seen where the reader lets go of the slider
  mixSlider.addEventListener('change', () => {
    if (mix >= MIDDLE[0] && mix <= MIDDLE[1]) sawGhost = true;
  });
  countSlider.addEventListener('input', () => {
    stop = Number(countSlider.value);
    countTouched = true;
    showCount();
  });

  // the sliders wait for the faces
  mixSlider.disabled = true;
  countSlider.disabled = true;
  steps.goTo(STEP_STATIC);
  load();

  return {
    view,
    draw,
    enter() {   // a load that failed is tried again
      if (loadFailed) load();
    },
    translate() {
      showCount();
      showNote();
    },
  };
}
