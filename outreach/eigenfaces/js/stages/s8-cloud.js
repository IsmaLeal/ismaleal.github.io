/* Stage 8 · the cloud of faces, for real, with the reader in it. Told step by step.
   Stage 3 drew the cloud as a sketch; this is the data: every person at their point, a small
   oval portrait (../cloud.js). The place is three of the 200 numbers of each face.
   Step 0  the cloud: turn it, then go inside with the slider
   Step 1  its three longest sides, one at a time: the cloud turns until that side goes from
           left to right, and along it the faces change as eigenface 1, 2 or 3 says
   Step 2  the reader's face (or an example one) in the cloud, with lines to its look-alikes.
           Some of those are far away in the drawing, and strangers sit next to the reader: the
           drawing has 3 numbers and the look-alikes are found with all 200. With three other
           numbers the cloud rearranges itself, and it is the same cloud
   Step 3  free play: look for a person, tap any face, hop from look-alike to look-alike

   The figure: the cloud on its own canvas (WebGL) and, over it, one for the lines, the names and
   a strip of cards at the bottom: the person chosen and the people who look most like them.
   In every step the caption gives one instruction, and the control it names pulses. */
import { TAU, clamp, smoothStep } from '../math.js';
import {
  COLOR, openCanvas, clear, stroke, fillRect, outlineRect, arrow, label, labelWidth, pulseAt,
  textSize, isPhone,
} from '../draw.js';
import {
  byId, setVisible, setPressed, setHighlighted, pointerPosition, showKeyIdea, createSteps,
} from '../dom.js';
import { t, setText } from '../i18n.js';
import { loadFaces } from '../faces.js';
import {
  createCloud, turnAbout, combine, between, YOU, MARKS,
} from '../cloud.js';
import { you, lookalikesOf } from '../you.js';
import { drawPicture, drawName, drawPerson } from './s7-pictures.js';

const STEP_CLOUD = 0;
const STEP_SIDES = 1;
const STEP_YOU = 2;
const STEP_PLAY = 3;

const LOOKALIKES = 5;
const FACE_SIZE = 0.36;            // height of a face, in the units of the cloud
const FAR = 15;                    // the distance of the camera with the slider at its start …
const NEAR = 1.6;                  // … and at its end
const NEAREST_FLIGHT = 3.2;         // going to somebody, the camera stays between these two
const FARTHEST_FLIGHT = 11;         // distances, far enough to see their look-alikes too
const CLEAR_SHARE = 0.72;          // people nearer the camera than this share of the distance
                                   // of the person chosen are not drawn
const TURN_PER_PIXEL = 0.006;      // radians
const DRIFT = 0.07;                // radians per second that the cloud turns by itself
const REST_SECONDS = 5;            // after the reader touches it, the cloud waits this long
const ENOUGH_TURN = 0.8;           // radians of dragging before the caption goes on
const INSIDE_ZOOM = 55;            // the slider from here on counts as "inside"
const TAP_REACH = 6;               // px: a press that moves less than this is a tap
const NUMBERS_TO_DRAW = 40;        // the three other numbers come from the first this many
const CARD_SHAPE = 0.8;            // width / height of a card
const PAD = 10;

/* The turn that lays each of the three sides from left to right. */
const SIDE_TURNS = [
  [0, 0, 0, 1], [-0.5, -0.5, -0.5, 0.5], [0, Math.SQRT1_2, 0, Math.SQRT1_2],
];

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

