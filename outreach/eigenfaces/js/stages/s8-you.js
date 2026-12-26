/* Stage 8 · your face among the celebrities, told step by step.
   Step 0  a photo of the reader's face (the camera, a file, or an example face): the computer
           finds the eyes, or the reader drags two circles onto them, and the face is cut out
           as the faces of the celebrities were; next to the photo, how the computer sees it.
           An example face is shown alone: it already is a face picture as the computer sees it
   Step 1  your look-alikes: the 5 celebrities nearest your face, with their photos, and a line
           of distance on which every celebrity is a dot; a tap on a dot says who it is. Then
           the honest note: who is in the photos decides how good the look-alikes are
   Step 2  the reader's face with sliders, as the drawn face of stage 1: smile, glasses, beard,
           open mouth, and how far from the mean face (0 nobody, 1 the reader, more, a
           caricature). Next to it, who the changed face looks most like
   Step 3  something that is not a face: its photo is cut out in the middle, with no eyes to
           look for; rebuilt from eigenfaces it becomes a ghost of a face, and a meter says
           whether it looks like a face

   Nothing here shows again what an earlier stage shows: a face rebuilt from more and more
   eigenfaces is stage 7's, the line through the mean face stage 6's, a face that travels into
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
  seeAndDo, onPointerMoves, asTouch, held, heldIn,
} from '../dom.js';
import { t, setText } from '../i18n.js';
import { loadFaces } from '../faces.js';
import { you, lookalikesOf } from '../you.js';
import { resultCard, keepCard } from './s8-card.js';
import { findEyes, alignFace, prepareEyes } from '../align.js';
import {
  drawPicture, fitInside, drawName, drawPerson, faceOfPerson,
} from './s8-pictures.js';
import {
  createCamera, photoFromFile, middleBox, eyesForBox, pictureAsPhoto, upsideDown, mugPhoto,
} from './s8-photos.js';

const STEP_PHOTO = 0;
const STEP_LOOKALIKES = 1;
const STEP_EDIT = 2;
const STEP_OBJECT = 3;

const LOOKALIKES = 5;            // how many look-alikes have a card
// the example faces leave out the faces that stages 2, 3 and 7 start with: none is seen twice
const SHOWN_EARLIER = ['Jennifer Aniston', 'Tiger Woods', 'Halle Berry'];
/* The sliders of the reader's face: the named directions of ../faces.js, and `self`. Each goes
   from -100 to 100; at 100 a direction is added this many times. */
const EDITS = ['smile', 'glasses', 'beard', 'mouthOpen'];
const MOST_EDIT = 1.6;
const DOT_REACH = 16;            // px: a tap this near a dot picks it

/* Step 4: the examples of things that are not faces, by the key of their name. */
const OBJECT_EXAMPLES = ['s8mug', 's8upside'];
/* A picture with less detail than this (see detailOf) is too plain to be a face. The eigenfaces
   rebuild a flat or smoothly shaded picture better than any face (they are made of smooth
   shading too), so such a picture must be told apart by its lack of detail. Measured: the 16
   real faces of faces.samples have 0.24 to 0.46; flat and smoothly shaded pictures, under 0.06. */
const PLAIN_BELOW = 0.12;

