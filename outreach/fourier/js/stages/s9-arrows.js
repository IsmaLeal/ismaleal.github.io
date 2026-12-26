/* Stage 9 · a drawing is a sum of turning arrows, told step by step.
   Step 0  the reader draws something in one stroke
   Step 1  arrows that turn, one at the tip of another, draw it again: the reader adds arrows,
           longest first, and watches the drawing appear
   Step 2  the pencil goes to and fro and up and down: two waves, one for each ear, so the
           drawing can be heard; the slider still adds and removes arrows

   What leads: the figure in step 0; in step 1 the slider, then "next"; in step 2 "listen",
   then the arrow to the next stage.

   The mathematics (finding the arrows, adding them up) is in ../arrows.js. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, openCanvas, onComputer, clear, stroke, outlineRect, penStroke, pencilLine, arrow, dot, label, textSize,
  pulseAt,
} from '../draw.js';
import {
  byId, setVisible, setPressed, setQuiet, pointerPosition, showKeyIdea, createSteps, boxOf, fromBox,
} from '../dom.js';
import { t, setText } from '../i18n.js';
import { startTwoEars } from '../audio.js';
import {
  LAP_POINTS, evenLap, arrowsOfLap, lapOfArrows, turnArrow, likenessOfLaps, wavesOfArrows,
} from '../arrows.js';

const STEP_DRAW = 0;
const STEP_ADD = 1;
const STEP_HEAR = 2;

/* The slider has one stop per entry: how many arrows. */
const ARROW_COUNTS = [1, 2, 3, 4, 6, 8, 12, 20, 35, 60, 100, 200, 400, 1000];
/* How alike the two drawings are, from 0 to 1, in the words of the caption: the caption uses the
   first of these that the likeness does not reach. */
const LIKENESS_LEVELS = [0.9, 0.96, 0.99];
const ALIKE_LEVEL = 1;            // from this level on, the caption sends the reader on

const SECONDS_PER_LAP = 9;
const SHORTEST_STROKE = 60;       // px: a stroke shorter than this is not a drawing
const POINT_EVERY = 2;            // px between the points kept of the reader's stroke
const MOST_ARROWS_DRAWN = 120;    // the arrows after these are shorter than a pixel, or nearly
const SMALLEST_HEAD = 14;         // px: a shorter arrow is drawn as a line
const PATH_POINTS = 2048;         // points of a lap that are drawn
const DEFAULT_POINTS = 720;       // points of the drawing made for a reader who goes on without drawing

const SOUND_HERTZ = 110;          // laps per second when the drawing sounds
const SOUND_HARMONICS = 100;      // up to 11 kHz

