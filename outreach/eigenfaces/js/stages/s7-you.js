/* Stage 7 · your face among the celebrities, told step by step.
   Step 0  a photo of the reader's face (the camera, a file, or an example face): the computer
           finds the eyes, or the reader drags two circles onto them, and the face is cut out
           as the faces of the celebrities were; next to the photo, how the computer sees it.
           An example face is shown alone: it already is a face picture as the computer sees it
   Step 1  your look-alikes: the 5 celebrities nearest your face, with their photos, and a line
           of distance on which every celebrity is a dot; a tap on a dot says who it is
   Step 2  the reader's face with sliders, as the drawn face of stage 1: smile, glasses, beard,
           open mouth, and how far from the mean face (0 nobody, 1 the reader, more, a
           caricature). Next to it, who the changed face looks most like
   Step 3  a chain of look-alikes from you to any celebrity the reader picks: a filmstrip of
           real people, and hop by hop, the two faces of the hop side by side
   Step 4  something that is not a face: its photo is cut out in the middle, with no eyes to
           look for; rebuilt from eigenfaces it becomes a ghost of a face, and a meter says
           whether it looks like a face
   Step 5  the honest note, and free play: a new photo, with its look-alikes under those of
           the photo before, and the ones in both marked

   Nothing here shows again what an earlier stage shows: a face rebuilt from more and more
   eigenfaces is stage 6's, the line through the mean face stage 5's, a face that travels into
   another stage 3's.
   In every step the caption gives one instruction, and the control it names pulses.
   Without a photo of the reader, the steps after the first use an example face.
   The faces of the celebrities come from ../faces.js; finding the eyes and cutting the face out,
   from ../align.js. The reader's photo never leaves the browser. */
import { clamp } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, fillRect, outlineRect, pencilLine, arrow, dot, label,
  labelWidth, pulseAt, textSize, isPhone,
} from '../draw.js';
import {
  byId, setVisible, setPressed, setHighlighted, pointerPosition, showKeyIdea, createSteps,
} from '../dom.js';
import { t, setText } from '../i18n.js';
import { loadFaces } from '../faces.js';
import { you, lookalikesOf } from '../you.js';
import { resultCard, keepCard } from './s7-card.js';
import { findEyes, alignFace, prepareEyes } from '../align.js';
import {
  drawPicture, fitInside, drawName, drawPerson, faceOfPerson,
} from './s7-pictures.js';
import {
  createCamera, photoFromFile, middleBox, eyesForBox, pictureAsPhoto, upsideDown, mugPhoto,
} from './s7-photos.js';

const STEP_PHOTO = 0;
const STEP_LOOKALIKES = 1;
const STEP_EDIT = 2;
const STEP_CHAIN = 3;
const STEP_OBJECT = 4;
const STEP_PLAY = 5;

const LOOKALIKES = 5;            // how many look-alikes have a card
// the example faces leave out the faces that stages 2, 3 and 6 start with: none is seen twice
const SHOWN_EARLIER = ['Jennifer Aniston', 'Tiger Woods', 'Halle Berry'];
/* The sliders of the reader's face: the named directions of ../faces.js, and `self`. Each goes
   from -100 to 100; at 100 a direction is added this many times. */
const EDITS = ['smile', 'glasses', 'beard', 'mouthOpen'];
const MOST_EDIT = 1.6;
const DOT_REACH = 16;            // px: a tap this near a dot picks it

