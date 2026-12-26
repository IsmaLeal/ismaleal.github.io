/* Stage 3 · where the faces live, told step by step.
   Step 0  a random point of the space of photos: every dot gets a grey at random. It is TV
           static, every time; beside it, stage 1's face with sliders set at random, which is a face
           every time. Key idea: almost every point of this space is static
   Step 1  how many photos there are: the number of possible photos, written out digit by
           digit, fills the figure; over it, at the same size, the number of atoms in the
           universe, which fits in a line
   Step 2  two real faces and a slider between them (the slider stage 2 ends with, now for
           every dot): the mix in the middle; under the pictures, one or two marked dots, each
           going from its number in one face to its number in the other. Halfway, the average
           of the two: a ghost, still face-like. Key idea: faces live together
   Step 3  the same pictures, halfway: the average of two faces. A button adds faces, one, then
           several, then all the rest; they pile up at the two sides and the average settles
           into one calm face. Key idea: the mean face, the centre of the cloud of faces. The
           text column then says, with the data's own shares, who is in the cloud

   Steps 0, 2 and 3 have, beside the pictures, a sketch of the space of photos, which says it
   is a sketch: a square; a small cloud of dots, the faces; a coral dot for every random point
   drawn. From step 2 on the sketch is zoomed in on the cloud: the two faces, the line between
   them and the mix on it; in step 3 the faces in the average, lit, and the average among them.

   Every picture of a face is drawn one square per dot. The faces are those of ../faces.js:
   evened out in light, grey outside a face-shaped oval. They load while the reader reads;
   steps 0 and 1 need none of them. */
import { TAU, clamp, smoothStep, seededRandom } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, outlineRect, fillRect, pencilLine, dot, label, labelWidth,
  textSize, isPhone,
} from '../draw.js';
import {
  byId, setVisible, setHighlighted, showKeyIdea, createSteps, seeAndDo, clickIntoMiddle,
  held, heldIn,
} from '../dom.js';
import { t } from '../i18n.js';
import { loadFaces } from '../faces.js';
import { FACE_WIDTH, FACE_HEIGHT } from '../align.js';
import { drawFace } from './s1-face.js';

const STEP_STATIC = 0;
const STEP_SIZE = 1;
const STEP_BETWEEN = 2;
const STEP_AVERAGE = 3;

const DOTS = FACE_WIDTH * FACE_HEIGHT;
const GREYS = 256;                 // the numbers a dot can hold: 0 … 255 (stage 2)
/* How many photos there are: every dot any of the greys. Its digits, as text. */
const POSSIBLE_PHOTOS = (BigInt(GREYS) ** BigInt(DOTS)).toString();
/* The atoms of the observable universe, to the nearest power of ten as it is usually
   estimated (about 10^80): a 1 and this many zeros. */
const ATOM_ZEROS = 80;
const WRITING_SECONDS = 7;         // step 1: the time the number of photos takes to be written
const PRESSES_TO_GO_ON = 3;        // step 0: random points drawn before "next" pulses
const MIDDLE = [0.4, 0.6];         // step 2: a slider let go between these clicks into the middle
const PAIR = ['Tiger Woods', 'Jennifer Aniston'];   // step 2, if the data has them
const AVERAGE_STOPS = [2, 3, 4, 10, 100, 1000];     // step 3: faces averaged; then every photo
const FEW_FACES = 4;               // step 3: up to this many, single faces still show
const MOST_THUMBNAILS = 100;       // step 3: the most faces drawn at the sides of the average
const ORDER_SEED = 7;              // the order in which step 3 takes the photos
const PEN_FACE_START = [0.5, 0.75, 0.35];   // stage 1's face, as its sliders start

/* The sketch, in units of its side, x to the right and y down from its top left corner.
   The cloud is longer one way than the other, as clouds of real points are (stage 4). */
const SKETCH_SEED = 3;
const CLOUD_DOTS = 90;
const CLOUD_CENTRE = [0.64, 0.36];
const CLOUD_SPREAD = { long: 0.085, short: 0.03, angle: -0.6 };
const AWAY = 5;                    // a random point lands at least this many spreads from it
const MOST_RANDOM_DOTS = 40;
const ZOOM = 3.2;                  // from step 2 on, the sketch shows the cloud this much larger
const ZOOM_WAIT = 0.5;             // seconds of step 2 before the sketch zooms in
const ZOOM_SECONDS = 1.2;

/* Layout, in px. */
const GAP = 16;                    // between the parts of the figure
const FRAME = 3;                   // a picture's frame reaches out this far from the picture
const LABEL_ROOM = 36;             // under a picture, for its label (up to two lines)
const SKETCH_LABEL_ROOM = 34;      // under the sketch, for its name
const LABEL_SIZE = 13;
const SMALLEST_ON_PHONE = 13;      // px; the same on a phone
const SMALLEST_LABEL = 10;         // a label too wide for its place shrinks down to this size
const NAMED_SKETCH = 140;          // a sketch this wide or more names the two faces at their dots
const DOT_ROW = 24;                // step 2: the height of the line of a marked dot
const TWO_DOT_ROWS = 260;          // pictures this high or more have room for two marked dots
const TILE_GAP = 3;                // step 3: between the faces piled at a side
const DIGIT_SHAPE = 0.62;          // step 1: the width of a digit's cell, in heights
const SKETCH_UNDER = 0.28;         // on a computer: the side of a sketch under the pictures, in heights
const SIDES_BESIDE = [1, 1.7, 1];  // steps 2 and 3: the widths of face a, the mix and face b
const SIDES_OVER = [1, 1.4, 1];    // … with the sketch under them, where there is more width