export default function setup() {
  const view = openCanvas('c9');
  const { ctx, element: canvas } = view;

  const keyIdea = byId('s9key');
  const countControl = byId('s9waves');
  const countSlider = byId('s9n');
  const countReadout = byId('s9count');
  const listenButton = byId('s9snd');
  const redrawButton = byId('s9redraw');

  let strokePoints = null;    // step 0, while the reader draws: [[x, y], …] in px
  let tooShort = false;       // the last stroke was too short
  let lap = null;             // the drawing: see evenLap in ../arrows.js
  let found = null;           // its arrows: see arrowsOfLap
  let drawn = null;           // the lap that the arrows chosen draw
  let likeness = 0;           // how alike `drawn` and `lap` are, from 0 to 1
  let arrowCount = ARROW_COUNTS[0];
  let countTouched = false;   // has the reader moved the slider with this drawing?
  let along = 0;              // how far round the drawing the arrows are, from 0 to 1
  let lapDone = false;        // have the arrows gone all the way round yet?
  let sound = null;           // the drawing as sound, while it plays
  let listened = false;

  /* ---------- the drawing and its arrows ---------- */

  function setArrowCount(count) {
    arrowCount = count;
    countSlider.value = ARROW_COUNTS.indexOf(count);
    countReadout.textContent = count;
    if (!found) return;
    drawn = lapOfArrows(found, arrowCount);
    likeness = likenessOfLaps(drawn, lap);
    if (sound) sound.setWaves(...soundWaves());
  }

  /* Takes this closed line as the drawing. y grows upwards. before: the step as it was before the stroke. */
  function takeDrawing(xs, ys, before) {
    const newLap = evenLap(xs, ys);
    if (!newLap) return;
    lap = newLap;
    found = arrowsOfLap(lap);
    countTouched = false;
    listened = false;
    along = 0;
    lapDone = false;
    setArrowCount(ARROW_COUNTS[0]);
    steps.jump(STEP_ADD, before);
  }

  function likenessLevel() {
    const level = LIKENESS_LEVELS.findIndex((reached) => likeness < reached);
    return level < 0 ? LIKENESS_LEVELS.length : level;
  }

  /* ---------- sound ---------- */

  /* The two waves of the drawing, as loud as fits: the furthest the pencil goes from the centre is 1. */
  function soundWaves() {
    let furthest = 1e-9;
    for (let i = 0; i < LAP_POINTS; i++) {
      furthest = Math.max(
        furthest,
        Math.abs(drawn.xs[i] - found.centre[0]),
        Math.abs(drawn.ys[i] - found.centre[1]),
      );
    }
    const { sideways, upwards } = wavesOfArrows(found, arrowCount, SOUND_HARMONICS);
    for (const { cosines, sines } of [sideways, upwards]) {
      for (let n = 0; n <= SOUND_HARMONICS; n++) {
        cosines[n] /= furthest;
        sines[n] /= furthest;
      }
    }
    return [sideways, upwards];
  }

  function showListenButton() {
    setPressed(listenButton, sound !== null);
    setText(listenButton, sound ? 'stop' : 'listen');
  }

  function stopSound() {
    if (sound) sound.stop();
    sound = null;
    showListenButton();
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'draw' (on the figure), 'slider', 'next', 'listen', or ''
     when the stage is done. */
  function nextAction() {
    const step = steps.step;
    if (step === STEP_DRAW) return 'draw';
    if (step === STEP_ADD) return countTouched && likenessLevel() >= ALIKE_LEVEL ? 'next' : 'slider';
    return listened ? '' : 'listen';
  }

  /* The lead, the controls and the key idea of this moment. Called every frame. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction();
    steps.lead({ slider: countControl, next: steps.nextButton, listen: listenButton }[action] || null);

    const sliderShown = step === STEP_ADD || (step === STEP_HEAR && listened);
    setVisible(countControl, sliderShown);
    setVisible(countReadout, sliderShown);
    setQuiet(countControl, step === STEP_HEAR);
    setQuiet(countReadout, step === STEP_HEAR);
    setVisible(listenButton, step === STEP_HEAR);
    setVisible(redrawButton, step === STEP_HEAR && listened);

    let idea = '';
    if (step === STEP_ADD && action === 'next') idea = 's9k1';
    if (step === STEP_HEAR && listened) idea = 's9k2';
    showKeyIdea(keyIdea, idea);
  }

  function showCaption() {
    const step = steps.step;
    let text = t(tooShort ? 's9c0short' : 's9c0');
    if (step === STEP_ADD) text = countTouched ? t('s9c1n')(arrowCount, likenessLevel()) : t('s9c1');
    if (step === STEP_HEAR) text = listened ? `${t('s9c2ok')} ${t('godown')}` : t('s9c2');
    steps.say(text);
  }

  const steps = createSteps('s9', STEP_HEAR, (step) => {
    stopSound();
    strokePoints = null;
    tooShort = false;
    // while drawing, a finger that moves up or down must draw, not scroll the page
    canvas.style.touchAction = step === STEP_DRAW ? 'none' : '';
    canvas.style.cursor = step === STEP_DRAW ? 'crosshair' : '';
    showGuidance();
  }, (step) => {
    if (step === STEP_DRAW) return;
    if (!lap) {   // the reader has drawn nothing: a flower of five petals is the drawing
      const xs = [];
      const ys = [];
      for (let i = 0; i < DEFAULT_POINTS; i++) {
        const angle = TAU * i / DEFAULT_POINTS;
        const reach = 1 + 0.45 * Math.cos(5 * angle);
        xs.push(reach * Math.cos(angle));
        ys.push(reach * Math.sin(angle));
      }
      lap = evenLap(xs, ys);
      found = arrowsOfLap(lap);
    }
    if (step === STEP_ADD) {   // as a new drawing begins: one arrow, at the start of its lap
      countTouched = false;
      along = 0;
      lapDone = false;
      setArrowCount(ARROW_COUNTS[0]);
    }
    if (step === STEP_HEAR) listened = false;
  });

  steps.remembers({
    get: () => ({
      tooShort, lap: boxOf(lap), arrowCount, countTouched, listened, sounding: sound !== null,
      quiet: { found: boxOf(found), along, lapDone },
    }),
    set({ quiet, ...kept }) {
      if (!kept.sounding) stopSound();
      strokePoints = null;
      ({ tooShort, countTouched, listened } = kept);
      ({ along, lapDone } = quiet);
      lap = fromBox(kept.lap);
      found = fromBox(quiet.found);
      setArrowCount(kept.arrowCount);
      showCaption();
      showGuidance();
    },
  });

  /* ---------- pointer: the reader draws ---------- */

  canvas.addEventListener('pointerdown', (event) => {
    if (steps.step !== STEP_DRAW || strokePoints) return;   // a second finger does not start again
    strokePoints = [pointerPosition(canvas, event)];
    canvas.setPointerCapture(event.pointerId);   // the stroke goes on outside the canvas
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!strokePoints || !event.isPrimary) return;
    const [x, y] = pointerPosition(canvas, event);
    const [lastX, lastY] = strokePoints[strokePoints.length - 1];
    if (Math.hypot(x - lastX, y - lastY) >= POINT_EVERY) strokePoints.push([x, y]);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!strokePoints || !event.isPrimary) return;
    const points = strokePoints;
    strokePoints = null;
    const before = steps.now();
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    }
    tooShort = length < SHORTEST_STROKE;
    if (!tooShort) takeDrawing(points.map(([x]) => x), points.map(([, y]) => -y), before);
  });
  canvas.addEventListener('pointercancel', () => { strokePoints = null; });

  /* ---------- drawing ---------- */

  function drawSheet() {
    const { width, height } = view;
    if (!strokePoints) {
      const pulse = pulseAt(steps.seconds);
      const sheetWidth = Math.min(width - 24, onComputer() ? Infinity : height * 1.2);
      const sheetHeight = onComputer() ? height - 12 : height * 0.86;
      outlineRect(ctx, (width - sheetWidth) / 2, (height - sheetHeight) / 2, sheetWidth, sheetHeight, {
        color: COLOR.a1, alpha: 0.3 + 0.5 * pulse, width: 1.6, dash: [7, 6],
      });
      label(ctx, t('s9here'), width / 2, height / 2, { size: 17, align: 'center', color: COLOR.a1 });
      return;
    }
    const [startX, startY] = strokePoints[0];
    const [endX, endY] = strokePoints[strokePoints.length - 1];
    penStroke(ctx, strokePoints.map(([x]) => x), strokePoints.map(([, y]) => y), COLOR.curve, 3.4);
    // a lap has to end where it began: the line that will close the drawing
    pencilLine(ctx, endX, endY, startX, startY, COLOR.ink, 0.45);
  }

  /* Where the drawing goes in the upper `areaHeight` px of the figure, as large as fits:
     x(value) and y(value) turn a point of the lap into px; scale is px per unit. */
  function placeIn(areaHeight) {
    const { width } = view;
    const halfWidth = Math.max(1e-9, ...lap.xs);    // the drawing is centred on (0, 0)
    const halfHeight = Math.max(1e-9, ...lap.ys);
    const share = onComputer() ? 0.48 : 0.43;       // of the room, from its middle to each side
    const scale = Math.min(width * share / halfWidth, areaHeight * share / halfHeight);
    return {
      scale,
      x: (value) => width / 2 + scale * value,
      y: (value) => areaHeight / 2 - scale * value,
    };
  }

  /* The drawing as the reader made it, faint. */
  function drawOriginal(place) {
    stroke(ctx, { color: COLOR.ink, alpha: 0.38, width: 1.2, join: 'round' }, () => {
      for (let i = 0; i < LAP_POINTS; i += LAP_POINTS / PATH_POINTS) {
        const x = place.x(lap.xs[i]);
        const y = place.y(lap.ys[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    });
  }

  /* What the arrows have drawn: this lap up to the tip and, fainter, what is left of the lap before. */
  function drawTrace(place) {
    const stride = LAP_POINTS / PATH_POINTS;
    const tip = Math.floor(along * PATH_POINTS);
    const drawPart = (first, last, alpha) => {
      const xs = [];
      const ys = [];
      for (let i = first; i <= last; i++) {
        const index = (i * stride) % LAP_POINTS;
        xs.push(place.x(drawn.xs[index]));
        ys.push(place.y(drawn.ys[index]));
      }
      penStroke(ctx, xs, ys, COLOR.curve, 3, alpha);
    };
    if (lapDone) drawPart(tip, PATH_POINTS, 0.5);
    drawPart(0, tip, 1);
  }

  /* The arrows, one at the tip of another, each with the circle its tip goes round. */
  function drawArrows(place) {
    let [x, y] = found.centre;
    found.arrows.slice(0, arrowCount).forEach((one, index) => {
      const [stepX, stepY] = turnArrow(one, along);
      const length = place.scale * Math.hypot(stepX, stepY);
      if (index < MOST_ARROWS_DRAWN && length > 0.7) {
        const fromX = place.x(x);
        const fromY = place.y(y);
        const toX = place.x(x + stepX);
        const toY = place.y(y + stepY);
        if (length > 3) {
          stroke(ctx, { color: COLOR.ink, alpha: 0.2, width: 1 }, () => ctx.arc(fromX, fromY, length, 0, TAU));
        }
        if (length > SMALLEST_HEAD) {
          arrow(ctx, fromX, fromY, toX, toY, COLOR.a1, 1.8);
        } else {
          stroke(ctx, { color: COLOR.a1, alpha: 0.9, width: 1.3 }, () => {
            ctx.moveTo(fromX, fromY);
            ctx.lineTo(toX, toY);
          });
        }
      }
      x += stepX;
      y += stepY;
    });
    dot(ctx, place.x(x), place.y(y), 4.5, COLOR.curve);
  }

  /* Step 2: one lap of the pencil as two waves, one under the other: to and fro, and up and down.
     A dot goes along each with the tip of the arrows. */
  function drawWaves(top) {
    const { width, height } = view;
    const left = 16;
    const right = width - 20;
    const rowHeight = (height - top) / 2;
    const nameHeight = textSize(13);
    const rows = [
      { name: 's9side', values: drawn.xs, rest: found.centre[0], color: COLOR.a2 },
      { name: 's9up', values: drawn.ys, rest: found.centre[1], color: COLOR.a3 },
    ];
    rows.forEach(({ name, values, rest, color }, row) => {
      const rowTop = top + rowHeight * row;
      const tall = (rowHeight - nameHeight - 12) / 2;
      const middle = rowTop + nameHeight + 6 + tall;
      const yOf = (value) => middle - tall * clamp(value - rest, -1.2, 1.2) / 1.2;
      label(ctx, t(name), left, rowTop + nameHeight, { size: 13, color, alpha: 0.95 });
      pencilLine(ctx, left, middle, right, middle, COLOR.ink, 0.3);
      stroke(ctx, { color, width: 2, join: 'round' }, () => {
        const count = Math.round(right - left);
        for (let i = 0; i <= count; i++) {
          const y = yOf(values[Math.floor(LAP_POINTS * i / count) % LAP_POINTS]);
          if (i === 0) ctx.moveTo(left + i, y);
          else ctx.lineTo(left + i, y);
        }
      });
      const valueNow = values[Math.floor(LAP_POINTS * along) % LAP_POINTS];
      dot(ctx, left + (right - left) * along, yOf(valueNow), 4.5, color);
    });
  }

  function draw(dt) {
    steps.seconds += dt;
    showCaption();
    showGuidance();
    clear(view);
    if (steps.step === STEP_DRAW) {
      drawSheet();
      return;
    }
    along += dt / SECONDS_PER_LAP;
    if (along >= 1) {
      along -= 1;
      lapDone = true;
    }
    const drawingHeight = steps.step === STEP_HEAR ? view.height * 0.58 : view.height;
    const place = placeIn(drawingHeight);
    drawOriginal(place);
    drawTrace(place);
    drawArrows(place);
    if (steps.step === STEP_HEAR) drawWaves(drawingHeight);
  }

  /* ---------- start ---------- */

  countSlider.max = ARROW_COUNTS.length - 1;
  countSlider.addEventListener('input', () => {
    countTouched = true;
    lapDone = true;   // the whole of the new drawing is seen at once
    setArrowCount(ARROW_COUNTS[Number(countSlider.value)]);
  });
  listenButton.addEventListener('click', () => {
    if (sound) {
      stopSound();
      return;
    }
    sound = startTwoEars(SOUND_HERTZ, ...soundWaves());
    listened = true;
    showListenButton();
  });
  redrawButton.addEventListener('click', () => steps.jump(STEP_DRAW));

  setArrowCount(ARROW_COUNTS[0]);
  steps.goTo(STEP_DRAW);

  return {
    view,
    draw,
    done: () => steps.step === STEP_HEAR && listened,
    leave() {   // the deck has already stopped the sound
      sound = null;
      showListenButton();
    },
    translate() {
      showListenButton();
      showCaption();
    },
  };
}
