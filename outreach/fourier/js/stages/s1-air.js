/* Stage 1 · the air vibrates, and what the graph of a wave means. Told step by step:
     0  the air vibrates between the vocal cords and the ear
     1  a few columns of air, at rest
     2  the graph: every column has moved 0
     3  one column moves to the right, and its point goes up
     4  the reader drags that column both ways
     5  the reader places every column so that its point lands in a circle
     6  that was one instant of a note: the points join into a curve
     7  the air vibrates again, now with its graph
   What leads: "next" in the steps the story tells by itself; the figure in steps 4 and 5;
   the arrow to the next stage in the last step. */
import { TAU, clamp, smoothStep } from '../math.js';
import {
  COLOR, openCanvas, onComputer, clear, stroke, outlineRect, penCurve, pencilLine, arrow, dot, label, axes,
  directionLabels, pulseAt,
} from '../draw.js';
import { byId, setVisible, pointerPosition, showKeyIdea, createSteps } from '../dom.js';
import { t, setText } from '../i18n.js';
import { makeAirParticles, NARROW_SCREEN } from '../physics.js';
import { EAR_SWING, drawEar } from '../ear.js';

const STEP = {
  VIBRATING: 0, AT_REST: 1, GRAPH: 2, ONE_MOVES: 3, DRAG_ONE: 4, PLACE_ALL: 5, CURVE: 6, MOVING: 7,
};
const LAST_STEP = STEP.MOVING;

/* The columns of big particles. Their displacements are measured in spacings:
   1 = the distance between two neighbouring columns at rest. */
const MAX_COLUMNS = 7;             // a narrow screen shows 5
const ROWS_PER_COLUMN = 7;         // particles in one column
const LEAD_COLUMN = 2;             // the column that moves first (steps 3 and 4)
const WAVE_AMPLITUDE = 0.42;       // spacings: largest displacement in the wave
const MAX_DRAG = 0.45;             // spacings: how far the reader can drag a column
const TOLERANCE = 0.1;             // spacings: a point this close to its circle counts as in it
const SEEN_DIRECTION = 0.15;       // spacings: a drag this far to one side counts as tried (step 4)

const WAVELENGTH = 0.7;                 // as a fraction of the width of the air
const ANGULAR_FREQUENCY = TAU * 0.55;   // radians per second, of the wave as drawn
const AIR_TOP = 34;                     // px from the top of the canvas to the air

/* ---------- the stage ---------- */

