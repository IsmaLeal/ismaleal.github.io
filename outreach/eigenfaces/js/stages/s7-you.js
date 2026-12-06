/* Stage 7 · your face among the celebrities, told step by step.
   Step 0  a photo of the reader's face (the camera, a file, or an example face): the computer
           finds the eyes, or the reader drags two circles onto them, and the face is cut out
           as the faces of the celebrities were; next to the photo, how the computer sees it
   Step 1  your numbers: your face rebuilt from the mean face and more and more eigenfaces
           (the game of stage 6), and the bars of your ID card
   Step 2  your look-alikes: the 5 celebrities nearest your face, with their photos, and a line
           of distance on which every celebrity is a dot; a tap on a dot says who it is
   Step 3  a chain of look-alikes from you to any celebrity the reader picks: a filmstrip, then
           a flight along it
   Step 4  your anti-you: a slider along the line from your face through the mean face and
           beyond (anti-you, nobody, you, super-you), and the celebrity nearest your anti-you
   Step 5  something that is not a face: its photo is cut out in the middle, with no eyes to
           look for; rebuilt from eigenfaces it becomes a ghost of a face, and a meter says
           whether it looks like a face
   Step 6  the honest note, and free play: new photos, and how the look-alikes change

   In every step the caption gives one instruction, and the control it names pulses.
   Without a photo of the reader, the steps after the first use an example face.
   The faces of the celebrities come from ../faces.js; finding the eyes and cutting the face out,
   from ../align.js. The reader's photo never leaves the browser. */
import { clamp, smoothStep } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, fillRect, outlineRect, pencilLine, arrow, dot, label, labelWidth,
  pulseAt,
} from '../draw.js';
import {
  byId, setVisible, setPressed, setHighlighted, pointerPosition, showKeyIdea, createSteps,
} from '../dom.js';
import { t, setText } from '../i18n.js';
import { loadFaces } from '../faces.js';
import { findEyes, alignFace, prepareEyes } from '../align.js';
import {
  drawPicture, fitInside, drawFilling, drawName, drawPerson, faceOfPerson,
} from './s7-pictures.js';
import {
  createCamera, photoFromFile, middleBox, eyesForBox, pictureAsPhoto, upsideDown, staticPicture,
  mugPhoto,
} from './s7-photos.js';

const STEP_PHOTO = 0;
const STEP_NUMBERS = 1;
const STEP_LOOKALIKES = 2;
const STEP_CHAIN = 3;
const STEP_ANTI = 4;
const STEP_OBJECT = 5;
const STEP_HONEST = 6;

/* Step 1: the stops of the slider, how many eigenfaces rebuild the face; the last is all of
   them (faces.count), as in stage 6. */
const USED_COUNTS = [1, 2, 5, 10, 20, 50, Infinity];
/* How alike the rebuilt face and the face are, from 0 to 1, in the words of the caption:
   the caption uses the first of these that the likeness does not reach. */
const LIKENESS_LEVELS = [0.3, 0.65, 0.92];
const ALIKE_LEVEL = 2;           // from this level on, the caption sends the reader on
/* Measured on the 16 faces of faces.samples: with all 200 eigenfaces, from 0.67 to 0.91; with
   50, from 0.43 to 0.78. A face from another camera may stay below ALIKE_LEVEL even with all
   of them: then the caption says so, and sends the reader on. */
const MOST_BAR = 3;              // a bar of the ID card is drawn up to this many spreads

const LOOKALIKES = 5;            // step 2: how many look-alikes have a card
const DOT_REACH = 16;            // px: a tap this near a dot picks it

/* Step 3: the flight stays at each stop, then moves on to the next. */
const STAY_SECONDS = 0.7;
const MOVE_SECONDS = 1.1;

/* Step 4: the line through the mean face. Each coordinate of a face on it is the reader's
   times the position: -1 anti-you, 0 nobody (the mean face), 1 you, 2 super-you. The first
   coordinates are mostly the light of the photo, not the person: they keep the reader's. */
const LINE_STOPS = [
  { at: -1, name: 's7anti' }, { at: 0, name: 's7nobody' }, { at: 1, name: 's7you' },
  { at: 2, name: 's7super' },
];
const LIGHT_COORDS = 2;
const LINE_SNAP = 0.08;          // a position this near a stop goes to the stop
const AT_STOP = 0.1;             // the caption speaks of a stop within this distance of it

/* Step 5: the examples of things that are not faces, by the key of their name. */
const OBJECT_EXAMPLES = ['s7mug', 's7static', 's7upside'];
/* A picture with less detail than this (see detailOf) is too plain to be a face. The eigenfaces
   rebuild a flat or smoothly shaded picture better than any face (they are made of smooth
   shading too), so such a picture must be told apart by its lack of detail. Measured: the 16
   real faces of faces.samples have 0.24 to 0.46; flat and smoothly shaded pictures, under 0.06. */
const PLAIN_BELOW = 0.12;

const PAD = 10;                  // px around the figure
const EYE_REACH = 22;            // px: a press this near an eye's circle drags it
const FACE_SHAPE = 0.8;          // width / height of a face picture (64 x 80)

/* A number from 0 to 1 that is always the same for the same index: how high above the line
   of distance a person's dot is drawn, so that the dots do not all fall on one line. */
function liftOf(index) {
  return (((index + 1) * 2654435761) >>> 0) / 4294967296;
}

/* How much a picture (Float32Array of the data's size) changes from each pixel to the next,
   next to how much it changes over the whole face; both inside the face ellipse (faces.mask).
   0 for a flat or smoothly shaded picture; about 0.3 for a face; more than 1 for TV static. */
function detailOf(pixels, faces) {
  const { width, height, mask } = faces;
  let sum = 0;
  let inside = 0;
  for (let i = 0; i < pixels.length; i++) {
    if (mask[i]) {
      sum += pixels[i];
      inside++;
    }
  }
  const average = sum / inside;
  let spread = 0;
  let steps = 0;
  let pairs = 0;
  for (let j = 0; j < height - 1; j++) {
    for (let i = 0; i < width - 1; i++) {
      const at = j * width + i;
      if (!mask[at] || !mask[at + 1] || !mask[at + width]) continue;
      spread += (pixels[at] - average) ** 2;
      steps += ((pixels[at + 1] - pixels[at]) ** 2 + (pixels[at + width] - pixels[at]) ** 2) / 2;
      pairs++;
    }
  }
  return spread > 0 ? Math.sqrt(steps / spread) : 0;
}

/* Writes a sentence put together by the script in an element (texts with data-i18n are
   rewritten by i18n.js on a change of language; this one by the stage, every frame). */
function say(element, text) {
  delete element.dataset.i18n;
  if (element.textContent !== text) element.textContent = text;
}

