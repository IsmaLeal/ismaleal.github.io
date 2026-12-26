/* Stage 7 · headphones that remove noise, told step by step.
   Step 0  a noise: a wave that pushes the air to one side and the other, up to the ear
   Step 1  the headphone makes a second wave: equal to the noise, the air moves twice as far;
           turned upside down, the air stays still
   Step 2  the two waves in one place: each comes along its own tube, and where the tubes
           join, every column of air gets both pushes at once
   Step 3  a third tube brings the reader's recording: the noise goes, the recording stays
   Step 4  the headphone's wave must be as strong as the noise: a slider for its strength
   Step 5  and must arrive on time: a slider for its lateness, and a low or a high noise
   Step 6  the reader's recording as the sound that comes from outside: heard without and
           with a headphone that removes the low frequencies and leaves the high ones

   Three figures. Step 6 shows the recording by frequency, as bars: what comes from outside
   and what is heard. Steps 0 and 1 show rows of air, one under another, with the same columns: the
   air moved by the noise alone, by the headphone's wave alone, and by both. From step 2 on,
   the figure is tubes that join into one, which ends at the ear; in the shared tube every
   column shows, for each wave, where that wave alone would take the air: the noise to one
   side, the headphone's wave as far to the other, and the air stays between the two.

   Under both of those figures, a graph draws over time how far the air pushes the eardrum:
   the newest point of the graph hangs from the eardrum of the drawn ear.

   One thing leads at a time (see nextAction): "listen" whenever nothing sounds; then the
   control of the step (upside down, the headphone, a slider, the high noise); then "next";
   and after the last step, the arrow to the next stage.

   ▶ listen works the same in every step: the sound goes on, through every change and every
   step, until the reader stops it, and it is always the sound of what the figure shows.

   The sound is honest about what it is: the two waves are added inside the device, before
   any sound comes out (startNoiseWithCopy in ../audio.js); the text column says so. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, openCanvas, onComputer, clear, stroke, fillRect, penCurve, pencilLine, arrow, dot, label, labelWidth,
  pulseAt,
} from '../draw.js';
import { byId, setVisible, setPressed, showKeyIdea, createSteps, boxOf, fromBox } from '../dom.js';
import { t, setText } from '../i18n.js';
import { EAR_SWING, drawEar } from '../ear.js';
import {
  audioContext, startNoiseWithCopy, playSamples, playTwoVersions, isAnySoundPlaying,
} from '../audio.js';
import {
  SLICE_SAMPLES, analyseRecording, rebuildRecording, barsOfSlice, averagePowers,
} from '../slices.js';
import {
  RECORDING_SECONDS, recordVoice, isRecording, stopRecording, dropRecording, getRecording, hasVoice, getVoice,
  putVoiceBack,
} from '../recording.js';
import { isActive } from '../deck.js';

const STEP_NOISE = 0;
const STEP_FLIP = 1;
const STEP_JOIN = 2;
const STEP_VOICE = 3;
const STEP_STRENGTH = 4;
const STEP_TIMING = 5;
const STEP_REAL = 6;

/* The largest value of a wave with these harmonics, each a sine of that amplitude. */
function tallestOf(harmonics) {
  const POINTS = 512;   // points of one period that are looked at
  let tallest = 0;
  for (let point = 0; point < POINTS; point++) {
    let value = 0;
    harmonics.forEach((amplitude, index) => {
      value += amplitude * Math.sin((index + 1) * TAU * point / POINTS);
    });
    tallest = Math.max(tallest, Math.abs(value));
  }
  return tallest;
}

/* The two noises. hertz and harmonics: what sounds (harmonics as in startTone of ../audio.js).
   drawnHertz: how many times per second the air goes to and fro in the figure, which is
   slow motion. wavesAcross: how many waves fit in the width of the figure.
   The low noise has many harmonics, so that its graph over time has a shape of its own,
   easy to tell from the fine tremble of the recording in step 3. */
const LOW_HARMONICS = [1, 0.8, 0.2, 0.6, 0.3, 0.5];
const HIGH_HARMONICS = [1, 0.3];
const LOW_NOISE = {
  hertz: 220, harmonics: LOW_HARMONICS, tallest: tallestOf(LOW_HARMONICS), drawnHertz: 0.5, wavesAcross: 1,
};
const HIGH_NOISE = {
  hertz: 880, harmonics: HIGH_HARMONICS, tallest: tallestOf(HIGH_HARMONICS), drawnHertz: 2, wavesAcross: 4,
};

