/* Stage 4 · a guitar string, told step by step.
   Step 0  which waves fit on a string tied at both ends: the reader stretches a wave with a knob
   Step 1  each wave that fits is a pure note: tap one to hear it, or pluck to hear them all at once
   Step 2  which ones sound, and how strongly: one checkbox and one slider per wave

   One thing leads at a time (see nextAction). Step 0: the knob, then "next". Step 1: the panels,
   then "pluck", then "next". Step 2 is a tour: each of the three presets and then "pluck", one
   after another; then the checkboxes and sliders, and "pluck"; then the arrow to the next stage.

   "Harmonic n" is the wave with n half waves on the string; its frequency is n times the lowest. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, openCanvas, onComputer, clear, stroke, fillRect, penCurve, pencilLine, dot, label, labelWidth, mathLabel,
  harmonicNameParts, pulseAt, textSize,
} from '../draw.js';
import {
  byId, setVisible, pointerPosition, renderMath, showKeyIdea, createSteps,
} from '../dom.js';
import { t, noteName } from '../i18n.js';
import { ensureAudio, stopAllSounds, playSamples } from '../audio.js';
import {
  STRING_FREQUENCY, HARMONIC_COUNT, PLUCKED_AMPLITUDES, DRAWN_HARMONICS, DRAWN_AMPLITUDES,
} from '../physics.js';

const STEP_FIT = 0;
const STEP_HEAR = 1;
const STEP_CHOOSE = 2;
const LAST_STEP = STEP_CHOOSE;

const HARMONIC_COLORS = [COLOR.a1, COLOR.a2, COLOR.a3, COLOR.a1, COLOR.a2, COLOR.a3];
const MARGIN = 34;              // px, left and right of the figure
const NEEDED_TO_GO_ON = 3;      // waves to find in step 0, and to hear in step 1, before "next" leads
const DRAWN_VIBRATION = 1;      // Hz: how fast harmonic 1 is drawn vibrating (slow motion)
const SOUND_SECONDS = 3;        // length of the sound of a pluck
const FADE_IN_SAMPLES = 200;    // the sound rises over these samples, so that it does not click

/* Step 0: the knob goes from 0 (left end of its rail) to 1 (right end)
   and sets how many half waves are drawn on the string, from 0.5 to 6.5. */
const FEWEST_HALF_WAVES = 0.5;
const HALF_WAVES_SPAN = 6;
const SNAP = 0.15;              // this close to a whole number of half waves, the wave fits
const NEAR = 0.4;               // this close, the caption says "almost"
const RAIL_REACH = 32;          // px above and below the rail where a press moves the knob there

/* What the checkboxes select, as text: one digit per drawn harmonic, and + for "the rest". */
const ONLY_FUNDAMENTAL = '100000';
const FIRST_SIX = '111111';
const EVERY_HARMONIC = '111111+';
/* Step 2 leads the reader through these selections, in this order, before the free choice. */
const TOUR = [ONLY_FUNDAMENTAL, FIRST_SIX, EVERY_HARMONIC];

const PANEL_GAP = 26;           // px between the panels of the six harmonics
const PANEL_ASPECT = 2.2;       // a panel looks best this many times wider than tall
const LOW_PANEL = 70;           // px: a panel lower than this has no room for words under its string

function harmonicColor(n) {
  return HARMONIC_COLORS[(n - 1) % HARMONIC_COLORS.length];
}

function halfWavesAt(knob) {
  return FEWEST_HALF_WAVES + HALF_WAVES_SPAN * knob;
}

/* Where the knob sits when the wave has exactly n half waves. */
function knobAt(n) {
  return (n - FEWEST_HALF_WAVES) / HALF_WAVES_SPAN;
}

/* How fast harmonic n dies out after a pluck, in 1/s: the higher, the faster. Chosen by ear. */
function decayRate(n) {
  return 0.7 + n * STRING_FREQUENCY / 1800;
}