export default function setup() {
  const view = openCanvas('c7');
  const { ctx, element: canvas } = view;

  const keyIdea = byId('s7key');
  const honestNote = byId('s7honest');
  const statusElement = byId('s7st');
  const cameraButton = byId('s7camera');
  const shootButton = byId('s7shoot');
  const uploadButton = byId('s7upload');
  const fileInput = byId('s7file');
  const exampleButton = byId('s7example');
  const usedControl = byId('s7usedl');
  const usedSlider = byId('s7used');
  const usedReadout = byId('s7usedval');
  const targetControl = byId('s7targetl');
  const targetInput = byId('s7target');
  const peopleList = byId('s7people');
  const randomButton = byId('s7random');
  const flyButton = byId('s7fly');
  const lineControl = byId('s7linel');
  const lineSlider = byId('s7line');

  const camera = createCamera();

  let faces = null;          // the data, once loaded (see ../faces.js)
  let failed = false;        // the data could not be loaded
  let face = null;           // the face on show; see setFace
  let pendingPhoto = null;   // a photo whose eyes are being looked for
  let finderReady = false;   // the face finder of ../align.js has been downloaded
  let photoCount = 0;        // counts the photos: the eyes found in an older one are dropped
  let draggedEyes = false;   // the reader has moved a circle of the eyes of this photo
  let eyesMoved = false;     // … since the face was last cut out
  let exampleCount = 0;      // example faces shown so far: the next is the sample after them
  let object = null;         // step 5: the thing that is not a face; see setObject
  let objectExample = 0;     // step 5: the example on show, in OBJECT_EXAMPLES
  let cameraFor = '';        // what the camera is open for: '', 'face' or 'object'
  let statusKey = '';        // what the status line says, as a key of texts/s7.js
  let usedStop = 0;          // step 1: the stop of the slider, in USED_COUNTS
  let usedTouched = false;   // step 1: the reader has moved the slider for this face
  let tapped = null;         // steps 2 and 6: the person of the dot tapped last
  let target = null;         // step 3: the person at the end of the chain
  let wellKnown = [];        // step 3: people whom the general public knows
  let flight = 0;            // step 3: where the flight is: 0 at you, 1 at the first stop, …
  let flightClock = -1;      // seconds since the flight began; -1 while it does not fly
  let flown = false;         // step 3: the flight has reached the end of this chain
  let lineAt = 1;            // step 4: the position on the line through the mean face
  let sawAnti = false;       // step 4: the reader has reached the anti-you of this face
  let dragging = '';         // what the pointer drags: '', 'left' or 'right' (an eye), 'film'
  let layout = {};           // where the last frame put things, for the pointer

  /* ---------- the reader's face ---------- */

  /* Puts a face on show. photo: a canvas; eyes: { left, right }, points of the photo;
     found: the computer found the eyes; example: the person of an example face, or null. */
  function setFace(photo, eyes, found, example) {
    face = { photo, eyes, found, example };
    draggedEyes = false;
    usedStop = 0;
    usedSlider.value = 0;
    usedTouched = false;
    tapped = null;
    flight = 0;
    flightClock = -1;
    flown = false;
    lineAt = 1;
    lineSlider.value = 100;
    sawAnti = false;
    cutOut();
  }

  /* Cuts the face out of the photo, with its eyes where they are now, and works out its
     coordinates. Everything else is worked out from those when first needed (face.made). */
  function cutOut() {
    const [first, second] = [face.eyes.left, face.eyes.right].sort((a, b) => a[0] - b[0]);
    face.pixels = alignFace(face.photo, { left: first, right: second }, faces.width, faces.height);
    face.normalized = faces.normalized(face.pixels);
    face.coords = faces.coordsOf(face.pixels);
    face.made = {};
  }

  /* What is worked out from the face once, and kept until the face changes. */
  function made(name, work) {
    if (!(name in face.made)) face.made[name] = work();
    return face.made[name];
  }

  /* The same for what changes all the time (the face on a slider, on a flight): only the last
     one is kept, under its name; key says which one it is. */
  function madeLast(name, key, work) {
    const last = face.made[name];
    if (last && last.key === key) return last.value;
    const value = work();
    face.made[name] = { key, value };
    return value;
  }

  /* Where the eyes may be when the computer cannot find them: the middle of the photo,
     a little above the centre, a quarter of the photo apart. */
  function guessedEyes(photo) {
    const gap = Math.min(photo.width, photo.height) / 4;
    const y = photo.height * 0.42;
    return { left: [photo.width / 2 - gap / 2, y], right: [photo.width / 2 + gap / 2, y] };
  }

  /* Starts downloading the face finder, so that it is ready when the first photo comes. */
  function prepareFinder() {
    prepareEyes().then(() => { finderReady = true; }, () => {});   // findEyes says if it failed
  }

  /* A photo of the reader's face: the eyes are looked for, then the face is cut out. */
  async function useFacePhoto(photo) {
    const count = ++photoCount;
    pendingPhoto = photo;
    let eyes = null;
    try {
      eyes = await findEyes(photo);
    } catch (error) {
      statusKey = 's7nofinder';   // the face finder could not be downloaded
    }
    if (count !== photoCount) return;   // a newer photo came in meanwhile
    pendingPhoto = null;
    setFace(photo, eyes || guessedEyes(photo), eyes !== null, null);
    if (!eyes && steps.step !== STEP_PHOTO) steps.goTo(STEP_PHOTO);
  }

  function showExampleFace() {
    const sample = faces.samples[exampleCount % faces.samples.length];
    exampleCount++;
    photoCount++;   // an older photo still looking for its eyes is dropped
    pendingPhoto = null;
    const { photo, eyes } = pictureAsPhoto(sample.pixels, faces);
    setFace(photo, eyes, true, sample.person);
  }

  /* After the first step, a face is needed: an example one if the reader has given none. */
  function makeSureOfAFace() {
    if (!face && !pendingPhoto && steps.step !== STEP_PHOTO) showExampleFace();
  }

  /* ---------- what is worked out from the face ---------- */

  function usedCount() {
    return Math.min(USED_COUNTS[usedStop], faces.count);
  }

  /* The face rebuilt from the mean face and the first `used` eigenfaces. */
  function rebuiltWith(used) {
    return made(`rebuilt${used}`, () => faces.faceFrom(face.coords, used));
  }

  /* How alike the face and its rebuilt face are: 1 - (what the rebuilt face misses) / (what
     sets the face apart from the mean face), from 0 to 1. */
  function likenessWith(used) {
    return made(`likeness${used}`, () => {
      const rebuilt = rebuiltWith(used);
      let missed = 0;
      let apart = 1e-12;
      for (let i = 0; i < rebuilt.length; i++) {
        missed += (face.normalized[i] - rebuilt[i]) ** 2;
        apart += (face.normalized[i] - faces.mean[i]) ** 2;
      }
      return clamp(1 - Math.sqrt(missed / apart), 0, 1);
    });
  }

  function usesAll() {
    return usedStop === USED_COUNTS.length - 1;
  }

  function likenessLevel() {
    const level = LIKENESS_LEVELS.findIndex((reached) => likenessWith(usedCount()) < reached);
    return level < 0 ? LIKENESS_LEVELS.length : level;
  }

  /* The LOOKALIKES nearest people with a Wikipedia photo: [{ index, person, distance }]. */
  function lookalikes() {
    return made('lookalikes', () => faces.nearest(face.coords, LOOKALIKES, { wikiOnly: true }));
  }

  /* Every usable person, nearest first: [{ index, person, distance }]. */
  function everyone() {
    return made('everyone', () => faces.nearest(face.coords, faces.people.length));
  }

  /* The coordinates at a position of the line through the mean face (see LINE_STOPS). */
  function lineCoords(at) {
    return face.coords.map((value, k) => (k < LIGHT_COORDS ? value : value * at));
  }

  /* The celebrity with a Wikipedia photo nearest the anti-you. */
  function opposite() {
    return made('opposite', () => faces.nearest(lineCoords(-1), 1, { wikiOnly: true })[0]);
  }

  /* The stops of the flight to the target: you, then the people of the chain. Each stop is
     { person (null for you), coords }. null when there is no chain to the target. */
  function chainStops() {
    return made(`chain${target.index}`, () => {
      const chain = faces.chain(face.coords, target.index);
      if (!chain) return null;
      return [
        { person: null, coords: face.coords },
        ...chain.map((index) => {
          const person = faces.people[index];
          return { person, coords: person.coords };
        }),
      ];
    });
  }

  /* The face at a point of the flight: between two stops, a mix of their coordinates. */
  function faceOnFlight(stops, at) {
    const key = `${target.index}:${Math.round(at * 100)}`;
    return madeLast('flight', key, () => {
      const from = Math.min(Math.floor(at), stops.length - 2);
      const along = at - from;
      const start = stops[from].coords;
      const end = stops[from + 1].coords;
      return faces.faceFrom(start.map((value, k) => value + (end[k] - value) * along));
    });
  }

  function residualOfFace() {
    return made('residual', () => faces.distanceFromFaceSpace(face.pixels));
  }

  /* ---------- step 5: something that is not a face ---------- */

  /* Puts on show a photo of something that is not a face, cut out in its middle.
     kind: 'mine' for the reader's photo, or the name key of an example. */
  function setObject(photo, kind) {
    const box = middleBox(photo.width, photo.height);
    const pixels = alignFace(photo, eyesForBox(box), faces.width, faces.height);
    const residual = faces.distanceFromFaceSpace(pixels);
    let verdict = 'face';
    if (detailOf(pixels, faces) < PLAIN_BELOW) verdict = 'plain';
    else if (residual > faces.about.residual.p95) verdict = 'notface';
    object = {
      photo,
      box,
      kind,
      normalized: faces.normalized(pixels),
      rebuilt: faces.faceFrom(faces.coordsOf(pixels)),
      residual,
      verdict,   // 'face', 'notface' or 'plain' (too plain to be a face)
    };
  }

  function showExampleObject() {
    const kind = OBJECT_EXAMPLES[objectExample % OBJECT_EXAMPLES.length];
    objectExample++;
    if (kind === 's7mug') {
      setObject(mugPhoto(), kind);
    } else {
      const pixels = kind === 's7static'
        ? staticPicture(faces.width, faces.height) : upsideDown(face.pixels);
      setObject(pictureAsPhoto(pixels, faces).photo, kind);
    }
  }

  /* ---------- the camera and the photos ---------- */

  /* The camera and the file are for a face, except in step 5. */
  function photoPurpose() {
    return steps.step === STEP_OBJECT ? 'object' : 'face';
  }

  function closeCamera() {
    camera.close();
    cameraFor = '';
    if (statusKey === 's7camask') statusKey = '';
  }

  async function openCamera() {
    const purpose = photoPurpose();
    cameraFor = purpose;
    statusKey = 's7camask';
    if (purpose === 'face') prepareFinder();
    try {
      const opened = await camera.open(purpose === 'face' ? 'user' : 'environment');
      if (opened && cameraFor === purpose) statusKey = '';
    } catch (error) {
      if (cameraFor !== purpose) return;   // closed meanwhile
      cameraFor = '';
      statusKey = 's7camno';
    }
  }

  function shoot() {
    if (!camera.isOn()) return;
    const photo = camera.snapshot();
    const purpose = cameraFor;
    closeCamera();
    if (purpose === 'object') setObject(photo, 'mine');
    else useFacePhoto(photo);
  }

  async function useFile() {
    const file = fileInput.files[0];
    fileInput.value = '';   // the same file chosen again is a change too
    if (!file || !faces) return;
    const purpose = photoPurpose();
    closeCamera();
    let photo = null;
    try {
      photo = await photoFromFile(file);
    } catch (error) {
      statusKey = 's7fileno';
      return;
    }
    statusKey = '';
    if (purpose === 'object') setObject(photo, 'mine');
    else useFacePhoto(photo);
  }

  /* ---------- step 3: the target of the chain ---------- */

  function setTarget(person) {
    target = person;
    targetInput.value = person.name;
    flight = 0;
    flightClock = -1;
    flown = false;
  }

  /* A well known person, other than the target and the reader's look-alikes. */
  function pickRandomTarget() {
    const near = new Set(lookalikes().map(({ index }) => index));
    const choices = wellKnown.filter((person) => person !== target && !near.has(person.index));
    setTarget(choices[Math.floor(Math.random() * choices.length)]);
  }

  /* Lower case and without accents, so that "jose" finds "José". */
  function simplified(name) {
    return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  function useTypedTarget() {
    if (!faces) return;
    const typed = simplified(targetInput.value);
    const person = faces.people.find(
      (candidate) => candidate.usable && candidate.wiki && simplified(candidate.name) === typed);
    if (person && person !== target) setTarget(person);
  }

  function fly() {
    flight = 0;
    flightClock = 0;
  }

  /* Moves the flight on by dt seconds: it stays STAY_SECONDS at each stop, then takes
     MOVE_SECONDS to reach the next. */
  function moveFlight(dt, stops) {
    if (flightClock < 0 || !stops) return;
    flightClock += dt;
    const hop = Math.floor(flightClock / (STAY_SECONDS + MOVE_SECONDS));
    const within = flightClock - hop * (STAY_SECONDS + MOVE_SECONDS);
    flight = hop + smoothStep((within - STAY_SECONDS) / MOVE_SECONDS);
    if (flight >= stops.length - 1) {
      flight = stops.length - 1;
      flightClock = -1;
      flown = true;
    }
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'camera', 'shoot', 'eyes', 'used', 'dot', 'target', 'fly',
     'line', 'next', or '' for nothing in particular. 'eyes' and 'dot' are gestures on the
     figure: what to touch pulses there. */
  function nextAction(step) {
    if (!faces) return '';
    if (cameraFor) return camera.isOn() ? 'shoot' : '';
    if (pendingPhoto) return '';
    if (step === STEP_PHOTO) {
      if (!face) return 'camera';
      return face.found || draggedEyes ? 'next' : 'eyes';
    }
    if (!face) return '';
    if (step === STEP_NUMBERS) {
      const alike = likenessLevel() >= ALIKE_LEVEL || usesAll();
      return usedTouched && alike ? 'next' : 'used';
    }
    if (step === STEP_LOOKALIKES) return tapped ? 'next' : 'dot';
    if (step === STEP_CHAIN) {
      if (!target || !chainStops()) return 'target';
      return flown ? 'next' : 'fly';
    }
    if (step === STEP_ANTI) return sawAnti ? 'next' : 'line';
    if (step === STEP_OBJECT) return object && object.kind === 'mine' ? 'next' : 'camera';
    return '';
  }

  function showGuidance(step) {
    const action = nextAction(step);
    setHighlighted(cameraButton, action === 'camera');
    setHighlighted(shootButton, action === 'shoot');
    setHighlighted(usedControl, action === 'used');
    setHighlighted(targetControl, action === 'target');
    setHighlighted(flyButton, action === 'fly');
    setHighlighted(lineControl, action === 'line');
    setHighlighted(steps.nextButton, action === 'next');
    setPressed(cameraButton, cameraFor !== '');
    setVisible(shootButton, camera.isOn());
    for (const button of [cameraButton, uploadButton, exampleButton]) button.disabled = !faces;

    let idea = '';
    if (step === STEP_PHOTO && action === 'next') idea = 's7k0';
    if (step === STEP_NUMBERS && usedTouched) idea = 's7k1';
    if (step === STEP_LOOKALIKES && face) idea = 's7k2';
    if (step === STEP_CHAIN && flown) idea = 's7k3';
    if (step === STEP_ANTI && sawAnti) idea = 's7k4';
    if (step === STEP_OBJECT && object) idea = 's7k5';
    if (step === STEP_HONEST) idea = 's7k6';
    if (cameraFor || pendingPhoto) idea = '';
    showKeyIdea(keyIdea, idea);
  }

  function chainCaption() {
    if (!target) return '';
    const stops = chainStops();
    if (!stops) return t('s7c3none')(target.name);
    if (flightClock >= 0) return t('s7c3flying');
    if (flown) return t('s7c3done');
    return t('s7c3')(stops.length - 1, target.name);
  }

  function lineCaption() {
    if (Math.abs(lineAt + 1) < AT_STOP) return t('s7c4anti')(opposite().person.name);
    if (Math.abs(lineAt) < AT_STOP) return t('s7c4nobody');
    if (Math.abs(lineAt - 2) < AT_STOP) return t('s7c4super');
    return t('s7c4');
  }

  function objectCaption() {
    if (!object || object.kind !== 'mine') return t('s7c5');
    return t({ face: 's7c5yes', notface: 's7c5no', plain: 's7c5plain' }[object.verdict]);
  }

  function showCaption() {
    const step = steps.step;
    let text = '';
    if (!faces) {
      text = '';
    } else if (cameraFor) {
      text = t(cameraFor === 'object' ? 's7c5live' : 's7c0live');
    } else if (pendingPhoto) {
      text = t(finderReady ? 's7c0find' : 's7c0prepare');
    } else if (step === STEP_PHOTO) {
      if (!face) text = t('s7c0');
      else if (!face.found && !draggedEyes) text = t('s7c0none');
      else text = t(face.example ? 's7c0example' : 's7c0ok');
    } else if (!face) {
      text = '';
    } else if (step === STEP_NUMBERS) {
      if (!usedTouched) text = t('s7c1');
      else if (usesAll() && likenessLevel() < ALIKE_LEVEL) text = t('s7c1all')(usedCount());
      else text = t('s7c1n')(usedCount(), likenessLevel());
    } else if (step === STEP_LOOKALIKES) {
      text = t(tapped ? 's7c2b' : 's7c2');
    } else if (step === STEP_CHAIN) {
      text = chainCaption();
    } else if (step === STEP_ANTI) {
      text = lineCaption();
    } else if (step === STEP_OBJECT) {
      text = objectCaption();
    } else {
      text = t('s7c6');
    }
    steps.say(text);
  }

  function showStatus() {
    const step = steps.step;
    if (statusKey) setText(statusElement, statusKey);
    else if (!faces) setText(statusElement, failed ? 's7nodata' : 'loading');
    else if (face && face.example && step !== STEP_OBJECT && !cameraFor && !pendingPhoto) {
      say(statusElement, t('s7examplename')(face.example.name));
    } else setText(statusElement, '');
  }

  function showHonestNote() {
    if (!faces) return;
    const { malePhotos, whitePhotos } = faces.about;
    say(honestNote, t('s7honest')(Math.round(10 * malePhotos), Math.round(10 * whitePhotos)));
  }

  const steps = createSteps('s7', STEP_HONEST, (step) => {
    closeCamera();
    statusKey = '';
    const takesPhotos = step === STEP_PHOTO || step === STEP_OBJECT || step === STEP_HONEST;
    for (const button of [cameraButton, uploadButton, exampleButton]) {
      setVisible(button, takesPhotos);
    }
    setText(exampleButton, step === STEP_OBJECT ? 's7exampleobject' : 's7example');
    setVisible(usedControl, step === STEP_NUMBERS);
    setVisible(usedReadout, step === STEP_NUMBERS);
    for (const control of [targetControl, randomButton, flyButton]) {
      setVisible(control, step === STEP_CHAIN);
    }
    setVisible(lineControl, step === STEP_ANTI);
    setVisible(honestNote, step === STEP_HONEST);
    // dragging the eyes or along the filmstrip must not scroll the page
    canvas.style.touchAction = step === STEP_PHOTO || step === STEP_CHAIN ? 'none' : '';
    dragging = '';
  });

  /* ---------- pointer ---------- */

  /* The circle of an eye under the point (x, y) of the canvas: 'left', 'right' or ''. */
  function eyeAt(x, y) {
    const box = layout.photoBox;
    if (!box || steps.step !== STEP_PHOTO || !face || pendingPhoto || cameraFor) return '';
    let found = '';
    let nearest = EYE_REACH;
    for (const which of ['left', 'right']) {
      const [eyeX, eyeY] = face.eyes[which];
      const distance = Math.hypot(box.x + eyeX * box.scale - x, box.y + eyeY * box.scale - y);
      if (distance < nearest) {
        nearest = distance;
        found = which;
      }
    }
    return found;
  }

  /* The person whose dot is nearest (x, y), within DOT_REACH; null if none is. */
  function dotAt(x, y) {
    if (!layout.dots || cameraFor || pendingPhoto) return null;
    let found = null;
    let nearest = DOT_REACH;
    for (const { x: dotX, y: dotY, person } of layout.dots) {
      const distance = Math.hypot(dotX - x, dotY - y);
      if (distance < nearest) {
        nearest = distance;
        found = person;
      }
    }
    return found;
  }

  function isOverFilm(x, y) {
    const film = layout.film;
    return Boolean(film) && steps.step === STEP_CHAIN
      && y >= film.top && y <= film.bottom && x >= film.left - 20 && x <= film.right + 20;
  }

  function moveFilmTo(x) {
    const { left, right, stopCount } = layout.film;
    flightClock = -1;
    flight = clamp((x - left) / Math.max(1, right - left), 0, 1) * (stopCount - 1);
    if (flight >= stopCount - 1) flown = true;
  }

  function moveEyeTo(which, x, y) {
    const box = layout.photoBox;
    face.eyes[which] = [
      clamp((x - box.x) / box.scale, 0, face.photo.width),
      clamp((y - box.y) / box.scale, 0, face.photo.height),
    ];
    eyesMoved = true;
    draggedEyes = true;
  }

  function onPointerDown(event) {
    if (!faces) return;
    const [x, y] = pointerPosition(canvas, event);
    const eye = eyeAt(x, y);
    if (eye) {
      dragging = eye;
    } else if (isOverFilm(x, y)) {
      dragging = 'film';
      moveFilmTo(x);
    } else {
      const person = dotAt(x, y);
      if (person) tapped = person;
      return;
    }
    canvas.setPointerCapture(event.pointerId);   // the drag goes on outside the canvas
    event.preventDefault();
  }

  function onPointerMove(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (dragging === 'left' || dragging === 'right') moveEyeTo(dragging, x, y);
    else if (dragging === 'film') moveFilmTo(x);
    else if (eyeAt(x, y)) canvas.style.cursor = 'grab';
    else canvas.style.cursor = isOverFilm(x, y) || dotAt(x, y) ? 'pointer' : '';
  }

  function onPointerRelease() {
    dragging = '';
  }

  /* ---------- drawing: pieces ---------- */

  function centredLabel(text, x, y, options = {}) {
    label(ctx, text, x, y, { size: 12, alpha: 0.85, align: 'center', ...options });
  }

  /* A picture with its name above it. */
  function drawNamedPicture(pixels, name, box, color = COLOR.ink) {
    drawPicture(ctx, pixels, faces, box.x, box.y, box.width, box.height);
    centredLabel(name, box.x + box.width / 2, box.y - 7, { color });
  }

  /* A face-shaped box of this height, centred on (centreX, centreY). */
  function faceBox(centreX, centreY, height) {
    const width = height * FACE_SHAPE;
    return { x: centreX - width / 2, y: centreY - height / 2, width, height };
  }

  /* The largest face-shaped box inside (x, y, width, height), centred in it. */
  function faceBoxInside(x, y, width, height) {
    return fitInside(faces.width, faces.height, x, y, width, height);
  }

  /* The reader's photo, cut to the part that the face picture covers (but not turned, even
     if the head is), in the face-shaped box. Next to the photos of the celebrities. */
  function drawYourPhoto(box) {
    const [left, right] = [face.eyes.left, face.eyes.right].sort((a, b) => a[0] - b[0]);
    const { template } = faces;
    // photo pixels per pixel of the face picture
    const unit = Math.hypot(right[0] - left[0], right[1] - left[1])
      / (template.right[0] - template.left[0]);
    const sourceX = (left[0] + right[0]) / 2 - unit * (template.left[0] + template.right[0]) / 2;
    const sourceY = (left[1] + right[1]) / 2 - unit * template.left[1];
    ctx.drawImage(face.photo, sourceX, sourceY, unit * faces.width, unit * faces.height,
      box.x, box.y, box.width, box.height);
    outlineRect(ctx, box.x, box.y, box.width, box.height, { color: COLOR.ink, alpha: 0.5 });
  }

  function drawMessage(text) {
    centredLabel(text, view.width / 2, view.height / 2, { size: 15, alpha: 0.8 });
  }

  /* ---------- drawing: the camera ---------- */

  /* The guide drawn over the camera's picture (box: where the picture is drawn): for a face,
     an oval where the face should go; for anything else, exactly the box that will be cut out.
     Traces it as a path of ctx and returns its top. */
  function traceGuide(box) {
    if (cameraFor === 'face') {
      const radiusY = box.height * 0.36;
      const radiusX = Math.min(radiusY * 0.75, box.width * 0.4);
      const centreX = box.x + box.width / 2;
      const centreY = box.y + box.height * 0.48;
      ctx.moveTo(centreX + radiusX, centreY);
      ctx.ellipse(centreX, centreY, radiusX, radiusY, 0, 0, 2 * Math.PI);
      return centreY - radiusY;
    }
    const cut = middleBox(camera.video.videoWidth, camera.video.videoHeight);
    ctx.rect(box.x + cut.x * box.scale, box.y + cut.y * box.scale, cut.width * box.scale,
      cut.height * box.scale);
    return box.y + cut.y * box.scale;
  }

  /* The camera's picture, whole, with the guide; outside the guide the picture is darker. */
  function drawCamera() {
    const { width, height } = view;
    const { video } = camera;
    if (!camera.isOn()) {
      outlineRect(ctx, PAD, PAD, width - 2 * PAD, height - 2 * PAD,
        { color: COLOR.ink, alpha: 0.4, dash: [6, 5] });
      return;
    }
    const box = fitInside(video.videoWidth, video.videoHeight, PAD, PAD,
      width - 2 * PAD, height - 2 * PAD);
    ctx.save();
    if (camera.isMirrored()) {
      ctx.translate(box.x * 2 + box.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, box.x, box.y, box.width, box.height);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.width, box.height);
    const guideTop = traceGuide(box);
    ctx.fillStyle = COLOR.bg;
    ctx.globalAlpha = 0.55;
    ctx.fill('evenodd');
    ctx.restore();
    stroke(ctx, { color: COLOR.a1, width: 2, dash: [8, 6] }, () => traceGuide(box));
    const name = cameraFor === 'face' ? 's7facehere' : 's7objecthere';
    centredLabel(t(name), box.x + box.width / 2, Math.max(box.y + 14, guideTop - 8),
      { color: COLOR.a1, alpha: 1, size: 13 });
  }

  /* ---------- drawing: step 0, the photo and how the computer sees it ---------- */

  function drawPhotoStep() {
    const { width, height } = view;
    layout.photoBox = null;
    if (pendingPhoto) {
      const box = fitInside(pendingPhoto.width, pendingPhoto.height, PAD, PAD,
        width - 2 * PAD, height - 2 * PAD);
      ctx.drawImage(pendingPhoto, box.x, box.y, box.width, box.height);
      return;
    }
    if (!face) {
      outlineRect(ctx, PAD, PAD, width - 2 * PAD, height - 2 * PAD,
        { color: COLOR.ink, alpha: 0.4, dash: [6, 5] });
      drawMessage(t('s7nophoto'));
      return;
    }

    // the photo at the left, with the circles of the eyes
    const top = 26;
    const photoWidth = width * 0.56;
    const box = fitInside(face.photo.width, face.photo.height, PAD, top, photoWidth - PAD,
      height - top - 30);
    layout.photoBox = box;
    ctx.drawImage(face.photo, box.x, box.y, box.width, box.height);
    outlineRect(ctx, box.x, box.y, box.width, box.height, { color: COLOR.ink, alpha: 0.5 });
    const photoName = face.example ? face.example.name : t('s7photo');
    centredLabel(photoName, box.x + box.width / 2, box.y - 9);
    const pulsing = nextAction(STEP_PHOTO) === 'eyes';
    const radius = 10 + (pulsing ? 3 * pulseAt(steps.seconds) : 0);
    for (const which of ['left', 'right']) {
      const x = box.x + face.eyes[which][0] * box.scale;
      const y = box.y + face.eyes[which][1] * box.scale;
      stroke(ctx, { color: COLOR.a1, width: dragging === which ? 3 : 2 }, () => {
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
      });
      dot(ctx, x, y, 2, COLOR.a1);
    }
    centredLabel(t('s7dragi'), box.x + box.width / 2, box.y + box.height + 18,
      { color: COLOR.a1, alpha: pulsing ? 1 : 0.75 });

    // at the right, the face cut out, with the spots where every face has its eyes
    const seenLeft = photoWidth + 26;
    const seen = faceBoxInside(seenLeft, top + 12, width - seenLeft - PAD, height - top - 54);
    drawPicture(ctx, face.normalized, faces, seen.x, seen.y, seen.width, seen.height);
    const scale = seen.width / faces.width;
    for (const [x, y] of [faces.template.left, faces.template.right]) {
      const spotX = seen.x + x * scale;
      const spotY = seen.y + y * scale;
      stroke(ctx, { color: COLOR.a1, width: 1.2, alpha: 0.9 }, () => {
        ctx.moveTo(spotX - 4, spotY);
        ctx.lineTo(spotX + 4, spotY);
        ctx.moveTo(spotX, spotY - 4);
        ctx.lineTo(spotX, spotY + 4);
      });
    }
    centredLabel(t('s7seen'), seen.x + seen.width / 2, seen.y - 9, { color: COLOR.curve });
    arrow(ctx, box.x + box.width + 4, seen.y + seen.height / 2, seen.x - 6,
      seen.y + seen.height / 2, COLOR.ink, 1.4);
  }

  /* ---------- drawing: step 1, the rebuilt face and the ID card ---------- */

  function drawNumbersStep() {
    const { width, height } = view;
    const used = usedCount();
    const picturesBottom = height * 0.58;
    const half = (width - 2 * PAD) / 2;
    const you = faceBoxInside(PAD + 20, 24, half - 40, picturesBottom - 24);
    const rebuilt = faceBoxInside(PAD + half + 20, 24, half - 40, picturesBottom - 24);
    drawNamedPicture(face.normalized, t('s7you'), you);
    drawNamedPicture(rebuiltWith(used), t('s7rebuilt')(used), rebuilt, COLOR.curve);
    label(ctx, '≈', width / 2, you.y + you.height / 2 + 9, { size: 28, align: 'center' });

    // the ID card: one bar per eigenface, as many spreads up or down as the face takes of it
    const cardTop = picturesBottom + 26;
    const cardBottom = height - 22;
    const middle = (cardTop + cardBottom) / 2;
    const halfHeight = (cardBottom - cardTop) / 2 - 2;
    const left = PAD;
    const right = width - PAD;
    const barWidth = (right - left) / faces.count;
    label(ctx, t('s7card'), left, cardTop - 10, { size: 12, color: COLOR.curve, alpha: 0.95 });
    pencilLine(ctx, left, middle, right, middle, COLOR.ink, 0.4);
    for (let k = 0; k < faces.count; k++) {
      const size = clamp(face.coords[k] / faces.spread[k], -MOST_BAR, MOST_BAR) / MOST_BAR;
      const barHeight = Math.abs(size) * halfHeight;
      const x = left + barWidth * k;
      const isUsed = k < used;
      fillRect(ctx, x, size > 0 ? middle - barHeight : middle, Math.max(1, barWidth - 0.6),
        Math.max(1, barHeight), isUsed ? COLOR.curve : COLOR.ink, isUsed ? 1 : 0.2);
    }
    const scale = { size: 11, alpha: 0.75 };
    label(ctx, t('s7first'), left, height - 6, scale);
    label(ctx, `${faces.count}`, right, height - 6, { ...scale, align: 'right' });
  }

  /* ---------- drawing: steps 2 and 6, the look-alikes ---------- */

  function drawLookalikesStep() {
    const { width, height } = view;
    const nearest = lookalikes();
    const slots = nearest.length + 1;   // you, then the look-alikes
    const slotWidth = (width - 2 * PAD) / slots;
    const cardHeight = Math.min((slotWidth - 10) / FACE_SHAPE, height * 0.36);
    const cardTop = 22;
    const nameSize = width < 500 ? 10 : 12;
    const slotCentre = (slot) => PAD + slotWidth * (slot + 0.5);

    const you = faceBox(slotCentre(0), cardTop + cardHeight / 2, cardHeight);
    drawYourPhoto(you);
    centredLabel(t('s7you'), you.x + you.width / 2, you.y - 7, { color: COLOR.curve });
    nearest.forEach(({ person }, rank) => {
      const box = faceBox(slotCentre(rank + 1), cardTop + cardHeight / 2, cardHeight);
      drawPerson(ctx, faces, person, box.x, box.y, box.width, box.height);
      centredLabel(`${rank + 1}`, box.x + box.width / 2, box.y - 7, { color: COLOR.a1, alpha: 1 });
      drawName(ctx, person.name, box.x + box.width / 2, box.y + box.height + 4, slotWidth - 4,
        { size: nameSize });
    });

    // the line of distance: you at its left end, every person a dot at their distance
    const people = everyone();
    const farthest = people[people.length - 1].distance * 1.02;
    const rulerLeft = PAD + 8;
    const rulerRight = width - PAD - 8;
    const rulerY = height - 24;
    const bandTop = cardTop + cardHeight + 2 * nameSize + 34;
    const bandHeight = Math.max(20, rulerY - 8 - bandTop);
    const xOf = (distance) => rulerLeft + (rulerRight - rulerLeft) * distance / farthest;
    const dotY = (index) => rulerY - 5 - liftOf(index) * bandHeight;

    label(ctx, t('s7ruler'), rulerLeft, bandTop - 6, { size: 12, color: COLOR.curve, alpha: 0.95 });
    pencilLine(ctx, rulerLeft, rulerY, rulerRight, rulerY, COLOR.ink, 0.6);
    layout.dots = people.map(({ index, person, distance }) => ({
      x: xOf(distance), y: dotY(index), person,
    }));
    ctx.save();
    ctx.fillStyle = COLOR.ink;
    ctx.globalAlpha = 0.4;
    for (const { x, y } of layout.dots) ctx.fillRect(x - 1, y - 1, 2, 2);
    ctx.restore();

    const pulsing = nextAction(steps.step) === 'dot';
    nearest.forEach(({ index, distance }, rank) => {
      const x = xOf(distance);
      const y = dotY(index);
      pencilLine(ctx, slotCentre(rank + 1), cardTop + cardHeight + 2 * nameSize + 8, x, y,
        COLOR.a1, 0.45);
      dot(ctx, x, y, 4, COLOR.a1);
      if (pulsing) {
        stroke(ctx, { color: COLOR.a1, width: 1.5, alpha: 1 - pulseAt(steps.seconds) }, () => {
          ctx.arc(x, y, 6 + 6 * pulseAt(steps.seconds), 0, 2 * Math.PI);
        });
      }
    });
    dot(ctx, xOf(0), rulerY, 5, COLOR.curve);
    const scale = { size: 11, alpha: 0.8, base: 'top' };
    label(ctx, t('s7you'), xOf(0), rulerY + 6, { ...scale, color: COLOR.curve });
    label(ctx, `← ${t('s7near')}`, xOf(0) + 26, rulerY + 6, scale);
    label(ctx, `${t('s7far')} →`, rulerRight, rulerY + 6, { ...scale, align: 'right' });
    if (tapped) drawTapped(xOf, dotY);
  }

  /* The person of the dot tapped last: a ring on the dot, and above it their photo and name. */
  function drawTapped(xOf, dotY) {
    const found = everyone().find(({ person }) => person === tapped);
    if (!found) return;
    const x = xOf(found.distance);
    const y = dotY(found.index);
    stroke(ctx, { color: COLOR.curve, width: 2 }, () => ctx.arc(x, y, 7, 0, 2 * Math.PI));
    const photoHeight = 46;
    const photoWidth = photoHeight * FACE_SHAPE;
    const toTheLeft = x > view.width / 2;   // the name goes on the side with more room
    const photoX = clamp(x - photoWidth / 2, PAD, view.width - PAD - photoWidth);
    const photoY = Math.max(4, y - photoHeight - 12);
    fillRect(ctx, photoX - 3, photoY - 3, photoWidth + 6, photoHeight + 6, COLOR.bg, 0.9);
    drawPerson(ctx, faces, tapped, photoX, photoY, photoWidth, photoHeight);
    const nameX = toTheLeft ? photoX - 8 : photoX + photoWidth + 8;
    label(ctx, tapped.name, nameX, photoY + photoHeight / 2, {
      size: 13, color: COLOR.curve, alpha: 1, base: 'middle', align: toTheLeft ? 'right' : 'left',
    });
  }

  /* ---------- drawing: step 3, the chain ---------- */

  function drawChainStep() {
    const { width, height } = view;
    layout.film = null;
    if (!target) return;
    const stops = chainStops();
    if (!stops) {
      drawMessage(t('s7c3none')(target.name));
      return;
    }
    const count = stops.length;
    const slotWidth = (width - 2 * PAD) / count;
    const frameHeight = Math.min((slotWidth - 12) / FACE_SHAPE, 84, height * 0.24);
    const filmTop = 8;
    const nameSize = 10;
    const centreOf = (index) => PAD + slotWidth * (index + 0.5);
    const nearestStop = Math.round(flight);

    stops.forEach((stop, index) => {
      const box = faceBox(centreOf(index), filmTop + frameHeight / 2, frameHeight);
      const pixels = stop.person ? faceOfPerson(faces, stop.person) : face.normalized;
      drawPicture(ctx, pixels, faces, box.x, box.y, box.width, box.height);
      if (index === nearestStop) {
        outlineRect(ctx, box.x - 3, box.y - 3, box.width + 6, box.height + 6,
          { color: COLOR.a1, width: 2 });
      }
      const name = stop.person ? stop.person.name : t('s7you');
      drawName(ctx, name, centreOf(index), box.y + box.height + 4, slotWidth - 2,
        { size: nameSize, color: index === nearestStop ? COLOR.a1 : COLOR.ink });
      if (index > 0) {
        const gapLeft = centreOf(index - 1) + box.width / 2 + 1;
        const gapRight = box.x - 1;
        if (gapRight - gapLeft > 7) {
          arrow(ctx, gapLeft, box.y + box.height / 2, gapRight, box.y + box.height / 2,
            COLOR.ink, 1.1);
        }
      }
    });

    // the track of the flight under the filmstrip, and where the flight is on it
    const trackY = filmTop + frameHeight + 2 * nameSize + 16;
    const trackLeft = centreOf(0);
    const trackRight = centreOf(count - 1);
    pencilLine(ctx, trackLeft, trackY, trackRight, trackY, COLOR.a1, 0.6);
    dot(ctx, trackLeft + (trackRight - trackLeft) * flight / (count - 1), trackY, 5, COLOR.a1);
    layout.film = {
      left: trackLeft, right: trackRight, top: filmTop, bottom: trackY + 12, stopCount: count,
    };

    // below: the face at the point of the flight, and the person of the nearest stop
    const flightTop = trackY + 22;
    const flightHeight = height - flightTop - 8;
    const flying = faceBoxInside(PAD, flightTop, width / 2 - PAD - 8, flightHeight);
    drawPicture(ctx, faceOnFlight(stops, flight), faces, flying.x, flying.y, flying.width,
      flying.height);
    const stopBox = faceBoxInside(width / 2 + 8, flightTop, width / 2 - PAD - 8,
      flightHeight - 30);
    const stop = stops[nearestStop];
    if (stop.person) {
      drawPerson(ctx, faces, stop.person, stopBox.x, stopBox.y, stopBox.width, stopBox.height);
      drawName(ctx, stop.person.name, stopBox.x + stopBox.width / 2,
        stopBox.y + stopBox.height + 6, width / 2 - PAD, { size: 13, color: COLOR.a1 });
    } else {
      drawYourPhoto(stopBox);
      drawName(ctx, t('s7you'), stopBox.x + stopBox.width / 2, stopBox.y + stopBox.height + 6,
        width / 2 - PAD, { size: 13, color: COLOR.a1 });
    }
  }

  /* ---------- drawing: step 4, the line through the mean face ---------- */

  function drawAntiStep() {
    const { width, height } = view;
    const lineY = height - 26;
    const stopHeight = Math.min(70, height * 0.2);
    const left = PAD + stopHeight * FACE_SHAPE / 2 + 4;
    const right = width - PAD - stopHeight * FACE_SHAPE / 2 - 4;
    const first = LINE_STOPS[0].at;
    const last = LINE_STOPS[LINE_STOPS.length - 1].at;
    const xOf = (at) => left + (right - left) * (at - first) / (last - first);

    // the line, with a small face at each stop and a dot where the slider is
    pencilLine(ctx, left, lineY, right, lineY, COLOR.ink, 0.6);
    for (const { at, name } of LINE_STOPS) {
      const box = faceBox(xOf(at), lineY - 10 - stopHeight / 2, stopHeight);
      const pixels = made(`stop${at}`, () => faces.faceFrom(lineCoords(at)));
      drawPicture(ctx, pixels, faces, box.x, box.y, box.width, box.height, 0.85);
      label(ctx, t(name), xOf(at), lineY + 6,
        { size: 12, align: 'center', base: 'top', alpha: 0.85 });
    }
    dot(ctx, xOf(lineAt), lineY, 6, COLOR.a1);

    // above: the face where the slider is, and near the anti-you, the celebrity nearest it
    const bigBottom = lineY - stopHeight - 26;
    const big = faceBoxInside(PAD, 8, width * 0.55 - PAD, bigBottom - 8);
    const pixels = madeLast('line', lineAt, () => faces.faceFrom(lineCoords(lineAt)));
    drawPicture(ctx, pixels, faces, big.x, big.y, big.width, big.height);
    const nearAnti = clamp(1 - (lineAt + 1) / 0.6, 0, 1);   // 1 at the anti-you, 0 from -0.4
    if (nearAnti > 0) {
      const { person } = opposite();
      const cardLeft = width * 0.6;
      const card = faceBoxInside(cardLeft, 26, width - cardLeft - PAD, bigBottom - 70);
      ctx.save();
      ctx.globalAlpha = nearAnti;
      drawPerson(ctx, faces, person, card.x, card.y, card.width, card.height);
      centredLabel(t('s7opposite'), card.x + card.width / 2, card.y - 9, { color: COLOR.a1 });
      drawName(ctx, person.name, card.x + card.width / 2, card.y + card.height + 6,
        width - cardLeft - PAD, { size: 13, color: COLOR.a1 });
      ctx.restore();
    }
  }

  /* ---------- drawing: step 5, something that is not a face ---------- */

  function drawObjectStep() {
    const { width, height } = view;
    const meterHeight = width < 500 ? 112 : 92;   // narrow: the verdict gets a line of its own
    const panelsBottom = height - meterHeight - 14;
    const third = (width - 2 * PAD) / 3;
    const top = 26;

    // the photo, with the box that is cut out of it
    const photo = fitInside(object.photo.width, object.photo.height, PAD + 6, top, third - 20,
      panelsBottom - top);
    ctx.drawImage(object.photo, photo.x, photo.y, photo.width, photo.height);
    outlineRect(ctx, photo.x, photo.y, photo.width, photo.height, { color: COLOR.ink, alpha: 0.5 });
    outlineRect(ctx, photo.x + object.box.x * photo.scale, photo.y + object.box.y * photo.scale,
      object.box.width * photo.scale, object.box.height * photo.scale,
      { color: COLOR.a1, width: 2, dash: [6, 4] });
    centredLabel(t(object.kind === 'mine' ? 's7yours' : object.kind), photo.x + photo.width / 2,
      photo.y - 9);

    const cut = faceBoxInside(PAD + third + 10, top, third - 20, panelsBottom - top);
    drawNamedPicture(object.normalized, t('s7cut'), cut);
    const remade = faceBoxInside(PAD + 2 * third + 10, top, third - 20, panelsBottom - top);
    drawNamedPicture(object.rebuilt, t('s7remade'), remade, COLOR.curve);
    for (const [from, to] of [[photo, cut], [cut, remade]]) {
      const y = cut.y + cut.height / 2;
      if (to.x - (from.x + from.width) > 12) {
        arrow(ctx, from.x + from.width + 3, y, to.x - 4, y, COLOR.ink, 1.3);
      }
    }
    drawMeter(height - meterHeight, height - 4);
  }

  /* How much of the picture the eigenfaces cannot rebuild, on a scale from little to a lot
     with the range of real faces shaded; a mark for the thing on show, and one for the
     reader's face. Above it, the verdict. */
  function drawMeter(top, bottom) {
    const { width } = view;
    const { p5, p95 } = faces.about.residual;
    const yours = residualOfFace();
    const most = Math.max(2 * p95, object.residual * 1.1, yours * 1.1);
    const barY = bottom - 34;
    const ends = { size: 11, alpha: 0.75, base: 'middle' };
    const left = PAD + labelWidth(ctx, t('s7little'), 11) + 10;
    const right = width - PAD - labelWidth(ctx, t('s7much'), 11) - 10;
    const xOf = (value) => left + (right - left) * value / most;
    const isFace = object.verdict === 'face';
    const verdictColor = isFace ? COLOR.a2 : COLOR.a1;
    const verdict = { face: 's7looks', notface: 's7notlooks', plain: 's7plain' }[object.verdict];

    label(ctx, t('s7meter'), PAD, top + 6, { size: 12, alpha: 0.9 });
    const stacked = width < 500;
    label(ctx, t(verdict), stacked ? PAD : width - PAD, stacked ? top + 28 : top + 6, {
      size: 16, align: stacked ? 'left' : 'right', color: verdictColor, alpha: 1,
    });
    label(ctx, t('s7little'), PAD, barY, ends);
    label(ctx, t('s7much'), width - PAD, barY, { ...ends, align: 'right' });
    fillRect(ctx, xOf(p5), barY - 9, xOf(p95) - xOf(p5), 18, COLOR.a2, 0.25);
    label(ctx, t('s7realfaces'), (xOf(p5) + xOf(p95)) / 2, barY - 25,
      { size: 11, align: 'center', color: COLOR.a2, alpha: 0.95 });
    pencilLine(ctx, left, barY, right, barY, COLOR.ink, 0.6);

    // below the line, the name of a mark; above it for the thing on show
    const mark = (value, name, color, below) => {
      const x = xOf(value);
      stroke(ctx, { color, width: 2.5 }, () => {
        ctx.moveTo(x, barY - 9);
        ctx.lineTo(x, barY + 9);
      });
      let align = 'center';
      if (x > width * 0.8) align = 'right';
      if (x < width * 0.2) align = 'left';
      label(ctx, name, x, below ? barY + 22 : barY - 12, { size: 12, color, alpha: 1, align });
    };
    mark(yours, face.example ? face.example.name : t('s7yourface'), COLOR.curve, true);
    mark(object.residual, t('s7this'), verdictColor, false);
  }

  /* ---------- drawing: every frame ---------- */

  function draw(dt) {
    steps.seconds += dt;
    const step = steps.step;
    if (faces) {
      makeSureOfAFace();
      if (step === STEP_OBJECT && !object && face) showExampleObject();
      if (step === STEP_CHAIN && !target && face) pickRandomTarget();
      if (eyesMoved && face) {
        cutOut();
        eyesMoved = false;
      }
      if (step === STEP_CHAIN && face && target) moveFlight(dt, chainStops());
      if (step === STEP_ANTI && face && Math.abs(lineAt + 1) < AT_STOP) sawAnti = true;
    }
    showCaption();
    showGuidance(step);
    showStatus();
    showHonestNote();
    usedReadout.textContent = faces ? usedCount() : '';

    clear(view);
    layout = {};
    if (!faces) {
      drawMessage(t(failed ? 's7nodata' : 'loading'));
      return;
    }
    if (cameraFor) {
      drawCamera();
      return;
    }
    if (step === STEP_PHOTO || (pendingPhoto && step === STEP_HONEST)) {
      drawPhotoStep();
      return;
    }
    if (!face) return;
    if (step === STEP_NUMBERS) drawNumbersStep();
    else if (step === STEP_LOOKALIKES || step === STEP_HONEST) drawLookalikesStep();
    else if (step === STEP_CHAIN) drawChainStep();
    else if (step === STEP_ANTI) drawAntiStep();
    else if (object) drawObjectStep();
  }

  /* ---------- start ---------- */

  function useFaces(loaded) {
    faces = loaded;
    failed = false;
    exampleCount = Math.floor(Math.random() * faces.samples.length);
    const known = new Map();
    for (const person of [...faces.mystery.map((entry) => entry.person),
      ...faces.samples.map((sample) => sample.person)]) {
      if (person.usable && person.wiki) known.set(person.index, person);
    }
    wellKnown = [...known.values()];
    const names = faces.people.filter((person) => person.usable && person.wiki)
      .map((person) => person.name).sort((a, b) => a.localeCompare(b));
    peopleList.replaceChildren(...names.map((name) => new Option(name)));
  }

  function startLoading() {
    loadFaces().then(useFaces, () => { failed = true; });
  }

  cameraButton.addEventListener('click', () => {
    if (cameraFor) closeCamera();
    else openCamera();
  });
  shootButton.addEventListener('click', shoot);
  uploadButton.addEventListener('click', () => {
    if (photoPurpose() === 'face') prepareFinder();
    fileInput.click();
  });
  fileInput.addEventListener('change', useFile);
  exampleButton.addEventListener('click', () => {
    if (!faces) return;
    closeCamera();
    statusKey = '';
    if (photoPurpose() === 'object') showExampleObject();
    else showExampleFace();
  });
  usedSlider.max = USED_COUNTS.length - 1;
  usedSlider.addEventListener('input', () => {
    usedStop = Number(usedSlider.value);
    usedTouched = true;
  });
  targetInput.addEventListener('input', useTypedTarget);
  targetInput.addEventListener('change', useTypedTarget);
  randomButton.addEventListener('click', () => {
    if (faces && face) pickRandomTarget();
  });
  flyButton.addEventListener('click', () => {
    if (faces && face && target && chainStops()) fly();
  });
  lineSlider.addEventListener('input', () => {
    lineAt = Number(lineSlider.value) / 100;
    const stop = LINE_STOPS.find(({ at }) => Math.abs(at - lineAt) < LINE_SNAP);
    if (stop) lineAt = stop.at;
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerRelease);
  canvas.addEventListener('pointercancel', onPointerRelease);

  startLoading();
  steps.goTo(STEP_PHOTO);
  targetInput.placeholder = t('s7typeone');

  return {
    view,
    draw,
    enter() {
      if (failed) startLoading();   // a failed download is tried again
      prepareFinder();
    },
    leave() {   // the camera is given back as soon as the reader moves on
      closeCamera();
    },
    translate() {
      targetInput.placeholder = t('s7typeone');
      showCaption();
      showStatus();
      showHonestNote();
    },
  };
}