const MOST_STRENGTH = 2;        // the headphone's wave: from nothing to twice the noise
const MOST_DELAY = 0.0006;      // seconds: how late the headphone's wave can be
const SLIDER_STEPS = 200;       // both sliders go from 0 to this
const STRENGTH_SNAP = 0.07;     // a strength left this near 1 goes to 1
const EASE_PER_SECOND = 8;      // how fast the drawn wave follows a change
const PUSH = 0.4;               // the noise moves a column this far, in spacings between columns
const COLUMNS = { narrow: 5, wide: 8 };   // few and far apart, so that the arrows can be read
const DOT_EVERY = 22;           // px between the dots of a column
const ARROW_FROM = 3;           // px: a column pushed less than this gets no arrow
const SMALLEST_EAR = 24;           // px per ear unit: a smaller ear is not drawn
const ARROW_GAP = 16;           // px between the arrows of one column of the shared tube
const BAR_AREA = 56;            // px at the bottom for the bar of the noise heard
const GRAPH_AREA = 84;          // px above that bar for the graph of the eardrum over time
const SMALLEST_ROW = 46;        // px: with rows lower than this, the graph gives them its place
const LOW_TUBE = 46;            // px: in a tube lower than this, the name and the air are closer together
const GRAPH_SECONDS = 4;        // the graph shows this much of the past
const TALLEST_ROW = 0.5;        // a row of air takes at most this much of the height of the figure
const JOIN_AT = 0.56;           // the tubes join this far across the figure
const STILL_BELOW = 0.05;       // noise heard below this counts as none
const VOICE_LEVEL = 0.6;        // the recording next to its loudest

/* Step 6: what a headphone that removes noise leaves of a sound, by frequency. Such headphones
   remove low sounds well and high sounds hardly at all (step 5 shows why: the same lateness
   spoils a high sound more). The numbers are round ones in that spirit, not measurements of
   any headphone. */
const REMOVED_BELOW = 400;      // hertz: below this, only LEFT_OF_LOW of the sound is left
const UNTOUCHED_ABOVE = 2000;   // hertz: above this, the sound is left as it comes
const LEFT_OF_LOW = 0.06;
const REAL_BARS = 28;           // bars of the figure of step 6
const REAL_TOP_HERTZ = 8000;    // the bars go up to this frequency

/* The part of a sound of this frequency that the headphone leaves: from LEFT_OF_LOW to 1. */
function leftAt(hertz) {
  if (hertz <= REMOVED_BELOW) return LEFT_OF_LOW;
  if (hertz >= UNTOUCHED_ABOVE) return 1;
  const along = Math.log(hertz / REMOVED_BELOW) / Math.log(UNTOUCHED_ABOVE / REMOVED_BELOW);
  return LEFT_OF_LOW + (1 - LEFT_OF_LOW) * along;
}

const NOISE_COLOR = COLOR.a1;
const HEADPHONE_COLOR = COLOR.a3;
const VOICE_COLOR = COLOR.a2;
const HEARD_COLOR = COLOR.curve;

