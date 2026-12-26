/* Stage 9 · the reader in the cloud of faces. Told step by step.
   Stage 5 showed the cloud and its long sides; here the reader's face is one more point of it.
   Step 0  the reader's face (or an example one) in the cloud, with lines to its look-alikes.
           Some of those are far away in the drawing, and strangers sit next to the reader: the
           drawing has 3 numbers and the look-alikes are found with all of them. With three other
           numbers the cloud rearranges itself, and it is the same cloud
   Step 1  free play: look for a person, tap any face, hop from look-alike to look-alike

   The figure: the cloud on its own canvas (WebGL) and, over it, one for the lines, the names and
   a strip of cards at the bottom: the person chosen and the people who look most like them.
   The camera and the fingers are those of ../cloud-view.js.
   In every step the caption gives one instruction, and the control it names pulses. */
import { clamp, smoothStep } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, fillRect, outlineRect, label, textSize, isPhone,
} from '../draw.js';
import {
  byId, setVisible, setHighlighted, showKeyIdea, createSteps, asTouch,
} from '../dom.js';
import { t, setText } from '../i18n.js';
import { loadFaces } from '../faces.js';
import { YOU, MARKS } from '../cloud.js';
import { createCloudView, drawBand } from '../cloud-view.js';
import { you, lookalikesOf } from '../you.js';
import { drawPicture, drawName, drawPerson } from './s8-pictures.js';

const STEP_YOU = 0;
const STEP_PLAY = 1;

const LOOKALIKES = 5;
const FACE_SIZE = 0.36;            // height of a face, in the units of the cloud
const NEAREST_FLIGHT = 3.2;         // going to somebody, the camera stays between these two
const FARTHEST_FLIGHT = 11;         // distances, far enough to see their look-alikes too
const CLEAR_SHARE = 0.72;          // people nearer the camera than this share of the distance
                                   // of the person chosen are not drawn
const NUMBERS_TO_DRAW = 40;        // the three other numbers come from the first this many
const CARD_SHAPE = 0.8;            // width / height of a card
const PAD = 10;