export default function setup() {
  const view = openCanvas('c1');
  const { ctx, element: canvas } = view;
  const particles = makeAirParticles(46, 7, 7);

  const keyIdea = byId('s1key');
  const playButton = byId('s1play');
  const slowMotion = byId('s1slow');
  const slowMotionSlider = byId('s1speed');
  const againButton = byId('s1again');

  const shifts = new Array(MAX_COLUMNS).fill(0);   // displacement of each column, in spacings
  let shiftsAtStepStart = shifts.slice();
  let waveTime = 0;             // seconds, the clock of the wave
  let playing = true;           // step 7: the wave moves
  let slowed = 0;               // step 7: how much slower, from 0; the slider itself moves before the page is told
  let touched = false;          // has the reader grabbed a column in this step?
  let seenRight = false;        // step 4: the reader has dragged the column to the right
  let seenLeft = false;
  let placedAll = false;        // step 5: the reader has placed every column; step 6 says so
  let leftAtStart = 0;          // step 5: how many columns had to be placed
  let solvedAt = -1;            // step 5: seconds into the step when every point was placed
  let grabbed = -1;             // the column being dragged, or -1
  let grabOffset = 0;           // px: pointer x minus the displacement of the grabbed column
  let layout = null;            // where things were drawn in the last frame, for the pointer

  /* ---------- the wave ---------- */

  /* Displacement, in px, of the air whose rest position is x. */
  function airShift(x) {
    const phase = layout.waveNumber * (x - layout.left) - ANGULAR_FREQUENCY * waveTime;
    return layout.amplitude * Math.sin(phase);
  }

  function columnCount() {
    return layout ? layout.columnCount : MAX_COLUMNS;
  }

  /* Where the wave puts a column, in spacings: the circle the reader aims for in step 5. */
  function target(column) {
    const position = TAU * (column + 0.5) / (columnCount() * WAVELENGTH);
    return WAVE_AMPLITUDE * Math.sin(position - ANGULAR_FREQUENCY * waveTime);
  }

  function isPlaced(column) {
    return Math.abs(shifts[column] - target(column)) < TOLERANCE;
  }

  function columnsLeft() {
    let count = 0;
    for (let column = 0; column < columnCount(); column++) {
      if (!isPlaced(column)) count++;
    }
    return count;
  }

  /* ---------- text ---------- */

  function captionOfDragOne() {
    if (seenRight && seenLeft) return t('s1c4ok');
    if (seenRight) return t('s1c4r');
    if (seenLeft) return t('s1c4l');
    return t('s1c4');
  }

  function captionOfPlaceAll() {
    if (solvedAt >= 0 || columnsLeft() === 0) return t('s1c5ok');
    // a column dragged clearly away from its circle gets a correction
    const goal = grabbed >= 0 ? target(grabbed) : 0;
    if (goal > 0.12 && shifts[grabbed] < -0.08) return t('s1c5up');
    if (goal < -0.12 && shifts[grabbed] > 0.08) return t('s1c5down');
    leftAtStart = Math.max(leftAtStart, columnsLeft());
    return t(columnsLeft() < leftAtStart ? 's1c5more' : 's1c5')(columnsLeft());
  }

  function updateText() {
    const step = steps.step;

    let idea = '';
    if (step === STEP.DRAG_ONE && seenRight && seenLeft) idea = 's1k1';
    if (step === STEP.PLACE_ALL) idea = 's1k1';
    if (step === STEP.CURVE) idea = 's1k2';
    if (step === STEP.MOVING) idea = 's1k3';
    showKeyIdea(keyIdea, idea);

    let caption = t('s1c' + step);
    if (step === STEP.DRAG_ONE) caption = captionOfDragOne();
    if (step === STEP.PLACE_ALL) caption = captionOfPlaceAll();
    if (step === STEP.CURVE && !placedAll) caption = t('s1c6given');
    if (step === LAST_STEP) caption += ' ' + t('godown');
    steps.say(caption);
    steps.lead(nextLeads() ? steps.nextButton : null);
  }

  /* Does "next" lead? In step 4, once the reader has tried both directions; in step 5, once every
     point is in its place; never in the last step. */
  function nextLeads() {
    const step = steps.step;
    if (step === STEP.DRAG_ONE) return seenRight && seenLeft;
    if (step === STEP.PLACE_ALL) return solvedAt >= 0;
    return step !== LAST_STEP;
  }

  function showPlayButton() {
    setText(playButton, playing ? 'pause' : 'play');
  }

  /* ---------- steps ---------- */

  const steps = createSteps('s1', LAST_STEP, (step, previousStep) => {
    touched = false;
    seenRight = false;
    seenLeft = false;
    solvedAt = -1;
    leftAtStart = 0;

    if (step === STEP.VIBRATING || step === STEP.GRAPH || step === STEP.ONE_MOVES) shifts.fill(0);
    if (step === STEP.DRAG_ONE) {
      shifts.fill(0);
      shifts[LEAD_COLUMN] = 0.7 * MAX_DRAG;
    }
    if (step === STEP.PLACE_ALL) {
      placedAll = false;
      waveTime = 0;   // the circles show the wave at time 0
      // coming from step 4 the lead column stays where the reader left it; coming back from
      // step 6 every column starts again from its rest position
      if (step < previousStep) shifts.fill(0);
    }
    shiftsAtStepStart = shifts.slice();

    const isLast = step === LAST_STEP;
    setVisible(playButton, isLast);
    setVisible(slowMotion, isLast);
    setVisible(againButton, isLast);
    if (isLast) {
      playing = true;
      showPlayButton();
    }
    updateText();
  }, (step) => {
    // as the last step is when first reached: the wave at its own speed
    if (step === LAST_STEP) setSlowed(0);
  });

  function setSlowed(value) {
    slowed = value;
    slowMotionSlider.value = value;
  }

  steps.remembers({
    get: () => ({
      shifts: steps.step === STEP.MOVING ? null : shifts.slice(),   // there the wave moves them
      touched, seenRight, seenLeft, placedAll, solvedAt, playing, slowed,
      quiet: { leftAtStart, waveTime },
    }),
    set({ quiet, ...kept }) {
      if (kept.shifts) kept.shifts.forEach((shift, column) => { shifts[column] = shift; });
      ({ touched, seenRight, seenLeft, placedAll, solvedAt, playing } = kept);
      ({ leftAtStart, waveTime } = quiet);
      grabbed = -1;
      setSlowed(kept.slowed);
      showPlayButton();
      updateText();
    },
  });

  againButton.addEventListener('click', () => steps.jump(0));
  slowMotionSlider.addEventListener('input', () => { slowed = parseFloat(slowMotionSlider.value); });
  playButton.addEventListener('click', () => {
    playing = !playing;
    showPlayButton();
  });

  /* ---------- dragging the columns ---------- */

  /* The column a press at (x, y) would grab, or -1. A press anywhere in the band of air counts:
     in step 4 it grabs the lead column, in step 5 the nearest one. */
  function columnAt(x, y) {
    const step = steps.step;
    if (!layout || (step !== STEP.DRAG_ONE && step !== STEP.PLACE_ALL) || solvedAt >= 0) return -1;
    if (y < layout.airTop || y > layout.airTop + layout.airHeight) return -1;
    if (step === STEP.DRAG_ONE) return LEAD_COLUMN;

    let nearest = 0;
    let nearestDistance = Infinity;
    for (let column = 0; column < layout.columnCount; column++) {
      const distance = Math.abs(x - layout.columnXs[column] - shifts[column] * layout.spacing);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = column;
      }
    }
    return nearest;
  }

  function onPointerDown(event) {
    const [x, y] = pointerPosition(canvas, event);
    const column = columnAt(x, y);
    if (column < 0) return;
    grabbed = column;
    grabOffset = x - shifts[column] * layout.spacing;
    touched = true;
    canvas.setPointerCapture(event.pointerId);   // the drag goes on outside the canvas
    canvas.style.cursor = 'grabbing';
    event.preventDefault();
  }

  function onPointerMove(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (grabbed < 0) {
      canvas.style.cursor = columnAt(x, y) >= 0 ? 'grab' : '';
      return;
    }
    const shift = clamp((x - grabOffset) / layout.spacing, -MAX_DRAG, MAX_DRAG);
    shifts[grabbed] = shift;
    if (steps.step === STEP.DRAG_ONE) {
      if (shift > SEEN_DIRECTION) seenRight = true;
      if (shift < -SEEN_DIRECTION) seenLeft = true;
    }
    updateText();
  }

  function onPointerUp() {
    if (grabbed < 0) return;
    if (steps.step === STEP.PLACE_ALL) {
      const goal = target(grabbed);
      if (Math.abs(shifts[grabbed] - goal) < TOLERANCE) shifts[grabbed] = goal;   // snaps in
      if (columnsLeft() === 0) {
        solvedAt = steps.seconds;
        placedAll = true;
      }
    }
    grabbed = -1;
    canvas.style.cursor = '';
    updateText();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  /* ---------- each frame: time, layout, motion ---------- */

  function advanceTime(dt) {
    steps.seconds += dt;
    if (steps.step === STEP.VIBRATING) waveTime += dt;
    if (steps.step === STEP.MOVING && playing) {
      waveTime += dt * (1 - slowed);
    }
  }

  /* Where everything goes: the band of air on top, between the vocal cords (left) and the ear
     (right); the graph in what is left below. */
  function computeLayout(width, height) {
    const airTop = AIR_TOP;
    // the air fills the figure until the graph needs the room under it
    let shrunk = 1;
    if (steps.step === STEP.VIBRATING) shrunk = 0;
    if (steps.step === STEP.AT_REST) shrunk = smoothStep(steps.seconds / 0.9);
    const tallest = onComputer() ? height - airTop - 26 : height * 0.78;   // 26 px: the names under it
    const airHeight = tallest + (height * 0.4 - tallest) * shrunk;
    const count = width < NARROW_SCREEN ? 5 : MAX_COLUMNS;
    const earUnit = Math.min(airHeight / 1.5, 0.14 * width);   // px per ear unit

    // The air spans [left, right]. To the right of it there must be room for the largest swing
    // of the air, then the ear (1.08 ear units wide), then a margin: `right` solves that.
    // While the throat and the ear are not drawn, the columns spread over their places too.
    let spread = 1;
    if (steps.step === STEP.VIBRATING || steps.step === STEP.MOVING) spread = 0;
    if (steps.step === STEP.AT_REST) spread = smoothStep(steps.seconds / 0.9);
    if (steps.step === STEP.CURVE) spread = 1 - smoothStep(steps.seconds / 1.2);
    const besideThroat = Math.max(70, 20 + 0.06 * width);
    const beforeEar = (width - 16 - 1.08 * earUnit + WAVE_AMPLITUDE * besideThroat / count)
      / (1 + WAVE_AMPLITUDE / count);
    const left = besideThroat + spread * (38 - besideThroat);
    const right = beforeEar + spread * (width - 40 - beforeEar);
    const spacing = (right - left) / count;
    const columnXs = [];
    for (let column = 0; column < count; column++) columnXs.push(left + (column + 0.5) * spacing);

    const graphSpace = height - airTop - airHeight - 34;
    const graphHeight = graphSpace * 0.38;
    const amplitude = WAVE_AMPLITUDE * spacing;   // px

    return {
      airTop,
      airHeight,
      earUnit,
      left,
      right,
      columnCount: count,
      columnXs,     // rest position of each column
      spacing,
      amplitude,
      waveNumber: TAU / ((right - left) * WAVELENGTH),
      graphY: airTop + airHeight + 34 + graphSpace / 2,
      graphHeight,
      graphScale: 0.9 * graphHeight / amplitude,   // the wave fills the graph
    };
  }

  /* How much the cloud of small particles moves and how visible it is. In step 1 the cloud
     calms down; in step 6 it starts to move again. */
  function cloudMotion() {
    const step = steps.step;
    const calming = step === STEP.AT_REST ? 1 - smoothStep(steps.seconds / 0.9) : 0;
    const waking = step === STEP.CURVE ? smoothStep((steps.seconds - 0.6) / 1) : 0;

    let strength = waking;   // of the wave in the cloud: 1 is the full wave, 0 is still air
    if (step === STEP.VIBRATING || step === STEP.MOVING) strength = 1;
    if (step === STEP.AT_REST) strength = calming;

    let alpha = 0.45;        // the cloud is dimmer while the columns are the subject
    if (step === STEP.VIBRATING) alpha = 0.78;
    else if (step === STEP.AT_REST) alpha = 0.3 + 0.48 * calming;
    else if (step <= STEP.PLACE_ALL) alpha = 0.3;
    else if (step === STEP.CURVE) alpha = 0.3 + 0.15 * waking;

    return { calming, strength, alpha };
  }

  /* The columns that the story moves by itself, in the steps where it does. */
  function moveColumns(calming) {
    const step = steps.step;
    const { columnXs, spacing } = layout;
    const blend = smoothStep(steps.seconds / 1.2);
    for (let column = 0; column < layout.columnCount; column++) {
      const start = shiftsAtStepStart[column];
      if (step === STEP.AT_REST) shifts[column] = calming * airShift(columnXs[column]) / spacing;
      if (step === STEP.CURVE) {
        shifts[column] = start + (airShift(columnXs[column]) / spacing - start) * blend;
      }
      if (step === STEP.MOVING) shifts[column] = airShift(columnXs[column]) / spacing;
    }
    if (step === STEP.ONE_MOVES) shifts[LEAD_COLUMN] = blend * 0.7 * MAX_DRAG;
  }

  /* ---------- drawing ---------- */

  /* The vocal cords, a plate at the left end of the air, and the ear at the right end.
     Both move with the air next to them. */
  function drawVoiceAndEar(strength) {
    const { left, right, airTop, airHeight, earUnit, amplitude } = layout;
    const labelY = Math.min(airTop + airHeight + 16, view.height - 6);

    const cordX = left - 16 + strength * airShift(left);
    stroke(ctx, { alpha: strength, color: COLOR.a1, width: 3, cap: 'round' }, () => {
      ctx.moveTo(cordX, airTop + 6);
      ctx.lineTo(cordX, airTop + airHeight - 6);
    });
    label(ctx, t('vocal'), left - 20, labelY, {
      size: 12, color: COLOR.a1, align: 'center', alpha: 0.85 * strength,
    });
    label(ctx, t('ear') + ' →', right, labelY, {
      size: 12, align: 'right', alpha: 0.7 * strength,
    });

    const umboX = right + amplitude + 6 + 0.24 * earUnit;
    const umboY = airTop + airHeight / 2 + 0.25 * earUnit;
    const swing = EAR_SWING * strength * airShift(right) / amplitude;
    drawEar(ctx, umboX, umboY, earUnit, swing, {
      alpha: strength,
      color: COLOR.ink,
      width: Math.max(1.2, 0.022 * earUnit),
      cap: 'round',
      join: 'round',
    });
  }

  function drawCloud(strength, alpha) {
    const { left, right, airTop, airHeight } = layout;
    const sparse = view.width < NARROW_SCREEN;
    for (const particle of particles) {
      if (sparse && !particle.inSparseCloud) continue;
      const restX = left + particle.u * (right - left);
      const y = airTop + particle.v * airHeight;
      dot(ctx, restX + strength * airShift(restX), y, particle.radius, COLOR.ink, alpha);
    }
  }

  /* Green once placed in its circle (step 5); pink for what the reader moves; ink otherwise. */
  function columnColor(column) {
    const step = steps.step;
    if (step === STEP.PLACE_ALL && isPlaced(column)) return COLOR.a2;
    if (step >= STEP.PLACE_ALL) return COLOR.a1;
    if (step >= STEP.ONE_MOVES && column === LEAD_COLUMN) return COLOR.a1;
    return COLOR.ink;
  }

  /* Each column: its rest position in pencil, an arrow for its displacement, its particles. */
  function drawColumns() {
    const step = steps.step;
    const { columnXs, spacing, airTop, airHeight } = layout;
    // in step 1 the columns fade in
    const alpha = step === STEP.AT_REST ? smoothStep((steps.seconds - 0.3) / 0.8) : 1;
    const arrowY = airTop - 8;

    for (let column = 0; column < layout.columnCount; column++) {
      const restX = columnXs[column];
      const shift = shifts[column] * spacing;
      const color = columnColor(column);
      pencilLine(ctx, restX, airTop - 2, restX, airTop + airHeight + 2, COLOR.ink, 0.55 * alpha);
      if (step > STEP.AT_REST && Math.abs(shift) > 3) {
        arrow(ctx, restX, arrowY, restX + shift, arrowY, color, 1.4);
      }
      const radius = column === grabbed ? 5.5 : 4.5;
      for (let row = 0; row < ROWS_PER_COLUMN; row++) {
        const y = airTop + airHeight * (0.1 + 0.8 * row / (ROWS_PER_COLUMN - 1));
        dot(ctx, restX + shift, y, radius, color, alpha);
      }
    }
  }

  /* What can be dragged: a pulsing frame around the column, and "drag me" above it.
     Step 4: on the lead column, until the reader first grabs it.
     Step 5: "drag me" on the first column that is not placed; frames on all of those until
     the reader first grabs one, then only on that first one. */
  function drawDragHints() {
    const step = steps.step;
    const { columnXs, spacing, airTop, airHeight, left, right } = layout;

    let labelled = -1;
    if (step === STEP.DRAG_ONE && !touched) labelled = LEAD_COLUMN;
    if (step === STEP.PLACE_ALL) {
      for (let column = 0; column < layout.columnCount; column++) {
        if (!isPlaced(column)) {
          labelled = column;
          break;
        }
      }
    }

    const pulse = pulseAt(steps.seconds);
    const margin = 9 + 3 * pulse;
    for (let column = 0; column < layout.columnCount; column++) {
      const alsoFramed = step === STEP.PLACE_ALL && !touched && !isPlaced(column);
      if (column !== labelled && !alsoFramed) continue;
      const x = columnXs[column] + shifts[column] * spacing;
      outlineRect(
        ctx,
        x - margin,
        airTop + airHeight * 0.04 - margin + 9,
        2 * margin,
        airHeight * 0.92 + 2 * margin - 18,
        { color: COLOR.a1, alpha: 0.35 + 0.5 * pulse, width: 1.6 },
      );
    }

    if (labelled >= 0) {
      const x = columnXs[labelled] + shifts[labelled] * spacing;
      label(ctx, '◀ ' + t('dragme') + ' ▶', clamp(x, left + 40, right - 40), airTop - 16, {
        size: 14, color: COLOR.a1, align: 'center', alpha: 0.95,
      });
    }
  }

  /* Step 5: a circle where the point of each column has to land. */
  function drawTargets() {
    const { columnXs, spacing, graphY, graphScale } = layout;
    for (let column = 0; column < layout.columnCount; column++) {
      const placed = isPlaced(column);
      const style = {
        color: placed ? COLOR.a2 : COLOR.curve,
        width: 1.6,
        dash: placed ? undefined : [3, 3],
      };
      stroke(ctx, style, () => {
        ctx.arc(columnXs[column], graphY - target(column) * spacing * graphScale, 10, 0, TAU);
      });
    }
  }

  /* The wave as a curve through the points. In step 6 it is drawn from left to right. */
  function drawCurve() {
    const { left, right, graphY, graphScale } = layout;
    let end = right;
    if (steps.step === STEP.CURVE) {
      end = left + (right - left) * smoothStep((steps.seconds - 1.2) / 1.3);
    }
    if (end > left + 2) {
      penCurve(ctx, left, end, (x) => graphY - airShift(x) * graphScale, COLOR.curve, 3.6);
    }
  }

  /* One point per column: its height is the displacement of the column. */
  function drawPoints() {
    const step = steps.step;
    const { columnXs, spacing, airTop, airHeight, graphY, graphHeight, graphScale } = layout;
    const airBottom = airTop + airHeight;

    for (let column = 0; column < layout.columnCount; column++) {
      const x = columnXs[column];
      const color = columnColor(column);
      pencilLine(ctx, x, airBottom + 4, x, graphY + graphHeight * 1.1, COLOR.ink, 0.18);

      if (step === STEP.GRAPH) {
        // each point drops from its column onto the zero line, one column after another
        const fall = smoothStep((steps.seconds - 0.15 * column) / 0.5);
        if (fall > 0) dot(ctx, x, airBottom + (graphY - airBottom) * fall, 5, color);
        continue;
      }

      // the same displacement as the arrow in the air, turned upright: right = up, left = down
      const rise = shifts[column] * spacing * graphScale;
      if (Math.abs(rise) > 6) arrow(ctx, x, graphY, x, graphY - rise, color, 1.4);
      dot(ctx, x, graphY - rise, 5, color);
    }
  }

  /* Displacement against position. */
  function drawGraph() {
    const { left, right, graphY, graphHeight } = layout;
    const heightUp = graphHeight * 1.25;
    const heightDown = graphHeight * 1.15;
    axes(ctx, left, graphY, right + 8, heightUp, heightDown, t('position'), null);
    directionLabels(ctx, left, graphY, heightUp, heightDown);
    label(ctx, '0', left - 8, graphY, { size: 13, align: 'right', base: 'middle', alpha: 0.75 });

    if (steps.step === STEP.PLACE_ALL) drawTargets();
    if (steps.step >= STEP.CURVE) drawCurve();
    drawPoints();
  }

  function draw(dt) {
    advanceTime(dt);   // may move on to step 6: the step is read after this
    clear(view);
    layout = computeLayout(view.width, view.height);
    const step = steps.step;

    const cloud = cloudMotion();
    moveColumns(cloud.calming);
    if (cloud.strength > 0.01) drawVoiceAndEar(cloud.strength);
    if (cloud.alpha > 0.01) drawCloud(cloud.strength, cloud.alpha);
    if (step === STEP.VIBRATING) return;

    drawColumns();
    const canDrag = step === STEP.DRAG_ONE || step === STEP.PLACE_ALL;
    if (canDrag && grabbed < 0 && solvedAt < 0) drawDragHints();
    if (step < STEP.GRAPH) return;

    drawGraph();
  }

  /* ---------- start ---------- */

  setSlowed(0);   // a reload can restore the slider where the reader left it
  steps.goTo(0);

  return {
    view,
    draw,
    done: () => steps.step === LAST_STEP,
    translate() {
      updateText();
      showPlayButton();
    },
  };
}