export default function setup() {
  const view = openCanvas('c7');
  const { ctx } = view;

  const keyIdea = byId('s7key');
  const honestNote = byId('s7note');   // says what the sound of this page really is
  const playButton = byId('s7play');
  const flipButton = byId('s7flip');
  const headphoneButton = byId('s7on');
  const strengthControl = byId('s7gl');
  const strengthSlider = byId('s7g');
  const delayControl = byId('s7dl');
  const delaySlider = byId('s7d');
  const pitchButton = byId('s7pitch');
  const resetButton = byId('s7reset');
  const recordButton = byId('s7record');
  const statusElement = byId('s7st');

  let noise = LOW_NOISE;
  let flipped = false;        // step 1: the headphone's wave has been turned upside down
  let headphoneOn = false;    // steps 2 and 3
  let strength = 1;           // step 4: the headphone's wave next to the noise
  let delay = 0;              // step 5: seconds the headphone's wave is late
  let drawnCopy = 0;          // the copy as drawn now; follows copyNow() smoothly
  let time = 0;               // seconds, the clock of the figure
  let noiseSound = null;      // while the reader listens: the noise and the headphone's wave
  let voiceSound = null;      // while the reader listens in step 3: the recording, over and over
  let realSound = null;       // while the reader listens in step 6: the recording, both versions
  let real = null;            // step 6, made when first needed: see getReal
  const eardrumPast = [];     // the last GRAPH_SECONDS of the eardrum: { time, push }, oldest first
  let touched = false;        // steps 4 and 5: the reader has moved something in this step
  let highTried = false;      // step 5: the high noise has been heard with the headphone late
  let live = null;            // while the microphone records: { analyser, samples, start }
  let tries = 0;              // recordings asked for, or taken back: only the last one counts
  let voiceSeen = null;       // the reader's recording when this stage was last on screen
  let askedStrength = 0;      // where the two sliders are; a slider itself moves before the page is told
  let askedDelay = 0;
  let statusKey = '';         // what the status line says, as a key of texts.js; '' = nothing

  /* ---------- the headphone's wave ---------- */

  /* The headphone's wave is a copy of the noise times this number:
     -1 is the noise upside down, 1 the noise as it is, 0 no wave at all. */
  function copyNow() {
    const step = steps.step;
    if (step === STEP_FLIP) return flipped ? -1 : 1;
    if (step === STEP_JOIN || step === STEP_VOICE || step === STEP_REAL) return headphoneOn ? -1 : 0;
    if (step === STEP_STRENGTH) return -strength;
    if (step === STEP_TIMING) return -1;
    return 0;
  }

  function delayNow() {
    return steps.step === STEP_TIMING ? delay : 0;
  }

  /* How much noise is heard with this copy and this lateness, next to the noise alone:
     0 = none, 1 = as without headphone, 2 = twice as much.
     Each pure wave of the noise, of frequency f, plus its copy late by τ, leaves
     sqrt(1 + copy² + 2·copy·cos(2π·f·τ)) of itself. */
  function noiseHeard(copy, lateness) {
    let heard = 0;
    let whole = 0;
    noise.harmonics.forEach((amplitude, index) => {
      const turn = TAU * noise.hertz * (index + 1) * lateness;
      heard += amplitude ** 2 * (1 + copy ** 2 + 2 * copy * Math.cos(turn));
      whole += amplitude ** 2;
    });
    return Math.sqrt(Math.max(0, heard) / whole);
  }

  /* ---------- step 6: the recording through the headphone ---------- */

  /* The recording of step 6 and what the headphone leaves of it:
       samples, sampleRate   the recording
       cancelled             the recording with every wave of every slice cut down by leftAt
       bars                  for the figure, low frequencies first: { outside, heard }, the
                             strength of that band as recorded and as left, the strongest
                             band as recorded being 1 */
  function getReal() {
    const recording = getRecording();
    if (real && real.samples === recording.samples) return real;
    const { samples, sampleRate } = recording;
    const analysis = analyseRecording(samples);
    const left = new Float32Array(SLICE_SAMPLES / 2 + 1);
    for (let cycles = 1; cycles < left.length; cycles++) {
      left[cycles] = leftAt(cycles * sampleRate / SLICE_SAMPLES);
    }
    const powers = averagePowers(analysis);
    const bars = barsOfSlice(sampleRate, REAL_BARS, REAL_TOP_HERTZ).map(({ first, last }) => {
      let outside = 0;
      let heard = 0;
      for (let cycles = first; cycles <= last; cycles++) {
        outside += powers[cycles];
        heard += powers[cycles] * left[cycles] ** 2;
      }
      return { outside: Math.sqrt(outside), heard: Math.sqrt(heard) };
    });
    const strongest = Math.max(1e-9, ...bars.map((bar) => bar.outside));
    for (const bar of bars) {
      bar.outside /= strongest;
      bar.heard /= strongest;
    }
    const cancelled = rebuildRecording(analysis, SLICE_SAMPLES / 2, left);
    real = { samples, sampleRate, cancelled, bars };
    return real;
  }

  /* ---------- sound ---------- */

  function isListening() {
    return noiseSound !== null || realSound !== null;
  }

  function forgetSounds() {
    noiseSound = null;
    voiceSound = null;
    realSound = null;
    setPressed(playButton, false);
  }

  function stopListening() {
    for (const sound of [noiseSound, voiceSound, realSound]) {
      if (sound) sound.stop();
    }
    forgetSounds();
  }

  /* Makes the sound the sound of the step on show. Steps 0 to 5: the noise with the
     headphone's wave, which follows the step and the controls; in step 3, the recording too.
     Step 6: the recording alone, as it comes from outside or as the headphone leaves it. */
  function matchSoundToStep() {
    const step = steps.step;
    const wantsReal = step === STEP_REAL;
    const wantsVoice = step === STEP_VOICE;

    if (!wantsReal && !noiseSound) noiseSound = startNoiseWithCopy(noise.hertz, noise.harmonics);
    if (wantsReal && noiseSound) {
      noiseSound.stop();
      noiseSound = null;
    }
    if (noiseSound) noiseSound.setCopy(copyNow(), delayNow());

    if (wantsVoice && !voiceSound) {
      const recording = getRecording();
      voiceSound = playSamples(recording.samples, recording.sampleRate, VOICE_LEVEL, true);
    }
    if (!wantsVoice && voiceSound) {
      voiceSound.stop();
      voiceSound = null;
    }

    if (wantsReal && !realSound) {
      const { samples, cancelled, sampleRate } = getReal();
      realSound = playTwoVersions(samples, cancelled, sampleRate);
    }
    if (!wantsReal && realSound) {
      realSound.stop();
      realSound = null;
    }
    if (realSound) realSound.show(headphoneOn ? 1 : 0);
  }

  function startListening() {
    matchSoundToStep();
    setPressed(playButton, isListening());
  }

  /* Called every frame: while the reader listens, the sound is the sound of the figure. */
  function keepSoundCurrent() {
    if (!isListening()) return;
    if (isAnySoundPlaying()) matchSoundToStep();
    else forgetSounds();   // the deck has stopped every sound
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'play', 'flip', 'headphone', 'strength', 'delay', 'pitch',
     'next', or '' when there is nothing to do here now: the microphone is recording, or the
     stage is done. */
  function nextAction(step) {
    if (isRecording()) return '';
    if (!isListening()) return 'play';
    if (step === STEP_NOISE) return 'next';
    if (step === STEP_FLIP) return flipped ? 'next' : 'flip';
    if (step === STEP_STRENGTH) return touched && strength === 1 ? 'next' : 'strength';
    if (step === STEP_TIMING) {
      if (!touched) return 'delay';
      if (highTried) return 'next';
      if (noise === LOW_NOISE) return 'pitch';
      return 'delay';
    }
    if (step === STEP_REAL) return headphoneOn ? '' : 'headphone';
    return headphoneOn ? 'next' : 'headphone';
  }

  function isDone() {
    return steps.step === STEP_REAL && headphoneOn && isListening();
  }

  /* The lead, the controls and the key idea of this moment. Called every frame.
     A control comes in when its turn comes: "record" once the headphone is on; in step 5,
     "high noise" and "on time again" once the reader has moved the slider. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction(step);
    steps.lead({
      play: playButton,
      flip: flipButton,
      headphone: headphoneButton,
      next: steps.nextButton,
      strength: strengthControl,
      delay: delayControl,
      pitch: pitchButton,
    }[action] || null);
    setVisible(recordButton, (step === STEP_VOICE || step === STEP_REAL) && (headphoneOn || live !== null));
    setVisible(pitchButton, step === STEP_TIMING && touched);
    setVisible(resetButton, step === STEP_TIMING && touched);
    // shown where the page claims silence; later steps need the room for the figure
    setVisible(honestNote, (step === STEP_JOIN || step === STEP_VOICE) && headphoneOn);
    setText(playButton, isListening() ? 'stop' : 'nclisten');
    setPressed(headphoneButton, headphoneOn);
    setText(headphoneButton, headphoneOn ? 'ncheadphoneon' : 'ncheadphoneoff');
    setPressed(flipButton, flipped);
    setPressed(pitchButton, noise === HIGH_NOISE);

    let idea = '';
    if (step === STEP_FLIP && flipped) idea = 'nck';
    if (step === STEP_JOIN && headphoneOn) idea = 'nck';
    if (step === STEP_VOICE && headphoneOn) idea = 'nck3';
    if (step === STEP_TIMING) idea = 'nck4';
    if (step === STEP_REAL && headphoneOn) idea = 'nck6';
    showKeyIdea(keyIdea, idea);
  }

  /* Step 4: is the headphone's wave weaker than the noise, stronger, or equal? */
  function strengthCaption() {
    if (!touched) return t('nc4');
    if (strength < 1) return t('nc4weak');
    if (strength > 1) return t('nc4strong');
    return t('nc4equal');
  }

  /* Step 5: how much noise the lateness lets through, and what to do next: make the wave
     late, try the high noise, or go on. */
  function timingCaption(action) {
    if (!touched) return t('nc5');
    const isHigh = noise === HIGH_NOISE;
    const heard = noiseHeard(copyNow(), delayNow());
    let said = t(isHigh ? 'nc5high' : 'nc5some')(Math.round(100 * heard));
    if (heard < STILL_BELOW) said = t('nc5still');
    else if (heard > 1) said = t('nc5worse');
    return said + ' ' + t({ delay: 'nc5dolate', pitch: 'nc5dopitch', next: 'pressnext' }[action]);
  }

  function showCaption() {
    const step = steps.step;
    const action = nextAction(step);
    let text = '';
    if (action === 'play') text = t(step === STEP_NOISE || step === STEP_REAL ? 'nc' + step : 'ncplay');
    else if (step === STEP_NOISE) text = t('nc0b');
    else if (step === STEP_FLIP) text = t(flipped ? 'nc1b' : 'nc1');
    else if (step === STEP_JOIN) text = t(headphoneOn ? 'nc2b' : 'nc2');
    else if (step === STEP_VOICE) text = t(headphoneOn ? 'nc3b' : 'nc3');
    else if (step === STEP_STRENGTH) text = strengthCaption();
    else if (step === STEP_TIMING) text = timingCaption(action);
    else if (step === STEP_REAL) text = headphoneOn ? `${t('nc6b')} ${t('godown')}` : t('nc6listening');
    if (live) text = t('s6crec');
    steps.say(text);
  }

  /* ---------- recording a voice here ---------- */

  function showRecordButton() {
    setText(recordButton, hasVoice() ? 'recagain' : 'recvoice');
  }

  /* The status line says how the microphone is doing; with nothing to say, in the last step
     and next to "record", it says what to try. */
  function showStatus() {
    const key = statusKey || (isDone() && !live ? 'nc6tip' : '');
    if ((statusElement.dataset.i18n || '') !== key) setText(statusElement, key);
  }

  /* Records the reader's voice; the sound stops for the recording and comes back after it. */
  async function record() {
    if (isRecording()) return;
    const thisTry = ++tries;
    stopListening();
    recordButton.disabled = true;
    statusKey = 'micask';
    showStatus();
    try {
      const voice = await recordVoice({
        stillWanted: () => thisTry === tries && isActive('s7'),
        onStarted: (analyser) => {
          statusKey = '';
          showStatus();
          live = {
            analyser,
            samples: new Float32Array(analyser.fftSize),
            start: audioContext.currentTime,
          };
        },
      });
      if (thisTry !== tries) return;   // taken back
      statusKey = '';
      if (voice && isActive('s7')) startListening();
    } catch (error) {
      if (thisTry !== tries) return;
      statusKey = error.textKey || 'recno';
    }
    live = null;
    recordButton.disabled = false;
    showRecordButton();
    showStatus();
  }

  /* The sound goes on from one step to the next: keepSoundCurrent makes it the sound of the
     new step. */
  const steps = createSteps('s7', STEP_REAL, (step) => {
    headphoneOn = false;
    flipped = false;
    touched = false;
    highTried = false;
    if (!isRecording()) statusKey = '';   // what was said of the last try to record has been read
    strength = 1;
    delay = 0;
    moveSliders(SLIDER_STEPS / MOST_STRENGTH, 0);
    setVisible(flipButton, step === STEP_FLIP);
    setVisible(headphoneButton, step === STEP_JOIN || step === STEP_VOICE || step === STEP_REAL);
    setVisible(strengthControl, step === STEP_STRENGTH);
    setVisible(delayControl, step === STEP_TIMING);
    if (step !== STEP_TIMING && noise !== LOW_NOISE) {
      noise = LOW_NOISE;
      if (noiseSound) noiseSound.setNoise(noise.hertz, noise.harmonics);
    }
  });

  function moveSliders(strengthValue, delayValue) {
    askedStrength = strengthValue;
    askedDelay = delayValue;
    strengthSlider.value = strengthValue;
    delaySlider.value = delayValue;
  }

  steps.remembers({
    get: () => ({
      headphoneOn, flipped, strength, delay, touched, highTried, isHigh: noise === HIGH_NOISE,
      statusKey, voice: boxOf(getVoice()), isLive: isRecording(), sounding: isListening(),
      askedStrength, askedDelay,
    }),
    set(kept) {
      tries++;
      dropRecording();
      live = null;
      recordButton.disabled = false;
      if (!kept.sounding) stopListening();
      if (getVoice() !== fromBox(kept.voice)) {
        putVoiceBack(fromBox(kept.voice));
        // what sounds is the other recording: it goes on with this one (keepSoundCurrent)
        if (isListening()) {
          stopListening();
          startListening();
        }
      }
      ({ headphoneOn, flipped, strength, delay, touched, highTried, statusKey } = kept);
      moveSliders(kept.askedStrength, kept.askedDelay);
      noise = kept.isHigh ? HIGH_NOISE : LOW_NOISE;
      if (noiseSound) noiseSound.setNoise(noise.hertz, noise.harmonics);
      showRecordButton();
      showCaption();
      showGuidance();
      showStatus();
    },
  });

  /* ---------- drawing: the waves ---------- */

  /* The noise at a column, at this moment: from -1 to 1. along: the column, from 0 (left) to 1.
     lateness: seconds of real sound by which the wave is late. */
  function noiseAt(along, lateness) {
    const turn = TAU * (noise.drawnHertz * time - noise.wavesAcross * along - noise.hertz * lateness);
    let value = 0;
    noise.harmonics.forEach((amplitude, index) => {
      value += amplitude * Math.sin((index + 1) * turn);
    });
    return value / noise.tallest;
  }

  /* Step 3: the recording, drawn as a tremble finer and faster than the noise; elsewhere,
     nothing. */
  function voicePush(along) {
    if (steps.step !== STEP_VOICE) return 0;
    return 0.2 * Math.sin(TAU * (7 * time - 5 * along)) + 0.12 * Math.sin(TAU * (10 * time - 8 * along));
  }

  const noisePush = (along) => noiseAt(along, 0);
  const headphonePush = (along) => drawnCopy * noiseAt(along, delayNow());
  const heardPush = (along) => noisePush(along) + headphonePush(along) + voicePush(along);

  /* ---------- drawing: the pieces ---------- */

  /* An arrow for one push: from fromX, `reach` pixels to the right (to the left if negative). */
  function drawPush(fromX, y, reach, color) {
    if (Math.abs(reach) > ARROW_FROM) arrow(ctx, fromX, y, fromX + reach, y, color, 2.6);
  }

  /* One column of air between two heights: a faint line where the column rests, and the
     column, a few dots on a line, pushed sideways by `push` (in units of PUSH spacings).
     withArrow: an arrow at mid height says which way the push goes, and how far. */
  function drawColumn(restX, top, bottom, spacing, push, color, withArrow = true) {
    const x = restX + spacing * PUSH * push;
    pencilLine(ctx, restX, top - 4, restX, bottom + 4, COLOR.ink, 0.3);
    stroke(ctx, { color, alpha: 0.45, width: 1.5 }, () => {
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
    });
    const dotCount = Math.max(2, Math.round((bottom - top) / DOT_EVERY) + 1);
    for (let i = 0; i < dotCount; i++) {
      dot(ctx, x, top + (bottom - top) * i / (dotCount - 1), 3.2, color);
    }
    if (withArrow) drawPush(restX, (top + bottom) / 2, spacing * PUSH * push, color);
  }

  /* The ear, to the right of the air, `unit` pixels per ear unit (the ear is 1.5 units tall):
     the air that reaches the ear pushes the eardrum in and out. */
  function drawEarAt(x, top, unit) {
    const swing = EAR_SWING * clamp(heardPush(1), -2, 2);
    const restX = x + unit * 0.45;   // the middle of the eardrum, at rest
    if (unit < SMALLEST_EAR) return { restX, x: restX, y: top + unit };
    drawEar(ctx, restX, top + unit, unit, swing, { color: COLOR.ink, alpha: 0.85, width: 1.4 });
    return { restX, x: restX + swing * unit, y: top + unit };
  }

  /* Under the figure: how far the air has pushed the eardrum over the last GRAPH_SECONDS,
     the newest moment at the right, under the ear. A dot marks the middle of the eardrum in
     the drawn ear, another the newest point of the graph, and a line joins the two dots: the
     graph is the movement of that dot.
     eardrum: what drawEarAt returns. */
  function drawEardrumGraph(left, top, area, eardrum) {
    const right = eardrum.restX;
    const middle = top + 16 + (area - 22) / 2;
    const tallest = (area - 22) / 2 - 2;        // px for the largest push drawn
    // only in step 1 can the two waves together push twice as far as the noise
    const most = steps.step === STEP_FLIP ? 2 : 1.15;
    const pushY = (push) => middle - tallest * clamp(push, -most, most) / most;
    const timeX = (pastTime) => right - (right - left) * (time - pastTime) / GRAPH_SECONDS;

    label(ctx, t('ncgraph'), left, top + 12, { size: 12, color: HEARD_COLOR, alpha: 0.95 });
    pencilLine(ctx, left, middle, right, middle, COLOR.ink, 0.35);
    stroke(ctx, { color: HEARD_COLOR, alpha: 1, width: 2 }, () => {
      eardrumPast.forEach((past, index) => {
        if (index === 0) ctx.moveTo(timeX(past.time), pushY(past.push));
        else ctx.lineTo(timeX(past.time), pushY(past.push));
      });
    });

    const newest = eardrumPast[eardrumPast.length - 1];
    if (!newest) return;
    pencilLine(ctx, eardrum.x, eardrum.y, right, pushY(newest.push), HEARD_COLOR, 0.7);
    dot(ctx, eardrum.x, eardrum.y, 4, HEARD_COLOR);
    dot(ctx, right, pushY(newest.push), 4, HEARD_COLOR);
  }

  /* Under the figure: how much noise is heard, as a bar from silence to twice the noise.
     The mark in the middle is the noise without headphone. */
  function drawNoiseHeard(left, right, top, heard) {
    const width = right - left;
    const shown = clamp(heard / MOST_STRENGTH, 0, 1);
    let color = COLOR.curve;
    if (heard < STILL_BELOW) color = COLOR.a2;
    if (heard > 1) color = COLOR.a1;
    label(ctx, t('ncheard'), left, top + 14, { size: 13, color });
    fillRect(ctx, left, top + 22, width, 10, COLOR.ink, 0.15);
    fillRect(ctx, left, top + 22, width * shown, 10, color, 1);
    const markX = left + width / MOST_STRENGTH;
    pencilLine(ctx, markX, top + 18, markX, top + 36, COLOR.ink, 0.9);
    const scale = { size: 12, alpha: 0.8 };
    label(ctx, t('ncsilence'), left, top + 50, scale);
    label(ctx, t('ncnone'), markX, top + 50, { ...scale, align: 'center' });
    label(ctx, t('ncdouble'), right, top + 50, { ...scale, align: 'right' });
  }

  /* ---------- drawing: the two figures ---------- */

  /* The height for the graph of the eardrum: none where it would leave the rows of air too
     low to be read (a small phone, with a long caption); on a computer, a part of the space. */
  function graphAreaFor(rowCount, space) {
    if ((space - GRAPH_AREA) / rowCount < SMALLEST_ROW) return 0;
    return onComputer() ? Math.max(GRAPH_AREA, space * 0.24) : GRAPH_AREA;
  }

  /* Steps 0 and 1: rows of air with the same columns, each row with its name: the noise,
     and from step 1 on, the headphone's wave and both together. The ear is at the last row. */
  function drawRows() {
    const { width, height } = view;
    const rows = [{ name: 'ncrow1', push: noisePush, color: NOISE_COLOR }];
    if (steps.step === STEP_FLIP) {
      rows.push({ name: 'ncrow2', push: headphonePush, color: HEADPHONE_COLOR });
      rows.push({ name: 'ncrow3', push: heardPush, color: HEARD_COLOR });
    }
    const barArea = rows.length > 1 ? BAR_AREA : 0;
    const graphArea = graphAreaFor(rows.length, height - 6 - barArea);
    const below = barArea + graphArea;   // the graph of the eardrum, and under the graph the bar
    const tallestRow = onComputer() ? Infinity : height * TALLEST_ROW;
    const rowHeight = Math.min(tallestRow, (height - 6 - below) / rows.length);
    const columnsHeight = rowHeight - 42;
    const earUnit = Math.min(columnsHeight / 1.5, onComputer() ? width * 0.2 : Infinity);
    const left = 16;
    const right = width - 12 - earUnit * 1.25;   // the ear goes to the right of this
    const columnCount = width < 500 ? COLUMNS.narrow : COLUMNS.wide;
    const spacing = (right - left) / columnCount;

    rows.forEach((row, index) => {
      const top = 6 + rowHeight * index;
      label(ctx, t(row.name), left, top + 12, { size: 13, color: row.color, alpha: 0.95 });
      for (let column = 0; column < columnCount; column++) {
        const along = (column + 0.5) / columnCount;
        const restX = left + spacing * (column + 0.5);
        drawColumn(restX, top + 26, top + 26 + columnsHeight, spacing, row.push(along), row.color);
      }
    });
    const aboveEar = (columnsHeight - 1.5 * earUnit) / 2;   // the ear is level with the middle of the columns
    const eardrum = drawEarAt(right, 6 + rowHeight * (rows.length - 1) + 26 + aboveEar, earUnit);
    if (graphArea > 0) drawEardrumGraph(left, height - below, graphArea, eardrum);
    if (rows.length > 1) drawNoiseHeard(left, right, height - BAR_AREA, noiseHeard(drawnCopy, 0));
  }

  /* From step 2 on: tubes, one above another, that join into one tube, which ends at the
     ear. Each tube brings one wave: the noise, the headphone's wave and, in step 3, the
     recording. In the tube they share, a column of air gets every push at once: the column
     is drawn where the pushes together leave it. Each wave has, in its colour, a faint
     column where that wave alone would leave the air, and an arrow from where the air rests
     to that faint column. One faint column on each side, as far one as the other, and the
     air still between them: that is the cancelling. */
  function drawTubes() {
    const { width, height } = view;
    const step = steps.step;
    const tubes = [
      { name: 'ncrow1', push: noisePush, color: NOISE_COLOR },
      { name: 'ncrow2', push: headphonePush, color: HEADPHONE_COLOR },
    ];
    if (step === STEP_VOICE) tubes.push({ name: 'ncrowvoice', push: voicePush, color: VOICE_COLOR });

    const top = 8;
    const graphArea = graphAreaFor(tubes.length, height - BAR_AREA - 16);
    const bottom = height - BAR_AREA - graphArea - 8;
    const tubeHeight = (bottom - top) / tubes.length;
    const earUnit = Math.min(onComputer() ? Infinity : 64, (bottom - top) / 1.9, width * 0.17);
    const left = 16;
    const right = width - 12 - earUnit * 1.25;
    const joinX = left + (right - left) * JOIN_AT;
    const columnCount = width < 500 ? COLUMNS.narrow : COLUMNS.wide;
    const spacing = (right - left) / columnCount;
    const tubeTop = (index) => top + tubeHeight * index;
    // in a tube, from its top: its name and the air under the name, closer together in a low tube
    const low = tubeHeight < LOW_TUBE;
    const nameY = low ? 13 : 16;
    const airFrom = low ? 19 : 28;
    const airTo = tubeHeight - (low ? 4 : 10);

    // the walls: above, below, and between the tubes up to where the tubes join
    stroke(ctx, { color: COLOR.ink, alpha: 0.7, width: 1.6 }, () => {
      ctx.moveTo(left, top);
      ctx.lineTo(right, top);
      ctx.moveTo(left, bottom);
      ctx.lineTo(right, bottom);
      for (let index = 1; index < tubes.length; index++) {
        ctx.moveTo(left, tubeTop(index));
        ctx.lineTo(joinX, tubeTop(index));
      }
    });

    const noiseIsGone = noiseHeard(drawnCopy, delayNow()) < STILL_BELOW;
    // with the noise gone, what moves the shared air in step 3 is the recording alone
    const sharedColor = step === STEP_VOICE && noiseIsGone ? VOICE_COLOR : HEARD_COLOR;
    for (let column = 0; column < columnCount; column++) {
      const along = (column + 0.5) / columnCount;
      const restX = left + spacing * (column + 0.5);
      if (restX < joinX) {
        tubes.forEach((tube, index) => {
          drawColumn(restX, tubeTop(index) + airFrom, tubeTop(index) + airTo, spacing, tube.push(along),
            tube.color);
        });
      } else {
        // every wave the same way: a faint column where that wave alone would leave the air,
        // and an arrow from where the air rests to that faint column. Not in step 3: three
        // waves at once are too much to read, and the air alone tells that step
        const marked = step === STEP_VOICE ? [] : tubes;
        const reaches = marked.map((tube) => spacing * PUSH * tube.push(along));
        reaches.forEach((reach, index) => {
          if (Math.abs(reach) <= ARROW_FROM) return;
          stroke(ctx, { color: marked[index].color, alpha: 0.4, width: 5 }, () => {
            ctx.moveTo(restX + reach, top + 28);
            ctx.lineTo(restX + reach, bottom - 10);
          });
        });
        drawColumn(restX, top + 28, bottom - 10, spacing, heardPush(along), sharedColor, false);
        reaches.forEach((reach, index) => {
          const y = (top + bottom) / 2 + ARROW_GAP * (index - (marked.length - 1) / 2);
          drawPush(restX, y, reach, marked[index].color);
        });
      }
    }

    const name = { size: 13, alpha: 0.95 };
    tubes.forEach((tube, index) => {
      // on a narrow screen a long name gets smaller, to end where the tubes join
      const room = joinX - left - 4;
      const size = Math.min(name.size, name.size * room / labelWidth(ctx, t(tube.name), name.size));
      label(ctx, t(tube.name), left + 4, tubeTop(index) + nameY, { ...name, size, color: tube.color });
    });
    let sharedName = 'nctogether';
    if (step === STEP_VOICE) sharedName = noiseIsGone ? 'nctogethervoiceon' : 'nctogethervoice';
    label(ctx, t(sharedName), right - 2, top + 16, { ...name, color: sharedColor, align: 'right' });

    const eardrum = drawEarAt(right, (top + bottom) / 2 - earUnit * 0.75, earUnit);
    if (graphArea > 0) drawEardrumGraph(left, height - BAR_AREA - graphArea, graphArea, eardrum);
    // on the narrowest screens the bar goes under the ear too: its three words need the width
    const barRight = right - left < 210 ? width - 12 : right;
    drawNoiseHeard(left, barRight, height - BAR_AREA, noiseHeard(drawnCopy, delayNow()));
  }

  /* Step 6: the recording by frequency, low on the left and high on the right. Each bar is
     drawn twice: as an outline, how strong that frequency comes from outside; filled, how
     strong it is heard. With the headphone on, the filled bars of the low frequencies sink. */
  function drawReal() {
    const { width, height } = view;
    const { bars } = getReal();
    const left = 16;
    const right = width - 16;
    const top = 34;
    const bottom = height - 28;
    const barWidth = (right - left) / bars.length;
    const on = clamp(-drawnCopy, 0, 1);   // 0 = headphone off, 1 = on
    // the square root lets the weak high frequencies be seen next to the strong low ones
    const barHeight = (strength) => (bottom - top) * Math.sqrt(strength);

    bars.forEach((bar, index) => {
      const x = left + barWidth * index;
      const outside = barHeight(bar.outside);
      const heard = barHeight(bar.outside + (bar.heard - bar.outside) * on);
      fillRect(ctx, x + 1, bottom - heard, barWidth - 2, heard, HEARD_COLOR, 0.9);
      stroke(ctx, { color: NOISE_COLOR, alpha: 0.9, width: 1.4 }, () => {
        ctx.rect(x + 1, bottom - outside, barWidth - 2, outside);
      });
    });
    pencilLine(ctx, left, bottom, right, bottom, COLOR.ink, 0.6);

    const name = { size: 13, alpha: 0.95 };
    label(ctx, t('ncoutside'), left, 16, { ...name, color: NOISE_COLOR });
    label(ctx, t('ncyouhear'), right, 16, { ...name, color: HEARD_COLOR, align: 'right' });
    const scale = { size: 12, alpha: 0.8 };
    label(ctx, t('ncbass'), left, bottom + 18, scale);
    label(ctx, t('nctreble'), right, bottom + 18, { ...scale, align: 'right' });
  }

  /* While the microphone records: the sound as it comes in, and the seconds left, large. */
  function drawLiveRecording() {
    const { width, height } = view;
    const { analyser, samples, start } = live;
    analyser.getFloatTimeDomainData(samples);
    let loudest = 0.05;
    for (const sample of samples) loudest = Math.max(loudest, Math.abs(sample));
    const waveY = (x) => {
      const index = Math.floor((x - 16) / (width - 44) * (samples.length - 1));
      return height * 0.55 - height * 0.3 * samples[index] / loudest;
    };
    penCurve(ctx, 16, width - 28, waveY, COLOR.curve, 2.4, 1, 2);

    const secondsLeft = RECORDING_SECONDS - (audioContext.currentTime - start);
    dot(ctx, width / 2 - 78, height * 0.14 - 8, 8, COLOR.a1, 0.5 + 0.5 * pulseAt(steps.seconds));
    label(ctx, t('recnow')(Math.max(1, Math.ceil(secondsLeft))), width / 2 - 60, height * 0.14, {
      size: 26, color: COLOR.a1, alpha: 1,
    });
  }

  function draw(dt) {
    time += dt;
    steps.seconds += dt;
    drawnCopy += (copyNow() - drawnCopy) * Math.min(1, EASE_PER_SECOND * dt);
    eardrumPast.push({ time, push: heardPush(1) });
    while (eardrumPast[0].time < time - GRAPH_SECONDS) eardrumPast.shift();
    keepSoundCurrent();
    if (isListening() && noise === HIGH_NOISE && noiseHeard(copyNow(), delayNow()) >= STILL_BELOW) highTried = true;
    showCaption();
    showGuidance();
    showStatus();
    clear(view);
    if (live) drawLiveRecording();
    else if (steps.step === STEP_REAL) drawReal();
    else if (steps.step <= STEP_FLIP) drawRows();
    else drawTubes();
  }

  /* ---------- start ---------- */

  playButton.addEventListener('click', () => {
    if (isListening()) stopListening();
    else startListening();
  });
  flipButton.addEventListener('click', () => {
    flipped = !flipped;
  });
  headphoneButton.addEventListener('click', () => {
    headphoneOn = !headphoneOn;
  });
  strengthSlider.addEventListener('input', () => {
    askedStrength = Number(strengthSlider.value);
    strength = MOST_STRENGTH * askedStrength / SLIDER_STEPS;
    if (Math.abs(strength - 1) < STRENGTH_SNAP) strength = 1;
    if (strength !== 1) touched = true;   // still a tie: nothing has changed yet
  });
  delaySlider.addEventListener('input', () => {
    askedDelay = Number(delaySlider.value);
    delay = MOST_DELAY * askedDelay / SLIDER_STEPS;
    touched = true;
  });
  pitchButton.addEventListener('click', () => {
    noise = noise === LOW_NOISE ? HIGH_NOISE : LOW_NOISE;
    if (noiseSound) noiseSound.setNoise(noise.hertz, noise.harmonics);
    touched = true;
  });
  resetButton.addEventListener('click', () => {
    delay = 0;
    moveSliders(askedStrength, 0);
  });
  recordButton.addEventListener('click', record);

  showRecordButton();
  steps.goTo(STEP_NOISE);

  return {
    view,
    draw,
    done: isDone,
    enter() {   // the reader may have recorded a voice in another stage since the last visit
      if (getVoice() !== voiceSeen) steps.forget();
      showRecordButton();
    },
    leave() {   // the deck has already stopped every sound
      stopRecording();
      forgetSounds();
      voiceSeen = getVoice();
    },
    translate() {
      showCaption();
    },
  };
}