/* Step 4: the examples of things that are not faces, by the key of their name. */
const OBJECT_EXAMPLES = ['s7mug', 's7upside'];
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
  const targetControl = byId('s7targetl');
  const targetInput = byId('s7target');
  const peopleList = byId('s7people');
  const randomButton = byId('s7random');
  const hopButton = byId('s7hop');
  const saveButton = byId('s7save');
  const editReset = byId('s7asis');
  const editSliders = [...EDITS, 'self'].map((name) => ({
    name, line: byId(`s7edit${name}l`), slider: byId(`s7edit${name}`),
  }));

  const camera = createCamera();

  let faces = null;          // the data, once loaded (see ../faces.js)
  let failed = false;        // the data could not be loaded
  let face = null;           // the face on show; see setFace
  let earlier = null;        // step 5: the face shown before it, once the reader gives another
  let pendingPhoto = null;   // a photo whose eyes are being looked for
  let finderReady = false;   // the face finder of ../align.js has been downloaded
  let photoCount = 0;        // counts the photos: the eyes found in an older one are dropped
  let draggedEyes = false;   // the reader has moved a circle of the eyes of this photo
  let eyesMoved = false;     // … since the face was last cut out
  let examples = [];         // the samples of ../faces.js that can be the example face
  let exampleCount = 0;      // example faces shown so far: the next is the one after them
  let object = null;         // step 4: the thing that is not a face; see setObject
  let objectExample = 0;     // step 4: the example on show, in OBJECT_EXAMPLES
  let cameraFor = '';        // what the camera is open for: '', 'face' or 'object'
  let statusKey = '';        // what the status line says, as a key of texts/s7.js
  let tapped = null;         // step 1: the person of the dot tapped last
  let touchedEdits = new Set();   // step 2: the sliders the reader has moved
  let edited = null;         // step 2: the changed face { pixels, person }; null: to be made
  let target = null;         // step 3: the person at the end of the chain
  let wellKnown = [];        // step 3: people whom the general public knows
  let hop = 1;               // step 3: the hop on show, from stop hop - 1 to stop hop
  let walked = false;        // step 3: the reader has reached the last hop of this chain
  let dragging = '';         // what the pointer drags: '', 'left' or 'right' (an eye), 'film'
  let layout = {};           // where the last frame put things, for the pointer

  /* ---------- the reader's face ---------- */

  /* Puts a face on show. photo: a canvas; eyes: { left, right }, points of the photo;
     found: the computer found the eyes; example: the person of an example face, or null. */
  function setFace(photo, eyes, found, example) {
    earlier = face;
    face = { photo, eyes, found, example };
    draggedEyes = false;
    tapped = null;
    hop = 1;
    walked = false;
    cutOut();
  }

  /* Cuts the face out of the photo, with its eyes where they are now, works out its
     coordinates and its look-alikes. Everything else is worked out from those when first
     needed (face.made). */
  function cutOut() {
    const [first, second] = [face.eyes.left, face.eyes.right].sort((a, b) => a[0] - b[0]);
    face.pixels = alignFace(face.photo, { left: first, right: second }, faces.width, faces.height);
    face.normalized = faces.normalized(face.pixels);
    face.coords = faces.coordsOf(face.pixels);
    // the nearest people with a Wikipedia photo: [{ index, person, distance }]
    face.lookalikes = lookalikesOf(faces, face, LOOKALIKES);
    face.made = {};
    you.face = face;
    edited = null;
  }

  /* What is worked out from the face once, and kept until the face changes. */
  function made(name, work) {
    if (!(name in face.made)) face.made[name] = work();
    return face.made[name];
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
    const sample = examples[exampleCount % examples.length];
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

  /* Every usable person, nearest first: [{ index, person, distance }]. */
  function everyone() {
    return made('everyone', () => faces.nearest(face.coords, faces.people.length)
      .filter(({ person }) => person !== face.example));
  }

  /* The stops of the chain to the target: you, then the people of the chain. Each stop is
     { person (null for you), coords }. null when there is no chain to the target. */
  function chainStops() {
    return made(`chain${target.index}`, () => {
      const chain = faces.chain(face.coords, target.index);
      if (!chain) return null;
      // an example is a person of the cloud: the first hop is not to themselves
      if (face.example && chain.length > 1 && chain[0] === face.example.index) chain.shift();
      return [
        { person: null, coords: face.coords },
        ...chain.map((index) => {
          const person = faces.people[index];
          return { person, coords: person.coords };
        }),
      ];
    });
  }

  function residualOfFace() {
    return made('residual', () => faces.distanceFromFaceSpace(face.pixels));
  }

  /* Step 5: the indexes of the people who are look-alikes of both the face before and this. */
  function inBoth() {
    if (!earlier) return new Set();
    const before = new Set(earlier.lookalikes.map(({ index }) => index));
    return new Set(face.lookalikes.map(({ index }) => index).filter((index) => before.has(index)));
  }

  /* ---------- step 2: the reader's face with sliders ---------- */

  /* The picture of what a named direction changes (the sum of its eigenfaces). */
  const changes = new Map();
  function changeOf(name) {
    if (!changes.has(name)) {
      const change = new Float32Array(faces.width * faces.height);
      faces.directions[name].forEach((amount, k) => {
        const eigenface = faces.eigenface(k);
        for (let i = 0; i < change.length; i++) change[i] += amount * eigenface[i];
      });
      changes.set(name, change);
    }
    return changes.get(name);
  }

  /* The reader's face as the sliders leave it: its own picture (not one rebuilt from numbers,
     so it stays sharp) plus the changes. `self` stretches what tells it from the mean face. */
  function editedFace() {
    if (edited) return edited;
    const amounts = Object.fromEntries(editSliders.map(({ name, slider }) => (
      [name, Number(slider.value) / 100])));
    const self = 1 + amounts.self;
    const pixels = face.normalized.map((value, i) => (
      faces.mean[i] + self * (value - faces.mean[i])));
    for (const name of EDITS) {
      if (amounts[name] === 0) continue;
      const change = changeOf(name);
      for (let i = 0; i < pixels.length; i++) {
        pixels[i] += MOST_EDIT * amounts[name] * change[i];
      }
    }
    // at "nobody" there is nothing left to compare
    const person = self < 0.1 && EDITS.every((name) => amounts[name] === 0) ? null
      : lookalikesOf(faces, { coords: faces.coordsOf(pixels), example: face.example }, 1)[0].person;
    edited = { pixels, person };
    return edited;
  }

  function resetEdits() {
    for (const { slider } of editSliders) slider.value = 0;
    edited = null;
  }

  /* ---------- step 4: something that is not a face ---------- */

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
    if (kind === 's7mug') setObject(mugPhoto(), kind);
    else setObject(pictureAsPhoto(upsideDown(face.pixels), faces).photo, kind);
  }

  /* ---------- the camera and the photos ---------- */

  /* The camera and the file are for a face, except in step 3. */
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

  /* ---------- step 3: the chain ---------- */

  function setTarget(person) {
    target = person;
    targetInput.value = person.name;
    hop = 1;
    walked = false;
  }

  /* A well known person, other than the target and the reader's look-alikes. */
  function pickRandomTarget() {
    const near = new Set(face.lookalikes.map(({ index }) => index));
    const choices = wellKnown.filter((person) => person !== target && !near.has(person.index));
    setTarget(choices[Math.floor(Math.random() * choices.length)]);
  }

  /* Lower case and without accents, so that "jose" finds "José". */
  function simplified(name) {
    return name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }

  function useTypedTarget() {
    if (!faces) return;
    const typed = simplified(targetInput.value);
    const person = faces.people.find(
      (candidate) => candidate.usable && candidate.wiki && simplified(candidate.name) === typed);
    if (person && person !== target) setTarget(person);
  }

  /* Shows the hop `to` (from 1 to the number of hops). */
  function showHop(to, hops) {
    hop = clamp(to, 1, hops);
    if (hop === hops) walked = true;
  }

  /* The next hop; after the last, the first again. */
  function nextHop() {
    const stops = chainStops();
    if (!stops) return;
    const hops = stops.length - 1;
    showHop(hop < hops ? hop + 1 : 1, hops);
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'camera', 'shoot', 'eyes', 'dot', 'target', 'hop', 'next',
     or '' for nothing in particular. 'eyes' and 'dot' are gestures on the figure: what to
     touch pulses there. */
  function nextAction(step) {
    if (!faces) return '';
    if (cameraFor) return camera.isOn() ? 'shoot' : '';
    if (pendingPhoto) return '';
    if (step === STEP_PHOTO) {
      if (!face) return 'camera';
      return face.found || draggedEyes ? 'next' : 'eyes';
    }
    if (!face) return '';
    if (step === STEP_LOOKALIKES) return tapped ? 'next' : 'dot';
    if (step === STEP_EDIT) return touchedEdits.size > 1 ? 'next' : `edit${touchedEdits.size}`;
    if (step === STEP_CHAIN) {
      if (!target || !chainStops()) return 'target';
      return walked ? 'next' : 'hop';
    }
    if (step === STEP_OBJECT) return object && object.kind === 'mine' ? 'next' : 'camera';
    return earlier ? '' : 'camera';
  }

  function showGuidance(step) {
    const action = nextAction(step);
    setHighlighted(cameraButton, action === 'camera');
    setHighlighted(shootButton, action === 'shoot');
    setHighlighted(targetControl, action === 'target');
    setHighlighted(hopButton, action === 'hop');
    for (const { name, line } of editSliders) {
      setHighlighted(line, (action === 'edit0' && name === 'beard')
        || (action === 'edit1' && !touchedEdits.has(name)));
    }
    setHighlighted(steps.nextButton, action === 'next' || (action === '' && steps.isLast()));
    setPressed(cameraButton, cameraFor !== '');
    setVisible(shootButton, camera.isOn());
    for (const button of [cameraButton, uploadButton, exampleButton]) button.disabled = !faces;

    let idea = '';
    if (step === STEP_PHOTO && action === 'next') idea = 's7k0';
    if (step === STEP_LOOKALIKES && face) idea = 's7k1';
    if (step === STEP_EDIT && touchedEdits.size > 1) idea = 's7kedit';
    if (step === STEP_CHAIN && walked) idea = 's7k2';
    if (step === STEP_OBJECT && object) idea = 's7k3';
    if (step === STEP_PLAY && earlier) idea = 's7k4';
    setVisible(honestNote, step === STEP_PLAY && !earlier);
    if (cameraFor || pendingPhoto) idea = '';
    showKeyIdea(keyIdea, idea);
  }

  function chainCaption() {
    if (!target) return '';
    const stops = chainStops();
    if (!stops) return t('s7c2none')(target.name);
    if (walked) return t('s7c2done');
    if (hop === 1) return t('s7c2')(stops.length - 1, target.name);
    return t('s7c2hop');
  }

  function objectCaption() {
    if (!object || object.kind !== 'mine') return t('s7c3');
    return t({ face: 's7c3yes', notface: 's7c3no', plain: 's7c3plain' }[object.verdict]);
  }

  function showCaption() {
    const step = steps.step;
    let text = '';
    if (!faces) {
      text = '';
    } else if (cameraFor) {
      text = t(cameraFor === 'object' ? 's7c3live' : 's7c0live');
    } else if (pendingPhoto) {
      text = t(finderReady ? 's7c0find' : 's7c0prepare');
    } else if (step === STEP_PHOTO) {
      if (!face) text = t('s7c0');
      else if (!face.found && !draggedEyes) text = t('s7c0none');
      else text = t(face.example ? 's7c0example' : 's7c0ok');
    } else if (!face) {
      text = '';
    } else if (step === STEP_LOOKALIKES) {
      text = t(tapped ? 's7c1b' : 's7c1');
    } else if (step === STEP_EDIT) {
      const { person } = editedFace();
      if (touchedEdits.size === 0) text = t('s7cedit');
      else text = person ? t('s7cedit2')(person.name) : t('s7ceditnobody');
    } else if (step === STEP_CHAIN) {
      text = chainCaption();
    } else if (step === STEP_OBJECT) {
      text = objectCaption();
    } else {
      text = earlier ? t('s7c4b')(inBoth().size, LOOKALIKES) : t('s7c4');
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

  const steps = createSteps('s7', STEP_PLAY, (step) => {
    closeCamera();
    statusKey = '';
    if (step === STEP_PLAY) earlier = null;   // the comparison starts with the next photo
    const takesPhotos = step === STEP_PHOTO || step === STEP_OBJECT || step === STEP_PLAY;
    for (const button of [cameraButton, uploadButton, exampleButton]) {
      setVisible(button, takesPhotos);
    }
    setText(exampleButton, step === STEP_OBJECT ? 's7exampleobject' : 's7example');
    for (const control of [targetControl, randomButton, hopButton]) {
      setVisible(control, step === STEP_CHAIN);
    }
    for (const { line } of editSliders) setVisible(line, step === STEP_EDIT);
    setVisible(editReset, step === STEP_EDIT);
    setVisible(saveButton, step === STEP_LOOKALIKES);
    if (step === STEP_EDIT) {
      touchedEdits = new Set();
      resetEdits();
    }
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
      && y >= film.top && y <= film.bottom && x >= film.left && x <= film.right;
  }

  /* The frame of the filmstrip under x becomes the end of the hop on show (the first frame,
     you, is the start of the first hop). */
  function moveFilmTo(x) {
    const { left, right, stopCount } = layout.film;
    const frame = Math.floor(clamp((x - left) / (right - left), 0, 0.999) * stopCount);
    showHop(frame, stopCount - 1);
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

  /* The photo of a face of the reader (shown: a face as setFace makes it), cut to the part that
     the face picture covers (but not turned, even if the head is), in the face-shaped box.
     Next to the photos of the celebrities. */
  function drawPhotoOf(shown, box) {
    const [left, right] = [shown.eyes.left, shown.eyes.right].sort((a, b) => a[0] - b[0]);
    const { template } = faces;
    // photo pixels per pixel of the face picture
    const unit = Math.hypot(right[0] - left[0], right[1] - left[1])
      / (template.right[0] - template.left[0]);
    const sourceX = (left[0] + right[0]) / 2 - unit * (template.left[0] + template.right[0]) / 2;
    const sourceY = (left[1] + right[1]) / 2 - unit * template.left[1];
    ctx.drawImage(shown.photo, sourceX, sourceY, unit * faces.width, unit * faces.height,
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

    // an example face is already a face picture, as the computer sees it: just that, in the
    // middle, with its name
    const top = 26;
    if (face.example) {
      const box = faceBoxInside(PAD, top, width - 2 * PAD, height - top - 30);
      drawPicture(ctx, face.normalized, faces, box.x, box.y, box.width, box.height);
      centredLabel(face.example.name, box.x + box.width / 2, box.y - 9);
      return;
    }

    // the photo at the left, with the circles of the eyes
    const photoWidth = width * 0.56;
    const box = fitInside(face.photo.width, face.photo.height, PAD, top, photoWidth - PAD,
      height - top - 30);
    layout.photoBox = box;
    ctx.drawImage(face.photo, box.x, box.y, box.width, box.height);
    outlineRect(ctx, box.x, box.y, box.width, box.height, { color: COLOR.ink, alpha: 0.5 });
    centredLabel(t('s7photo'), box.x + box.width / 2, box.y - 9);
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

  /* ---------- drawing: the cards of the look-alikes (steps 1 and 5) ---------- */

  function slotWidth() {
    return (view.width - 2 * PAD) / (LOOKALIKES + 1);
  }

  function nameSize() {
    return isPhone() ? 15 : 12;
  }

  /* The centre of a slot of a row of cards: 0 for the reader, then the look-alikes. */
  function slotCentre(slot) {
    return PAD + slotWidth() * (slot + 0.5);
  }

  /* A row of cards from `top`, cardHeight high: the reader's photo (shown: a face as setFace
     makes it), named yourName, then its look-alikes with their rank above and name below.
     The cards of the people in `marked` (a Set of indexes) are framed. */
  function drawCards(shown, yourName, top, cardHeight, marked = new Set()) {
    const you = faceBox(slotCentre(0), top + cardHeight / 2, cardHeight);
    drawPhotoOf(shown, you);
    centredLabel(yourName, you.x + you.width / 2, you.y - 7, { color: COLOR.curve });
    shown.lookalikes.forEach(({ index, person }, rank) => {
      const box = faceBox(slotCentre(rank + 1), top + cardHeight / 2, cardHeight);
      drawPerson(ctx, faces, person, box.x, box.y, box.width, box.height);
      const color = marked.has(index) ? COLOR.a2 : COLOR.ink;
      if (marked.has(index)) {
        outlineRect(ctx, box.x - 3, box.y - 3, box.width + 6, box.height + 6,
          { color, width: 2 });
      }
      centredLabel(`${rank + 1}`, box.x + box.width / 2, box.y - 7, { color: COLOR.a1, alpha: 1 });
      drawName(ctx, person.name, box.x + box.width / 2, box.y + box.height + 4, slotWidth() - 4,
        { size: nameSize(), color, exact: true });
    });
  }

  /* ---------- drawing: step 1, the look-alikes and the line of distance ---------- */

  function drawLookalikesStep() {
    const { width, height } = view;
    const cardHeight = Math.min((slotWidth() - 10) / FACE_SHAPE, height * 0.36);
    const cardTop = 22;
    drawCards(face, t('s7you'), cardTop, cardHeight);

    // the line of distance: you at its left end, every person a dot at their distance
    const people = everyone();
    const farthest = people[people.length - 1].distance * 1.02;
    const rulerLeft = PAD + 8;
    const rulerRight = width - PAD - 8;
    const rulerY = height - 24;
    const bandTop = cardTop + cardHeight + 2 * nameSize() + 34;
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
    face.lookalikes.forEach(({ index, distance }, rank) => {
      const x = xOf(distance);
      const y = dotY(index);
      pencilLine(ctx, slotCentre(rank + 1), cardTop + cardHeight + 2 * nameSize() + 8, x, y,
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

  /* ---------- drawing: step 2, the face with sliders ---------- */

  /* The changed face, large, and at its side who it looks most like now. */
  function drawEditStep() {
    const { width, height } = view;
    const { pixels, person } = editedFace();
    const top = textSize(13) + 12;
    const nameRoom = 2 * textSize(14) + 10;
    const room = height - top - nameRoom;
    const large = Math.min(room, (width - 2 * PAD - 24) * 0.62 / FACE_SHAPE);
    const small = large * 0.6;
    const total = (large + small) * FACE_SHAPE + 24;
    const middle = top + room / 2;
    const left = (width - total) / 2;
    const mine = faceBox(left + large * FACE_SHAPE / 2, middle, large);
    drawPicture(ctx, pixels, faces, mine.x, mine.y, mine.width, mine.height);
    centredLabel(face.example ? face.example.name : t('s7you'), mine.x + mine.width / 2,
      mine.y - 9, { size: 13, color: COLOR.curve });
    const theirs = faceBox(left + total - small * FACE_SHAPE / 2, middle, small);
    if (person) drawPerson(ctx, faces, person, theirs.x, theirs.y, theirs.width, theirs.height);
    if (person) centredLabel('≈', (mine.x + mine.width + theirs.x) / 2, middle + 8, { size: 24 });
    drawName(ctx, person ? person.name : t('s7nobody'), theirs.x + theirs.width / 2,
      theirs.y + theirs.height + 6, theirs.width + 30, { size: 14, color: COLOR.a1 });
  }

  /* ---------- drawing: step 3, the chain ---------- */

  /* The face of a stop of the chain in a box: the reader's photo, or the person's photo. */
  function drawStop(stop, box) {
    if (stop.person) drawPerson(ctx, faces, stop.person, box.x, box.y, box.width, box.height);
    else drawPhotoOf(face, box);
  }

  function drawChainStep() {
    const { width, height } = view;
    layout.film = null;
    if (!target) return;
    const stops = chainStops();
    if (!stops) {
      drawMessage(t('s7c2none')(target.name));
      return;
    }

    // the filmstrip: every stop as the computer sees it; the two of the hop on show framed
    const count = stops.length;
    const frameSlot = (width - 2 * PAD) / count;
    const frameHeight = Math.min((frameSlot - 12) / FACE_SHAPE, 84, height * 0.24);
    const filmTop = 8;
    const filmNameSize = nameSize();
    const centreOf = (index) => PAD + frameSlot * (index + 0.5);
    stops.forEach((stop, index) => {
      const box = faceBox(centreOf(index), filmTop + frameHeight / 2, frameHeight);
      const pixels = stop.person ? faceOfPerson(faces, stop.person) : face.normalized;
      drawPicture(ctx, pixels, faces, box.x, box.y, box.width, box.height);
      const onShow = index === hop - 1 || index === hop;
      if (onShow) {
        outlineRect(ctx, box.x - 3, box.y - 3, box.width + 6, box.height + 6,
          { color: COLOR.a1, width: 2 });
      }
      const name = stop.person ? stop.person.name : t('s7you');
      drawName(ctx, name, centreOf(index), box.y + box.height + 4, frameSlot - 2,
        { size: filmNameSize, exact: true, color: onShow ? COLOR.a1 : COLOR.ink });
      if (index > 0) {
        const gapLeft = centreOf(index - 1) + box.width / 2 + 1;
        const gapRight = box.x - 1;
        if (gapRight - gapLeft > 7) {
          arrow(ctx, gapLeft, box.y + box.height / 2, gapRight, box.y + box.height / 2,
            index === hop ? COLOR.a1 : COLOR.ink, index === hop ? 1.8 : 1.1);
        }
      }
    });
    const filmBottom = filmTop + frameHeight + 2 * filmNameSize + 8;
    layout.film = {
      left: PAD, right: width - PAD, top: filmTop, bottom: filmBottom, stopCount: count,
    };

    // below: the two faces of the hop on show, as photos, side by side
    const pairTop = filmBottom + 34;
    const pairHeight = height - pairTop - 34;
    const half = (width - 2 * PAD) / 2;
    centredLabel(t('s7hopof')(hop, count - 1), width / 2, pairTop - 12,
      { color: COLOR.a1, alpha: 1, size: 13 });
    [stops[hop - 1], stops[hop]].forEach((stop, side) => {
      const box = faceBoxInside(PAD + side * half + 14, pairTop, half - 28, pairHeight);
      drawStop(stop, box);
      drawName(ctx, stop.person ? stop.person.name : t('s7you'), box.x + box.width / 2,
        box.y + box.height + 6, half - 8, { size: 13, color: COLOR.a1 });
    });
    label(ctx, '≈', width / 2, pairTop + pairHeight / 2 + 9, { size: 28, align: 'center' });
  }

  /* ---------- drawing: step 4, something that is not a face ---------- */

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

  /* ---------- drawing: step 5, the look-alikes of two photos ---------- */

  function drawPlayStep() {
    const { width, height } = view;
    const legendHeight = 22;
    // a low figure (a phone) keeps no empty place for the row of the next photo
    const rows = earlier || height > 360 ? 2 : 1;
    const cardHeight = Math.min((slotWidth() - 10) / FACE_SHAPE,
      (height - legendHeight) / rows - 2 * nameSize() - 34);
    // the two rows, each a card with its rank above and its name below, in the middle
    const rowHeight = cardHeight + 2 * nameSize() + 34;
    const firstTop = Math.max(22, (height - legendHeight - rows * rowHeight) / 2 + 22);
    const secondTop = firstTop + rowHeight;
    if (!earlier) {
      drawCards(face, t('s7now'), firstTop, cardHeight);
      if (rows === 1) return;
      outlineRect(ctx, PAD, secondTop - 8, width - 2 * PAD, cardHeight + 2 * nameSize() + 16,
        { color: COLOR.ink, alpha: 0.4, dash: [6, 5] });
      centredLabel(t('s7nextphoto'), width / 2, secondTop + cardHeight / 2,
        { size: 13, alpha: 0.8 });
      return;
    }
    const both = inBoth();
    drawCards(earlier, t('s7before'), firstTop, cardHeight, both);
    drawCards(face, t('s7now'), secondTop, cardHeight, both);
    if (both.size > 0) {
      const legendY = height - legendHeight / 2;
      outlineRect(ctx, PAD, legendY - 6, 12, 12, { color: COLOR.a2, width: 2 });
      label(ctx, t('s7inboth'), PAD + 20, legendY,
        { size: 12, color: COLOR.a2, alpha: 1, base: 'middle' });
    }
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
    }
    showCaption();
    showGuidance(step);
    showStatus();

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
    if (step === STEP_PHOTO || (pendingPhoto && step === STEP_PLAY)) {
      drawPhotoStep();
      return;
    }
    if (!face) return;
    if (step === STEP_LOOKALIKES) drawLookalikesStep();
    else if (step === STEP_EDIT) drawEditStep();
    else if (step === STEP_CHAIN) drawChainStep();
    else if (step === STEP_PLAY) drawPlayStep();
    else if (object) drawObjectStep();
  }

  /* ---------- start ---------- */

  function useFaces(loaded) {
    faces = loaded;
    failed = false;
    examples = faces.samples.filter(({ name }) => !SHOWN_EARLIER.includes(name));
    exampleCount = Math.floor(Math.random() * examples.length);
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
  for (const { name, slider } of editSliders) {
    slider.addEventListener('input', () => {
      edited = null;
      touchedEdits.add(name);
    });
  }
  editReset.addEventListener('click', resetEdits);
  saveButton.addEventListener('click', () => {
    if (faces && face) keepCard(resultCard(faces, face));
  });
  targetInput.addEventListener('input', useTypedTarget);
  targetInput.addEventListener('change', useTypedTarget);
  randomButton.addEventListener('click', () => {
    if (faces && face) pickRandomTarget();
  });
  hopButton.addEventListener('click', () => {
    if (faces && face && target) nextHop();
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
    },
  };
}