const PAD = 10;                  // px around the figure
const EYE_REACH = 22;            // px: a press this near an eye's circle drags it
const SMALLEST_NAME = 12;        // px: a name over a picture shrinks no further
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
  const view = openCanvas('c8');
  const { ctx, element: canvas } = view;

  const keyIdea = byId('s8key');
  const honestNote = byId('s8honest');
  const statusElement = byId('s8st');
  const cameraButton = byId('s8camera');
  const shootButton = byId('s8shoot');
  const uploadButton = byId('s8upload');
  const fileInput = byId('s8file');
  const exampleButton = byId('s8example');
  const saveButton = byId('s8save');
  const editReset = byId('s8asis');
  const editSliders = [...EDITS, 'self'].map((name) => ({
    name, line: byId(`s8edit${name}l`), slider: byId(`s8edit${name}`),
  }));

  const camera = createCamera();

  let faces = null;          // the data, once loaded (see ../faces.js)
  let failed = false;        // the data could not be loaded
  let face = null;           // the face on show; see setFace
  let pendingPhoto = null;   // a photo whose eyes are being looked for
  let finderReady = false;   // the face finder of ../align.js has been downloaded
  let photoCount = 0;        // counts the photos: the eyes found in an older one are dropped
  let draggedEyes = false;   // the reader has moved a circle of the eyes of this photo
  let eyesMoved = false;     // … since the face was last cut out
  let examples = [];         // the samples of ../faces.js that can be the example face
  let exampleCount = 0;      // example faces shown so far: the next is the one after them
  let object = null;         // step 3: the thing that is not a face; see setObject
  let triedOwn = false;      // step 3: the reader has given a photo of something
  let objectExample = 0;     // step 3: the example on show, in OBJECT_EXAMPLES
  let cameraFor = '';        // what the camera is open for: '', 'face' or 'object'
  let statusKey = '';        // what the status line says, as a key of texts/s8.js
  let tapped = null;         // step 1: the person of the dot tapped last
  // step 2: where the sliders are, -100 to 100, by name
  const edits = Object.fromEntries(editSliders.map(({ name }) => [name, 0]));
  let touchedEdits = new Set();   // step 2: the sliders the reader has moved
  let sawSuper = false;      // step 2: the reader has taken their face to "super-you"
  let edited = null;         // step 2: the changed face { pixels, person }; null: to be made
  let dragging = '';         // what the pointer drags: '', 'left' or 'right' (an eye)
  let layout = {};           // where the last frame put things, for the pointer

  /* ---------- the reader's face ---------- */

  /* Puts a face on show. photo: a canvas; eyes: { left, right }, points of the photo;
     found: the computer found the eyes; example: the person of an example face, or null. */
  function setFace(photo, eyes, found, example) {
    face = { photo, eyes, found, example };
    draggedEyes = false;
    tapped = null;
    steps.forget();   // what the reader did was with the face before this one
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
      statusKey = 's8nofinder';   // the face finder could not be downloaded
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

  function residualOfFace() {
    return made('residual', () => faces.distanceFromFaceSpace(face.pixels));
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
    const amounts = Object.fromEntries(editSliders.map(({ name }) => [name, edits[name] / 100]));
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
    setEdits(Object.fromEntries(editSliders.map(({ name }) => [name, 0])));
  }

  function setEdits(values) {
    Object.assign(edits, values);
    for (const { name, slider } of editSliders) slider.value = edits[name];
    edited = null;
  }

  /* ---------- step 4: something that is not a face ---------- */

  /* Puts on show a photo of something that is not a face, cut out in its middle.
     kind: 'mine' for the reader's photo, or the name key of an example. */
  function setObject(photo, kind) {
    if (kind === 'mine') triedOwn = true;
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
    if (kind === 's8mug') setObject(mugPhoto(), kind);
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
    if (statusKey === 's8camask') statusKey = '';
  }

  async function openCamera() {
    const purpose = photoPurpose();
    cameraFor = purpose;
    statusKey = 's8camask';
    if (purpose === 'face') prepareFinder();
    try {
      const opened = await camera.open(purpose === 'face' ? 'user' : 'environment');
      if (opened && cameraFor === purpose) statusKey = '';
    } catch (error) {
      if (cameraFor !== purpose) return;   // closed meanwhile
      cameraFor = '';
      statusKey = 's8camno';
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
    let photo = null;
    try {
      photo = await photoFromFile(file);
    } catch (error) {
      // the camera stays off, and the status line says why there is no photo
    }
    // the photo arrives after the touch that chose it: it is what there is to undo
    asTouch(fileInput, () => {
      closeCamera();
      statusKey = photo ? '' : 's8fileno';
      if (!photo) return;
      if (purpose === 'object') setObject(photo, 'mine');
      else useFacePhoto(photo);
    }, true);
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'camera', 'shoot', 'eyes', 'dot', 'edit0', 'edit1', 'next',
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
    // a photo of theirs is an invitation: the examples are enough to go on
    return triedOwn || objectExample >= OBJECT_EXAMPLES.length ? 'next' : 'camera';
  }

  function showGuidance(step) {
    const action = nextAction(step);
    setHighlighted(cameraButton, action === 'camera');
    setHighlighted(shootButton, action === 'shoot');
    for (const { name, line } of editSliders) {
      setHighlighted(line, (action === 'edit0' && name === 'beard')
        || (action === 'edit1' && !touchedEdits.has(name)));
    }
    steps.lead(action === 'next');
    setPressed(cameraButton, cameraFor !== '');
    setVisible(shootButton, camera.isOn());
    for (const button of [cameraButton, uploadButton, exampleButton]) button.disabled = !faces;

    let idea = '';
    if (step === STEP_PHOTO && action === 'next') idea = 's8k0';
    if (step === STEP_LOOKALIKES && face) idea = tapped ? 's8k4' : 's8k1';
    if (step === STEP_EDIT && touchedEdits.size > 1) idea = 's8kedit';
    if (step === STEP_OBJECT && object) idea = 's8k3';
    // who is in the cloud decides how good the look-alikes are: said with them on show
    setVisible(honestNote, step === STEP_LOOKALIKES && Boolean(face) && Boolean(tapped)
      && !cameraFor && !pendingPhoto);
    if (cameraFor || pendingPhoto) idea = '';
    showKeyIdea(keyIdea, idea);
  }

  function objectCaption() {
    if (!object || object.kind !== 'mine') {
      const text = t(object && object.kind === 's8upside' ? 's8c3upside' : 's8c3');
      return triedOwn ? seeAndDo(text, t('s8c3no')) : text;   // an example after a photo of theirs
    }
    return t({ face: 's8c3yes', notface: 's8c3no', plain: 's8c3plain' }[object.verdict]);
  }

  function showCaption() {
    const step = steps.step;
    let text = '';
    if (!faces) {
      text = '';
    } else if (cameraFor) {
      text = t(cameraFor === 'object' ? 's8c3live' : 's8c0live');
    } else if (pendingPhoto) {
      text = t(finderReady ? 's8c0find' : 's8c0prepare');
    } else if (step === STEP_PHOTO) {
      if (!face) text = t('s8c0');
      else if (!face.found && !draggedEyes) text = t('s8c0none');
      else text = t(face.example ? 's8c0example' : 's8c0ok');
    } else if (!face) {
      text = '';
    } else if (step === STEP_LOOKALIKES) {
      text = t(tapped ? 's8c1b' : 's8c1');
    } else if (step === STEP_EDIT) {
      const { person } = editedFace();
      if (touchedEdits.size === 0) text = t('s8cedit');
      else if (person) text = t('s8cedit2')(person.name);
      else text = sawSuper ? seeAndDo(t('s8ceditnobody'), t('s8cedit2')('')) : t('s8ceditnobody');
    } else {
      text = objectCaption();
    }
    steps.say(text);
  }

  function showStatus() {
    const step = steps.step;
    if (statusKey) setText(statusElement, statusKey);
    else if (!faces) setText(statusElement, failed ? 's8nodata' : 'loading');
    else if (face && face.example && step !== STEP_OBJECT && !cameraFor && !pendingPhoto) {
      say(statusElement, t('s8examplename')(face.example.name));
    } else setText(statusElement, '');
  }

  const steps = createSteps('s8', STEP_OBJECT, (step) => {
    closeCamera();
    statusKey = '';
    const takesPhotos = step === STEP_PHOTO || step === STEP_OBJECT;
    for (const button of [cameraButton, uploadButton, exampleButton]) {
      setVisible(button, takesPhotos);
    }
    setText(exampleButton, step === STEP_OBJECT ? 's8exampleobject' : 's8example');
    for (const { line } of editSliders) setVisible(line, step === STEP_EDIT);
    setVisible(editReset, step === STEP_EDIT);
    setVisible(saveButton, step === STEP_LOOKALIKES);
    if (step === STEP_EDIT) {
      touchedEdits = new Set();
      sawSuper = false;
      resetEdits();
    }
    // dragging the eyes must not scroll the page
    canvas.style.touchAction = step === STEP_PHOTO ? 'none' : '';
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
    else if (eyeAt(x, y)) canvas.style.cursor = 'grab';
    else canvas.style.cursor = dotAt(x, y) ? 'pointer' : '';
  }

  function onPointerRelease() {
    dragging = '';
  }

  /* ---------- drawing: pieces ---------- */

  function centredLabel(text, x, y, options = {}) {
    label(ctx, text, x, y, { size: 12, alpha: 0.85, align: 'center', ...options });
  }

  /* A name above a picture: its letters shrink until it fits the room between its neighbours. */
  function nameOver(name, x, y, room, color = COLOR.ink) {
    let size = textSize(12);
    while (size > SMALLEST_NAME && labelWidth(ctx, name, size, true) > room) size -= 0.5;
    centredLabel(name, x, y, { size, exact: true, color });
  }

  /* A picture with its name above it. */
  function drawNamedPicture(pixels, name, box, color = COLOR.ink, room = Infinity) {
    drawPicture(ctx, pixels, faces, box.x, box.y, box.width, box.height);
    nameOver(name, box.x + box.width / 2, box.y - 7, room, color);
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
    const name = cameraFor === 'face' ? 's8facehere' : 's8objecthere';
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
      drawMessage(t('s8nophoto'));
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
    centredLabel(t('s8photo'), box.x + box.width / 2, box.y - 9);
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
    centredLabel(t('s8dragi'), box.x + box.width / 2, box.y + box.height + 18,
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
    centredLabel(t('s8seen'), seen.x + seen.width / 2, seen.y - 9, { color: COLOR.curve });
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
     makes it), named yourName, then its look-alikes with their rank above and name below. */
  function drawCards(shown, yourName, top, cardHeight) {
    const you = faceBox(slotCentre(0), top + cardHeight / 2, cardHeight);
    drawPhotoOf(shown, you);
    centredLabel(yourName, you.x + you.width / 2, you.y - 7, { color: COLOR.curve });
    shown.lookalikes.forEach(({ person }, rank) => {
      const box = faceBox(slotCentre(rank + 1), top + cardHeight / 2, cardHeight);
      drawPerson(ctx, faces, person, box.x, box.y, box.width, box.height);
      centredLabel(`${rank + 1}`, box.x + box.width / 2, box.y - 7, { color: COLOR.a1, alpha: 1 });
      drawName(ctx, person.name, box.x + box.width / 2, box.y + box.height + 4, slotWidth() - 4,
        { size: nameSize(), color: COLOR.ink, exact: true });
    });
  }

  /* ---------- drawing: step 1, the look-alikes and the line of distance ---------- */

  function drawLookalikesStep() {
    const { width, height } = view;
    const cardHeight = Math.min((slotWidth() - 10) / FACE_SHAPE, height * 0.36);
    const cardTop = 22;
    drawCards(face, t('s8you'), cardTop, cardHeight);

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

    label(ctx, t('s8ruler'), rulerLeft, bandTop - 6, { size: 12, color: COLOR.curve, alpha: 0.95 });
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
    label(ctx, t('s8you'), xOf(0), rulerY + 6, { ...scale, color: COLOR.curve });
    label(ctx, `← ${t('s8near')}`, xOf(0) + 26, rulerY + 6, scale);
    label(ctx, `${t('s8far')} →`, rulerRight, rulerY + 6, { ...scale, align: 'right' });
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
    centredLabel(face.example ? face.example.name : t('s8you'), mine.x + mine.width / 2,
      mine.y - 9, { size: 13, color: COLOR.curve });
    const theirs = faceBox(left + total - small * FACE_SHAPE / 2, middle, small);
    if (person) drawPerson(ctx, faces, person, theirs.x, theirs.y, theirs.width, theirs.height);
    if (person) centredLabel('≈', (mine.x + mine.width + theirs.x) / 2, middle + 8, { size: 24 });
    drawName(ctx, person ? person.name : t('s8nobody'), theirs.x + theirs.width / 2,
      theirs.y + theirs.height + 6, theirs.width + 30, { size: 14, color: COLOR.a1 });
  }

  /* ---------- drawing: step 3, something that is not a face ---------- */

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
    nameOver(t(object.kind === 'mine' ? 's8yours' : object.kind), photo.x + photo.width / 2,
      photo.y - 9, third - 6);

    const cut = faceBoxInside(PAD + third + 10, top, third - 20, panelsBottom - top);
    drawNamedPicture(object.normalized, t('s8cut'), cut, COLOR.ink, third - 6);
    const remade = faceBoxInside(PAD + 2 * third + 10, top, third - 20, panelsBottom - top);
    drawNamedPicture(object.rebuilt, t('s8remade'), remade, COLOR.curve, third - 6);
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
    const left = PAD + labelWidth(ctx, t('s8little'), 11) + 10;
    const right = width - PAD - labelWidth(ctx, t('s8much'), 11) - 10;
    const xOf = (value) => left + (right - left) * value / most;
    const isFace = object.verdict === 'face';
    const verdictColor = isFace ? COLOR.a2 : COLOR.a1;
    const verdict = { face: 's8looks', notface: 's8notlooks', plain: 's8plain' }[object.verdict];

    label(ctx, t('s8meter'), PAD, top + 6, { size: 12, alpha: 0.9 });
    const stacked = width < 500;
    label(ctx, t(verdict), stacked ? PAD : width - PAD, stacked ? top + 28 : top + 6, {
      size: 16, align: stacked ? 'left' : 'right', color: verdictColor, alpha: 1,
    });
    label(ctx, t('s8little'), PAD, barY, ends);
    label(ctx, t('s8much'), width - PAD, barY, { ...ends, align: 'right' });
    fillRect(ctx, xOf(p5), barY - 9, xOf(p95) - xOf(p5), 18, COLOR.a2, 0.25);
    label(ctx, t('s8realfaces'), (xOf(p5) + xOf(p95)) / 2, barY - 25,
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
    mark(yours, face.example ? face.example.name : t('s8yourface'), COLOR.curve, true);
    mark(object.residual, t('s8this'), verdictColor, false);
  }

  /* ---------- drawing: every frame ---------- */

  function draw(dt) {
    steps.seconds += dt;
    const step = steps.step;
    if (faces) {
      makeSureOfAFace();
      if (step === STEP_OBJECT && !object && face) showExampleObject();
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
      drawMessage(t(failed ? 's8nodata' : 'loading'));
      return;
    }
    if (cameraFor) {
      drawCamera();
      return;
    }
    if (step === STEP_PHOTO) {
      drawPhotoStep();
      return;
    }
    if (!face) return;
    if (step === STEP_LOOKALIKES) drawLookalikesStep();
    else if (step === STEP_EDIT) drawEditStep();
    else if (object) drawObjectStep();
  }

  /* ---------- start ---------- */

  function useFaces(loaded) {
    faces = loaded;
    failed = false;
    steps.begins();
    examples = faces.samples.filter(({ name }) => !SHOWN_EARLIER.includes(name));
    exampleCount = Math.floor(Math.random() * examples.length);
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
      edits[name] = Number(slider.value);
      edited = null;
      touchedEdits.add(name);
      if (name === 'self' && Number(slider.value) > 90) sawSuper = true;
    });
  }
  editReset.addEventListener('click', resetEdits);
  saveButton.addEventListener('click', () => {
    if (faces && face) keepCard(resultCard(faces, face));
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  onPointerMoves(canvas, onPointerMove);
  canvas.addEventListener('pointerup', onPointerRelease);
  canvas.addEventListener('pointercancel', onPointerRelease);

  const shown = [];          // every face and object that has been on show, to tell one from another
  const numberOf = (thing) => {
    if (thing && !shown.includes(thing)) shown.push(thing);
    return shown.indexOf(thing);
  };
  steps.undoes({
    draw,
    scene: () => `${numberOf(face)} ${numberOf(object)} ${tapped ? tapped.name : ''}`,
    get: () => ({
      face: held(face), eyes: face && face.eyes, draggedEyes, pending: held(pendingPhoto), exampleCount,
      object: held(object), triedOwn, objectExample, cameraFor, statusKey, tapped: held(tapped),
      edits, touchedEdits, sawSuper,
    }),
    set(kept) {
      ({ draggedEyes, exampleCount, triedOwn, objectExample, touchedEdits, sawSuper } = kept);
      photoCount++;   // a photo still looking for its eyes is dropped
      pendingPhoto = null;
      face = heldIn(kept.face);
      you.face = face;
      eyesMoved = false;
      if (face && ['left', 'right'].some((eye) => face.eyes[eye].join() !== kept.eyes[eye].join())) {
        face.eyes = kept.eyes;
        cutOut();
      }
      object = heldIn(kept.object);
      tapped = heldIn(kept.tapped);
      setEdits(kept.edits);
      dragging = '';
      if (cameraFor !== kept.cameraFor) closeCamera();
      ({ statusKey } = kept);
      if (kept.cameraFor && !cameraFor) openCamera();   // back from its photo, the camera is on again
      if (kept.pending) useFacePhoto(heldIn(kept.pending));
    },
  });
  startLoading();
  steps.goTo(STEP_PHOTO);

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
      showCaption();
      showStatus();
    },
  };
}
