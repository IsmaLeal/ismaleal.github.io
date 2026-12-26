/* Stage 6 · the main directions of the faces are faces (eigenfaces), and moving along them is
   travelling through the space of faces. Told step by step.
   Step 0  the directions of the long sides of the cloud of faces, as pictures: the reader
           brings them out one at a time, each with a bar of how long that side is. They look
           like faces: in maths, eigenfaces
   Step 1  travel: the mean face, and a slider for each of the first 8 eigenfaces; a slider
           moves the face along its direction. The reader names what number 1 changes and
           learns that it is the light, not the person; then tries and names the others
   Step 2  sliders with names (smile, glasses, beard, open mouth: each the average of the photos
           with it minus that of the photos without it) move the mean face too; under them,
           the mix of eigenfaces that the last one moved is: a little of many
   Step 3  the identity line: a straight line from the mean face ("nobody") to a celebrity, on
           to their caricature ("super") and the other way to their opposite ("anti"); the
           real person who looks most like the opposite; a trick: stare at the opposite for
           8 s, then at the mean face
   Step 4  free play: a face at random, to reach with the 8 sliders; a needle says whether the
           reader is getting closer

   In every step the caption gives one instruction, and the control it names pulses: a button
   or a menu under the figure, or a knob on the figure.

   The figure: in step 0 the eigenfaces alone; then a large face beside or above tiles, each
   tile a picture of a direction, its name and a slider under it (s6-desk.js). Faces are drawn
   as ovals (s6-pictures.js). The faces come from ../faces.js; until they have loaded, the
   figure says so. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, fillRect, outlineRect, arrow, dot, label, labelWidth, pulseAt, isPhone,
} from '../draw.js';
import {
  byId, setVisible, setHighlighted, pointerPosition, showKeyIdea, createSteps, seeAndDo,
  onPointerMoves, held, heldIn, refill,
} from '../dom.js';
import { t } from '../i18n.js';
import { loadFaces } from '../faces.js';
import { createPainter } from './s6-pictures.js';
import {
  layoutDesk, tileAt, isOnTrack, positionAt, drawDesk, drawKnobHint,
} from './s6-desk.js';

const STEP_DIRECTIONS = 0;
const STEP_TRAVEL = 1;
const STEP_NAMED = 2;
const STEP_IDENTITY = 3;
const STEP_PLAY = 4;

const SLIDERS = 8;            // eigenfaces with a slider (and shown in step 0)
const RANGE = 3;              // a slider goes this many spreads to each side of the mean face
const SNAP = 0.15;            // a slider left this near the mean face goes to it (in spreads)
const TRIED_SLIDERS = 4;      // step 1 sends the reader on after this many sliders
/* Words the reader can give an eigenface: the key of each is 's6tag' + the word. They are what
   the first 8 eigenfaces of the data change (glasses and beard come later, in step 2). */
const TAG_WORDS = ['light', 'turn', 'nod', 'smile', 'mouth', 'wide', 'other'];

const NAMED_ORDER = ['smile', 'glasses', 'beard', 'mouthOpen'];   // as faces.directions names them
const MOST_NAMED = 2;         // a named slider goes from nothing to twice its average difference
const MIX_COUNT = 40;         // eigenfaces in the drawing of the mix of a named direction

/* The identity line: where a face is on it, from LINE_FROM (the opposite) to LINE_TO (the
   caricature); 0 is the mean face and 1 the person. The first LIGHT_COORDS coordinates are the
   light, not the person: along the line they never go beyond the person's own. */
const LINE_FROM = -1;
const LINE_TO = 2;
const LINE_SNAP = 0.1;        // a knob left this near a stop goes to it
const LIGHT_COORDS = 2;
const STARE_SECONDS = 8;      // the trick: how long the opposite is shown; then the mean face, until a touch
const FIRST_PERSON = 'Emma Watson';   // step 3 starts on her line; the menu, with her name
const PHOTO_RETRY_SECONDS = 6;   // a Wikipedia picture that did not come is asked for again

/* Free play: each slider of the face to find is at most TARGET_MOST spreads from the mean face,
   and the face to find at least SHORTEST_TARGET from it. */
const TARGET_MOST = 2.2;
const SHORTEST_TARGET = 2;
const REACHED = 0.6;          // this near the face to find, in spreads, it is found

const FOLLOW_PER_SECOND = 12; // how fast the drawing follows a slider
const FADE_PER_SECOND = 1.5;  // how fast the faces come in once loaded
const REVEAL_SECONDS = 0.6;   // step 0: how long an eigenface takes to come in

/* The figure. */
const SIDE_BY_SIDE = 1.15;    // a figure this much wider than tall puts its parts side by side
/* The part of the figure that the large face takes in each step, when the parts are side by
   side (across) and when they are one above the other (down). */
const FACE_SHARE = {
  [STEP_TRAVEL]: { across: 0.4, down: 0.4 },
  [STEP_NAMED]: { across: 0.4, down: 0.4 },
  [STEP_IDENTITY]: { across: 0.62, down: 0.62 },
  [STEP_PLAY]: { across: 0.5, down: 0.42 },
};
const GAP = 16;               // px between the parts of the figure
const NAME_ROOM = 24;         // px above a large face for its name
const MOST_FACE = 320;        // px, the tallest large face
const LEGEND_SIZE = 12;       // px, the type of the two lines that explain step 0
const LEGEND_LINE = 21;       // px from one line of them to the next
const LEGEND_INDENT = 38;     // px, where the second starts, after a sample of the bar
const LINE_ROOM = 66;         // px under the face of step 3 for the line
const NARROW_LINE_ROOM = 82;  // the same where its names take three rows, on a narrow figure
const NEEDLE_ROOM = 50;       // px under the faces of step 4 for the needle
const PHONE_MIX_SHARE = 0.3;   // the same on a phone, where the tiles need the room
const LOW = 340;               // px: in a figure lower than this (a small phone), step 2 gives its large face less, and the mix more
const LOW_FACE_SHARE = 0.32;
const MIX_SHARE = 0.42;       // step 2: the part under the sliders taken by the mix
const MOST_PHOTO = 170;       // px, the tallest picture of a person in step 3