export default function setup() {
  const view = openCanvas('c4');
  const { ctx, element: canvas } = view;
  const controls = byId('s4modes');
  const equation = byId('s4eq');
  const keyIdea = byId('s4key');
  const pluckButton = byId('s4pluck');
  const fundamentalButton = byId('s4one');
  const firstSixButton = byId('s4six');
  const guitarButton = byId('s4guitar');

  // which of the six drawn harmonics sound, how strongly (0 to 1),
  // and whether harmonics 7 to 100 sound too
  const enabled = Array(DRAWN_HARMONICS).fill(true);
  const strengths = DRAWN_AMPLITUDES.slice();
  let restEnabled = true;

  let clock = 0;                  // seconds this stage has been on screen
  let knob = 1 / 6;               // step 0: position of the knob on its rail, 0 to 1
  let touched = false;            // has the reader touched the figure in this step?
  let draggingKnob = false;
  let dragStartX = 0;
  let dragStartKnob = 0;
  const found = new Set();        // step 0: the harmonics the reader has made fit
  const heard = new Set();        // step 1: the harmonics the reader has tapped
  let lastHeard = 0;              // the harmonic tapped last in this step; 0 = none
  let pluckedAt = -1;             // clock at the last pluck; -1 = none since the step began
  let tappedAt = -1;              // clock at the last tap on a panel; -1 = none
  let tappedHarmonic = 0;
  let pluckedOnce = false;        // has the string been plucked since step 1 began?
  let pluckedSelection = '';      // what was selected at the last pluck
  let changedSincePluck = false;  // the controls have changed since the last pluck
  let toured = 0;                 // step 2: how many selections of TOUR the reader has plucked
  let choseFreely = false;        // step 2, after the tour: the reader has changed the controls
  let freePlucked = false;        // …and has plucked that choice
  let hitAreas = null;            // where the last frame drew the rail and the panels

  /* ---------- the model ---------- */

  const fundamentalSize = Math.abs(PLUCKED_AMPLITUDES[0]);

  /* Amplitude of harmonic n in the sound, with its sign: the first six as the controls set them,
     the others as in a plucked string. */
  function amplitudeOf(n) {
    if (n <= DRAWN_HARMONICS) {
      if (!enabled[n - 1]) return 0;
      return Math.sign(PLUCKED_AMPLITUDES[n - 1]) * strengths[n - 1] * fundamentalSize;
    }
    return restEnabled ? PLUCKED_AMPLITUDES[n - 1] : 0;
  }

  function selection() {
    return enabled.map((isOn) => (isOn ? 1 : 0)).join('') + (restEnabled ? '+' : '');
  }

  /* How much of harmonic n is left, from 1 to 0, since the last pluck and since the last tap
     on it. The drawing dies out at the same rate as the sound. */
  function ringAfterPluck(n) {
    return pluckedAt >= 0 ? Math.exp(-decayRate(n) * (clock - pluckedAt)) : 0;
  }
  function ringAfterTap(n) {
    if (tappedAt < 0 || n !== tappedHarmonic) return 0;
    return Math.exp(-decayRate(n) * (clock - tappedAt));
  }

  /* Step 0: the harmonic that the wave under the knob is, or 0 if that wave does not fit. */
  function fittingHarmonic() {
    const halfWaves = halfWavesAt(knob);
    const nearest = Math.round(halfWaves);
    return nearest >= 1 && Math.abs(halfWaves - nearest) < SNAP ? nearest : 0;
  }

  /* ---------- sound ---------- */

  /* Plays harmonics that die out, as in a plucked string. harmonics: a list of [n, amplitude].
     Each one is e^(-rate·t) · sin(2π·f·t). It is computed by turning a point around a circle,
     one small angle per sample, while pulling it towards the centre: the height of the point
     is the sample, and no sine has to be computed per sample.
     Returns false if there is no audio. */
  function playDecayingHarmonics(harmonics) {
    const context = ensureAudio();
    if (!context) return false;
    stopAllSounds();
    const sampleRate = context.sampleRate;
    const sampleCount = Math.round(sampleRate * SOUND_SECONDS);
    const samples = new Float32Array(sampleCount);

    for (const [n, amplitude] of harmonics) {
      const frequency = n * STRING_FREQUENCY;
      // a frequency near half the sample rate, or above it, cannot be represented in samples
      if (!amplitude || frequency > 0.45 * sampleRate) continue;
      const anglePerSample = TAU * frequency / sampleRate;
      const cosine = Math.cos(anglePerSample);
      const sine = Math.sin(anglePerSample);
      const shrink = Math.exp(-decayRate(n) / sampleRate);
      let pointX = 1;
      let pointY = 0;
      for (let i = 0; i < sampleCount; i++) {
        samples[i] += amplitude * pointY;
        const turnedX = (pointX * cosine - pointY * sine) * shrink;
        pointY = (pointX * sine + pointY * cosine) * shrink;
        pointX = turnedX;
      }
    }

    const fadeLength = Math.min(sampleCount, FADE_IN_SAMPLES);
    for (let i = 0; i < fadeLength; i++) samples[i] *= i / FADE_IN_SAMPLES;
    playSamples(samples, sampleRate, 0.9);
    return true;
  }

  function pluck() {
    const harmonics = [];
    const count = restEnabled ? HARMONIC_COUNT : DRAWN_HARMONICS;
    for (let n = 1; n <= count; n++) harmonics.push([n, amplitudeOf(n)]);
    if (!playDecayingHarmonics(harmonics)) return;

    pluckedAt = clock;
    tappedAt = -1;
    pluckedSelection = selection();
    changedSincePluck = false;
    pluckedOnce = true;
    if (steps.step === STEP_CHOOSE) {
      if (toured < TOUR.length && pluckedSelection === TOUR[toured]) toured++;
      else if (toured === TOUR.length && choseFreely) freePlucked = true;
    }
    showGuidance();
  }

  /* The reader has tapped the panel of harmonic n: it sounds alone. */
  function tapHarmonic(n) {
    if (!playDecayingHarmonics([[n, 1]])) return;
    tappedHarmonic = n;
    tappedAt = clock;
    pluckedAt = -1;
    heard.add(n);
    lastHeard = n;
    showGuidance();
  }

  /* ---------- controls ---------- */

  /* What the reader should do next: 'knob' and 'panels' (both on the figure), 'pluck', 'next',
     'fundamental', 'six' and 'guitar' (the three presets), 'controls' (the checkboxes and
     sliders), or '' when the stage is done. */
  function nextAction() {
    const step = steps.step;
    if (step === STEP_FIT) return found.size < NEEDED_TO_GO_ON ? 'knob' : 'next';
    if (step === STEP_HEAR) {
      if (pluckedOnce) return 'next';
      return heard.size < NEEDED_TO_GO_ON ? 'panels' : 'pluck';
    }
    if (toured < TOUR.length) {
      if (selection() !== TOUR[toured]) return ['fundamental', 'six', 'guitar'][toured];
      return 'pluck';
    }
    if (!choseFreely) return 'controls';
    return freePlucked && !changedSincePluck ? '' : 'pluck';
  }

  /* The lead and the controls of this moment. A control comes in when its turn comes: "pluck"
     once the reader has heard three panels; in step 2 each preset when the tour reaches it,
     and the checkboxes and sliders after the tour. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction();
    steps.lead({
      next: steps.nextButton,
      pluck: pluckButton,
      fundamental: fundamentalButton,
      six: firstSixButton,
      guitar: guitarButton,
      controls,
    }[action] || null);

    const choosing = step === STEP_CHOOSE;
    setVisible(pluckButton, choosing || (step === STEP_HEAR && (pluckedOnce || action !== 'panels')));
    setVisible(fundamentalButton, choosing);
    setVisible(firstSixButton, choosing && toured >= 1);
    setVisible(guitarButton, choosing && toured >= 2);
    setVisible(controls, choosing && toured === TOUR.length);
  }

  /* Which harmonics sound, or how strongly, has changed: there is a new sound to pluck.
     byHand: with a checkbox or a slider, not with a preset. */
  function selectionChanged(byHand) {
    changedSincePluck = true;
    if (byHand && steps.step === STEP_CHOOSE && toured === TOUR.length) {
      choseFreely = true;
      freePlucked = false;
    }
    showGuidance();
  }

  /* Builds, inside `controls`, one row per drawn harmonic (checkbox, name, strength slider)
     and one last row with a checkbox for harmonics 7 to 100.
     Returns the elements that the rest of the stage reads or writes. */
  function buildControls() {
    const checkboxes = [];
    const nameLabels = [];
    const sliders = [];
    const addRow = (className) => {
      const row = document.createElement('label');
      if (className) row.className = className;
      controls.appendChild(row);
      return row;
    };

    for (let n = 1; n <= DRAWN_HARMONICS; n++) {
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.setAttribute('aria-label', `n = ${n}`);
      checkbox.addEventListener('change', () => {
        enabled[n - 1] = checkbox.checked;
        selectionChanged(true);
      });

      const nameLabel = document.createElement('span');
      nameLabel.className = 'nm';
      nameLabel.style.color = harmonicColor(n);

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = 0;
      slider.max = 100;
      slider.setAttribute('aria-label', `a${n}`);
      slider.addEventListener('input', () => {
        strengths[n - 1] = slider.value / 100;
        selectionChanged(true);
      });

      addRow().append(checkbox, nameLabel, slider);
      checkboxes.push(checkbox);
      nameLabels.push(nameLabel);
      sliders.push(slider);
    }

    const restCheckbox = document.createElement('input');
    restCheckbox.type = 'checkbox';
    restCheckbox.addEventListener('change', () => {
      restEnabled = restCheckbox.checked;
      selectionChanged(true);
    });
    const restLabel = document.createElement('span');
    addRow('rest').append(restCheckbox, restLabel);

    return { checkboxes, nameLabels, sliders, restCheckbox, restLabel };
  }

  /* Puts the checkboxes and the sliders where the state says. */
  function showSelection() {
    for (let i = 0; i < DRAWN_HARMONICS; i++) {
      rows.checkboxes[i].checked = enabled[i];
      rows.sliders[i].value = Math.round(strengths[i] * 100);
    }
    rows.restCheckbox.checked = restEnabled;
  }

  /* Selects, of the six drawn harmonics, the ones isSelected(n) says, without "the rest". */
  function selectOnly(isSelected) {
    for (let i = 0; i < DRAWN_HARMONICS; i++) enabled[i] = isSelected(i + 1);
    restEnabled = false;
    showSelection();
    selectionChanged();
  }

  /* Back to the string of a guitar, as the stage starts: every harmonic sounds, each with the
     strength it has on a plucked string. */
  function selectGuitar() {
    enabled.fill(true);
    DRAWN_AMPLITUDES.forEach((amplitude, i) => { strengths[i] = amplitude; });
    restEnabled = true;
    showSelection();
    selectionChanged();
  }

  /* Everything written here contains the name of a note, which changes with the language. */
  function showNames() {
    for (let n = 1; n <= DRAWN_HARMONICS; n++) {
      rows.nameLabels[n - 1].textContent = `n=${n} · ${noteName(n * STRING_FREQUENCY)}`;
    }
    rows.restLabel.textContent = t('rest7')(HARMONIC_COUNT);
    renderMath(equation, '\\begin{gathered} f_n = n\\,f_1,\\quad n = 1, 2, 3, \\dots \\\\ '
      + `f_1 = ${STRING_FREQUENCY.toFixed(1)}\\ \\mathrm{Hz}\\ `
      + `(\\text{${noteName(STRING_FREQUENCY)}}) \\end{gathered}`);
  }

  /* ---------- the caption ---------- */

  function fitCaption() {
    const fitting = fittingHarmonic();
    const halfWaves = halfWavesAt(knob);
    const nearest = Math.round(halfWaves);
    const enough = found.size >= NEEDED_TO_GO_ON;
    if (fitting) return t('s4cfit')(fitting) + ' ' + t(enough ? 'pressnext' : 's4cmore');
    if (enough) return t('s4cok');
    if (!touched) return t('s4c0');
    if (Math.abs(halfWaves - nearest) < NEAR) return t('s4cnear')(halfWaves < nearest);
    return t('s4cno');
  }

  /* Step 1: what the last tap or the pluck sounded like, and what to do next. */
  function hearCaption(action, stringNote) {
    if (pluckedAt >= 0) return t('s4c2ok')(stringNote);
    if (!lastHeard) return t(action === 'pluck' ? 's4cpluckall' : 's4c1');
    const said = t('s4hear')(lastHeard, noteName(lastHeard * STRING_FREQUENCY), stringNote);
    return `${said} ${t({ panels: 's4ctapmore', pluck: 's4cpluckall', next: 'pressnext' }[action])}`;
  }

  function pluckedCaption(stringNote) {
    if (pluckedSelection === ONLY_FUNDAMENTAL) return t('s4only');
    // with a strength changed by hand it is no longer the mix of a guitar
    if (DRAWN_AMPLITUDES.some((amplitude, i) => Math.abs(strengths[i] - amplitude) > 0.01)) return t('s4mix');
    if (pluckedSelection === EVERY_HARMONIC) return t('s4all')(stringNote);
    if (pluckedSelection === FIRST_SIX) return t('s4six6');
    return t('s4mix');
  }

  /* Step 2: what the last pluck sounded like, while the controls are as they were then, and
     what to do next. */
  function chooseCaption(action, stringNote) {
    const whatToDo = t({
      fundamental: 's4cfund', six: 's4csix', guitar: 's4cguitar', controls: 's4c2', pluck: 's4cpluck',
      '': 'godown',
    }[action]);
    const justPlucked = pluckedAt >= 0 && !changedSincePluck;
    return justPlucked ? pluckedCaption(stringNote) + ' ' + whatToDo : whatToDo;
  }

  function showCaption() {
    const step = steps.step;
    const stringNote = noteName(STRING_FREQUENCY);
    const action = nextAction();
    let text = fitCaption();
    if (step === STEP_HEAR) text = hearCaption(action, stringNote);
    if (step === STEP_CHOOSE) text = chooseCaption(action, stringNote);
    steps.say(text);
  }

  /* ---------- steps ---------- */

  function keyIdeaOf(step) {
    if (step === STEP_FIT) return found.size >= NEEDED_TO_GO_ON ? 's4k0' : '';
    return step < STEP_CHOOSE ? 's4k1' : 's4k3';
  }

  const steps = createSteps('s4', LAST_STEP, (step) => {
    touched = false;
    lastHeard = 0;
    stopAllSounds();
    pluckedAt = -1;
    tappedAt = -1;

    showKeyIdea(keyIdea, keyIdeaOf(step));
    showGuidance();
  }, (step) => {
    // each step as it begins: nothing found, nothing heard, and the tour of step 2 not begun
    if (step === STEP_FIT) {
      found.clear();
      knob = 1 / 6;
    }
    if (step === STEP_HEAR) {
      heard.clear();
      pluckedOnce = false;
      selectGuitar();   // coming back from step 2, where the reader may have switched some off
    }
    if (step === STEP_CHOOSE) {
      toured = 0;
      choseFreely = false;
      freePlucked = false;
      pluckedSelection = '';
      selectGuitar();
      changedSincePluck = false;
    }
  });

  steps.remembers({
    get: () => ({
      knob, touched, found: [...found],
      heard: steps.step === STEP_HEAR ? [...heard] : [], lastHeard: steps.step === STEP_HEAR ? lastHeard : 0,
      plucked: pluckedAt >= 0, pluckedOnce, pluckedSelection, changedSincePluck, toured, choseFreely, freePlucked,
      enabled: enabled.slice(), strengths: strengths.slice(), restEnabled,
      quiet: { heard: [...heard], lastHeard, pluckedAt, tappedAt, tappedHarmonic },
    }),
    set({ quiet, ...kept }) {
      stopAllSounds();
      ({
        knob, touched, pluckedOnce, pluckedSelection, changedSincePluck, toured, choseFreely, freePlucked, restEnabled,
      } = kept);
      ({ lastHeard, pluckedAt, tappedAt, tappedHarmonic } = quiet);
      found.clear();
      kept.found.forEach((n) => found.add(n));
      heard.clear();
      quiet.heard.forEach((n) => heard.add(n));
      kept.enabled.forEach((isOn, i) => { enabled[i] = isOn; });
      kept.strengths.forEach((strength, i) => { strengths[i] = strength; });
      draggingKnob = false;
      showSelection();
      showKeyIdea(keyIdea, keyIdeaOf(steps.step));
      showGuidance();
      showCaption();
    },
  });

  /* ---------- pointer ---------- */

  function panelAt(x, y) {
    if (!hitAreas) return null;
    return hitAreas.panels.find((panel) => (
      x >= panel.x && x <= panel.x + panel.width && y >= panel.y && y <= panel.y + panel.height
    ));
  }

  /* Step 0: a press anywhere starts dragging the knob; a press on the rail first puts it there.
     Later steps: a press on a panel plays its note. */
  function onPointerDown(event) {
    if (!hitAreas) return;
    const [x, y] = pointerPosition(canvas, event);
    if (steps.step === STEP_FIT) {
      draggingKnob = true;
      touched = true;
      if (Math.abs(y - hitAreas.railY) < RAIL_REACH) {
        knob = clamp((x - hitAreas.railLeft) / (hitAreas.railRight - hitAreas.railLeft), 0, 1);
      }
      dragStartX = x;
      dragStartKnob = knob;
      canvas.setPointerCapture(event.pointerId);   // the drag goes on outside the canvas
      event.preventDefault();
      return;
    }
    const panel = panelAt(x, y);
    if (panel) {
      touched = true;
      tapHarmonic(panel.n);
    }
  }

  function onPointerMove(event) {
    if (!hitAreas) return;
    const [x, y] = pointerPosition(canvas, event);
    if (draggingKnob) {
      const railLength = hitAreas.railRight - hitAreas.railLeft;
      knob = clamp(dragStartKnob + (x - dragStartX) / railLength, 0, 1);
      return;
    }
    if (steps.step === STEP_FIT) canvas.style.cursor = 'grab';
    else canvas.style.cursor = panelAt(x, y) ? 'pointer' : '';
  }

  /* On release, a knob close enough to a wave that fits clicks onto it. */
  function onPointerRelease() {
    const fitting = fittingHarmonic();
    if (draggingKnob && fitting) knob = knobAt(fitting);
    draggingKnob = false;
  }

  /* ---------- drawing: shared pieces ---------- */

  /* The two extremes between which a wave swings, dashed: the curve heightAt(x) above the line
     y = centreY, and its mirror image below. */
  function drawSwingLimits(xStart, xEnd, centreY, heightAt, color) {
    for (const sign of [1, -1]) {
      stroke(ctx, { color, alpha: 0.45, width: 1, dash: [5, 4] }, () => {
        for (let x = xStart; x <= xEnd + 0.5; x += 2) {
          const y = centreY - sign * heightAt(x);
          if (x === xStart) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      });
    }
  }

  function drawRing(x, y, radius, color, alpha, width) {
    stroke(ctx, { color, alpha, width }, () => ctx.arc(x, y, radius, 0, TAU));
  }

  /* ---------- drawing: step 0 ---------- */

  /* The reader has just made harmonic n fit. */
  function recordFound(n) {
    found.add(n);
    if (found.size >= NEEDED_TO_GO_ON) {
      showKeyIdea(keyIdea, 's4k0');
      showGuidance();
    }
  }

  /* The string between its two pegs, with the wave the knob asks for. A wave that fits is drawn
     vibrating, in its colour, with its nodes; one that does not fit is drawn still, in ink. */
  function drawStretchedWave(frame, halfWaves, fitting) {
    const { left, right, stringY, waveHeight } = frame;
    const color = fitting ? harmonicColor(fitting) : COLOR.ink;
    const swing = fitting ? Math.cos(TAU * 0.8 * clock) : 1;
    const shapeAt = (x) => waveHeight * Math.sin(halfWaves * Math.PI * (x - left) / (right - left));
    const waveAt = (x) => stringY - shapeAt(x) * swing;
    const drawPeg = (x, pegColor) => fillRect(ctx, x - 3, stringY - 18, 6, 36, pegColor);

    pencilLine(ctx, left, stringY, right, stringY, COLOR.ink, 0.35);
    if (fitting) drawSwingLimits(left, right, stringY, shapeAt, color);
    penCurve(ctx, left, right, waveAt, color, 3.4, fitting ? 1 : 0.85);
    drawPeg(left, fitting ? COLOR.a2 : COLOR.ink);
    drawPeg(right, fitting ? COLOR.a2 : COLOR.a1);

    if (fitting) {
      for (let node = 1; node < fitting; node++) {
        dot(ctx, left + (right - left) * node / fitting, stringY, 3, COLOR.ink, 0.85);
      }
    }
  }

  /* The wave does not fit: a pulsing ring on the right peg (the target), and a cross where the
     wave ends instead, joined to the peg by a dashed line. */
  function drawMissMark(frame, halfWaves, pulse) {
    const { right, stringY, waveHeight } = frame;
    const endY = stringY - waveHeight * Math.sin(halfWaves * Math.PI);
    const missStyle = { color: COLOR.a1, width: 1.8 };

    drawRing(right, stringY, 14 + 4 * pulse, COLOR.a2, 0.35 + 0.5 * pulse, 1.8);
    stroke(ctx, { ...missStyle, dash: [4, 3] }, () => {
      ctx.moveTo(right, endY);
      ctx.lineTo(right, stringY);
    });
    stroke(ctx, missStyle, () => {
      ctx.moveTo(right - 6, endY - 6);
      ctx.lineTo(right + 6, endY + 6);
      ctx.moveTo(right - 6, endY + 6);
      ctx.lineTo(right + 6, endY - 6);
    });
    if (Math.abs(endY - stringY) > 22) {   // only when the cross leaves room for the words
      const labelY = endY + (endY < stringY ? -10 : 20);
      label(ctx, t('nofit'), right - 12, labelY, { size: 13, align: 'right', color: COLOR.a1 });
    }
  }

  /* The rail the knob slides on. A long wave drawn under its left end and short waves under its
     right end say what each direction does; a mark stays where each wave found fits. */
  function drawRail(frame) {
    const { left, right, railY } = frame;
    const hintY = railY + 22;
    const HINT_LENGTH = 30;   // px

    stroke(ctx, { color: COLOR.ink, alpha: 0.6, width: 2, cap: 'round' }, () => {
      ctx.moveTo(left, railY);
      ctx.lineTo(right, railY);
    });
    const longWave = (x) => hintY - 6 * Math.sin(TAU * (x - left) / HINT_LENGTH);
    const shortWaves = (x) => (
      hintY - 6 * Math.sin(TAU * 4 * (x - right + HINT_LENGTH) / HINT_LENGTH)
    );
    penCurve(ctx, left, left + HINT_LENGTH, longWave, COLOR.ink, 1.6, 0.75, 1);
    penCurve(ctx, right - HINT_LENGTH, right, shortWaves, COLOR.ink, 1.6, 0.75, 1);

    for (const n of found) {
      const x = left + (right - left) * knobAt(n);
      const color = harmonicColor(n);
      stroke(ctx, { color, width: 2 }, () => {
        ctx.moveTo(x, railY - 7);
        ctx.lineTo(x, railY + 7);
      });
      label(ctx, `n=${n}`, x, railY - 13, { size: 12, color, align: 'center' });
    }
  }

  /* The knob: a disc with two grip lines.
     Until the reader touches it, a pulsing ring around it and "drag me" above. */
  function drawKnob(frame, knobShown, fitting, pulse) {
    const { left, right, railY } = frame;
    const x = left + (right - left) * knobShown;
    if (!touched) {
      drawRing(x, railY, 16 + 5 * pulse, COLOR.a1, 0.35 + 0.5 * pulse, 1.6);
      label(ctx, '◀ ' + t('dragme') + ' ▶', clamp(x, left + 60, right - 60), railY - 28, {
        size: 14, color: COLOR.a1, align: 'center', alpha: 0.95,
      });
    }
    dot(ctx, x, railY, 11, fitting ? harmonicColor(fitting) : COLOR.curve);
    stroke(ctx, { color: COLOR.bg, width: 2 }, () => {
      ctx.moveTo(x - 3, railY - 5);
      ctx.lineTo(x - 3, railY + 5);
      ctx.moveTo(x + 3, railY - 5);
      ctx.lineTo(x + 3, railY + 5);
    });
  }

  function drawFitStep(left, right, height, pulse) {
    let stringY = height * 0.4;
    let waveHeight = Math.min(height * 0.2, (right - left) * 0.18);
    let railY = Math.min(height - 42, stringY + waveHeight + 58);
    if (onComputer()) {   // the rail at the bottom, and the string in the middle of what is above it
      railY = height - 42;
      stringY = (railY - 50) / 2;
      waveHeight = Math.min(stringY - 14, (right - left) * 0.3);
    }
    const frame = { left, right, stringY, waveHeight, railY };
    hitAreas.railY = railY;

    const fitting = fittingHarmonic();
    if (fitting) recordFound(fitting);

    // a wave that fits is drawn exactly on its mark; an untouched knob wiggles, to say it moves
    const wiggle = touched ? 0 : 0.025 * Math.sin(clock * 2.2);
    const knobShown = fitting ? knobAt(fitting) : clamp(knob + wiggle, 0, 1);
    const halfWaves = fitting || halfWavesAt(knobShown);

    drawStretchedWave(frame, halfWaves, fitting);
    if (!fitting) drawMissMark(frame, halfWaves, pulse);
    drawRail(frame);
    drawKnob(frame, knobShown, fitting, pulse);
  }

  /* ---------- drawing: steps 1 to 3 ---------- */

  /* The string at the top of the figure: the sum of every harmonic that is sounding now.
     Returns the y under which the panels can start. */
  function drawSummedString(left, right, height, vibrationPhase) {
    const stringY = Math.max(30, height * 0.14);
    const swingHeight = Math.min(onComputer() ? Infinity : 40, height * 0.1);
    const count = restEnabled ? HARMONIC_COUNT : DRAWN_HARMONICS;

    // how much of each harmonic is in the string now, in units of the first one, with its sign
    const present = [];
    for (let n = 1; n <= count; n++) {
      const afterPluck = amplitudeOf(n) / fundamentalSize * ringAfterPluck(n);
      const afterTap = Math.sign(PLUCKED_AMPLITUDES[n - 1]) * ringAfterTap(n);
      const amount = afterPluck + afterTap;
      present.push(Math.abs(amount) > 0.002 ? amount : 0);
    }
    // the tallest the sum of the six drawn harmonics can get: it sets the scale
    let largestSum = 0;
    for (let i = 0; i < DRAWN_HARMONICS; i++) largestSum += DRAWN_AMPLITUDES[i];

    const stringAt = (x) => {
      const along = (x - left) / (right - left);   // 0 at the left peg, 1 at the right peg
      let sum = 0;
      for (let n = 1; n <= count; n++) {
        if (!present[n - 1]) continue;
        sum += present[n - 1] * Math.sin(n * Math.PI * along) * Math.cos(n * vibrationPhase);
      }
      return stringY - swingHeight * sum / largestSum * 1.25;
    };

    pencilLine(ctx, left, stringY, right, stringY, COLOR.ink, 0.45);
    penCurve(ctx, left, right, stringAt, COLOR.curve, 3.8);
    dot(ctx, left, stringY, 5, COLOR.ink);
    dot(ctx, right, stringY, 5, COLOR.ink);
    label(ctx, t('sum'), left - 4, Math.max(12, stringY - swingHeight - 6), {
      size: 13, alpha: 0.7, italic: true,
    });
    return stringY + swingHeight * 1.35;
  }

  /* Places the six panels in a grid under the string, from `top` down. Of 2, 3 or 6 columns it
     takes the number that gives the largest panels of the wanted shape, for any screen.
     Returns six { n, column, x, y, width, height }. */
  function layOutPanels(left, right, top, height) {
    let best = null;
    for (const columns of [2, 3, 6]) {
      const rowCount = Math.ceil(DRAWN_HARMONICS / columns);
      const panelWidth = (right - left + 8 - PANEL_GAP * (columns - 1)) / columns;
      const panelHeight = (height - top - 8 - PANEL_GAP * 0.6 * (rowCount - 1)) / rowCount;
      const size = Math.min(panelWidth / PANEL_ASPECT, panelHeight);
      if (!best || size > best.size) best = { columns, panelWidth, panelHeight, size };
    }

    const panels = [];
    for (let n = 1; n <= DRAWN_HARMONICS; n++) {
      const column = (n - 1) % best.columns;
      const row = Math.floor((n - 1) / best.columns);
      panels.push({
        n,
        column,
        x: left - 4 + column * (best.panelWidth + PANEL_GAP),
        y: top + row * (best.panelHeight + PANEL_GAP * 0.6),
        width: best.panelWidth,
        height: best.panelHeight,
      });
    }
    return panels;
  }

  /* The frame of a panel: in the harmonic's colour while it sounds,
     fainter when the harmonic is switched off. */
  function drawPanelFrame(panel, isOn, ring) {
    const { x, y, width, height } = panel;
    const sounding = ring > 0.05;
    let alpha = isOn ? 0.35 : 0.15;
    if (sounding) alpha = 0.5 + 0.5 * ring;
    const style = {
      color: sounding ? harmonicColor(panel.n) : COLOR.ink,
      alpha,
      width: sounding ? 2 : 1,
    };
    stroke(ctx, style, () => {
      if (ctx.roundRect) ctx.roundRect(x, y, width, height, 8);
      else ctx.rect(x, y, width, height);   // a browser without roundRect: square corners
    });
  }

  /* Step 1: a pulsing frame and "tap me" on the next panel to tap; in a low panel the words go
     to the end of its title, in the place of "f₁". */
  function drawTapMe(panel, titleY, pulse) {
    const { x, y, width, height } = panel;
    stroke(ctx, { color: COLOR.a1, alpha: 0.3 + 0.5 * pulse, width: 1.6 }, () => {
      if (ctx.roundRect) {
        const grow = 2 * pulse;
        ctx.roundRect(x - 3 - grow, y - 3 - grow, width + 6 + 4 * pulse, height + 6 + 4 * pulse, 10);
      } else {
        ctx.rect(x - 3, y - 3, width + 6, height + 6);
      }
    });
    const low = height < LOW_PANEL;
    label(ctx, t('tapme'), low ? x + width - 8 : x + width / 2, low ? y + titleY : y + height - 8, {
      size: low ? 12 : 13, color: COLOR.a1, align: low ? 'right' : 'center', alpha: 0.95,
    });
  }

  /* The writing of a panel: "n = 2", the note, "2f₁", and in the last step the amplitude. */
  function drawPanelText(panel, isOn, strength, titleY, small, isNextToTap) {
    const { n, x, y, width, height } = panel;
    const mathSize = small ? 12 : 14;
    const note = noteName(n * STRING_FREQUENCY);
    const noteX = x + (small ? 46 : 54) * textSize(1) / 1.2;
    const noteEnd = noteX + labelWidth(ctx, note, 13);
    // "tap me" takes the end of the title of a low panel, and the place of the note if need be
    const taken = isNextToTap && height < LOW_PANEL;
    const wordsStart = taken ? x + width - 14 - labelWidth(ctx, t('tapme'), 12) : Infinity;
    const roomy = noteEnd < x + width - 4;   // in a very narrow panel, only the number
    const title = roomy && noteX < wordsStart ? [['n', 'italic'], [` = ${n}`, 'roman']] : [[`${n}`, 'roman']];
    mathLabel(ctx, title, x + 8, y + titleY, {
      size: mathSize, alpha: isOn ? 0.95 : 0.35,
    });
    if (roomy && noteEnd < wordsStart) {
      label(ctx, note, noteX, y + titleY, {
        size: small ? 12 : 13, color: harmonicColor(n), alpha: isOn ? 0.95 : 0.35,
      });
    }
    if (!taken && x + width - 10 - noteEnd > 2.4 * textSize(mathSize)) {   // where there is room for it
      mathLabel(ctx, harmonicNameParts(n), x + width - 10, y + titleY, {
        size: mathSize, align: 'right', alpha: isOn ? 0.8 : 0.3,
      });
    }
    if (steps.step === STEP_CHOOSE && isOn && height >= 100) {
      const parts = [
        ['a', 'italic'], [`${n}`, 'subscript'], [` = ${strength.toFixed(2)}`, 'roman'],
      ];
      mathLabel(ctx, parts, x + width - 10, y + height - 8, {
        size: 13, align: 'right', alpha: 0.75,
      });
    }
  }

  /* A short string between two pegs inside a panel: the limits of the harmonic's swing (dashed),
     its nodes, and the harmonic itself while it sounds. */
  function drawPanelString(panel, isOn, strength, titleY, vibrationPhase) {
    const { n, x, y, width, height } = panel;
    const left = x + 14;
    const right = x + width - 14;
    const centreY = y + titleY + 4 + (height - titleY - 4) / 2;
    const fullSwing = Math.max(3, (height - titleY - 12) * 0.42);
    const along = (px) => (px - left) / (right - left);
    const shapeAt = (px) => fullSwing * Math.sin(n * Math.PI * along(px));
    const color = harmonicColor(n);

    pencilLine(ctx, left, centreY, right, centreY, COLOR.ink, 0.3);
    if (isOn || steps.step < STEP_CHOOSE) {
      drawSwingLimits(left, right, centreY, shapeAt, color);
      const sign = Math.sign(PLUCKED_AMPLITUDES[n - 1]);
      const amount = strength * ringAfterPluck(n) + ringAfterTap(n);
      if (amount > 0.003) {
        const swing = Math.min(1, amount * 1.6);
        const stringAt = (px) => (
          centreY - fullSwing * sign * swing
            * Math.sin(n * Math.PI * along(px)) * Math.cos(n * vibrationPhase)
        );
        penCurve(ctx, left, right, stringAt, color, 2.6);
      }
    }
    for (let node = 0; node <= n; node++) {
      const isPeg = node === 0 || node === n;
      const nodeX = left + (right - left) * node / n;
      dot(ctx, nodeX, centreY, isPeg ? 3.2 : 2.4, COLOR.ink, isOn ? 0.85 : 0.3);
    }
  }

  function drawPanel(panel, isNextToTap, pulse, vibrationPhase) {
    const { n, x, y, height } = panel;
    const isOn = enabled[n - 1];
    const strength = isOn ? strengths[n - 1] : 0;
    const small = height < 60;
    const titleY = small ? 15 : 19;   // baseline of the title, from the top of the panel

    drawPanelFrame(panel, isOn, Math.max(ringAfterPluck(n), ringAfterTap(n)));
    if (isNextToTap) drawTapMe(panel, titleY, pulse);
    if (n > 1) {
      // a "+" before every panel but the first: added together, the panels make the string
      const plusX = panel.column === 0 ? x - 15 : x - PANEL_GAP / 2;
      label(ctx, '+', plusX, y + height / 2 + 7, { size: 20, align: 'center', alpha: 0.7 });
    }
    drawPanelText(panel, isOn, strength, titleY, small, isNextToTap);
    drawPanelString(panel, isOn, strength, titleY, vibrationPhase);
  }

  function drawSumSteps(left, right, height, pulse) {
    const vibrationPhase = TAU * DRAWN_VIBRATION * clock;
    const stringBottom = drawSummedString(left, right, height, vibrationPhase);
    const panels = layOutPanels(left, right, stringBottom + 18, height);
    hitAreas.panels = panels;

    // While the panels lead, the first one not heard yet says "tap me",
    // except for a moment after a tap, so that the words do not cover the panel that is lit.
    let nextToTap = 0;
    for (let n = 1; n <= DRAWN_HARMONICS; n++) {
      if (!heard.has(n)) {
        nextToTap = n;
        break;
      }
    }
    const inviting = nextAction() === 'panels' && (tappedAt < 0 || clock - tappedAt > 1.2);
    for (const panel of panels) {
      drawPanel(panel, inviting && panel.n === nextToTap, pulse, vibrationPhase);
    }
  }

  function draw(dt) {
    const { width, height } = view;
    clear(view);
    clock += dt;
    steps.seconds += dt;
    const pulse = pulseAt(steps.seconds);
    const left = MARGIN;
    const right = width - MARGIN;
    hitAreas = { railLeft: left, railRight: right, railY: 0, panels: [] };

    if (steps.step === STEP_FIT) drawFitStep(left, right, height, pulse);
    else drawSumSteps(left, right, height, pulse);
    showCaption();
  }

  /* ---------- start ---------- */

  const rows = buildControls();
  pluckButton.addEventListener('click', pluck);
  fundamentalButton.addEventListener('click', () => selectOnly((n) => n === 1));
  firstSixButton.addEventListener('click', () => selectOnly(() => true));
  guitarButton.addEventListener('click', selectGuitar);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerRelease);
  canvas.addEventListener('pointercancel', onPointerRelease);

  showSelection();
  showNames();
  steps.goTo(STEP_FIT);

  return {
    view,
    draw,
    done: () => steps.step === STEP_CHOOSE && nextAction() === '',
    translate() {
      showNames();
      showCaption();
    },
  };
}