const computer = window.matchMedia(
  '(orientation: landscape) and (min-width: 861px) and (min-height: 521px)');

const STATIC_COLOR = COLOR.a1;
const A_COLOR = COLOR.a2;
const B_COLOR = COLOR.a3;
const AVERAGE_COLOR = COLOR.curve;   // the mix of step 2, the averages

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

/* The number of a dot, 0 (black) … 255 (white) as in stage 2, from its brightness (0 … 1). */
function numberOf(brightness) {
  return Math.round(255 * clamp(brightness, 0, 1));
}

/* The grey of that number, as a colour. */
function greyOf(number) {
  return `rgb(${number}, ${number}, ${number})`;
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
   Woods' name, flickering, and the average flickered. A picture that is `fixed` (its
   brightnesses never change) is copied into its small canvas only once. */
function makePainter() {
  const smalls = new WeakMap();   // pixels → its small canvas
  return (ctx, pixels, box, fixed = false) => {
    let small = smalls.get(pixels);
    if (!small || !fixed) {
      if (!small) {
        small = document.createElement('canvas');
        small.width = FACE_WIDTH;
        small.height = FACE_HEIGHT;
        smalls.set(pixels, small);
      }
      const smallContext = small.getContext('2d');
      const image = smallContext.createImageData(FACE_WIDTH, FACE_HEIGHT);
      const { data } = image;   // its bytes hold and round what is written into them
      for (let i = 0, at = 0; i < DOTS; i++, at += 4) {
        const grey = 255 * pixels[i];
        data[at] = grey;
        data[at + 1] = grey;
        data[at + 2] = grey;
        data[at + 3] = 255;
      }
      smallContext.putImageData(image, 0, 0);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, box.x, box.y, box.w, box.h);
    ctx.restore();
  };
}

/* The sketch of the space of photos:
     cloud     the dots of the cloud of faces, [x, y]: first the two of `ends`, then the
               others in no particular order
     ends      the two faces of step 2: two dots near the two ends of the cloud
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
  const ends = [nearEnd(0.08), nearEnd(0.92)];
  return {
    cloud: [...ends, ...cloud.filter((point) => !ends.includes(point))],
    ends,
    isAway: (point) => Math.hypot(...spreadsAway(point)) > AWAY,
  };
}


/* The boxes of `count` face pictures piled in a box, none wider than `widest`: in the number
   of columns that draws them largest, in the middle of the box. */
function pile(box, count, widest) {
  let best = null;
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const w = Math.min(widest, (box.w - TILE_GAP * (columns - 1)) / columns,
      (box.h - TILE_GAP * (rows - 1)) / rows * FACE_WIDTH / FACE_HEIGHT);
    if (!best || w > best.w) best = { columns, rows, w };
  }
  const { columns, rows, w } = best;
  const h = w * FACE_HEIGHT / FACE_WIDTH;
  const left = box.x + (box.w - columns * w - (columns - 1) * TILE_GAP) / 2;
  const top = box.y + (box.h - rows * h - (rows - 1) * TILE_GAP) / 2;
  return Array.from({ length: count }, (unused, index) => ({
    x: left + (index % columns) * (w + TILE_GAP),
    y: top + Math.floor(index / columns) * (h + TILE_GAP),
    w,
    h,
  }));
}