/* A number from the bell curve: most within 1 of 0, few beyond 2. */
function randomNormal() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());
}

/* The name of a person as the stops of the line show it: the surname, with the word before it
   when the last word is a number or "Jr" ("Elizabeth II"). */
function shortName(name) {
  const words = name.split(' ');
  const last = words.length - 1;
  if (last > 0 && /^([IVX]+|Jr\.?)$/.test(words[last])) return `${words[last - 1]} ${words[last]}`;
  return words[last];
}

/* A region cut in two, with GAP between the parts: across (left and right) or down (top and
   bottom); the first part takes `share` of the room. */
function split(region, across, share) {
  const { x, y, width, height } = region;
  if (across) {
    const first = (width - GAP) * share;
    return [
      { x, y, width: first, height },
      { x: x + first + GAP, y, width: width - first - GAP, height },
    ];
  }
  const first = (height - GAP) * share;
  return [
    { x, y, width, height: first },
    { x, y: y + first + GAP, width, height: height - first - GAP },
  ];
}

export default function setup() {
  const view = openCanvas('c6');
  const { ctx, element: canvas } = view;

  const keyIdea = byId('s6key');
  const statusElement = byId('s6st');
  const moreButton = byId('s6more');
  const tagControl = byId('s6tagl');       // the menu of words, with the number it names
  const tagWho = byId('s6tagwho');
  const tagMenu = byId('s6tag');
  const personControl = byId('s6whol');    // the menu of people, with its name
  const personMenu = byId('s6who');
  const stareButton = byId('s6stare');
  const newTargetButton = byId('s6newtarget');
  const resetButton = byId('s6reset');

  /* the faces */
  let loadState = 'loading';   // 'loading', 'ready' or 'failed'
  let faces = null;            // see ../faces.js
  let painter = null;          // see s6-pictures.js
  let eigenPictures = [];      // the first SLIDERS eigenfaces, as pictures
  let namedNames = [];         // the named directions that the data has, in NAMED_ORDER
  let namedPictures = [];      // each as a picture
  let knownGroup = null;       // the two groups of the menu of people
  let everyoneGroup = null;
  let fade = 0;                // the faces come in from 0 to 1 once loaded
  let time = 0;                // seconds, the clock of the figure
  const pictures = new Map();  // large faces by name: { key, canvas }, made again on a new key
  const photos = new Map();    // Wikipedia pictures by person index: { image, retryAt }

  /* step 0 */
  let revealed = 1;            // eigenfaces brought out
  const revealedAt = [0];      // the time each was brought out

  /* steps 1 and 4: the eigenface sliders, in spreads */
  const travel = new Float32Array(SLIDERS);
  const drawnTravel = new Float32Array(SLIDERS);   // follows travel smoothly
  const tags = new Array(SLIDERS).fill('');        // the reader's word for each: a TAG_WORDS
  let selected = 0;            // the slider moved last: the one the menu of words names
  const moved = new Set();     // the sliders moved in this step
  let lightShown = false;      // step 1: the page has said what number 1 is

  /* step 2: the named sliders, from 0 to MOST_NAMED */
  let named = new Float32Array(0);
  let drawnNamed = new Float32Array(0);
  let chosenNamed = 0;         // the one moved last: its mix is drawn
  const namedMoved = new Set();

  /* step 3 */
  let person = null;           // the celebrity of the line (an entry of faces.people)
  let opposite = null;         // the real person most like their opposite
  let lineAt = 0;
  let drawnLineAt = 0;
  const visited = new Set();   // stops reached: 'person', 'super', 'anti'
  let told = '';               // the stop the caption is about: the last one reached for the first
                               // time, or where the knob was last let go; '' for the line itself
  let staring = null;          // while the trick runs: { seconds, returnTo }
  let stared = false;

  /* step 4 */
  const target = new Float32Array(SLIDERS);   // the face to find, in spreads
  let startDistance = 1;       // how far it was when it was chosen
  let reached = false;

  let dragging = null;         // what the pointer drags: { kind: 'tile', … } or { kind: 'line' }
  let lastLayout = null;       // where things went in the last frame, for the pointer

  /* ---------- the faces ---------- */

  /* The well-known people (FIRST_PERSON, then those of "guess who" and the real faces of the
     data) first in the menu, then everyone else with a Wikipedia page. */
  function knownPeople() {
    const entries = [faces.people.find(({ name }) => name === FIRST_PERSON),
      ...[...faces.mystery, ...faces.samples].map(({ person: entry }) => entry)];
    const known = [];
    for (const entry of entries) {
      if (entry && entry.usable && entry.wiki && !known.includes(entry)) known.push(entry);
    }
    return known;
  }

  function nameGroups() {
    if (!knownGroup) return;
    knownGroup.label = t('s6known');
    everyoneGroup.label = t('s6everyone');
  }

  function fillPersonMenu() {
    const known = knownPeople();
    const everyone = faces.people
      .filter((entry) => entry.usable && entry.wiki && !known.includes(entry))
      .sort((a, b) => a.name.localeCompare(b.name));
    const groupOf = (people) => {
      const group = document.createElement('optgroup');
      for (const entry of people) group.append(new Option(entry.name, entry.index));
      return group;
    };
    knownGroup = groupOf(known);
    everyoneGroup = groupOf(everyone);
    personMenu.replaceChildren(knownGroup, everyoneGroup);
    nameGroups();
  }

  function fillTagMenu() {
    const value = tagMenu.value;
    tagMenu.replaceChildren(new Option(t('s6tagpick'), ''),
      ...TAG_WORDS.map((word) => new Option(t('s6tag' + word), word)));
    tagMenu.value = value;
  }

  function prepare(loaded) {
    faces = loaded;
    painter = createPainter(faces);
    eigenPictures = [];
    for (let k = 0; k < SLIDERS; k++) eigenPictures.push(painter.direction(faces.eigenface(k)));
    namedNames = NAMED_ORDER.filter((name) => faces.directions[name]);
    namedPictures = namedNames.map((name) => painter.direction(
      painter.changeOf(faces.directions[name])));
    named = new Float32Array(namedNames.length);
    drawnNamed = new Float32Array(namedNames.length);
    fillPersonMenu();
    choosePerson(knownPeople()[0] || faces.people.find((entry) => entry.usable));
    newTarget();
    loadState = 'ready';
    steps.begins();
    showControls();
  }

  function load() {
    loadState = 'loading';
    loadFaces().then(prepare, () => {
      loadState = 'failed';
    });
  }

  /* A large face, made again only when its key changes. */
  function cachedPicture(name, key, makePixels) {
    let entry = pictures.get(name);
    if (!entry) {
      entry = { key: null, canvas: null };
      pictures.set(name, entry);
    }
    if (entry.key !== key) {
      entry.canvas = painter.picture(makePixels(), entry.canvas);
      entry.key = key;
    }
    return entry.canvas;
  }

  /* The Wikipedia picture of a person, or null until it has come. One that did not come (no
     network, too many requests at once) is asked for again PHOTO_RETRY_SECONDS later. */
  function photoOf(entry) {
    const photo = photos.get(entry.index);
    if (photo && (photo.image || time < photo.retryAt)) return photo.image;
    const asking = { image: null, retryAt: Infinity };
    photos.set(entry.index, asking);
    const failed = () => {
      asking.retryAt = time + PHOTO_RETRY_SECONDS;
    };
    faces.pictureUrl(entry).then((url) => {
      if (!url) {
        failed();
        return;
      }
      const image = new Image();
      image.addEventListener('load', () => {
        asking.image = image;
      });
      image.addEventListener('error', failed);
      image.src = url;
    });
    return null;
  }

  /* ---------- steps 1 and 4: the eigenface sliders ---------- */

  /* Coordinates with the sliders at these values (in spreads). */
  function travelCoords(values) {
    const coords = new Float32Array(faces.count);
    values.forEach((value, k) => {
      coords[k] = value * faces.spread[k];
    });
    return coords;
  }

  function travelPicture() {
    const key = Array.from(drawnTravel, (value) => value.toFixed(2)).join(' ');
    return cachedPicture('travel', key, () => faces.faceFrom(travelCoords(drawnTravel), SLIDERS));
  }

  /* A slider chosen after number 1: the page says what number 1 is, named or not. */
  function selectSlider(index) {
    selected = index;
    if (index !== 0 && moved.has(0)) lightShown = true;
    tagMenu.value = tags[index];
  }

  function setTravel(index, position) {
    let value = (2 * position - 1) * RANGE;
    if (Math.abs(value) < SNAP) value = 0;
    travel[index] = value;
    moved.add(index);
    if (index === 0 && tags[0]) lightShown = true;   // named already
    if (steps.step === STEP_PLAY) reached = distanceToTarget() < REACHED;
  }

  /* ---------- step 2: the named sliders ---------- */

  function namedPicture() {
    const key = Array.from(drawnNamed, (value) => value.toFixed(2)).join(' ');
    return cachedPicture('named', key, () => {
      const coords = new Float32Array(faces.count);
      namedNames.forEach((name, index) => {
        const direction = faces.directions[name];
        for (let k = 0; k < faces.count; k++) coords[k] += drawnNamed[index] * direction[k];
      });
      return faces.faceFrom(coords);
    });
  }

  function setNamed(index, position) {
    named[index] = position * MOST_NAMED < SNAP ? 0 : position * MOST_NAMED;
    chosenNamed = index;
    namedMoved.add(index);
  }

  /* ---------- step 3: the identity line ---------- */

  /* The coordinates of the face at `at` on the line of the person on show. */
  function lineCoords(at) {
    const own = person.coords;
    const coords = new Float32Array(faces.count);
    for (let k = 0; k < faces.count; k++) {
      coords[k] = own[k] * (k < LIGHT_COORDS ? Math.min(1, Math.abs(at)) : at);
    }
    return coords;
  }

  function choosePerson(entry) {
    person = entry;
    personMenu.value = String(entry.index);
    const [nearest] = faces.nearest(lineCoords(LINE_FROM), 1, { wikiOnly: true });
    opposite = nearest ? nearest.person : null;
  }

  /* The stops of the line: where each is, its name and its colour. */
  function lineStops() {
    const short = shortName(person.name);
    return [
      { at: LINE_FROM, place: 'anti', name: t('s6anti')(short), color: COLOR.a3 },
      { at: 0, place: 'nobody', name: t('s6nobody'), color: COLOR.ink },
      { at: 1, place: 'person', name: short, color: COLOR.curve },
      { at: LINE_TO, place: 'super', name: t('s6super')(short), color: COLOR.a1 },
    ];
  }

  function setLineAt(at) {
    lineAt = clamp(at, LINE_FROM, LINE_TO);
    for (const stop of lineStops()) {
      if (Math.abs(lineAt - stop.at) < LINE_SNAP) {
        lineAt = stop.at;
        if (!visited.has(stop.place) && stop.place !== 'nobody') told = stop.place;
        visited.add(stop.place);
      }
    }
  }

  /* Where the face on show is on the line: while the trick runs, the opposite, then the mean
     face, with no easing between the two. */
  function shownLineAt() {
    if (!staring) return drawnLineAt;
    return staring.seconds < STARE_SECONDS ? LINE_FROM : 0;
  }

  function startStaring() {
    staring = { seconds: 0, returnTo: lineAt };
  }

  function stopStaring() {
    if (!staring) return;
    lineAt = staring.returnTo;
    drawnLineAt = lineAt;
    staring = null;
    if (stared && nextStop() === null) told = '';
  }

  function updateStaring(dt) {
    if (!staring) return;
    staring.seconds += dt;
    if (staring.seconds >= STARE_SECONDS) stared = true;
  }

  /* ---------- step 4: the face to find ---------- */

  function distanceToTarget() {
    let squares = 0;
    for (let k = 0; k < SLIDERS; k++) squares += (travel[k] - target[k]) ** 2;
    return Math.sqrt(squares);
  }

  function newTarget() {
    do {
      for (let k = 0; k < SLIDERS; k++) {
        target[k] = clamp(randomNormal(), -TARGET_MOST, TARGET_MOST);
      }
    } while (Math.hypot(...target) < SHORTEST_TARGET);
    startDistance = distanceToTarget();
    reached = false;
  }

  /* ---------- steps ---------- */

  /* The first slider not moved yet in this step; the last one if all have been. */
  function firstUnmoved(movedSet, count) {
    for (let index = 0; index < count; index++) {
      if (!movedSet.has(index)) return index;
    }
    return count - 1;
  }

  /* The slider farthest from the face to find. */
  function farthestFromTarget() {
    const gap = (k) => Math.abs(travel[k] - target[k]);
    let farthest = 0;
    for (let k = 1; k < SLIDERS; k++) {
      if (gap(k) > gap(farthest)) farthest = k;
    }
    return farthest;
  }

  /* The stop the reader should drag the knob of the line to next, or null. */
  function nextStop() {
    if (!visited.has('person')) return 1;
    if (!visited.has('super')) return LINE_TO;
    if (!visited.has('anti')) return LINE_FROM;
    return null;
  }

  /* What the reader should do next: 'more', 'slider' (a knob of a tile: see hintedTile), 'tag',
     'line', 'stare', 'newtarget', 'next', or '' for nothing in particular. */
  function nextAction(step) {
    if (loadState !== 'ready') return '';
    if (step === STEP_DIRECTIONS) return revealed < SLIDERS ? 'more' : 'next';
    if (step === STEP_TRAVEL) {
      if (!moved.has(0)) return 'slider';
      if (!lightShown) return 'tag';
      if (moved.size < TRIED_SLIDERS) return 'slider';
      return 'next';
    }
    if (step === STEP_NAMED) return namedMoved.size < 2 ? 'slider' : 'next';
    if (step === STEP_IDENTITY) {
      if (staring && staring.seconds < STARE_SECONDS) return '';
      if (nextStop() !== null) return 'line';
      return stared ? 'next' : 'stare';
    }
    if (reached) return 'newtarget';
    return moved.size === 0 ? 'slider' : '';
  }

  /* The tile whose knob pulses when the next thing to do is 'slider'. */
  function hintedTile(step) {
    if (step === STEP_TRAVEL) return moved.has(0) ? firstUnmoved(moved, SLIDERS) : 0;
    if (step === STEP_NAMED) return firstUnmoved(namedMoved, namedNames.length);
    return farthestFromTarget();
  }

  function keyIdeaFor(step, action) {
    if (step === STEP_DIRECTIONS && action === 'next') return 's6k0';
    if (step === STEP_TRAVEL && lightShown) return action === 'next' ? 's6k1' : 's6k1light';
    if (step === STEP_NAMED && namedMoved.size > 0) return 's6k2';
    if (step === STEP_IDENTITY && visited.has('super')) return 's6k3';
    if (step === STEP_PLAY) return 's6k4';
    return '';
  }

  /* Makes pulse the one control to touch next, and shows the key idea. Called every frame. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction(step);
    setHighlighted(moreButton, action === 'more');
    setHighlighted(tagMenu, action === 'tag');
    setHighlighted(stareButton, action === 'stare');
    setHighlighted(newTargetButton, action === 'newtarget');
    steps.lead(action === 'next' || (action === '' && steps.isLast()));
    showKeyIdea(keyIdea, keyIdeaFor(step, action));
  }

  function directionsCaption() {
    if (revealed === 1) return t('s6c0');
    if (revealed === 2) return t('s6c0two');
    if (revealed < SLIDERS) return t('s6c0more')(revealed);
    return t('s6c0done');
  }

  function travelCaption(action) {
    if (!moved.has(0)) return t('s6c1');
    if (action === 'tag') return t('s6c1tag');
    if (!moved.has(1)) {
      return action === 'next' ? seeAndDo(t('s6c1light'), t('s6c1done')) : t('s6c1light');
    }
    return t(action === 'next' ? 's6c1done' : 's6c1more');
  }

  function identityCaption() {
    const { name } = person;
    const short = shortName(name);
    if (staring && staring.seconds < STARE_SECONDS) {
      return t('s6c3stare')(Math.ceil(STARE_SECONDS - staring.seconds));
    }
    if (staring) return t('s6c3after')(name);
    // what to do: the stop still to reach, the trick, or the way on
    const texts = {
      line: t('s6c3')(name),
      person: t('s6c3person')(name, short),
      super: t('s6c3super')(name, short),
      anti: t('s6c3anti')(short, opposite ? opposite.name : ''),
      done: t('s6c3done'),
    };
    const stop = nextStop();
    let todo = stared ? 'done' : 'anti';
    if (stop === 1) todo = 'line';
    if (stop === LINE_TO) todo = 'person';
    if (stop === LINE_FROM) todo = 'super';
    // what is on show: the stop the reader has been to last, in whatever order
    if (told === 'person' && todo !== 'person') return seeAndDo(t('s6c3here')(name), texts[todo]);
    return seeAndDo(texts[told || (todo === 'done' ? 'done' : 'line')], texts[todo]);
  }

  function captionFor(step) {
    const action = nextAction(step);
    if (loadState !== 'ready') return '';
    if (step === STEP_DIRECTIONS) return directionsCaption();
    if (step === STEP_TRAVEL) return travelCaption(action);
    if (step === STEP_NAMED) {
      if (namedMoved.size === 0) return t('s6c2');
      return t(action === 'next' ? 's6c2done' : 's6c2mix');
    }
    if (step === STEP_IDENTITY) return identityCaption();
    return t(reached ? 's6c4found' : 's6c4');
  }

  function showCaption() {
    steps.say(captionFor(steps.step));
  }

  /* Under the figure: whether the faces are loading or failed; in step 3, where the photos come
     from. */
  function showStatus() {
    let text = '';
    if (loadState === 'loading') text = t('loading');
    else if (loadState === 'failed') text = t('s6loadfail');
    else if (steps.step === STEP_IDENTITY) text = t('s6wikipedia');
    if (statusElement.textContent !== text) statusElement.textContent = text;
    const who = t('s6tagwho')(selected + 1);
    if (tagWho.textContent !== who) tagWho.textContent = who;
  }

  function showControls() {
    const step = steps.step;
    const ready = loadState === 'ready';
    setVisible(moreButton, step === STEP_DIRECTIONS);
    setVisible(tagControl, step === STEP_TRAVEL || step === STEP_PLAY);
    setVisible(personControl, step === STEP_IDENTITY);
    setVisible(stareButton, step === STEP_IDENTITY);
    setVisible(newTargetButton, step === STEP_PLAY);
    setVisible(resetButton, step === STEP_TRAVEL || step === STEP_NAMED || step === STEP_PLAY);
    moreButton.disabled = !ready || revealed >= SLIDERS;
    for (const control of [tagMenu, personMenu, stareButton, newTargetButton, resetButton]) {
      control.disabled = !ready;
    }
  }

  const steps = createSteps('s6', STEP_PLAY, (step) => {
    travel.fill(0);
    named.fill(0);
    moved.clear();
    namedMoved.clear();
    chosenNamed = 0;
    lightShown = false;
    selectSlider(0);
    stopStaring();
    lineAt = 0;
    visited.clear();
    told = '';
    stared = false;
    if (loadState === 'ready' && step === STEP_PLAY) newTarget();
    showControls();
  });

  /* ---------- pointer: the knobs of the tiles, the knob of the line ---------- */

  const hasTiles = (step) => step === STEP_TRAVEL || step === STEP_NAMED || step === STEP_PLAY;

  function knobPosition(index) {
    if (steps.step === STEP_NAMED) return named[index] / MOST_NAMED;
    return 0.5 + travel[index] / (2 * RANGE);
  }

  function setKnob(index, position) {
    if (steps.step === STEP_NAMED) setNamed(index, position);
    else setTravel(index, position);
  }

  function isOverLine(x, y) {
    const line = lastLayout && lastLayout.line;
    return Boolean(line) && Math.abs(y - line.y) <= 22 && x >= line.left - 14
      && x <= line.right + 14;
  }

  function lineAtX(x) {
    const { left, right } = lastLayout.line;
    return LINE_FROM + (LINE_TO - LINE_FROM) * (x - left) / (right - left);
  }

  /* What a press at (x, y) would grab: { kind: 'tile', index } or { kind: 'line' }, or null. */
  function grabAt(x, y) {
    if (loadState !== 'ready' || !lastLayout || staring) return null;
    if (hasTiles(steps.step) && lastLayout.desk) {
      const index = tileAt(lastLayout.desk, x, y);
      if (index >= 0) return { kind: 'tile', index };
    }
    if (steps.step === STEP_IDENTITY && isOverLine(x, y)) return { kind: 'line' };
    return null;
  }

  /* A press on a track puts the knob under the pointer; a press elsewhere on a tile chooses
     it, and a drag sideways then moves its knob by as much as the pointer moves. */
  function onPointerDown(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (staring && staring.seconds >= STARE_SECONDS) stopStaring();   // the reader has seen the mean face
    const grabbed = grabAt(x, y);
    if (!grabbed) return;
    if (grabbed.kind === 'tile') {
      const tile = lastLayout.desk[grabbed.index];
      if (steps.step !== STEP_NAMED) selectSlider(grabbed.index);
      dragging = {
        ...grabbed,
        startX: x,
        startPosition: knobPosition(grabbed.index),
        onTrack: isOnTrack(tile, y),
      };
      if (dragging.onTrack) setKnob(grabbed.index, positionAt(tile, x));
    } else {
      dragging = grabbed;
      setLineAt(lineAtX(x));
    }
    canvas.setPointerCapture(event.pointerId);   // the drag goes on outside the canvas
    canvas.style.cursor = 'grabbing';
    event.preventDefault();
  }

  function onPointerMove(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (!dragging) {
      canvas.style.cursor = grabAt(x, y) ? 'grab' : '';
      return;
    }
    if (dragging.kind === 'line') {
      setLineAt(lineAtX(x));
      return;
    }
    const tile = lastLayout.desk[dragging.index];
    const position = dragging.onTrack ? positionAt(tile, x)
      : dragging.startPosition + (x - dragging.startX) / (tile.trackRight - tile.trackLeft);
    if (dragging.onTrack || Math.abs(x - dragging.startX) > 3) {
      setKnob(dragging.index, clamp(position, 0, 1));
    }
  }

  function onPointerUp() {
    if (dragging && dragging.kind === 'line') {
      const stop = lineStops().find(({ at }) => at === lineAt);
      if (stop) told = stop.place === 'nobody' ? '' : stop.place;
    }
    dragging = null;
    canvas.style.cursor = '';
  }

  /* ---------- drawing: where things go ---------- */

  function computeLayout() {
    const { width, height } = view;
    const step = steps.step;
    const whole = { x: 0, y: 0, width, height };
    if (step === STEP_DIRECTIONS) {
      const legend = {
        grey: wrapped(t('s6legendgrey'), LEGEND_SIZE, width - 8),
        length: wrapped(t('s6legendlength'), LEGEND_SIZE, width - LEGEND_INDENT - 4),
      };
      const top = (legend.grey.length + legend.length.length) * LEGEND_LINE + 16;
      const region = { x: 0, y: top, width, height: height - top };
      return { legend, desk: layoutDesk(region, SLIDERS, painter.aspect) };
    }
    const sideBySide = width >= height * SIDE_BY_SIDE;
    const low = step === STEP_NAMED && !sideBySide && height < LOW;
    const share = low ? LOW_FACE_SHARE : FACE_SHARE[step][sideBySide ? 'across' : 'down'];
    const [facePanel, rest] = split(whole, sideBySide, share);
    const layout = { facePanel, sideBySide };
    if (step === STEP_TRAVEL || step === STEP_PLAY) {
      layout.desk = layoutDesk(rest, SLIDERS, painter.aspect);
    }
    if (step === STEP_NAMED) {
      const [tiles, mix] = split(rest, false, 1 - (isPhone() && !low ? PHONE_MIX_SHARE : MIX_SHARE));
      layout.desk = layoutDesk(tiles, namedNames.length, painter.aspect, true);
      layout.mix = mix;
    }
    if (step === STEP_IDENTITY) layout.photos = rest;
    return layout;
  }

  /* A text cut into lines, at spaces, each at most `room` px across in a type of `size` px. */
  function wrapped(text, size, room) {
    const lines = [];
    for (const word of text.split(' ')) {
      const last = lines.length - 1;
      if (last >= 0 && labelWidth(ctx, `${lines[last]} ${word}`, size) <= room) {
        lines[last] += ` ${word}`;
      } else {
        lines.push(word);
      }
    }
    return lines;
  }

  /* The largest face that fits in a panel with its name above it and `below` px under it:
     { x, y, height } (the middle of the oval, and its height). */
  function fitFace(panel, below) {
    const height = Math.max(20, Math.min(MOST_FACE, panel.height - NAME_ROOM - below,
      (panel.width - 12) / painter.aspect));
    const top = panel.y + (panel.height - NAME_ROOM - height - below) / 2 + NAME_ROOM;
    return { x: panel.x + panel.width / 2, y: top + height / 2, height };
  }

  /* A face with its name above it; a name wider than `room` px goes in several lines. */
  function drawFace(spot, picture, name, color = COLOR.ink, room = Infinity) {
    const lines = wrapped(name, 14, room);
    lines.forEach((line, index) => {
      label(ctx, line, spot.x, spot.y - spot.height / 2 - 9 - 16 * (lines.length - 1 - index), {
        size: 14, color, align: 'center', alpha: 0.95,
      });
    });
    painter.draw(ctx, picture, spot.x, spot.y, spot.height, { alpha: fade });
  }

  /* ---------- drawing: the steps ---------- */

  /* Step 0: the eigenfaces brought out so far, each with a bar of how long its side of the
     cloud of faces is (the spread of its coordinate), and above them two lines that say how
     to read them. */
  function drawDirections({ legend, desk }) {
    const style = { size: LEGEND_SIZE, alpha: 0.8 };
    let y = 15;
    for (const line of legend.grey) {
      label(ctx, line, 4, y, style);
      y += LEGEND_LINE;
    }
    fillRect(ctx, 4, y - 7, LEGEND_INDENT - 12, 6, COLOR.curve, 0.9);
    for (const line of legend.length) {
      label(ctx, line, LEGEND_INDENT, y, style);
      y += LEGEND_LINE;
    }
    const items = [];
    for (let k = 0; k < SLIDERS; k++) {
      const shown = k < revealed;
      items.push({
        picture: shown ? eigenPictures[k] : null,
        number: k + 1,
        bar: shown ? faces.spread[k] / faces.spread[0] : 0,
        alpha: shown ? fade * clamp((time - revealedAt[k]) / REVEAL_SECONDS, 0, 1) : 0,
      });
    }
    drawDesk(ctx, painter, desk, items);
  }

  function travelItems() {
    return eigenPictures.map((picture, k) => ({
      picture,
      number: k + 1,
      name: tags[k] ? t('s6tag' + tags[k]) : '',
      position: 0.5 + drawnTravel[k] / (2 * RANGE),
      zeroAt: 0.5,
      alpha: fade,
    }));
  }

  function hintOf(step) {
    return nextAction(step) === 'slider' ? hintedTile(step) : -1;
  }

  /* Step 1: the mean face as the sliders move it, and the sliders. */
  function drawTravel({ facePanel, desk }) {
    const isMean = drawnTravel.every((value) => Math.abs(value) < 0.01);
    drawFace(fitFace(facePanel, 0), travelPicture(), t(isMean ? 's6mean' : 's6moved'));
    drawDesk(ctx, painter, desk, travelItems(), {
      selected: moved.size > 0 ? selected : -1, hinted: hintOf(STEP_TRAVEL), seconds: steps.seconds,
    });
  }

  /* Step 2, under the named sliders: how much of each of the first MIX_COUNT eigenfaces the
     direction moved last has, a bar for each, up for more and down for less. */
  function drawMix(region) {
    const name = namedNames[chosenNamed];
    const amounts = faces.directions[name].subarray(0, MIX_COUNT);
    let largest = 1e-9;
    for (const amount of amounts) largest = Math.max(largest, Math.abs(amount));
    const left = region.x + 8;
    const right = region.x + region.width - 8;
    const top = region.y + 26;
    const bottom = region.y + region.height - 20;
    const middle = (top + bottom) / 2;
    const barWidth = (right - left) / MIX_COUNT;
    label(ctx, t('s6mixof')(t('s6' + name)), left, region.y + 13, { size: 13, color: COLOR.a2 });
    stroke(ctx, { color: COLOR.ink, alpha: 0.5, width: 1 }, () => {
      ctx.moveTo(left, middle);
      ctx.lineTo(right, middle);
    });
    amounts.forEach((amount, k) => {
      const barHeight = (bottom - middle) * amount / largest;
      fillRect(ctx, left + barWidth * k + 1, Math.min(middle, middle - barHeight),
        Math.max(1, barWidth - 2), Math.abs(barHeight), COLOR.a2, 0.9 * fade);
    });
    const scale = { size: 12, alpha: 0.75 };
    label(ctx, '1', left + barWidth / 2, bottom + 15, { ...scale, align: 'center' });
    label(ctx, t('s6eigenfaces'), (left + right) / 2, bottom + 15, { ...scale, align: 'center' });
    label(ctx, `${MIX_COUNT}`, right - barWidth / 2, bottom + 15, { ...scale, align: 'center' });
  }

  /* Step 2: the mean face as the named sliders move it, the sliders, and the mix. */
  function drawNamed({ facePanel, desk, mix }) {
    const isMean = drawnNamed.every((value) => Math.abs(value) < 0.01);
    drawFace(fitFace(facePanel, 0), namedPicture(), t(isMean ? 's6mean' : 's6moved'));
    const items = namedNames.map((name, index) => ({
      picture: namedPictures[index],
      number: '',
      name: t('s6' + name),
      position: drawnNamed[index] / MOST_NAMED,
      zeroAt: 0,
      alpha: fade,
    }));
    drawDesk(ctx, painter, desk, items, {
      selected: namedMoved.size > 0 ? chosenNamed : -1,
      hinted: hintOf(STEP_NAMED),
      seconds: steps.seconds,
    });
    if (namedMoved.size > 0) drawMix(mix);
  }

  /* Step 3, under the face: the line, its four stops with their names, and its knob. A name
     stays inside the panel; one that would touch a name before it goes a row lower. */
  function drawLine(line, at, panel) {
    const { left, right, y } = line;
    const xOf = (value) => left + (right - left) * (value - LINE_FROM) / (LINE_TO - LINE_FROM);
    stroke(ctx, { color: COLOR.ink, alpha: 0.7, width: 1.6 }, () => {
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
    });
    const rowEnds = [-Infinity, -Infinity, -Infinity];   // where the last name of each row ends
    for (const stop of lineStops()) {
      const x = xOf(stop.at);
      stroke(ctx, { color: stop.color, alpha: 0.9, width: 1.6 }, () => {
        ctx.moveTo(x, y - 7);
        ctx.lineTo(x, y + 7);
      });
      const halfWidth = labelWidth(ctx, stop.name, 13) / 2;
      const nameX = clamp(x, panel.x + halfWidth, panel.x + panel.width - halfWidth);
      const free = rowEnds.findIndex((end) => nameX - halfWidth >= end + 6);
      const row = free < 0 ? rowEnds.length - 1 : free;
      label(ctx, stop.name, nameX, y + 24 + 16 * row, {
        size: 13, color: stop.color, align: 'center', alpha: 0.95,
      });
      rowEnds[row] = nameX + halfWidth;
    }
    const knobX = xOf(at);
    dot(ctx, knobX, y, 8, COLOR.curve);
    if (nextAction(STEP_IDENTITY) === 'line') {
      drawKnobHint(ctx, knobX, y, steps.seconds);
      const goal = xOf(nextStop());
      arrow(ctx, knobX + Math.sign(goal - knobX) * 16, y - 16, goal, y - 16, COLOR.a1, 1.4);
    }
  }

  /* The Wikipedia picture of a person, as large as fits in a room but at most `most` px tall,
     centred in it; a dashed frame until it has come. Returns where it went: { x, y, width,
     height }. */
  function drawPhoto(entry, room, most) {
    const image = photoOf(entry);
    const aspect = image ? image.naturalWidth / image.naturalHeight : 0.75;
    const height = Math.min(room.height, room.width / aspect, most);
    const width = height * aspect;
    const x = room.x + (room.width - width) / 2;
    const y = room.y + (room.height - height) / 2;
    if (image) {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.drawImage(image, x, y, width, height);
      ctx.restore();
      outlineRect(ctx, x, y, width, height, { color: COLOR.ink, alpha: 0.7, width: 1 });
    } else {
      outlineRect(ctx, x, y, width, height, {
        color: COLOR.ink, alpha: 0.35, width: 1, dash: [5, 5],
      });
    }
    return { x, y, width, height };
  }

  /* Step 3: the person of the line, as Wikipedia shows them, with their name. */
  function drawPerson(box) {
    const drawn = drawPhoto(person, { ...box, height: box.height - 22 }, MOST_PHOTO);
    label(ctx, person.name, box.x + box.width / 2, drawn.y + drawn.height + 17, {
      size: 13, color: COLOR.curve, align: 'center', alpha: 0.95,
    });
  }

  /* Step 3: the real person who looks most like the opposite: their face as the data has it,
     in the same oval as the face on the line, and beside it their Wikipedia picture, small. */
  function drawOpposite(box) {
    const middleX = box.x + box.width / 2;
    const heading = wrapped(t('s6opposite')(shortName(person.name)), 13, box.width);
    heading.forEach((line, index) => {
      label(ctx, line, middleX, box.y + 14 + 16 * index, {
        size: 13, color: COLOR.a3, align: 'center',
      });
    });
    const headingRoom = 8 + 16 * heading.length;
    const room = {
      x: box.x, y: box.y + headingRoom, width: box.width, height: box.height - headingRoom - 24,
    };
    const [faceRoom, photoRoom] = split(room, true, 0.55);
    const height = Math.min(faceRoom.height, (faceRoom.width - 8) / painter.aspect, MOST_PHOTO);
    const picture = cachedPicture('opposite', String(opposite.index),
      () => faces.faceFrom(opposite.coords));
    painter.draw(ctx, picture, faceRoom.x + faceRoom.width / 2, room.y + room.height / 2, height, {
      alpha: fade,
    });
    drawPhoto(opposite, photoRoom, height * 0.8);
    label(ctx, opposite.name, middleX, room.y + (room.height + height) / 2 + 18, {
      size: 13, color: COLOR.curve, align: 'center', alpha: 0.95,
    });
  }

  /* Step 3: the face on the line, the line, the person, and once the reader has been to the
     opposite, the real person who looks most like it. */
  function drawIdentity({ facePanel, photos: photoPanel, sideBySide }) {
    const at = shownLineAt();
    const spot = fitFace(facePanel, view.width < 420 ? NARROW_LINE_ROOM : LINE_ROOM);
    const picture = cachedPicture('line', `${person.index} ${at.toFixed(3)}`,
      () => faces.faceFrom(lineCoords(at)));
    const stops = lineStops();
    const away = (stop) => Math.abs(stop.at - at);
    const nearestStop = stops.reduce((best, stop) => (away(stop) < away(best) ? stop : best));
    const name = nearestStop.place === 'nobody' ? t('s6mean') : nearestStop.name;
    drawFace(spot, picture, name, nearestStop.color);

    const lineHalf = Math.min(facePanel.width / 2 - 34, Math.max(spot.height * 0.9, 130));
    const line = {
      left: spot.x - lineHalf, right: spot.x + lineHalf, y: spot.y + spot.height / 2 + 22,
    };
    lastLayout.line = line;
    drawLine(line, at, facePanel);

    if (staring) {
      // the spot to stare at, between the eyes (the caption counts the seconds)
      const { left, right } = faces.template;
      const between = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2];
      const [dotX, dotY] = painter.pointAt(spot.x, spot.y, spot.height, between);
      dot(ctx, dotX, dotY, 4, COLOR.a1);
    }

    const [first, second] = split(photoPanel, !sideBySide, 0.5);
    drawPerson(first);
    if (visited.has('anti') && opposite) drawOpposite(second);
  }

  /* Step 4, under the two faces: from cold to hot, how near the reader's face is to the face
     to find, and a needle on it. */
  function drawNeedle(left, right, y) {
    const coldest = Math.max(startDistance, SHORTEST_TARGET) * 1.25;
    const closeness = reached ? 1 : 1 - clamp(distanceToTarget() / coldest, 0, 1);
    const length = right - left;
    fillRect(ctx, left, y - 3, length, 6, COLOR.ink, 0.15);
    fillRect(ctx, left, y - 3, length * closeness, 6, COLOR.a1, 0.35 + 0.65 * closeness);
    const needleX = left + length * closeness;
    arrow(ctx, needleX, y - 20, needleX, y - 4, COLOR.ink, 1.8);
    const scale = { size: 12, alpha: 0.85 };
    label(ctx, t('s6cold'), left, y + 18, { ...scale, color: COLOR.a3 });
    label(ctx, t('s6hot'), right, y + 18, { ...scale, color: COLOR.a1, align: 'right' });
  }

  /* Step 4: the reader's face and the face to find side by side, the needle under them, and
     the sliders. */
  function drawPlay({ facePanel, desk }) {
    const [mine, wanted] = split(facePanel, true, 0.5);
    const names = [t('s6yours'), t(reached ? 's6foundmark' : 's6target')];
    // a name in several lines (a narrow figure) takes that much from the top of both faces
    const nameRows = Math.max(...names.map((name) => wrapped(name, 14, mine.width).length));
    const under = (panel) => {
      const top = 16 * (nameRows - 1);
      return { ...panel, y: panel.y + top, height: panel.height - top };
    };
    const mineSpot = fitFace(under(mine), NEEDLE_ROOM);
    const wantedSpot = fitFace(under(wanted), NEEDLE_ROOM);
    drawFace(mineSpot, travelPicture(), names[0], COLOR.ink, mine.width);
    const targetPicture = cachedPicture('target', Array.from(target).join(' '),
      () => faces.faceFrom(travelCoords(target), SLIDERS));
    drawFace(wantedSpot, targetPicture, names[1], COLOR.a1, wanted.width);
    const halfWidth = mineSpot.height * painter.aspect / 2;
    const needleY = mineSpot.y + mineSpot.height / 2 + 32;
    drawNeedle(mineSpot.x - halfWidth, wantedSpot.x + halfWidth, needleY);
    drawDesk(ctx, painter, desk, travelItems(), {
      selected: moved.size > 0 ? selected : -1, hinted: hintOf(STEP_PLAY), seconds: steps.seconds,
    });
  }

  function drawLoading() {
    const message = loadState === 'failed' ? t('s6loadfail') : t('loading');
    label(ctx, message, view.width / 2, view.height / 2, {
      size: 16, align: 'center', alpha: 0.5 + 0.4 * pulseAt(time),
    });
  }

  function draw(dt) {
    time += dt;
    steps.seconds += dt;
    showCaption();
    showGuidance();
    showStatus();
    clear(view);
    if (loadState !== 'ready') {
      drawLoading();
      return;
    }
    const follow = Math.min(1, FOLLOW_PER_SECOND * dt);
    for (let k = 0; k < SLIDERS; k++) drawnTravel[k] += (travel[k] - drawnTravel[k]) * follow;
    for (let i = 0; i < named.length; i++) drawnNamed[i] += (named[i] - drawnNamed[i]) * follow;
    drawnLineAt += (lineAt - drawnLineAt) * follow;
    fade = Math.min(1, fade + FADE_PER_SECOND * dt);
    updateStaring(dt);

    const layout = computeLayout();
    lastLayout = layout;
    const step = steps.step;
    if (step === STEP_DIRECTIONS) drawDirections(layout);
    else if (step === STEP_TRAVEL) drawTravel(layout);
    else if (step === STEP_NAMED) drawNamed(layout);
    else if (step === STEP_IDENTITY) drawIdentity(layout);
    else drawPlay(layout);
  }

  /* ---------- start ---------- */

  moreButton.addEventListener('click', () => {
    if (revealed >= SLIDERS) return;
    revealedAt[revealed] = time;
    revealed += 1;
    showControls();
  });
  tagMenu.addEventListener('change', () => {
    tags[selected] = tagMenu.value;
    if (selected === 0 && moved.has(0)) lightShown = true;
  });
  personMenu.addEventListener('change', () => {
    stopStaring();
    choosePerson(faces.people[Number(personMenu.value)]);
  });
  stareButton.addEventListener('click', startStaring);
  newTargetButton.addEventListener('click', () => {
    travel.fill(0);
    moved.clear();
    newTarget();
  });
  resetButton.addEventListener('click', () => {
    travel.fill(0);
    named.fill(0);
    if (steps.step === STEP_PLAY) reached = distanceToTarget() < REACHED;
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  onPointerMoves(canvas, onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  steps.undoes({
    draw,
    scene: () => `${person ? person.index : ''} ${target.join()}`,
    get: () => ({
      revealed, travel, tags, selected, moved, lightShown, named, chosenNamed, namedMoved,
      person: held(person), lineAt, visited, told, staring, stared, target, startDistance, reached,
    }),
    set(kept) {
      ({ revealed, lightShown, chosenNamed, told, stared, startDistance, reached } = kept);
      travel.set(kept.travel);
      target.set(kept.target);
      named.set(kept.named);
      kept.tags.forEach((word, index) => { tags[index] = word; });
      refill(moved, kept.moved);
      refill(namedMoved, kept.namedMoved);
      refill(visited, kept.visited);
      ({ selected } = kept);
      tagMenu.value = tags[selected];
      if (person !== heldIn(kept.person)) choosePerson(heldIn(kept.person));
      ({ lineAt } = kept);
      if (staring) drawnLineAt = lineAt;   // from the trick, with no easing
      ({ staring } = kept);
      dragging = null;
      canvas.style.cursor = '';
      showControls();
    },
  });
  fillTagMenu();
  steps.goTo(STEP_DIRECTIONS);
  load();

  return {
    view,
    draw,
    enter() {   // a load that failed is tried again
      if (loadState === 'failed') load();
    },
    leave() {
      stopStaring();
    },
    translate() {
      fillTagMenu();
      nameGroups();
      showCaption();
    },
  };
}
