/* Stage 7 · a face in a hundred numbers; guess who. Told step by step.
   Step 0  the photo of a well-known person whom no earlier stage shows is rebuilt: the sum
           written out with pictures, the mean face + (how much) × eigenface 1 + … = the sum,
           and next to the sum the original. A slider adds eigenfaces, as in stage 6 of the
           sound page, and the caption says how alike the sum and the original are; once they
           look alike, the key idea: those few numbers are the face's ID card
   Step 1  guess who: a mystery face, a photo the eigenfaces never saw, starts as the mean face;
           each tap adds its next number; the reader presses "I know!" on recognising it, and
           the answer comes with the person's Wikipedia photo and how many numbers the computer
           needed (the count from which nearest in ../faces.js finds the right person with
           every count up to all the numbers). Only the mysteries that the computer finds with
           all the numbers are played
   Step 2  free play: it goes on from the game of step 1, its mystery as the reader left it; drag
           over the ID card to change its numbers; another mystery, or another face (never the
           face of step 0 nor one that an earlier stage shows)

   In every step the caption gives one instruction, and the control it names pulses.

   The faces are those of ../faces.js. A photo is shown as the computer compares it: brightness
   and contrast evened out, the face ellipse only; so the original and the sum are drawn alike,
   grey ovals (./s7-pictures.js makes the pictures). In step 0 a face's numbers are the small
   sliders of the sum written out; in steps 1 and 2 they are its ID card, a frame at the bottom
   of the figure with one upright slider per number. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, fillRect, pencilLine, dot, label, labelWidth, pulseAt,
  textSize,
} from '../draw.js';
import {
  byId, setVisible, setHighlighted, pointerPosition, showKeyIdea, createSteps, seeAndDo,
  onPointerMoves, held, heldIn,
} from '../dom.js';
import { t } from '../i18n.js';
import { loadFaces } from '../faces.js';
import {
  facePicture, eigenfacePicture, ellipseOf, drawPicture, drawPhoto,
} from './s7-pictures.js';

const STEP_BUILD = 0;
const STEP_GUESS = 1;
const STEP_PLAY = 2;

/* The faces of faces.samples that earlier stages show (stage 2 zooms into the first, stage 3
   blends the two, stage 4 flips the first first): this stage shows the others. */
const SEEN_EARLIER = ['Jennifer Aniston', 'Tiger Woods'];

/* The slider has one stop per entry: how many eigenfaces the sum adds to the mean face. One
   more stop, all the eigenfaces there are, is added when the faces have loaded. */
const FEWER_COUNTS = [1, 2, 5, 10, 20, 50, 100];

/* How alike the sum and the original are, from 0 to 1 (see likenessOf), in the words of the
   caption: the caption uses the first of these that the likeness does not reach. Measured on
   the sample faces: with 20 eigenfaces most reach 0.3, and look a little like the person;
   with 100 most reach 0.6, and look almost the same; with all 200, from 0.67 to 0.91. */
const LIKENESS_LEVELS = [0.3, 0.6, 0.9];
const ALIKE_LEVEL = 2;          // from this level on, the caption sends the reader on

const SEARCH_PER_FRAME = 2;     // counts of numbers the computer tries per frame (searchFurther)

/* The ID card */
const SMALLEST_TITLE = 12;    // px: the title of the ID card shrinks no further
const SLIDER_REACH = 3;         // a slider goes from -3 to 3 times the spread of its number
const CARD_SHARE = 0.3;         // of the figure's height, at the bottom
const CARD_HEIGHTS = [72, 170]; // px, the least and the most
const WIDEST_SLOT = 28;         // px across for one number, at most
const TRACK_FROM = 6;           // px: a slot this wide or wider shows its slider's track
const KNOB_FROM = 9;            // px: … and its knob
const NUMBERED_FROM = 16;       // px: … and which eigenface it is, under it

/* The pictures */
const NAME_ROOM = 20;           // px above a picture for its name
const PAIR_GAP = 28;            // px between two pictures side by side
const FIGURE_GAP = 14;          // px between the pictures and the ID card

/* Step 0, the sum written out: as many terms as fit with pictures this wide or wider */
const MOST_TERMS = 5;           // the rest of the terms are "and N more"
const LARGEST_TILE = 150;       // px across a picture
const SMALLEST_TILE = 56;
const OPERATOR_WIDTH = 24;      // px for a "+" or a "="
const AMOUNT_WIDTH = 30;        // px for the small slider of a term and its "×"
const ROW_GAP = 8;
/* On a computer: the terms at the top, and under them the sum and the original, larger and always
   in the same place */