export default function setup() {
  const view = openCanvas('c8');
  const { ctx, element: canvas } = view;
  const cloud = createCloud(byId('c8cloud'));

  const keyIdea = byId('s8key');
  const statusElement = byId('s8st');
  const zoomControl = byId('s8zooml');
  const zoomSlider = byId('s8zoom');
  const sideButtons = [byId('s8side1'), byId('s8side2'), byId('s8side3')];
  const otherButton = byId('s8other');
  const firstButton = byId('s8first');
  const whoControl = byId('s8whol');
  const whoInput = byId('s8who');
  const randomButton = byId('s8random');
  const meButton = byId('s8me');

  let faces = null;
  let started = false;
  let failed = false;
  let wanted = { turn: SIDE_TURNS[0], target: [0, 0, 0], zoom: 0 };   // where the camera goes
  let zoomShown = 0;         // where the slider's zoom has got to, on its way to wanted.zoom
  let turned = 0;            // radians the reader has turned the cloud
  let wentInside = false;
  let side = -1;             // step 1: the side on show, 0 to 2; -1 before the first
  const sidesSeen = new Set();
  let trio = [0, 1, 2];
  let otherTrios = 0;        // step 2: how many times the reader asked for other numbers
  let example = null;        // a face for when the reader has given none; see faceOfYou
  let shownYou = null;       // the face that the cloud has as the reader's
  let chosen = null;         // whose look-alikes are on show: a person index, YOU or null
  let nearby = [];           // their look-alikes: [{ index, person }]
  let strangers = 0;         // people nearer the reader in the drawing than the first look-alike
  let resting = 0;           // seconds until the cloud turns by itself again
  const pointers = new Map();   // the fingers on the canvas: id → [x, y]
  let pressedAt = null;      // where a press that may be a tap began
  let cards = [];            // where the last frame drew the cards, for the pointer

  /* ---------- who is who ---------- */

  /* The reader's face, or an example. */
  function faceOfYou() {
    return you.face || example;
  }

  function nameOf(who) {
    if (who !== YOU) return faces.people[who].name;
    const face = faceOfYou();
    return face.example ? face.example.name : t('s8you');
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
    return 100 * Math.log(distance / FAR) / Math.log(NEAR / FAR);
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

  /* What the reader should do next: 'turn' (on the figure), 'zoom', 'side0' … 'side2',
     'other', 'who', 'next', or ''. */
  function nextAction(step) {
    if (!faces) return '';
    if (step === STEP_CLOUD) {
      if (turned < ENOUGH_TURN) return 'turn';
      return wentInside ? 'next' : 'zoom';
    }
    if (step === STEP_SIDES) {
      const unseen = [0, 1, 2].find((index) => !sidesSeen.has(index));
      return unseen === undefined ? 'next' : `side${unseen}`;
    }
    if (step === STEP_YOU) return otherTrios > 0 ? 'next' : 'other';
    return chosen === null || chosen === YOU ? 'who' : '';
  }

  function captionOf(step) {
    if (!faces) return '';
    const action = nextAction(step);
    if (step === STEP_CLOUD) {
      if (action === 'turn') return t('s8c0')(cloud.people().length);
      return t(action === 'zoom' ? 's8c0b' : 's8c0c');
    }
    if (step === STEP_SIDES) return t(side < 0 ? 's8c1' : ['s8c1a', 's8c1b', 's8c1c'][side]);
    if (step === STEP_YOU) {
      if (otherTrios > 0) return t('s8c2b')(trio.map((k) => k + 1));
      const face = faceOfYou();
      const name = face.example ? face.example.name : '';
      return t(strangers > 0 ? 's8c2' : 's8c2none')(name, strangers, nearby[0].person.name);
    }
    return t(chosen === null || chosen === YOU ? 's8c3' : 's8c3b');
  }

  function showGuidance(step) {
    const action = nextAction(step);
    setHighlighted(zoomControl, action === 'zoom');
    sideButtons.forEach((button, index) => {
      setHighlighted(button, action === `side${index}`);
      setPressed(button, side === index);
    });
    setHighlighted(otherButton, action === 'other');
    setHighlighted(whoControl, action === 'who');
    setHighlighted(steps.nextButton, action === 'next' || (action === '' && steps.isLast()));
    const usual = trio.join() === '0,1,2';
    firstButton.disabled = usual;
    firstButton.classList.toggle('unused', usual);   // a phone leaves it out
    meButton.classList.toggle('unused', chosen === YOU);

    let idea = '';
    if (step === STEP_CLOUD && action === 'next') idea = 's8k0';
    if (step === STEP_SIDES && action === 'next') idea = 's8k1';
    if (step === STEP_YOU && action === 'next') idea = 's8k2';
    if (step === STEP_PLAY) idea = 's8k3';
    showKeyIdea(keyIdea, idea);
  }

  function showStatus(step) {
    if (!faces) setText(statusElement, failed ? 's8nodata' : 'loading');
    else if (step >= STEP_YOU && faceOfYou().example) setText(statusElement, 's8noface');
    else setText(statusElement, '');
  }

  /* Everything in its place for a step. */
  function arrange(step, previousStep) {
    if (step <= STEP_SIDES) {
      showYou(null);
      choose(null);
      wanted.target = [0, 0, 0];
      wanted.zoom = 0;
      side = -1;
      backToFirstTrio();
      return;
    }
    showYou(faceOfYou());
    if (step === STEP_YOU) {
      otherTrios = 0;
      backToFirstTrio();
    }
    if (step === STEP_YOU || previousStep !== STEP_YOU) choose(YOU);
  }

  const steps = createSteps('s8', STEP_PLAY, (step, previousStep) => {
    for (const button of sideButtons) setVisible(button, step === STEP_SIDES);
    setVisible(otherButton, step >= STEP_YOU);
    for (const control of [firstButton, whoControl, randomButton, meButton]) {
      setVisible(control, step === STEP_PLAY);
    }
    if (faces) arrange(step, previousStep);
  });

  function showSide(index) {
    side = index;
    sidesSeen.add(index);
    wanted = { turn: SIDE_TURNS[index], target: [0, 0, 0], zoom: 0 };
  }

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

  function setZoom(zoom) {
    wanted.zoom = clamp(zoom, 0, 100);
    if (wanted.zoom >= INSIDE_ZOOM) wentInside = true;
  }

  /* Turns the cloud as if the reader's hand were on it: across and down, in radians. */
  function turnBy(across, down) {
    const turn = combine(turnAbout([0, 1, 0], across), turnAbout([1, 0, 0], down));
    wanted.turn = combine(turn, wanted.turn);
    cloud.camera.turn = combine(turn, cloud.camera.turn);
  }

  function moveCamera(dt) {
    const { camera } = cloud;
    resting = Math.max(0, resting - dt);
    const aligned = steps.step === STEP_SIDES && side >= 0;
    if (!calm.matches && !aligned && resting === 0 && pointers.size === 0) turnBy(DRIFT * dt, 0);

    // the camera looks at whoever is chosen, also while the cloud glides
    if (chosen !== null) wanted.target = cloud.placeOf(chosen);
    const share = calm.matches ? 1 : 1 - Math.exp(-3.2 * dt);
    camera.turn = between(camera.turn, wanted.turn, share);
    camera.target = camera.target.map((value, i) => value + (wanted.target[i] - value) * share);
    camera.lift += ((chosen === null ? 0 : liftOverCards()) - camera.lift) * share;
    zoomShown += (wanted.zoom - zoomShown) * share;
    camera.distance = FAR * (NEAR / FAR) ** (zoomShown / 100);
    const shown = String(Math.round(wanted.zoom));
    if (zoomSlider.value !== shown) zoomSlider.value = shown;
  }

  function clearance() {
    return chosen === null ? 0 : CLEAR_SHARE * cloud.camera.distance;
  }

  /* ---------- pointer: one finger turns, two come nearer, a tap chooses ---------- */

  function fingerGap() {
    const [[ax, ay], [bx, by]] = [...pointers.values()];
    return Math.max(10, Math.hypot(ax - bx, ay - by));
  }

  function cardAt(x, y) {
    return cards.find((card) => (
      x >= card.x && x <= card.x + card.width && y >= card.y && y <= card.y + card.height));
  }

  function onPointerDown(event) {
    if (!faces) return;
    const spot = pointerPosition(canvas, event);
    pointers.set(event.pointerId, spot);
    pressedAt = pointers.size === 1 ? spot : null;
    canvas.setPointerCapture(event.pointerId);
    resting = REST_SECONDS;
    event.preventDefault();
  }

  function onPointerMove(event) {
    const [x, y] = pointerPosition(canvas, event);
    const before = pointers.get(event.pointerId);
    if (!before) {
      if (faces) canvas.style.cursor = cardAt(x, y) ? 'pointer' : 'grab';
      return;
    }
    resting = REST_SECONDS;
    if (pressedAt && Math.hypot(x - pressedAt[0], y - pressedAt[1]) < TAP_REACH) return;
    pressedAt = null;
    if (pointers.size === 2) {
      const gap = fingerGap();
      pointers.set(event.pointerId, [x, y]);
      setZoom(wanted.zoom + 100 * Math.log(fingerGap() / gap) / Math.log(FAR / NEAR));
      return;
    }
    pointers.set(event.pointerId, [x, y]);
    canvas.style.cursor = 'grabbing';
    if (steps.step === STEP_SIDES) side = -1;
    const [across, down] = [(x - before[0]) * TURN_PER_PIXEL, (y - before[1]) * TURN_PER_PIXEL];
    turned += Math.hypot(across, down);
    turnBy(across, down);
  }

  function onPointerRelease(event) {
    pointers.delete(event.pointerId);
    const press = pressedAt;
    pressedAt = null;
    if (!press || event.type === 'pointercancel' || steps.step !== STEP_PLAY) return;
    const card = cardAt(...press);
    const who = card ? card.who : cloud.pick(...press, FACE_SIZE, clearance());
    if (who !== null) choose(who);
  }

  /* On a trackpad, pinching arrives as a wheel with Ctrl; the plain wheel scrolls the page. */
  function onWheel(event) {
    if (!event.ctrlKey || !faces) return;
    event.preventDefault();
    resting = REST_SECONDS;
    setZoom(wanted.zoom - event.deltaY * 0.4);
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
    if (person && person.index !== chosen) choose(person.index);
  }

  function chooseAnyone() {
    const known = [...faces.mystery, ...faces.samples].map(({ index }) => index)
      .filter((index) => index !== chosen && faces.people[index].usable);
    choose(known[Math.floor(Math.random() * known.length)]);
  }

  /* ---------- drawing ---------- */

  /* A label on a dark band, so that it reads over the faces. (x, y): its middle, its baseline. */
  function drawBand(text, x, y, size, color) {
    const width = labelWidth(ctx, text, size);
    const height = textSize(size);
    const left = clamp(x - width / 2, PAD, Math.max(PAD, view.width - PAD - width));
    fillRect(ctx, left - 6, y - height * 0.95, width + 12, height * 1.35, COLOR.bg, 0.8);
    label(ctx, text, left, y, { size, color, alpha: 1 });
  }

  /* Which three numbers give the place, in a corner. */
  function drawTrio() {
    const line = textSize(13) + 4;
    const text = t('s8trio')(trio.map((k) => k + 1));
    drawBand(text, 0, line, 13, COLOR.curve);
    const times = Math.round(enlargement());
    if (times > 1) drawBand(t('s8enlarged')(times), 0, 2 * line + 4, 13, COLOR.ink);
  }

  /* The mean face at one end (-1 or 1) of a side: only that number changes. */
  const endFaces = new Map();
  function endFace(k, end) {
    const key = `${k},${end}`;
    if (!endFaces.has(key)) {
      const coords = new Float32Array(faces.count);
      coords[k] = 2.5 * end * faces.spread[k];
      endFaces.set(key, faces.faceFrom(coords));
    }
    return endFaces.get(key);
  }

  /* Step 1: the side on show, an arrow through the middle of the cloud, from left to right. */
  function drawSide() {
    const reach = 2.6 * faces.spread[side];
    const end = [0, 1, 2].map((axis) => (axis === side ? reach : 0));
    const [a, b] = [cloud.project(end.map((value) => -value)), cloud.project(end)];
    if (!a || !b) return;
    stroke(ctx, { color: COLOR.bg, width: 6, alpha: 0.55, cap: 'round' }, () => {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    });
    arrow(ctx, a.x, a.y, b.x, b.y, COLOR.a3, 2.4);
    // the mean face taken to both ends of the side
    const size = clamp(view.width * 0.13, 58, 110);
    for (const [which, x] of [[-1, PAD], [1, view.width - PAD - size]]) {
      const top = view.height - size / CARD_SHAPE - PAD;
      drawPicture(ctx, endFace(side, which), faces, x, top, size, size / CARD_SHAPE);
      outlineRect(ctx, x, top, size, size / CARD_SHAPE, { color: COLOR.a3, width: 2 });
    }
    drawBand(t('s8sidename')(side + 1), view.width / 2, view.height - 12, 15, COLOR.a3);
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
    drawBand(nameOf(chosen), centre.x, centre.y + FACE_SIZE * centre.unit * 0.68 + textSize(14),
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
    label(ctx, t('s8alike'), left + slot + (slot - width) / 2, top - 9,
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

  function drawDragHint() {
    const x = view.width / 2;
    const y = view.height - 32;
    const sway = calm.matches ? 0 : 26 * Math.sin(steps.seconds * 2);
    drawBand(t('s8dragme'), x, y, 15, COLOR.a1);
    stroke(ctx, { color: COLOR.a1, width: 2, alpha: 0.5 + 0.5 * pulseAt(steps.seconds) }, () => {
      ctx.arc(x + sway, y + 18, 6, 0, TAU);
    });
  }

  function draw(dt) {
    steps.seconds += dt;
    const { step } = steps;
    clear(view);
    cards = [];
    if (!cloud) {
      steps.say(t('s8nowebgl'));
      return;
    }
    if (faces && step >= STEP_YOU && faceOfYou() !== shownYou) {   // a new photo in stage 7
      showYou(faceOfYou());
      choose(YOU);
    }
    steps.say(captionOf(step));
    showGuidance(step);
    showStatus(step);
    if (!faces) return;
    moveCamera(dt);
    const light = smoothStep(steps.seconds + (step > 0 ? 1 : 0));   // out of the dark
    cloud.draw(dt, { size: FACE_SIZE, light, dim: chosen === null ? 1 : 0.5, clear: clearance() });
    drawTrio();
    if (step === STEP_CLOUD && nextAction(step) === 'turn') drawDragHint();
    if (step === STEP_SIDES && side >= 0) drawSide();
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
    arrange(steps.step, -1);
  }

  function startLoading() {
    if (!cloud || (started && !failed)) return;
    started = true;
    failed = false;
    loadFaces().then(useFaces, () => { failed = true; });
  }

  zoomSlider.addEventListener('input', () => {
    resting = REST_SECONDS;
    setZoom(Number(zoomSlider.value));
  });
  sideButtons.forEach((button, index) => button.addEventListener('click', () => {
    if (faces) showSide(index);
  }));
  otherButton.addEventListener('click', () => { if (faces) otherNumbers(); });
  firstButton.addEventListener('click', () => { if (faces) backToFirstTrio(); });
  whoInput.addEventListener('input', useTypedName);
  whoInput.addEventListener('change', useTypedName);
  whoInput.addEventListener('focus', () => whoInput.select());
  randomButton.addEventListener('click', () => { if (faces) chooseAnyone(); });
  meButton.addEventListener('click', () => { if (faces) choose(YOU); });
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerRelease);
  canvas.addEventListener('pointercancel', onPointerRelease);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.style.touchAction = 'none';   // a finger turns the cloud, it does not scroll the page

  steps.goTo(STEP_CLOUD);
  whoInput.placeholder = t('s7typeone');

  return {
    view,
    draw,
    enter: startLoading,
    translate() {
      whoInput.placeholder = t('s7typeone');
    },
  };
}