export default function setup() {
  const view = openCanvas('c9');
  const { ctx, element: canvas } = view;
  const zoomSlider = byId('s9zoom');
  const cloudView = createCloudView({
    cloudCanvas: byId('c9cloud'), canvas, zoomSlider, onTap: tapAt, cursorAt: cursorOver,
  });
  const cloud = cloudView ? cloudView.cloud : null;
  const wanted = cloudView ? cloudView.wanted : null;

  const keyIdea = byId('s9key');
  const statusElement = byId('s9st');
  const otherButton = byId('s9other');
  const firstButton = byId('s9first');
  const whoControl = byId('s9whol');
  const whoInput = byId('s9who');
  const randomButton = byId('s9random');
  const meButton = byId('s9me');

  let faces = null;
  let started = false;
  let failed = false;
  let trio = [0, 1, 2];
  let otherTrios = 0;        // step 0: how many times the reader asked for other numbers
  let example = null;        // a face for when the reader has given none; see faceOfYou
  let shownYou = null;       // the face that the cloud has as the reader's
  let chosen = null;         // whose look-alikes are on show: a person index, YOU or null
  let hopped = false;        // step 1: the reader has gone from somebody to one of their look-alikes
  let nearby = [];           // their look-alikes: [{ index, person }]
  let strangers = 0;         // people nearer the reader in the drawing than the first look-alike
  let cards = [];            // where the last frame drew the cards, for the pointer

  /* ---------- who is who ---------- */

  /* The reader's face, or an example. */
  function faceOfYou() {
    return you.face || example;
  }

  function nameOf(who) {
    if (who !== YOU) return faces.people[who].name;
    const face = faceOfYou();
    return face.example ? face.example.name : t('s9you');
  }

  function lookalikes(who) {
    if (who === YOU) return lookalikesOf(faces, faceOfYou(), LOOKALIKES);
    const person = faces.people[who];
    return lookalikesOf(faces, { coords: person.coords, example: person }, LOOKALIKES);
  }

  /* How many people the drawing puts nearer the reader than their first look-alike. */
  function countStrangers() {
    const face = faceOfYou();
    const gap = (coords) => Math.hypot(...trio.map((k) => coords[k] - face.coords[k]));
    const best = gap(nearby[0].person.coords);
    return cloud.people().filter((person) => (
      person !== face.example && gap(person.coords) < best)).length;
  }

  /* The zoom that shows the person chosen with all their look-alikes, where the places of the
     trio put them. */
  function zoomToSee() {
    const coordsOf = (who) => (who === YOU ? faceOfYou().coords : faces.people[who].coords);
    const centre = coordsOf(chosen);
    const widest = Math.max(...nearby.map(({ person }) => enlargement()
      * Math.hypot(...trio.map((k) => person.coords[k] - centre[k]))));
    const distance = clamp(2.3 * widest, NEAREST_FLIGHT, FARTHEST_FLIGHT);
    return cloudView.zoomFor(distance);
  }

  function choose(who) {
    chosen = who;
    nearby = who === null ? [] : lookalikes(who);
    const marks = new Map(nearby.map(({ index }) => [index, MARKS.pink]));
    if (shownYou) marks.set(YOU, MARKS.green);
    if (who !== null) marks.set(who, who === YOU ? MARKS.green : MARKS.gold);
    cloud.setMarks(marks);
    if (who === YOU) strangers = countStrangers();
    if (who !== null) wanted.zoom = zoomToSee();
    if (who !== null) whoInput.value = who === YOU ? '' : faces.people[who].name;
  }

  /* Puts the reader's face in the cloud (or takes it out, with null). */
  function showYou(face) {
    if (face === shownYou) return;
    shownYou = face;
    cloud.setYou(face);
  }

  /* How many times the cloud is enlarged: the later numbers change little from face to face,
     and their cloud would be a speck. */
  function enlargement() {
    return faces.spread[0] / Math.max(...trio.map((k) => faces.spread[k]));
  }

  function changeTrio(numbers) {
    trio = numbers;
    cloud.setTrio(trio, enlargement());
    if (chosen === YOU) strangers = countStrangers();
    if (chosen !== null) wanted.zoom = zoomToSee();
  }

  function backToFirstTrio() {
    if (trio.join() !== '0,1,2') changeTrio([0, 1, 2]);
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'other', 'who', 'next', or ''. */
  function nextAction(step) {
    if (!faces) return '';
    if (step === STEP_YOU) return otherTrios > 0 ? 'next' : 'other';
    return chosen === null || chosen === YOU ? 'who' : '';
  }

  function captionOf(step) {
    if (!faces) return '';
    if (step === STEP_YOU) {
      if (otherTrios > 0) return t('s9c0b')(trio.map((k) => k + 1));
      const face = faceOfYou();
      const name = face.example ? face.example.name : '';
      return t(strangers > 0 ? 's9c0' : 's9c0none')(name, strangers, nearby[0].person.name);
    }
    if (chosen === null || chosen === YOU) return t('s9c1');
    return t(hopped ? 's9c1c' : 's9c1b');
  }

  function showGuidance(step) {
    const action = nextAction(step);
    setHighlighted(otherButton, action === 'other');
    setHighlighted(whoControl, action === 'who');
    steps.lead(action === 'next' || (action === '' && steps.isLast()));
    const usual = trio.join() === '0,1,2';
    firstButton.disabled = usual;
    firstButton.classList.toggle('unused', usual);   // a phone leaves it out
    meButton.classList.toggle('unused', chosen === YOU);

    let idea = '';
    if (step === STEP_YOU && action === 'next') idea = 's9k0';
    if (step === STEP_PLAY) idea = 's9k1';
    showKeyIdea(keyIdea, idea);
  }

  function showStatus() {
    if (!faces) setText(statusElement, failed ? 's9nodata' : 'loading');
    else if (faceOfYou().example) setText(statusElement, 's9noface');
    else setText(statusElement, '');
  }

  /* Everything in its place for a step. */
  function arrange(step, previousStep) {
    showYou(faceOfYou());
    hopped = false;
    if (step === STEP_YOU) {
      otherTrios = 0;
      backToFirstTrio();
    }
    if (step === STEP_YOU || previousStep !== STEP_YOU) choose(YOU);
  }

  const steps = createSteps('s9', STEP_PLAY, (step, previousStep) => {
    for (const control of [firstButton, whoControl, randomButton, meButton]) {
      setVisible(control, step === STEP_PLAY);
    }
    if (faces) arrange(step, previousStep);
  });

  /* Three other numbers, all different, none of the three on show. */
  function otherNumbers() {
    const free = Array.from({ length: Math.min(NUMBERS_TO_DRAW, faces.count) }, (_, k) => k)
      .filter((k) => !trio.includes(k));
    const picked = [];
    while (picked.length < 3) {
      picked.push(...free.splice(Math.floor(Math.random() * free.length), 1));
    }
    otherTrios++;
    changeTrio(picked.sort((a, b) => a - b));
  }

  /* ---------- the camera ---------- */

  function clearance() {
    return chosen === null ? 0 : CLEAR_SHARE * cloud.camera.distance;
  }

  /* ---------- pointer: a tap chooses ---------- */

  function cardAt(x, y) {
    return cards.find((card) => (
      x >= card.x && x <= card.x + card.width && y >= card.y && y <= card.y + card.height));
  }

  function cursorOver(x, y) {
    return cardAt(x, y) ? 'pointer' : '';
  }

  function tapAt(x, y) {
    if (!faces || steps.step !== STEP_PLAY) return;
    const card = cardAt(x, y);
    const who = card ? card.who : cloud.pick(x, y, FACE_SIZE, clearance());
    if (chosen !== YOU && nearby.some(({ index }) => index === who)) hopped = true;
    if (who !== null) choose(who);
  }

  /* ---------- free play: looking for a person ---------- */

  function simplified(name) {
    return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  function useTypedName() {
    if (!faces) return;
    const typed = simplified(whoInput.value);
    const person = faces.people.find((candidate) => (
      candidate.usable && candidate.wiki && simplified(candidate.name) === typed));
    // one name after another, with no touch between them: each is one more thing to undo
    if (person && person.index !== chosen) asTouch(whoInput, () => choose(person.index), true);
  }

  function chooseAnyone() {
    const known = [...faces.mystery, ...faces.samples].map(({ index }) => index)
      .filter((index) => index !== chosen && faces.people[index].usable);
    choose(known[Math.floor(Math.random() * known.length)]);
  }

  /* ---------- drawing ---------- */

  /* Which three numbers give the place, in a corner. */
  function drawTrio() {
    const line = textSize(13) + 4;
    const text = t('s9trio')(trio.map((k) => k + 1));
    drawBand(view, text, 0, line, 13, COLOR.curve);
    const times = Math.round(enlargement());
    if (times > 1) drawBand(view, t('s9enlarged')(times), 0, 2 * line + 4, 13, COLOR.ink);
  }

  /* From the person chosen, a line to each of the people who look most like them. */
  function drawLines() {
    const centre = cloud.project(cloud.placeOf(chosen));
    if (!centre) return;
    for (const { index } of nearby) {
      const spot = cloud.project(cloud.placeOf(index));
      if (!spot) continue;
      stroke(ctx, { color: COLOR.a1, width: 1.5, alpha: 0.85 }, () => {
        ctx.moveTo(centre.x, centre.y);
        ctx.lineTo(spot.x, spot.y);
      });
    }
    drawBand(view, nameOf(chosen), centre.x, centre.y + FACE_SIZE * centre.unit * 0.68 + textSize(14),
      14, chosen === YOU ? COLOR.a2 : COLOR.curve);
  }

  /* The strip at the bottom: the person chosen, and who looks most like them. A phone has room
     for the first three, with names that can be read. */
  function cardsLayout() {
    const shown = isPhone() ? nearby.slice(0, 3) : nearby;
    const count = shown.length + 1;
    const slot = Math.min((view.width - 2 * PAD) / count, 118);
    const nameRoom = 2 * (textSize(12) + 1) + 8;
    const height = Math.min((slot - 10) / CARD_SHAPE, view.height * 0.22);
    const width = height * CARD_SHAPE;
    const top = view.height - height - nameRoom;
    const left = (view.width - slot * count) / 2;
    const titleRoom = textSize(13) + 12;
    return { shown, count, slot, nameRoom, height, width, top, left, titleRoom };
  }

  /* How far above the middle the person chosen goes, as a share of half the height: to the
     middle of what the strip of cards leaves free, a little higher for the name under them. */
  function liftOverCards() {
    const { top, titleRoom } = cardsLayout();
    return 1 - (top - titleRoom - 14) / view.height;
  }

  function drawCards() {
    const { shown, count, slot, nameRoom, height, width, top, left, titleRoom } = cardsLayout();
    fillRect(ctx, left - 4, top - titleRoom, slot * count + 8, height + nameRoom + titleRoom,
      COLOR.bg, 0.8);
    label(ctx, t('s9alike'), left + slot + (slot - width) / 2, top - 9,
      { size: 13, color: COLOR.a1, alpha: 1 });
    [chosen, ...shown.map(({ index }) => index)].forEach((who, place) => {
      const centreX = left + slot * (place + 0.5);
      const box = { x: centreX - width / 2, y: top, width, height, who };
      let color = COLOR.a1;
      if (place === 0) color = who === YOU ? COLOR.a2 : COLOR.curve;
      if (who === YOU) {
        drawPicture(ctx, faceOfYou().normalized, faces, box.x, box.y, width, height);
      } else drawPerson(ctx, faces, faces.people[who], box.x, box.y, width, height);
      outlineRect(ctx, box.x - 1.5, box.y - 1.5, width + 3, height + 3, { color, width: 1.8 });
      drawName(ctx, nameOf(who), centreX, top + height + 5, slot - 4, { size: 12, color });
      cards.push(box);
    });
  }

  function draw(dt) {
    steps.seconds += dt;
    const { step } = steps;
    clear(view);
    cards = [];
    if (!cloud) {
      steps.say(t('s9nowebgl'));
      return;
    }
    if (faces && faceOfYou() !== shownYou) {   // a new photo in stage 8
      showYou(faceOfYou());
      choose(YOU);
    }
    steps.say(captionOf(step));
    showGuidance(step);
    showStatus();
    if (!faces) return;
    // the camera looks at whoever is chosen, also while the cloud glides
    if (chosen !== null) wanted.target = cloud.placeOf(chosen);
    cloudView.move(dt, chosen === null ? 0 : liftOverCards());
    const light = smoothStep(steps.seconds + (step > 0 ? 1 : 0));   // out of the dark
    cloud.draw(dt, { size: FACE_SIZE, light, dim: chosen === null ? 1 : 0.5, clear: clearance() });
    drawTrio();
    if (chosen !== null) {
      drawLines();
      drawCards();
    }
  }

  /* ---------- start ---------- */

  function useFaces(loaded) {
    cloud.useFaces(loaded);
    faces = loaded;
    const sample = faces.samples[faces.samples.length - 1];
    example = {
      coords: faces.coordsOf(sample.pixels),
      normalized: faces.normalized(sample.pixels),
      example: sample.person,
    };
    // the names that the reader can type
    const names = faces.people.filter((person) => person.usable && person.wiki)
      .map((person) => person.name).sort((x, y) => x.localeCompare(y));
    byId('s9people').replaceChildren(...names.map((name) => new Option(name)));
    steps.begins();
    arrange(steps.step, -1);
  }

  function startLoading() {
    if (!cloud || (started && !failed)) return;
    started = true;
    failed = false;
    loadFaces().then(useFaces, () => { failed = true; });
  }

  otherButton.addEventListener('click', () => { if (faces) otherNumbers(); });
  firstButton.addEventListener('click', () => { if (faces) backToFirstTrio(); });
  whoInput.addEventListener('input', useTypedName);
  whoInput.addEventListener('change', useTypedName);
  whoInput.addEventListener('focus', () => whoInput.select());
  randomButton.addEventListener('click', () => { if (faces) chooseAnyone(); });
  meButton.addEventListener('click', () => { if (faces) choose(YOU); });
  steps.undoes({
    draw,
    scene: () => `${chosen === YOU ? 'you' : chosen} ${trio}`,
    get: () => ({ view: cloudView && cloudView.kept(), trio, otherTrios, chosen, hopped }),
    set(kept) {
      if (!faces) return;
      ({ otherTrios, hopped } = kept);
      if (trio.join() !== kept.trio.join()) changeTrio(kept.trio);
      if (chosen !== kept.chosen) choose(kept.chosen);
      cloudView.putBack(kept.view);
    },
  });
  steps.goTo(STEP_YOU);
  whoInput.placeholder = t('s9typeone');

  return {
    view,
    draw,
    enter: startLoading,
    translate() {
      whoInput.placeholder = t('s9typeone');
    },
  };
}