const RESULT_SHARE = 0.5;       // of the figure's height, for the sum and the original
const RESULT_GAP = 16;          // px between the terms and them

const computer = window.matchMedia(
  '(orientation: landscape) and (min-width: 861px) and (min-height: 521px)');

export default function setup() {
  const view = openCanvas('c7');
  const { ctx, element: canvas } = view;

  const keyIdea = byId('s7key');
  const countControl = byId('s7countl');   // the slider with its name
  const countSlider = byId('s7count');
  const countReadout = byId('s7countval');
  const moreButton = byId('s7more');
  const knowButton = byId('s7know');
  const anotherButton = byId('s7another');
  const mysteryButton = byId('s7newmystery');
  const resetButton = byId('s7reset');

  let faces = null;           // the faces of ../faces.js, once loaded
  let loading = false;
  let loadFailed = false;
  let ellipse = null;         // the face ellipse in a picture; see ellipseOf
  let meanPicture = null;
  const eigenfacePictures = [];   // eigenfacePictures[k]: the picture of eigenface k, once made
  let countStops = FEWER_COUNTS;
  let count = FEWER_COUNTS[0];    // how many eigenfaces the sum adds (step 0, faces of free play)
  let countTouched = false;       // has the reader moved the slider?
  let sawAlike = false;           // step 0: the sum has looked like the original

  let firstFace = null;       // the entry of faces.samples that step 0 rebuilds; see useFaces
  let playFaces = [];         // those that "another face" shows in free play, in turn
  let nextPlayFace = 0;       // … the next of them is playFaces[nextPlayFace]
  let face = null;            // the face on show in step 0 or in free play; see chooseFace
  let sum = null;             // its sum: { picture, likeness }
  let guess = null;           // the game of steps 1 and 2; see chooseMystery
  let mysteries = [];         // the entries of faces.mystery that are played; see useFaces
  let mysteryIndex = 0;       // the game is mysteries[mysteryIndex]
  let playMode = 'mystery';   // free play shows a 'mystery' (the game) or a 'face' (`face`)
  let edited = false;         // free play: the reader has changed the ID card on show
  let lastTitleEnd = 0;       // px: where the title of the ID card ended in the last frame
  let dragging = false;       // free play: the pointer is changing the ID card
  let lastSlot = 0;           // … and was last over this number
  let lastCard = null;        // the ID card as last drawn: { area, slot, shown }, for the pointer

  /* ---------- the faces ---------- */

  function startLoading() {
    if (faces || loading) return;
    loading = true;
    loadFailed = false;
    loadFaces().then((loaded) => {
      loading = false;
      useFaces(loaded);
    }, () => {
      loading = false;
      loadFailed = true;
    });
  }

  function useFaces(loaded) {
    faces = loaded;
    ellipse = ellipseOf(faces);
    meanPicture = facePicture(faces.mean, faces);
    countStops = [...FEWER_COUNTS.filter((stop) => stop < faces.count), faces.count];
    countSlider.max = countStops.length - 1;
    setCount(Number(countSlider.value));
    [firstFace, ...playFaces] = faces.samples.filter(({ name }) => !SEEN_EARLIER.includes(name));
    // a mystery whom the computer does not find even with all the numbers has no count to give
    mysteries = faces.mystery.filter(({ coords, index }) => isFound(coords, index));
    steps.begins();
    startStep(steps.step);
    showControls();
  }

  function eigenfacePictureOf(k) {
    if (!eigenfacePictures[k]) {
      eigenfacePictures[k] = eigenfacePicture(faces.eigenface(k), faces);
    }
    return eigenfacePictures[k];
  }

  /* ---------- the face of step 0 and the faces of free play ---------- */

  /* Puts on show this entry of faces.samples: its photo, as the computer compares it, and its
     numbers (coords; free play changes them, trueCoords keeps them as they are). */
  function chooseFace(sample) {
    const original = faces.normalized(sample.pixels);
    const trueCoords = faces.coordsOf(sample.pixels);
    face = {
      name: sample.name,
      original,
      picture: facePicture(original, faces),
      trueCoords,
      coords: trueCoords.slice(),
    };
    edited = false;
    updateSum();
  }

  /* How alike a picture is to the original, from 0 to 1: one minus how much they differ, next
     to how much the original differs from the mean face. Inside the face ellipse only. */
  function likenessOf(pixels, original) {
    const { mask, mean } = faces;
    let difference = 0;
    let size = 1e-12;
    for (let i = 0; i < pixels.length; i++) {
      if (!mask[i]) continue;
      difference += (pixels[i] - original[i]) ** 2;
      size += (original[i] - mean[i]) ** 2;
    }
    return clamp(1 - Math.sqrt(difference / size), 0, 1);
  }

  function updateSum() {
    const pixels = faces.faceFrom(face.coords, count);
    sum = { picture: facePicture(pixels, faces), likeness: likenessOf(pixels, face.original) };
  }

  /* stop: a position of the slider */
  function setCount(stop) {
    count = countStops[clamp(stop, 0, countStops.length - 1)];
    countReadout.textContent = count;
    if (face) updateSum();
  }

  /* How alike the sum and the original are, as a level from 0 to LIKENESS_LEVELS.length. */
  function likenessLevel() {
    const level = LIKENESS_LEVELS.findIndex((reached) => sum.likeness < reached);
    return level < 0 ? LIKENESS_LEVELS.length : level;
  }

  /* Step 0: does the sum look like the original, with the eigenfaces the reader has added? */
  function looksAlike() {
    return countTouched && likenessLevel() >= ALIKE_LEVEL;
  }

  function buildCaption() {
    if (!countTouched) return t('s7c0')(face.name);
    const text = t('s7c0n')(count, likenessLevel());
    // taken back to fewer eigenfaces: there is nothing left to add for
    return sawAlike && !looksAlike() ? seeAndDo(text, t('s7c0n')(count, ALIKE_LEVEL)) : text;
  }

  /* ---------- guess who ---------- */

  /* Does the computer find who this is? Is the nearest person of ../faces.js to these
     coordinates the person with this index? */
  function isFound(coords, personIndex) {
    return faces.nearest(coords, 1)[0]?.index === personIndex;
  }

  /* Starts the game with the mystery face of this index in `mysteries`: no numbers yet, so it
     is the mean face. Its person's Wikipedia photo is asked for now, to be ready for the answer:
       mystery     the entry of faces.mystery
       coords      its numbers (free play changes them)
       shown       how many of them the sum has
       picture     that sum
       knownAt     how many numbers the reader needed; -1 until the reader presses "I know!"
       knownIn     the step in which the reader pressed it
       changed     the reader has changed the ID card since then
       computerAt  how many the computer needed; null until searchFurther has found out
       used        the count of numbers searchFurther tries next, and
       probe       the mystery's first `used` numbers, the rest 0
       photo       the Wikipedia photo (an Image) once it has arrived; null without one */
  function chooseMystery(index) {
    mysteryIndex = (index + mysteries.length) % mysteries.length;
    const mystery = mysteries[mysteryIndex];
    const game = {
      mystery,
      coords: mystery.coords.slice(),
      shown: 0,
      picture: null,
      knownAt: -1,
      knownIn: -1,
      changed: false,
      computerAt: null,
      used: faces.count,
      probe: mystery.coords.slice(),
      photo: null,
    };
    guess = game;
    edited = false;
    updateGuess();
    faces.pictureUrl(mystery.person).then((url) => {
      if (!url) return;
      const image = new Image();
      image.addEventListener('load', () => {
        game.photo = image;
      });
      image.src = url;
    });
  }

  function updateGuess() {
    guess.picture = facePicture(faces.faceFrom(guess.coords, guess.shown), faces);
  }

  function addNumber() {
    guess.shown = Math.min(faces.count, guess.shown + 1);
    updateGuess();
    showControls();
  }

  /* The computer's side of the game: from how many numbers on it always finds who the mystery
     is. It tries the counts of numbers from all of them down, at most `tries` of them in this
     call; guess.computerAt becomes the count just above the first that fails (with all the
     numbers none fails: see useFaces), or 1 if none does. A few counts per frame, from the
     moment the mystery is chosen, so that the answer is ready without a wait. */
  function searchFurther(tries) {
    const { mystery, probe } = guess;
    for (let tried = 0; tried < tries && guess.computerAt === null; tried++) {
      if (!isFound(probe, mystery.index)) {
        guess.computerAt = guess.used + 1;
      } else if (guess.used === 1) {
        guess.computerAt = 1;
      } else {
        guess.used--;
        probe[guess.used] = 0;
      }
    }
  }

  function reveal() {
    guess.knownAt = guess.shown;
    guess.knownIn = steps.step;
    guess.changed = false;
    searchFurther(faces.count);
    showControls();
  }

  /* Is the figure the game's mystery: in step 1, and in free play unless it shows a face? */
  function showsMystery() {
    return steps.step === STEP_GUESS || (steps.step === STEP_PLAY && playMode === 'mystery');
  }

  /* Do the caption and the guidance follow the game: in step 1, and in free play while its
     mystery is not recognised yet, or was recognised there and its card is untouched since? */
  function followsGame() {
    if (steps.step === STEP_GUESS) return true;
    return showsMystery()
      && (guess.knownAt < 0 || (guess.knownIn === STEP_PLAY && !guess.changed));
  }

  /* ---------- free play: the ID card on show ---------- */

  function cardCoords() {
    return showsMystery() ? guess.coords : face.coords;
  }

  function updateCardPicture() {
    if (showsMystery()) updateGuess();
    else updateSum();
  }

  function forgetEdits() {
    if (showsMystery()) {
      guess.coords = guess.mystery.coords.slice();
      guess.changed = false;
    } else face.coords = face.trueCoords.slice();
    edited = false;
    updateCardPicture();
  }

  /* ---------- steps ---------- */

  /* Sets up the figure of this step, once the faces have loaded. */
  function startStep(step) {
    if (step === STEP_BUILD) chooseFace(firstFace);
    if (step === STEP_GUESS) chooseMystery(mysteryIndex);
    if (step === STEP_PLAY) {
      playMode = 'mystery';   // the game of step 1 goes on, as the reader left it
      if (!guess) chooseMystery(mysteryIndex);
    }
  }

  /* Free play: the reader said who it was with no numbers at all, and there is nothing to drag? */
  function isCardEmpty() {
    return showsMystery() && guess.shown === 0;
  }

  /* What the reader should do next: 'slider', 'more', 'know', 'next', 'card' (drag over the ID card),
     or '' for nothing in particular. */
  function nextAction(step) {
    if (!faces) return '';
    if (step === STEP_BUILD) return sawAlike || looksAlike() ? 'next' : 'slider';
    if (followsGame()) {
      if (guess.knownAt >= 0) return step === STEP_GUESS ? 'next' : '';
      return guess.shown < faces.count ? 'more' : 'know';
    }
    if (isCardEmpty()) return 'more';
    return edited ? '' : 'card';
  }

  /* Makes pulse the one control the reader should touch next, and shows the key idea.
     Called every frame. */
  function showGuidance(step) {
    const action = nextAction(step);
    setHighlighted(countControl, action === 'slider');
    setHighlighted(moreButton, action === 'more');
    setHighlighted(knowButton, action === 'know');
    steps.lead(action === 'next' || (action === '' && steps.isLast()));

    let idea = '';
    if (step === STEP_BUILD && action === 'next') idea = 's7k';
    if (step === STEP_GUESS && guess && guess.knownAt >= 0) idea = 's7k2';
    showKeyIdea(keyIdea, idea);
  }

  /* The controls of the step on show; none until the faces have loaded. */
  function showControls() {
    const step = steps.step;
    const ready = faces !== null;
    const mysteryOnShow = ready && showsMystery();
    const answered = mysteryOnShow && guess.knownAt >= 0;
    const playing = ready && step === STEP_PLAY;
    const choosingCount = ready && !mysteryOnShow;
    setVisible(countControl, choosingCount);
    setVisible(countReadout, choosingCount);
    setVisible(moreButton, mysteryOnShow);
    moreButton.disabled = mysteryOnShow && guess.shown >= faces.count;
    setVisible(knowButton, mysteryOnShow && !answered);
    setVisible(anotherButton, playing);
    setVisible(mysteryButton, playing || answered);
    setVisible(resetButton, playing);
    resetButton.disabled = !edited;
    resetButton.classList.toggle('unused', !edited);   // a phone leaves it out
    // in free play the reader drags up and down on the ID card: there, a drag must not scroll
    canvas.style.touchAction = playing ? 'none' : '';
  }

  const steps = createSteps('s7', STEP_PLAY, (step) => {
    dragging = false;
    if (faces) startStep(step);
    showControls();
  });

  /* The game: what to do, then who it was. */
  function guessCaption() {
    const { shown } = guess;
    if (guess.knownAt < 0) {
      if (shown === 0) return t('s7c2');
      return shown < faces.count ? t('s7c2n')(shown) : t('s7c2all')(shown);
    }
    const { name } = guess.mystery.person;
    const answer = t('s7c2x')(name, guess.computerAt, guess.knownAt);
    return `${answer} ${t(steps.step === STEP_GUESS ? 's7c2next' : 's7c3again')}`;
  }

  function showCaption() {
    const step = steps.step;
    let text = '';
    if (!faces) {
      text = t(loadFailed ? 's7nodata' : 'loading');
    } else if (step === STEP_BUILD) {
      text = buildCaption();
    } else if (followsGame()) {
      text = guessCaption();
    } else if (isCardEmpty()) {
      text = t('s7c3empty');
    } else {
      text = t(edited ? 's7c3b' : 's7c3');
    }
    steps.say(text);
  }

  /* ---------- pointer: free play, dragging over the ID card ---------- */

  function canDrag() {
    return faces !== null && steps.step === STEP_PLAY && lastCard !== null;
  }

  function isOverCard(x, y) {
    const { area, slot, shown } = lastCard;
    return shown > 0 && x >= area.left - 6 && x <= area.left + slot * shown + 6
      && y >= area.top - 12 && y <= area.bottom + 12;
  }

  function slotAt(x) {
    const { area, slot, shown } = lastCard;
    return clamp(Math.floor((x - area.left) / slot), 0, shown - 1);
  }

  /* Sets every number from slot `from` to slot `to` where the pointer, at height y, puts it:
     a drag sideways paints the sliders it passes over. */
  function setNumbers(from, to, y) {
    const { area } = lastCard;
    const middle = (area.top + area.bottom) / 2;
    const amount = SLIDER_REACH * clamp((middle - y) / ((area.bottom - area.top) / 2), -1, 1);
    const coords = cardCoords();
    for (let k = Math.min(from, to); k <= Math.max(from, to); k++) {
      coords[k] = amount * faces.spread[k];
    }
    edited = true;
    if (showsMystery()) guess.changed = true;
    updateCardPicture();
    showControls();
  }

  function onPointerDown(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (!canDrag() || !isOverCard(x, y)) return;
    dragging = true;
    lastSlot = slotAt(x);
    setNumbers(lastSlot, lastSlot, y);
    canvas.setPointerCapture(event.pointerId);   // the drag goes on outside the canvas
    event.preventDefault();
  }

  function onPointerMove(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (dragging && canDrag()) {
      const slot = slotAt(x);
      setNumbers(lastSlot, slot, y);
      lastSlot = slot;
    } else {
      canvas.style.cursor = canDrag() && isOverCard(x, y) ? 'pointer' : '';
    }
  }

  function onPointerRelease() {
    dragging = false;
  }

  /* ---------- drawing: where things go ---------- */

  /* Steps 1 and 2: the ID card at the bottom, the pictures above it; each
     { x, y, width, height }. */
  function computeLayout() {
    const { width, height } = view;
    const cardHeight = clamp(height * CARD_SHARE, CARD_HEIGHTS[0], CARD_HEIGHTS[1]);
    const card = { x: 2, y: height - cardHeight, width: width - 4, height: cardHeight - 2 };
    const above = { x: 0, y: 0, width, height: card.y - FIGURE_GAP };
    return { card, above };
  }

  /* Two places side by side for pictures, as large as fit in the box with room above each for
     its name: [left, right], each { x, y, width, height }. */
  function pairIn(box) {
    const ratio = faces.width / faces.height;
    let pictureHeight = box.height - NAME_ROOM;
    let pictureWidth = pictureHeight * ratio;
    if (2 * pictureWidth + PAIR_GAP > box.width) {
      pictureWidth = (box.width - PAIR_GAP) / 2;
      pictureHeight = pictureWidth / ratio;
    }
    const left = box.x + (box.width - 2 * pictureWidth - PAIR_GAP) / 2;
    const top = box.y + NAME_ROOM + (box.height - NAME_ROOM - pictureHeight) / 2;
    return [0, 1].map((side) => ({
      x: left + side * (pictureWidth + PAIR_GAP),
      y: top,
      width: pictureWidth,
      height: pictureHeight,
    }));
  }

  /* ---------- drawing: the pieces ---------- */

  function nameAbove(text, place, color = COLOR.ink, size = 13) {
    label(ctx, text, place.x + place.width / 2, place.y - 7, { size, color, align: 'center' });
  }

  /* One number of a face as a small upright slider at x, between top and bottom: in the middle
     for the mean face, up for more of its eigenface, down for the opposite. amount: the number
     divided by its spread. room: px across for it. */
  function drawAmount(x, top, bottom, amount, room) {
    const middle = (top + bottom) / 2;
    const y = middle - (bottom - top) / 2 * clamp(amount / SLIDER_REACH, -1, 1);
    if (room >= TRACK_FROM) pencilLine(ctx, x, top, x, bottom, COLOR.ink, 0.3);
    const barWidth = clamp(room * 0.5, 1, 8);
    const barTop = Math.min(y, middle);
    fillRect(ctx, x - barWidth / 2, barTop, barWidth, Math.abs(y - middle), COLOR.curve, 0.85);
    if (room >= KNOB_FROM) dot(ctx, x, y, clamp(room * 0.2, 3, 5), COLOR.curve);
  }

  /* The ID card: a frame with its title and one small slider per number, the first `shown`
     numbers of coords. At the left, + and − say which way is more of an eigenface and which
     its opposite. */
  function drawCard(box, coords, shown, title) {
    stroke(ctx, { color: COLOR.ink, alpha: 0.7, width: 1.4 }, () => {
      ctx.roundRect(box.x, box.y, box.width, box.height, 8);
    });
    // a long name on a narrow card: smaller letters
    let size = textSize(13);
    while (size > SMALLEST_TITLE && labelWidth(ctx, title, size, true) > box.width - 24) size -= 0.5;
    label(ctx, title, box.x + 12, box.y + 19, { size, exact: true, color: COLOR.curve });
    lastTitleEnd = box.x + 12 + labelWidth(ctx, title, size, true);

    const area = {
      left: box.x + 24,
      right: box.x + box.width - 14,
      top: box.y + 30,
      bottom: box.y + box.height - 10,
    };
    const slot = Math.min(WIDEST_SLOT, (area.right - area.left) / Math.max(1, shown));
    if (slot >= NUMBERED_FROM) area.bottom -= 14;   // room under the sliders for their numbers
    const middle = (area.top + area.bottom) / 2;
    const sign = { size: 15, align: 'center', base: 'middle', alpha: 0.7 };
    label(ctx, '+', box.x + 12, area.top + 5, sign);
    label(ctx, '−', box.x + 12, area.bottom - 5, sign);
    pencilLine(ctx, area.left, middle, area.right, middle, COLOR.ink, 0.35);
    for (let k = 0; k < shown; k++) {
      const x = area.left + slot * (k + 0.5);
      drawAmount(x, area.top, area.bottom, coords[k] / faces.spread[k], slot);
      if (slot >= NUMBERED_FROM) {
        label(ctx, `${k + 1}`, x, area.bottom + 13, { size: 11, align: 'center', alpha: 0.6 });
      }
    }
    lastCard = { area, slot, shown };
  }

  /* Free play, until the reader has dragged: "↕ drag" pulses at the right of the card's title, or over the
     card if the title leaves no room. */
  function drawDragHint(card) {
    const right = card.x + card.width - 12;
    const fits = right - labelWidth(ctx, t('s7drag'), 14) > lastTitleEnd + 8;
    label(ctx, t('s7drag'), right, fits ? card.y + 19 : card.y - 6, {
      size: 14, color: COLOR.a1, align: 'right', alpha: 0.5 + 0.5 * pulseAt(steps.seconds),
    });
  }

  /* ---------- drawing: the figures of the steps ---------- */

  /* Free play, a face of faces.samples: the original and the sum, side by side. */
  function drawFaceAndSum(box) {
    const [left, right] = pairIn(box);
    drawPicture(ctx, face.picture, left, ellipse, COLOR.ink);
    nameAbove(t('s7original'), left);
    drawPicture(ctx, sum.picture, right, ellipse, COLOR.curve);
    nameAbove(t('s7sum'), right, COLOR.curve);
  }

  /* The game: the answer (until it is given, a dashed oval with a question mark), and the sum
     of the mystery's numbers so far. */
  function drawGuess(box) {
    const [left, right] = pairIn(box);
    const answered = guess.knownAt >= 0;
    if (answered && guess.photo) {
      drawPhoto(ctx, guess.photo, left, COLOR.ink);
    } else {
      stroke(ctx, { color: COLOR.ink, alpha: 0.5, width: 1.2, dash: [5, 5] }, () => {
        ctx.ellipse(left.x + left.width * ellipse.x, left.y + left.height * ellipse.y,
          left.width * ellipse.rx, left.height * ellipse.ry, 0, 0, TAU);
      });
      if (!answered) {
        label(ctx, '?', left.x + left.width / 2, left.y + left.height * 0.6, {
          size: Math.round(left.height * 0.3), align: 'center', alpha: 0.6,
        });
      }
    }
    nameAbove(answered ? guess.mystery.person.name : t('s7who'), left);
    drawPicture(ctx, guess.picture, right, ellipse, COLOR.curve);
    nameAbove(t('s7sum'), right, COLOR.curve);
  }

  /* Step 0, the sum written out. Its pieces, in order:
       { kind: 'mean' }            the mean face
       { kind: 'term', k }         + (how much) × eigenface k
       { kind: 'more', left }      + … and `left` more terms
       { kind: 'sum' }             = the sum, and next to it the original */
  function termPieces(terms) {
    const pieces = [{ kind: 'mean' }];
    for (let k = 0; k < terms; k++) pieces.push({ kind: 'term', k });
    if (count > terms) pieces.push({ kind: 'more', left: count - terms });
    return pieces;
  }

  function equationPieces(terms) {
    return [...termPieces(terms), { kind: 'sum' }];
  }

  function pieceWidth(piece, tile) {
    if (piece.kind === 'mean') return tile;
    if (piece.kind === 'term') return OPERATOR_WIDTH + AMOUNT_WIDTH + tile;
    if (piece.kind === 'more') {
      return OPERATOR_WIDTH + Math.max(30, labelWidth(ctx, t('s7andmore')(piece.left), 12) + 8);
    }
    return OPERATOR_WIDTH + tile + PAIR_GAP + tile;
  }

  /* The pieces in rows no wider than `width`, each { pieces, width }; null if a piece alone is
     wider. */
  function intoRows(pieces, tile, width) {
    const rows = [];
    let row = { pieces: [], width: 0 };
    for (const piece of pieces) {
      const pieceSize = pieceWidth(piece, tile);
      if (pieceSize > width) return null;
      if (row.width + pieceSize > width) {
        rows.push(row);
        row = { pieces: [], width: 0 };
      }
      row.pieces.push(piece);
      row.width += pieceSize;
    }
    rows.push(row);
    return rows;
  }

  /* The sum written out as large as fits in the box, with as many terms as fit with pictures
     at least SMALLEST_TILE wide: { rows, tile, rowHeight, height }. piecesFor(terms) gives its
     pieces; no picture is wider than `largest`. */
  function fitEquation(box, piecesFor = equationPieces, largest = LARGEST_TILE) {
    const ratio = faces.width / faces.height;
    for (let terms = Math.min(count, MOST_TERMS); terms >= 1; terms--) {
      const smallest = terms === 1 ? 16 : SMALLEST_TILE;
      for (let tile = largest; tile >= smallest; tile -= 2) {
        const rows = intoRows(piecesFor(terms), tile, box.width);
        if (!rows) continue;
        const rowHeight = NAME_ROOM + tile / ratio;
        const height = rows.length * rowHeight + (rows.length - 1) * ROW_GAP;
        if (height <= box.height) return { rows, tile, rowHeight, height };
      }
    }
    return null;
  }

  /* One piece of the sum written out (see equationPieces): its left edge at x, its name at
     `top` and under the name its picture, `tile` px wide. */
  function drawPiece(piece, x, top, tile) {
    const place = { x, y: top + NAME_ROOM, width: tile, height: tile / faces.width * faces.height };
    const middle = place.y + place.height / 2;
    const sign = { size: 22, align: 'center' };
    if (piece.kind !== 'mean') {
      label(ctx, piece.kind === 'sum' ? '=' : '+', x + OPERATOR_WIDTH / 2, middle + 7, sign);
      place.x += OPERATOR_WIDTH;
    }
    if (piece.kind === 'mean') {
      drawPicture(ctx, meanPicture, place, ellipse, null);
      nameAbove(t('s7mean'), place, COLOR.ink, 12);
    } else if (piece.kind === 'term') {
      const amount = face.coords[piece.k] / faces.spread[piece.k];
      const reach = place.height * 0.4;
      drawAmount(place.x + 7, middle - reach, middle + reach, amount, 14);
      label(ctx, '×', place.x + 21, middle + 5, { size: 16, align: 'center' });
      place.x += AMOUNT_WIDTH;
      drawPicture(ctx, eigenfacePictureOf(piece.k), place, ellipse, null);
      nameAbove(t('s7eigenface')(piece.k + 1), place, COLOR.ink, 12);
    } else if (piece.kind === 'more') {
      place.width = pieceWidth(piece, tile) - OPERATOR_WIDTH;
      label(ctx, '…', place.x + place.width / 2, middle + 7, sign);
      nameAbove(t('s7andmore')(piece.left), place, COLOR.ink, 12);
    } else {
      drawPicture(ctx, sum.picture, place, ellipse, COLOR.curve);
      nameAbove(t('s7sum'), place, COLOR.curve, 12);
      const original = { ...place, x: place.x + tile + PAIR_GAP };
      drawPicture(ctx, face.picture, original, ellipse, COLOR.ink);
      nameAbove(t('s7original'), original, COLOR.ink, 12);
    }
  }

  /* The rows of the sum written out (see fitEquation), in the middle of the box. */
  function drawRows(box, fit) {
    let top = box.y + (box.height - fit.height) / 2;
    for (const row of fit.rows) {
      let x = box.x + (box.width - row.width) / 2;
      for (const piece of row.pieces) {
        drawPiece(piece, x, top, fit.tile);
        x += pieceWidth(piece, fit.tile);
      }
      top += fit.rowHeight + ROW_GAP;
    }
  }

  function drawEquation(box) {
    const fit = fitEquation(box);
    if (fit) drawRows(box, fit);
  }

  /* On a computer: the terms, and under them "= the sum" and the original. */
  function drawTallEquation(box) {
    const resultHeight = box.height * RESULT_SHARE;
    const result = { ...box, y: box.y + box.height - resultHeight, height: resultHeight };
    const above = { ...box, height: box.height - resultHeight - RESULT_GAP };
    const largest = Math.floor((resultHeight - NAME_ROOM) * faces.width / faces.height);
    const terms = fitEquation(above, termPieces, largest);
    if (terms) drawRows(above, { ...terms, rows: evenRows(terms, box.width) });
    const sumRow = fitEquation(result, () => [{ kind: 'sum' }], largest);
    if (sumRow) drawRows(result, sumRow);
  }

  /* The pieces of these rows in as many rows, but of widths as alike as they can be. */
  function evenRows({ rows, tile }, width) {
    const pieces = rows.flatMap((row) => row.pieces);
    let even = rows;
    for (let limit = width; limit > 0; limit -= 10) {
      const narrower = intoRows(pieces, tile, limit);
      if (!narrower || narrower.length > rows.length) break;
      even = narrower;
    }
    return even;
  }

  function draw(dt) {
    steps.seconds += dt;
    if (!faces && !loadFailed) startLoading();
    showCaption();
    showGuidance(steps.step);
    clear(view);
    if (!faces) return;

    const step = steps.step;
    if (step === STEP_BUILD) {
      const whole = { x: 0, y: 0, width: view.width, height: view.height };
      if (computer.matches) drawTallEquation(whole);
      else drawEquation(whole);
      return;
    }
    const { card, above } = computeLayout();
    if (showsMystery()) {
      searchFurther(SEARCH_PER_FRAME);
      const { shown, knownAt, mystery } = guess;
      drawGuess(above);
      const name = mystery.person.name;
      const title = knownAt >= 0 ? t('s7card')(name, shown) : t('s7mysterycard')(shown);
      drawCard(card, guess.coords, shown, title);
    } else {
      drawFaceAndSum(above);
      drawCard(card, face.coords, count, t('s7card')(face.name, count));
    }
    if (nextAction(step) === 'card') drawDragHint(card);
  }

  /* ---------- start ---------- */

  countSlider.addEventListener('input', () => {
    countTouched = true;
    setCount(Number(countSlider.value));
    if (steps.step === STEP_BUILD && looksAlike()) sawAlike = true;
  });
  moreButton.addEventListener('click', addNumber);
  knowButton.addEventListener('click', reveal);
  anotherButton.addEventListener('click', () => {
    playMode = 'face';
    chooseFace(playFaces[nextPlayFace]);
    nextPlayFace = (nextPlayFace + 1) % playFaces.length;
    showControls();
  });
  mysteryButton.addEventListener('click', () => {
    if (steps.step === STEP_PLAY) playMode = 'mystery';
    chooseMystery(mysteryIndex + 1);
    showControls();
  });
  resetButton.addEventListener('click', () => {
    forgetEdits();
    showControls();
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  onPointerMoves(canvas, onPointerMove);
  canvas.addEventListener('pointerup', onPointerRelease);
  canvas.addEventListener('pointercancel', onPointerRelease);

  /* What the reader changes in the game (see chooseMystery). */
  const gameNow = ({ coords, shown, knownAt, knownIn, changed }) => (
    { coords, shown, knownAt, knownIn, changed });
  steps.undoes({
    draw,
    scene: () => (faces && showsMystery() ? `mystery ${mysteryIndex}` : `face ${face && face.name}`),
    get: () => ({
      count, countTouched, sawAlike, face: held(face), coords: face && face.coords, nextPlayFace,
      guess: held(guess), game: guess && gameNow(guess), mysteryIndex, playMode, edited,
    }),
    set(kept) {
      ({ countTouched, sawAlike, nextPlayFace, mysteryIndex, playMode, edited } = kept);
      face = heldIn(kept.face);
      if (face) face.coords = kept.coords;
      guess = heldIn(kept.guess);
      if (guess) {
        Object.assign(guess, kept.game);
        updateGuess();
      }
      const stop = countStops.indexOf(kept.count);
      countSlider.value = stop;
      setCount(stop);
      dragging = false;
      showControls();
    },
  });
  countReadout.textContent = count;
  steps.goTo(STEP_BUILD);

  return {
    view,
    draw,
    enter() {   // after a failed load, coming back to the stage tries again
      if (loadFailed) startLoading();
    },
    leave() {
      dragging = false;
    },
    translate() {
      showCaption();
    },
  };
}