export default function setup() {
  const view = openCanvas('c3');
  const { ctx } = view;

  const keyIdea = byId('s3key');
  const note = byId('s3note');            // who is in the cloud, from the data's own shares
  const randomButton = byId('s3random');
  const addButton = byId('s3add');        // step 3: more faces into the average
  const mixLine = byId('s3mixl');         // the slider between two faces, with their names
  const mixSlider = byId('s3mix');
  const fromName = byId('s3from');
  const toName = byId('s3to');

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
  let wall = null;             // the number of photos, written out (see wallFor)
  // step 2
  let pair = null;             // the two faces and the dots marked on them (see makePair)
  let mix = 0;                 // 0 = face a, 1 = face b
  let mixTouched = false;
  let sawGhost = false;        // the reader has left the slider in the middle
  let atGhost = false;         // … and it is there since it was last let go
  const mixed = new Float32Array(DOTS);
  let zooming = false;         // the reader came from an earlier step: the sketch zooms in
  // step 3
  let averages = null;         // see makeAverages
  let stop = 0;                // the average on show is that of averages.counts[stop] photos

  /* ---------- the faces ---------- */

  /* Step 2: two real photos, evened out in light like every face of ../faces.js:
       a, b      { name, person, pixels }
       marked    the dots (indices) whose numbers the figure shows: the one that gets lightest
                 from a to b, and the one that gets darkest */
  function makePair() {
    const { samples } = faces;
    const named = PAIR.map((name) => samples.find((sample) => sample.name === name));
    const [a, b] = (named.every(Boolean) ? named : samples.slice(0, 2)).map((sample) => ({
      name: sample.name, person: sample.person, pixels: faces.normalized(sample.pixels),
    }));
    const change = (index) => b.pixels[index] - a.pixels[index];
    let lighter = 0;
    let darker = 0;
    for (let index = 1; index < DOTS; index++) {
      if (change(index) > change(lighter)) lighter = index;
      if (change(index) < change(darker)) darker = index;
    }
    return { a, b, marked: [lighter, darker] };
  }

  /* Step 3: the two photos of the pair, then the other photos of everyone in the cloud in a
     fixed shuffled order, each as its person's face:
       counts      how many photos each stop averages: AVERAGE_STOPS, then every photo
       pictures    the average at each stop. The first is the mix of step 2 halfway; the
                   average of every photo is the mean face of the data (up to the rounding of
                   the stored numbers), so the last is the mean face itself
       face(i)     photo i: 0 and 1 are the pair */
  function makeAverages() {
    const own = [pair.a.person, pair.b.person];
    const owners = [];   // one entry per photo but the two of the pair: the person in it
    for (const person of faces.people) {
      if (!person.usable) continue;
      const photos = person.images - (own.includes(person) ? 1 : 0);
      for (let photo = 0; photo < photos; photo++) owners.push(person);
    }
    const random = seededRandom(ORDER_SEED);
    for (let i = owners.length - 1; i > 0; i--) {   // shuffled (Fisher and Yates)
      const j = Math.floor(random() * (i + 1));
      [owners[i], owners[j]] = [owners[j], owners[i]];
    }
    // everyone's first photo goes before anyone's second (and the pair's other photos count
    // as seconds): the faces added first, those drawn, are all different people
    const seen = new Set(own);
    const firsts = [];
    const seconds = [];
    for (const person of owners) {
      (seen.has(person) ? seconds : firsts).push(person);
      seen.add(person);
    }
    const others = [...firsts, ...seconds];
    const total = others.length + 2;
    const counts = [...AVERAGE_STOPS.filter((count) => count < total), total];
    const sums = new Float64Array(faces.count);
    let added = 0;
    const pictures = counts.map((count) => {
      if (count === total) return faces.mean;
      const picture = blend(pair.a.pixels, pair.b.pixels, 0.5, new Float32Array(DOTS));
      if (count === 2) return picture;
      for (; added < count - 2; added++) {
        const { coords } = others[added];
        for (let k = 0; k < faces.count; k++) sums[k] += coords[k];
      }
      const rest = faces.faceFrom(Float32Array.from(sums, (sum) => sum / added));
      return blend(picture, rest, added / count, picture);
    });
    const drawn = [pair.a.pixels, pair.b.pixels];
    const face = (index) => {
      if (!drawn[index]) drawn[index] = faces.faceFrom(others[index - 2].coords);
      return drawn[index];
    };
    return { counts, pictures, face };
  }

  function useFaces(loaded) {
    faces = loaded;
    steps.begins();
    pair = makePair();
    averages = makeAverages();
    mixSlider.disabled = false;
    fromName.textContent = pair.a.name;
    fromName.style.color = A_COLOR;
    toName.textContent = pair.b.name;
    toName.style.color = B_COLOR;
    showNote();
    showAdding();
  }

  function load() {
    loadFailed = false;
    loadFaces().then(useFaces).catch(() => {
      loadFailed = true;
    });
  }

  /* ---------- what the reader does ---------- */

  /* Step 0: a random point of the space, and stage 1's face with its sliders set at random. */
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

  /* Step 1: how many digits of the number of photos are written by now. */
  function digitsWritten() {
    return Math.round(POSSIBLE_PHOTOS.length * clamp(steps.seconds / WRITING_SECONDS, 0, 1));
  }

  function isAverageOfAll() {
    return averages !== null && stop === averages.counts.length - 1;
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'random', 'mix', 'add', 'next', or '' for nothing in
     particular. */
  function nextAction(step) {
    if (step === STEP_STATIC) return presses >= PRESSES_TO_GO_ON ? 'next' : 'random';
    if (step === STEP_SIZE) return digitsWritten() === POSSIBLE_PHOTOS.length ? 'next' : '';
    if (!faces) return '';
    if (step === STEP_BETWEEN) return sawGhost ? 'next' : 'mix';
    return isAverageOfAll() ? '' : 'add';
  }

  /* Makes pulse the one control to touch next, and shows the key idea once the reader has
     seen what it says. Called every frame. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction(step);
    setHighlighted(randomButton, action === 'random');
    setHighlighted(mixLine, action === 'mix');
    setHighlighted(addButton, action === 'add');
    steps.lead(action === 'next' || (action === '' && steps.isLast()));

    let idea = '';
    if (step === STEP_STATIC && presses >= PRESSES_TO_GO_ON) idea = 's3k0';
    if (step === STEP_SIZE) idea = 's3k0';
    if (step === STEP_BETWEEN && sawGhost) idea = 's3k1';
    if (step === STEP_AVERAGE && isAverageOfAll()) idea = 's3k2';
    showKeyIdea(keyIdea, idea);
  }

  function staticCaption() {
    if (presses === 0) return t('s3c0');
    return t(presses < PRESSES_TO_GO_ON ? 's3c0b' : 's3c0c');
  }

  function sizeCaption() {
    if (digitsWritten() < POSSIBLE_PHOTOS.length) return t('s3c1')(GREYS, DOTS);
    return t('s3c1b')(POSSIBLE_PHOTOS.length);
  }

  function betweenCaption() {
    if (sawGhost) return atGhost ? t('s3c2b') : seeAndDo(t('s3c2mid'), t('s3c2b'));
    return mixTouched ? t('s3c2mid') : t('s3c2');
  }

  function averageCaption() {
    const count = averages.counts[stop];
    if (isAverageOfAll()) return t('s3c3all')(roughly(count));
    if (count === 2) return t('s3c3');
    return count <= FEW_FACES ? t('s3c3few')(count) : t('s3c3many');
  }

  function showCaption() {
    const step = steps.step;
    let text = '';
    if (step === STEP_STATIC) text = staticCaption();
    else if (step === STEP_SIZE) text = sizeCaption();
    else if (!faces) text = t(loadFailed ? 's3loadfail' : 'loading');
    else if (step === STEP_BETWEEN) text = betweenCaption();
    else text = averageCaption();
    steps.say(text);
  }

  /* Step 3: the button that adds faces says how many its next press adds; with every photo
     in, it goes and the note on who is in the cloud comes. */
  function showAdding() {
    const adding = steps.step === STEP_AVERAGE && averages !== null && !isAverageOfAll();
    setVisible(addButton, adding);
    setVisible(note, steps.step === STEP_AVERAGE && isAverageOfAll());
    if (!adding) return;
    const { counts } = averages;
    const more = counts[stop + 1] - counts[stop];
    if (stop + 2 === counts.length) addButton.textContent = t('s3addall');
    else addButton.textContent = more === 1 ? t('s3add') : t('s3addmany')(more);
  }

  /* The note on who is in the cloud: of every 100 photos, how many show men, and white
     people, as the data measured them. */
  function showNote() {
    const about = faces && faces.about;
    if (!about || about.malePhotos === undefined || about.whitePhotos === undefined) {
      note.textContent = '';
      return;
    }
    note.textContent = t('s3note')(Math.round(100 * about.malePhotos),
      Math.round(100 * about.whitePhotos));
  }

  /* Every step starts afresh. Going back to step 0 forgets the random points; going on keeps
     them in the sketch. */
  const steps = createSteps('s3', STEP_AVERAGE, (step, previousStep) => {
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
    atGhost = false;
    zooming = previousStep < step;
    stop = 0;
    setVisible(randomButton, step === STEP_STATIC);
    setVisible(mixLine, step === STEP_BETWEEN);
    showAdding();
  });

  /* ---------- drawing: pieces ---------- */

  /* A line of text at (x, y), shrunk down to SMALLEST_LABEL to fit maxWidth, and put in two
     lines if it still does not fit. Returns the y of the line that would come next. */
  function fittedLabel(text, x, y, maxWidth, options = {}) {
    if (isPhone()) return fittedOnPhone(text, x, y, maxWidth, options);
    let size = options.size || LABEL_SIZE;
    while (size > SMALLEST_LABEL && labelWidth(ctx, text, size) > maxWidth) size--;
    const lines = labelWidth(ctx, text, size) > maxWidth ? inTwoLines(text) : [text];
    lines.forEach((line, index) => {
      label(ctx, line, x, y + index * size * 1.2, { ...options, size });
    });
    return y + lines.length * size * 1.2;
  }

  /* The same on a phone, where the letters are larger (textSize): they shrink down to
     SMALLEST_ON_PHONE to go in one line, or else in two. */
  function fittedOnPhone(text, x, y, maxWidth, options) {
    const usual = textSize(options.size || LABEL_SIZE);
    const sizeFor = (lines) => {
      let size = usual;
      while (size > SMALLEST_ON_PHONE
        && lines.some((line) => labelWidth(ctx, line, size, true) > maxWidth)) size -= 0.5;
      return size;
    };
    let lines = [text];
    let size = sizeFor(lines);
    if (labelWidth(ctx, text, size, true) > maxWidth) {
      lines = inTwoLines(text);
      size = sizeFor(lines);
    }
    lines.forEach((line, index) => {
      label(ctx, line, x, y + index * size, { ...options, size, exact: true });
    });
    return y + lines.length * size;
  }

  /* A line of text under a picture, in its middle, in this colour. */
  function labelUnder(box, text, color) {
    const middle = box.x + box.w / 2;
    const room = Math.min(box.w + 28, 2 * middle, 2 * (view.width - middle));   // none off the figure
    fittedLabel(text, middle, box.y + box.h + 18, room, { color, align: 'center' });
  }

  /* A face picture in its box, framed in a colour. A picture that never changes is `fixed`. */
  function drawPicture(pixels, box, color, fixed = false) {
    paint(ctx, pixels, box, fixed);
    const out = FRAME - 1;
    outlineRect(ctx, box.x - out, box.y - out, box.w + 2 * out, box.h + 2 * out, {
      color, width: 1.6, alpha: 0.9,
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

  /* ---------- drawing: step 1, the number of photos ---------- */

  /* The digits of the number of photos, written in lines that fill a region of this size, as
     large as they fit: { canvas, ratio, columns, cellW, cellH } (a digit takes a cell). Drawn
     once for each size of the figure. */
  function wallFor(width, height) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (wall && wall.width === width && wall.height === height && wall.ratio === ratio) {
      return wall;
    }
    const count = POSSIBLE_PHOTOS.length;
    let cellH = 16;
    let columns = Math.floor(width / (cellH * DIGIT_SHAPE));
    while (cellH > 2 && Math.ceil(count / columns) * cellH > height) {
      cellH -= 0.25;
      columns = Math.floor(width / (cellH * DIGIT_SHAPE));
    }
    const cellW = cellH * DIGIT_SHAPE;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    const wallContext = canvas.getContext('2d');
    wallContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (let index = 0; index < count; index++) {
      label(wallContext, POSSIBLE_PHOTOS[index], (index % columns + 0.5) * cellW,
        (Math.floor(index / columns) + 0.5) * cellH,
        { size: cellH * 1.05, exact: true, color: STATIC_COLOR, align: 'center', base: 'middle', alpha: 1 });
    }
    wall = { width, height, ratio, canvas, columns, cellW, cellH };
    return wall;
  }

  /* Step 1: the atoms of the universe, a number that fits in a line; under it, at the same
     size, the number of photos being written. */
  function drawSize() {
    const { width, height } = view;
    const atomsTop = 22;    // the line of the number of atoms
    const wallTop = 76;
    const { canvas, ratio, columns, cellW, cellH } = wallFor(width, height - wallTop);
    label(ctx, t('s3atoms')(ATOM_ZEROS), 0, 14, { size: LABEL_SIZE });
    for (let index = 0; index <= ATOM_ZEROS; index++) {
      label(ctx, index === 0 ? '1' : '0', (index + 0.5) * cellW, atomsTop + cellH / 2, {
        size: cellH * 1.05, exact: true, align: 'center', base: 'middle', alpha: 1,
      });
    }
    const written = digitsWritten();
    label(ctx, t('s3possible')(written), 0, wallTop - 10, {
      size: LABEL_SIZE, color: STATIC_COLOR,
    });
    // the digits written so far: the whole lines, then the part of the last line
    const lines = Math.floor(written / columns);
    const rest = written % columns;
    if (lines > 0) {
      ctx.drawImage(canvas, 0, 0, width * ratio, lines * cellH * ratio,
        0, wallTop, width, lines * cellH);
    }
    if (rest > 0) {
      ctx.drawImage(canvas, 0, lines * cellH * ratio, rest * cellW * ratio, cellH * ratio,
        0, wallTop + lines * cellH, rest * cellW, cellH);
    }
  }

  /* ---------- drawing: steps 0, 2 and 3 ---------- */

  /* The pictures over the whole width, and the sketch, `side` px wide, under them. */
  function sketchUnder(side) {
    const { width, height } = view;
    return {
      pictures: { x: 0, y: 0, w: width, h: height - side - SKETCH_LABEL_ROOM - GAP },
      sketch: { x: (width - side) / 2, y: height - side - SKETCH_LABEL_ROOM, side },
      sides: SIDES_OVER,
    };
  }

  /* The pictures, and the sketch beside them or, on a narrow figure, under them. On a computer
     it goes under them also where the pictures come out larger that way. */
  function sketchLayout() {
    const { width, height } = view;
    const beside = usualLayout();
    if (!computer.matches || width < height * 1.15) return beside;
    const under = sketchUnder(height * SKETCH_UNDER);
    return pictureArea(under) > pictureArea(beside) ? under : beside;
  }

  /* How much the pictures of this step cover in a layout, in square px. */
  function pictureArea({ pictures, sides }) {
    const boxes = [];
    if (steps.step === STEP_STATIC) {
      boxes.push(...split(pictures, [1, 1], true).map((cell) => pictureBox(cell)));
    } else {
      const { aBox, mixBox, bBox } = blendLayout(pictures, sides);
      boxes.push(aBox, mixBox, bBox);
    }
    return boxes.reduce((sum, { w, h }) => sum + w * h, 0);
  }

  function usualLayout() {
    const { width, height } = view;
    if (width >= height * 1.15) {
      const side = Math.min(height - SKETCH_LABEL_ROOM - 4, width * 0.28);
      return {
        pictures: { x: 0, y: 0, w: width - side - GAP, h: height },
        sketch: { x: width - side - 2, y: (height - side - SKETCH_LABEL_ROOM) / 2, side },
        sides: SIDES_BESIDE,
      };
    }
    const side = Math.min(width * 0.7, height * 0.36);
    return {
      pictures: { x: 0, y: 0, w: width, h: height - side - SKETCH_LABEL_ROOM - GAP },
      sketch: { x: (width - side) / 2, y: height - side - SKETCH_LABEL_ROOM, side },
      sides: SIDES_BESIDE,
    };
  }

  /* Step 0: stage 1's face with sliders, and the random photo. */
  function drawRandomPoint(region) {
    const [faceCell, noiseCell] = split(region, [1, 1], true);
    const faceBox = pictureBox(faceCell);
    const unit = Math.min(faceBox.w / 1.9, faceBox.h / 2.3);   // half the height of the head
    const middleY = faceBox.y + faceBox.h / 2 + 0.1 * unit;
    drawFace(ctx, faceBox.x + faceBox.w / 2, middleY, unit, penFace);
    labelUnder(faceBox, t('s3penface'), COLOR.ink);
    const noiseBox = pictureBox(noiseCell);
    if (noise) drawPicture(noise, noiseBox, STATIC_COLOR);
    else drawEmptyFrame(noiseBox, STATIC_COLOR);
    labelUnder(noiseBox, t('s3randomphoto'), STATIC_COLOR);
  }

  /* Steps 2 and 3, the same places in both: face a (in step 3, the faces piled at the left),
     the mix or the average, larger, face b (the faces piled at the right), the two sides
     level with the middle of the mix; and under them a band for `rows` lines of marked dots
     (in step 3, for the faces not drawn). sides: the widths of the three, as shares. aRoom and bRoom are the room the piles have. */
  function blendLayout(region, sides) {
    const rows = region.h >= TWO_DOT_ROWS ? 2 : 1;
    const labelRoom = LABEL_ROOM + (isPhone() ? 8 : 0);   // the names of the faces clear the band
    const bandHeight = rows * DOT_ROW + (rows - 1) * 6;
    const [aCell, mixCell, bCell] = split({ ...region, h: region.h - bandHeight - 6 },
      sides, true);
    const mixBox = pictureBox(mixCell, labelRoom);
    // the pictures and the band, together, in the middle of the region
    const fromMixToBand = mixBox.h + labelRoom - 6;
    mixBox.y = region.y + (region.h - fromMixToBand - bandHeight) / 2;
    const middleY = mixBox.y + mixBox.h / 2;
    const [aBox, bBox] = [aCell, bCell].map((cell) => {
      const box = pictureBox(cell, labelRoom);
      return { ...box, y: middleY - box.h / 2 };
    });
    const band = { x: region.x, y: mixBox.y + fromMixToBand, w: region.w, h: bandHeight };
    const [aRoom, bRoom] = [aCell, bCell].map((cell) => ({ ...cell, y: mixBox.y, h: mixBox.h }));
    return { aBox, mixBox, bBox, aRoom, bRoom, rows, band };
  }

  /* Under the mix of step 2: how much of each face it has, in the colours of the faces. */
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

  /* A ring around a dot of a picture, with the dot's name in the figure if it has one. */
  function drawRing(box, index, name) {
    const x = box.x + (index % FACE_WIDTH + 0.5) * box.w / FACE_WIDTH;
    const y = box.y + (Math.floor(index / FACE_WIDTH) + 0.5) * box.h / FACE_HEIGHT;
    const radius = Math.max(4, 1.5 * box.w / FACE_WIDTH);
    for (const style of [{ color: COLOR.bg, width: 3.5 }, { color: COLOR.ink, width: 1.5 }]) {
      stroke(ctx, style, () => ctx.arc(x, y, radius, 0, TAU));
    }
    if (name) label(ctx, name, x + radius + 3, y + 4, { size: 11, alpha: 1 });
  }

  /* A dot of a picture, enlarged: a square of its grey with its number on it, framed in a
     colour, its middle at x. */
  function drawSwatch(x, y, brightness, color) {
    const number = numberOf(brightness);
    const w = DOT_ROW + 6;
    fillRect(ctx, x - w / 2, y, w, DOT_ROW, greyOf(number));
    outlineRect(ctx, x - w / 2, y, w, DOT_ROW, { color, width: 1.6, alpha: 1 });
    label(ctx, `${number}`, x, y + DOT_ROW / 2 + 1, {
      size: 12, color: number > 140 ? COLOR.bg : COLOR.ink, align: 'center', base: 'middle',
      alpha: 1,
    });
  }

  /* Step 2, the line of a marked dot: under face a, the dot in face a; under face b, the dot
     in face b; between them every grey on the way, and on it the dot in the mix, which moves
     with the slider. */
  function drawDotRow({ aBox, bBox }, y, index, name) {
    const from = pair.a.pixels[index];
    const to = pair.b.pixels[index];
    const half = DOT_ROW / 2 + 3;   // half the width of a swatch
    const fromX = aBox.x + aBox.w / 2;
    const toX = bBox.x + bBox.w / 2;
    const start = fromX + half + 4;
    const end = toX - half - 4;
    ctx.save();
    const greys = ctx.createLinearGradient(start, 0, end, 0);
    greys.addColorStop(0, greyOf(numberOf(from)));
    greys.addColorStop(1, greyOf(numberOf(to)));
    ctx.fillStyle = greys;
    ctx.fillRect(start, y + DOT_ROW / 2 - 4, end - start, 8);
    ctx.restore();
    if (name && fromX - half - 12 >= 0) {
      label(ctx, name, fromX - half - 6, y + DOT_ROW / 2 + 4, {
        size: 11, align: 'right', alpha: 1,
      });
    }
    drawSwatch(fromX, y, from, A_COLOR);
    drawSwatch(toX, y, to, B_COLOR);
    drawSwatch(start + half + (end - start - 2 * half) * mix, y, from + (to - from) * mix,
      AVERAGE_COLOR);
  }

  /* Step 2: face a, the mix, face b; the marked dots, ringed on the three, and their lines. */
  function drawBetween(region, sides) {
    const layout = blendLayout(region, sides);
    const { aBox, mixBox, bBox, rows, band } = layout;
    drawPicture(pair.a.pixels, aBox, A_COLOR, true);
    labelUnder(aBox, pair.a.name, A_COLOR);
    drawPicture(pair.b.pixels, bBox, B_COLOR, true);
    labelUnder(bBox, pair.b.name, B_COLOR);
    drawPicture(blend(pair.a.pixels, pair.b.pixels, mix, mixed), mixBox, AVERAGE_COLOR);
    drawShares(mixBox);
    pair.marked.slice(0, rows).forEach((index, row) => {
      const name = rows > 1 ? `${row + 1}` : '';
      for (const box of [aBox, mixBox, bBox]) drawRing(box, index, name);
      drawDotRow(layout, band.y + row * (DOT_ROW + 6), index, name);
    });
  }

  /* Step 3: the average where the mix was; at its sides, where the two faces were, the faces
     in it, piled, one to the left and one to the right in turn, as large at one side as at
     the other; in the band, how many more there are than those drawn. */
  function drawAverage(region, sides) {
    const { aBox, mixBox, bBox, aRoom, bRoom, band } = blendLayout(region, sides);
    const count = averages.counts[stop];
    const drawn = Math.min(count, MOST_THUMBNAILS);
    [aRoom, bRoom].forEach((room, right) => {
      pile(room, Math.ceil(drawn / 2), aBox.w).forEach((box, place) => {
        const index = 2 * place + right;
        if (index >= drawn) return;
        paint(ctx, averages.face(index), box, true);
        if (index < 2) {
          outlineRect(ctx, box.x - 2, box.y - 2, box.w + 4, box.h + 4, {
            color: [A_COLOR, B_COLOR][index], width: 1.6, alpha: 0.9,
          });
        }
      });
    });
    if (count === 2) {
      labelUnder(aBox, pair.a.name, A_COLOR);
      labelUnder(bBox, pair.b.name, B_COLOR);
    }
    drawPicture(averages.pictures[stop], mixBox, AVERAGE_COLOR, true);
    labelUnder(mixBox, isAverageOfAll() ? t('s3meanface') : t('s3averageof')(count),
      AVERAGE_COLOR);
    if (count > drawn) {
      const more = count - drawn;
      const text = isAverageOfAll() ? t('s3andrest')(roughly(more)) : t('s3andmore')(more);
      label(ctx, text, band.x + band.w / 2, band.y + band.h / 2, {
        size: LABEL_SIZE, align: 'center', base: 'middle', italic: true, alpha: 0.85,
      });
    }
  }

  /* How far the sketch has zoomed in on the cloud, from 0 to 1. */
  function zoomNow() {
    if (steps.step === STEP_AVERAGE) return 1;
    if (steps.step !== STEP_BETWEEN) return 0;
    return zooming ? smoothStep((steps.seconds - ZOOM_WAIT) / ZOOM_SECONDS) : 1;
  }

  /* The mix or the average in the sketch: a ringed dot, clear of the dots under it. */
  function drawMarker(x, y) {
    dot(ctx, x, y, 10, COLOR.bg);
    stroke(ctx, { color: AVERAGE_COLOR, width: 2 }, () => ctx.arc(x, y, 8, 0, TAU));
    dot(ctx, x, y, 3.5, AVERAGE_COLOR);
  }

  /* The name of one of the two faces at its dot of the sketch, under it or over it. */
  function drawEndName(text, dotX, dotY, under, color, alpha, { x, side }) {
    const half = labelWidth(ctx, text, 11) / 2 + 4;
    if (side < NAMED_SKETCH) return;
    const textX = clamp(dotX, x + half, x + side - half);
    const textY = dotY + (under ? 23 : -13);
    fillRect(ctx, textX - half, textY - 11, 2 * half, 15, COLOR.bg, 0.8 * alpha);
    label(ctx, text, textX, textY, { size: 11, color, align: 'center', alpha });
  }

  /* The sketch of the space of photos, a square of `side` px with its top left at (x, y);
     zoomed in, what is left of the square is the cloud and its surroundings. */
  function drawSketch(square) {
    const { x, y, side } = square;
    const step = steps.step;
    const zoom = zoomNow();
    const scale = 1 + (ZOOM - 1) * zoom;
    // zoomed in, the middle of the square is the point halfway between the two faces
    const middle = [0, 1].map((axis) => 0.5
      + ((sketch.ends[0][axis] + sketch.ends[1][axis]) / 2 - 0.5) * zoom);
    const at = ([across, down]) => [
      x + side * (0.5 + (across - middle[0]) * scale),
      y + side * (0.5 + (down - middle[1]) * scale),
    ];
    const larger = 1 + 0.4 * zoom;   // dots grow a little with the zoom
    const small = { size: 12, alpha: 0.9 };
    outlineRect(ctx, x, y, side, side, { color: COLOR.ink, alpha: 0.55, width: 1.3 });
    // on a computer its name may be wider than the square, as far as the figure goes
    const nameRoom = computer.matches ? 2 * Math.min(x + side / 2, view.width - x - side / 2) : side;
    fittedLabel(t(zoom < 0.5 ? 's3sketch' : 's3zoomed'), x + side / 2, y + side + 18, nameRoom, {
      size: 12, align: 'center', italic: true, alpha: 0.75,
    });
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, side, side);
    ctx.clip();

    // the cloud of faces; in step 3 the faces in the average are lit
    const lit = step === STEP_AVERAGE && averages ? Math.min(averages.counts[stop], CLOUD_DOTS) : 0;
    sketch.cloud.forEach((point, index) => {
      const [dotX, dotY] = at(point);
      if (index < lit) dot(ctx, dotX, dotY, 2.6 * larger, AVERAGE_COLOR, 0.95);
      else dot(ctx, dotX, dotY, 2 * larger, COLOR.ink, 0.75);
    });
    const [nameX, nameY] = at([CLOUD_CENTRE[0], CLOUD_CENTRE[1] + 2 * CLOUD_SPREAD.long]);
    label(ctx, t('s3cloud'), nameX, nameY, {
      ...small, align: 'center', alpha: 0.9 * (1 - zoom),
    });

    // the random points, the newest larger and named; they fade as the sketch zooms in
    randomDots.forEach((point, index) => {
      if (zoom === 1) return;
      const newest = index === randomDots.length - 1;
      const [dotX, dotY] = at(point);
      dot(ctx, dotX, dotY, newest ? 4 : 2.8, STATIC_COLOR, (newest ? 1 : 0.7) * (1 - zoom));
      if (!newest) return;
      // the name on the side of the dot away from the cloud; above or under the dot where
      // that side has no room
      const text = t('s3static');
      const options = { ...small, color: STATIC_COLOR, alpha: 0.9 * (1 - zoom) };
      const room = labelWidth(ctx, text, small.size) + 12;
      const away = point[0] < CLOUD_CENTRE[0] ? -1 : 1;
      if (away < 0 ? dotX - room > x : dotX + room < x + side) {
        label(ctx, text, dotX + 9 * away, dotY + 4, {
          ...options, align: away < 0 ? 'right' : 'left',
        });
        return;
      }
      const textX = clamp(dotX, x + room / 2, x + side - room / 2);
      const textY = point[1] > CLOUD_CENTRE[1] ? dotY + 18 : dotY - 9;
      label(ctx, text, textX, textY, { ...options, align: 'center' });
    });

    // the two faces; between them, while they are the only two, the line the mix travels
    if (pair && (step === STEP_BETWEEN || step === STEP_AVERAGE)) {
      const [aX, aY] = at(sketch.ends[0]);
      const [bX, bY] = at(sketch.ends[1]);
      const onlyTwo = step === STEP_BETWEEN || lit === 2;
      if (onlyTwo) pencilLine(ctx, aX, aY, bX, bY, AVERAGE_COLOR, 0.8);
      dot(ctx, aX, aY, 4.5 * larger, A_COLOR);
      dot(ctx, bX, bY, 4.5 * larger, B_COLOR);
      if (onlyTwo) {
        drawEndName(pair.a.name, aX, aY, aY > bY, A_COLOR, zoom, square);
        drawEndName(pair.b.name, bX, bY, bY >= aY, B_COLOR, zoom, square);
      }
      if (step === STEP_BETWEEN) {
        const mixX = aX + (bX - aX) * mix;
        const mixY = aY + (bY - aY) * mix;
        drawMarker(mixX, mixY);
      }
    }

    if (lit > 0) {   // the average of the faces lit, among them
      let sumX = 0;
      let sumY = 0;
      for (let index = 0; index < lit; index++) {
        sumX += sketch.cloud[index][0];
        sumY += sketch.cloud[index][1];
      }
      const [averageX, averageY] = at([sumX / lit, sumY / lit]);
      drawMarker(averageX, averageY);
      const text = t('s3average');
      const width = labelWidth(ctx, text, small.size) + 6;
      fillRect(ctx, averageX - 12 - width, averageY - 23, width, 16, COLOR.bg, 0.8);
      label(ctx, text, averageX - 15, averageY - 11, {
        ...small, color: AVERAGE_COLOR, align: 'right', alpha: 1,
      });
    }
    ctx.restore();
  }

  function draw(dt) {
    steps.seconds += dt;
    showCaption();
    showGuidance();
    clear(view);
    const step = steps.step;
    if (step === STEP_SIZE) {
      drawSize();
      return;
    }
    const layout = sketchLayout();
    if (step === STEP_STATIC) drawRandomPoint(layout.pictures);
    else if (!faces) drawLoading(layout.pictures);
    else if (step === STEP_BETWEEN) drawBetween(layout.pictures, layout.sides);
    else drawAverage(layout.pictures, layout.sides);
    drawSketch(layout.sketch);
  }

  /* ---------- start ---------- */

  randomButton.addEventListener('click', pickRandomPoint);
  mixSlider.addEventListener('input', () => {
    mix = Number(mixSlider.value) / Number(mixSlider.max);
    mixTouched = true;
  });
  // a slider let go near the middle clicks into it: the ghost is seen
  clickIntoMiddle(mixSlider, MIDDLE, (inMiddle) => {
    atGhost = inMiddle;
    if (!atGhost) return;
    mix = 0.5;
    sawGhost = true;
  });
  addButton.addEventListener('click', () => {
    if (isAverageOfAll()) return;
    stop++;
    showAdding();
  });

  mixSlider.disabled = true;   // the slider waits for the faces
  steps.undoes({
    draw,
    get: () => ({
      presses, noise: held(noise), penFace, randomDots, mix, mixTouched, sawGhost, atGhost, stop,
    }),
    set(kept) {
      ({ presses, penFace, mix, mixTouched, sawGhost, atGhost, stop } = kept);
      noise = heldIn(kept.noise);
      randomDots.splice(0, randomDots.length, ...kept.randomDots);
      mixSlider.value = Math.round(mix * Number(mixSlider.max));
      showAdding();
    },
  });
  steps.goTo(STEP_STATIC);
  load();

  return {
    view,
    draw,
    enter() {   // a load that failed is tried again
      if (loadFailed) load();
    },
    translate() {
      showNote();
      showAdding();
    },
  };
}
