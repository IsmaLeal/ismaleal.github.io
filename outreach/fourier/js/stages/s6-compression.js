/* Stage 6 · how a voice message travels, told step by step.
   Step 0  a little piece of the recording, as the phone stores it: point by point
   Step 1  that piece is a sum of pure frequencies: the reader adds them with a slider, strongest
           first, and watches the sum close in on the original
   Step 2  the same is done with every piece: the whole recording and the rebuilt one, to hear
           and compare
   Step 3  a pure frequency is three numbers: each row shows its three
   Step 4  the count: a grid with one cell per number of the piece, lit the few that travel
   Step 5  free play, a mixing desk: the frequencies of the piece as bars, low notes at the
           left; the reader chooses one bar or many, raises or lowers them, sees the piece
           change and hears the whole recording with that change

   In every step the caption gives one instruction, and the control it names leads; when the
   instruction is a gesture on the desk, the desk draws a pulsing mark (see nextAction).

   The recording is the reader's voice, recorded here or in stage 3; before that, an example.
   The mathematics (cutting into pieces, finding the pure waves, rebuilding) is in ../slices.js. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, openCanvas, onComputer, clear, stroke, outlineRect, fillRect, penStroke, penCurve, pencilLine, dot,
  label, labelWidth, pulseAt,
} from '../draw.js';
import {
  byId, setVisible, setPressed, setQuiet, pointerPosition, showKeyIdea, createSteps, boxOf, fromBox,
} from '../dom.js';
import { t, setText } from '../i18n.js';
import {
  audioContext, playSamples, stopAllSounds, isAnySoundPlaying,
} from '../audio.js';
import {
  RECORDING_SECONDS, recordVoice, isRecording, stopRecording, dropRecording, getRecording, hasVoice, getVoice,
  putVoiceBack,
} from '../recording.js';
import {
  SLICE_SAMPLES, loudestSliceStart, sinesOfSlice, sumOfSines, analyseRecording, rebuildRecording,
  barsOfSlice,
} from '../slices.js';
import { isActive } from '../deck.js';

const STEP_PIECE = 0;
const STEP_ADD = 1;
const STEP_HEAR = 2;
const STEP_NUMBERS = 3;
const STEP_COUNT = 4;
const STEP_PLAY = 5;

/* The slider has one stop per entry: how many pure frequencies are added up. */
const WAVE_COUNTS = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 50, 100];
const NUMBERS_PER_WAVE = 3;        // its frequency, how strong it is, and where it starts
const ROW_HEIGHT = 34;             // px, of the row of one pure wave
const ROW_NUMBERS_HEIGHT = 15;     // px more per row when the row shows its three numbers
/* Free play, the mixing desk. */
const MOST_GAIN = 2;               // a bar goes from 0 to this many times its real strength
const BAR_COUNT = 32;              // bars on the desk
const DESK_TOP_HERTZ = 8000;       // the desk shows the frequencies up to this one
const GESTURE_STARTS = 6;          // px a pointer must move before a drag counts as a drag
const UNITY_HEIGHT = 0.7;          // the tallest bar, as recorded, takes this much of the desk
/* A figure too short for the desk under the piece (a phone held sideways) puts them side by side. */
const SMALLEST_DESK = 80;          // px: a desk under the piece is never shorter than this
const SMALLEST_GRID = 40;          // px: the grid of numbers of step 4 is never lower than this
const PIECE_SHARE = 0.4;           // side by side, the piece takes this much of the width

const LEGEND_HEIGHT = 16;          // px above the piece for "original" and "sum"
const MOST_ROWS = 5;
const GRID_COLUMNS = 64;           // the grid of the last step: one cell per number of a piece
const WAVE_COLORS = [COLOR.a1, COLOR.a2, COLOR.a3];
const QUIET_RECORDING = 0.02;      // a recording whose loudest sample is below this heard nothing

/* How alike the sum and the original are, from 0 to 1, in the words of the caption:
   the caption uses the first of these that the likeness does not reach. */
const LIKENESS_LEVELS = [0.5, 0.85, 0.97];
const ALIKE_LEVEL = 2;             // from this level on, the caption sends the reader on

function peakOf(samples) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  return peak;
}

/* A whole recording drawn small: its lowest and highest sample in each pixel column.
   Kept per recording, and computed again only when the number of columns changes. */
const envelopes = new WeakMap();
function envelopeOf(samples, columnCount) {
  let envelope = envelopes.get(samples);
  if (!envelope || envelope.lows.length !== columnCount) {
    const lows = new Float32Array(columnCount);
    const highs = new Float32Array(columnCount);
    const samplesPerColumn = samples.length / columnCount;
    for (let column = 0; column < columnCount; column++) {
      const end = Math.floor((column + 1) * samplesPerColumn);
      for (let i = Math.floor(column * samplesPerColumn); i < end; i++) {
        lows[column] = Math.min(lows[column], samples[i]);
        highs[column] = Math.max(highs[column], samples[i]);
      }
    }
    envelope = { lows, highs };
    envelopes.set(samples, envelope);
  }
  return envelope;
}

export default function setup() {
  const view = openCanvas('c6');
  const { ctx, element: canvas } = view;

  const keyIdea = byId('s6key');
  const statusElement = byId('s6st');
  const countControl = byId('s6waves');   // the slider with its name
  const countSlider = byId('s6n');
  const countReadout = byId('s6count');
  const originalButton = byId('s6orig');
  const rebuiltButton = byId('s6rec');
  const recordButton = byId('s6record');
  const mixButton = byId('s6mix');
  const resetButton = byId('s6reset');
  const allButton = byId('s6all');
  const lowButton = byId('s6low');
  const highButton = byId('s6high');

  let recording = null;       // the recording on show: { samples, sampleRate }
  let recordingPeak = 1;      // its loudest sample
  let piece = null;           // the piece on show; see choosePiece
  let waveCount = WAVE_COUNTS[0];   // how many pure frequencies are added up
  let sum = null;             // their sum, one value per point of the piece
  let likeness = 0;           // how alike the sum and the piece are, from 0 to 1
  let wholeAnalysis = null;   // every piece of the recording analysed, once it is needed
  let rebuilt = null;         // the recording rebuilt with waveCount waves per piece
  let playing = null;         // the sound now playing: { what, start, duration }
  let live = null;            // while the microphone records: { analyser, samples, start }
  let tries = 0;              // recordings asked for, or taken back: only the last one counts
  let statusKey = '';         // what the status line says, as a key of texts.js; '' = the source
  let wavesTouched = false;   // has the reader changed the number of waves?
  // what the reader has heard, for the guidance of step 2:
  // the rebuilt recording with this many waves (0 = never), and the original
  const heard = { rebuiltCount: 0, original: false };
  // free play, the mixing desk:
  let bars = [];              // see barsOfSlice in ../slices.js
  let barOfCycles = null;     // barOfCycles[cycles]: the bar of that wave; -1 above the desk
  let barGains = null;        // barGains[bar] multiplies the strength of the waves of the bar
  const chosenBars = new Set();   // the bars that a drag up or down moves
  let levelsTouched = false;  // has the reader raised or lowered a bar?
  let loweredHigh = false;    // has the reader lowered the high bars, all of them and no other?
  let mix = null;             // the whole recording with the bars applied
  let dragging = '';          // what the pointer drags: '', 'piece' or 'desk'
  let deskDrag = null;        // while the pointer is down on the desk; see onPointerDown
  let lastLayout = null;      // the layout of the last frame, for the pointer
  let tipShown = false;       // the status line shows the gestures of the desk (see showStatus)

  /* ---------- the recording and the piece on show ---------- */

  /* Puts on show the piece that starts at this sample, split into its pure waves. */
  function choosePiece(start) {
    const { samples } = recording;
    const firstSample = clamp(Math.round(start), 0, Math.max(0, samples.length - SLICE_SAMPLES));
    const { mean, sines } = sinesOfSlice(samples, firstSample);
    const values = new Float32Array(SLICE_SAMPLES);
    let peak = 1e-9;
    for (let i = 0; i < SLICE_SAMPLES; i++) {
      values[i] = samples[firstSample + i] || 0;
      peak = Math.max(peak, Math.abs(values[i] - mean));
    }
    piece = { start: firstSample, values, mean, sines, peak };
    updateSum();
  }

  /* Lays the desk out for the recording on show, every bar as recorded and none chosen or moved yet. */
  function setUpDesk() {
    bars = barsOfSlice(recording.sampleRate, BAR_COUNT, DESK_TOP_HERTZ);
    barOfCycles = new Int16Array(SLICE_SAMPLES / 2 + 1).fill(-1);
    bars.forEach(({ first, last }, bar) => barOfCycles.fill(bar, first, last + 1));
    barGains = new Float32Array(bars.length).fill(1);
    chosenBars.clear();
    levelsTouched = false;
    loweredHigh = false;
    mix = null;
  }

  /* What the desk does to a wave: the gain of its bar; above the desk, nothing. */
  function gainOfCycles(cycles) {
    const bar = barOfCycles[cycles];
    return bar < 0 ? 1 : barGains[bar];
  }

  /* The sum on show: until free play, the waveCount strongest waves of the piece;
     in free play, every wave of the piece, each as strong as its knob says. */
  function updateSum() {
    if (steps.step === STEP_PLAY) {
      const mixed = piece.sines.map((sine) => ({
        ...sine,
        amplitude: sine.amplitude * gainOfCycles(sine.cycles),
      }));
      sum = sumOfSines(piece.mean, mixed, mixed.length);
    } else {
      sum = sumOfSines(piece.mean, piece.sines, waveCount);
    }
    let difference = 0;
    let size = 1e-12;
    for (let i = 0; i < SLICE_SAMPLES; i++) {
      difference += (sum[i] - piece.values[i]) ** 2;
      size += (piece.values[i] - piece.mean) ** 2;
    }
    likeness = clamp(1 - Math.sqrt(difference / size), 0, 1);
  }

  /* Takes the recording there is now, if it is not the one on show already.
     madeHere: recorded in this stage, which can be taken back; one that comes from another stage cannot. */
  function useLatestRecording(madeHere = false) {
    if (recording === getRecording()) return;
    showRecording(getRecording());
    if (!madeHere) steps.forget();
  }

  function showRecording(newRecording) {
    recording = newRecording;
    recordingPeak = Math.max(1e-9, peakOf(recording.samples));
    wholeAnalysis = null;
    rebuilt = null;
    setUpDesk();
    heard.rebuiltCount = 0;   // nothing of this recording has been heard yet
    heard.original = false;
    statusKey = '';           // what it says is of another recording
    choosePiece(loudestSliceStart(recording.samples));
  }

  function setWaveCount(count) {
    waveCount = count;
    wavesTouched = true;
    rebuilt = null;   // it was made with the old number of waves
    if (playing && playing.what === 'rebuilt') stopPlaying();
    updateSum();
    showCount();
  }

  /* ---------- sound ---------- */

  function showPlayButtons() {
    setPressed(originalButton, playing !== null && playing.what === 'original');
    setPressed(rebuiltButton, playing !== null && playing.what === 'rebuilt');
    setPressed(mixButton, playing !== null && playing.what === 'mix');
  }

  function stopPlaying() {
    stopAllSounds();
    playing = null;
    showPlayButtons();
  }

  /* Are the chosen bars the high half of the desk, those of the button "choose high"? */
  function highChosen() {
    const firstHigh = Math.floor(bars.length / 2);
    return chosenBars.size === bars.length - firstHigh && [...chosenBars].every((bar) => bar >= firstHigh);
  }

  /* Raises (or, with a negative amount, lowers) every chosen bar by the same amount. */
  function moveChosenBars(amount) {
    for (const bar of chosenBars) barGains[bar] = clamp(barGains[bar] + amount, 0, MOST_GAIN);
    levelsTouched = true;
    if (amount < 0 && highChosen()) loweredHigh = true;
    mix = null;   // it was made with the old bars
    updateSum();
  }

  function resetDesk() {
    barGains.fill(1);
    mix = null;
    updateSum();
    if (playing && playing.what === 'mix') stopPlaying();
  }

  /* The three buttons that choose bars for the reader: the low half, the high half, or all.
     Pressed again with exactly those bars chosen, a button lets go of them. */
  function chooseBars(firstBar, lastBar) {
    const wanted = lastBar - firstBar + 1;
    const hadThem = chosenBars.size === wanted && chosenBars.has(firstBar) && chosenBars.has(lastBar);
    chosenBars.clear();
    if (!hadThem) {
      for (let bar = firstBar; bar <= lastBar; bar++) chosenBars.add(bar);
    }
  }

  /* The recording rebuilt with waveCount waves in every piece; made when first asked for. */
  function getRebuilt() {
    if (!wholeAnalysis) wholeAnalysis = analyseRecording(recording.samples);
    if (!rebuilt) rebuilt = rebuildRecording(wholeAnalysis, waveCount);
    return rebuilt;
  }

  /* Free play: the whole recording with every wave of every piece as strong as its knob says. */
  function getMix() {
    if (!wholeAnalysis) wholeAnalysis = analyseRecording(recording.samples);
    if (!mix) {
      const gains = new Float32Array(SLICE_SAMPLES / 2 + 1);
      for (let cycles = 1; cycles < gains.length; cycles++) gains[cycles] = gainOfCycles(cycles);
      mix = rebuildRecording(wholeAnalysis, SLICE_SAMPLES / 2, gains);
    }
    return mix;
  }

  /* what: 'original', 'rebuilt' or 'mix'. Pressing the button of the sound that is playing
     stops it. */
  function play(what) {
    const wasPlayingThis = playing !== null && playing.what === what;
    stopPlaying();
    if (wasPlayingThis) return;

    let samples = recording.samples;
    if (what === 'rebuilt') samples = getRebuilt();
    if (what === 'mix') samples = getMix();
    // playSamples makes every sound equally loud; a rebuilt recording that has lost
    // part of the sound must be quieter than the original by as much as it has lost
    const loudness = Math.min(1, peakOf(samples) / recordingPeak);
    if (!playSamples(samples, recording.sampleRate, loudness)) return;
    playing = {
      what,
      start: audioContext.currentTime,
      duration: samples.length / recording.sampleRate,
    };
    if (what === 'original') heard.original = true;
    if (what === 'rebuilt') heard.rebuiltCount = waveCount;
    showPlayButtons();
  }

  /* How far the sound now playing has got, from 0 to 1; null when nothing plays. */
  function playProgress() {
    if (!playing) return null;
    const elapsed = audioContext.currentTime - playing.start;
    if (!isAnySoundPlaying() || elapsed > playing.duration) {
      playing = null;
      showPlayButtons();
      return null;
    }
    return elapsed / playing.duration;
  }

  /* ---------- recording a voice here ---------- */

  function showRecordButton() {
    setText(recordButton, hasVoice() ? 'recagain' : 'recvoice');
  }

  /* The status line: how the microphone is doing; otherwise, once the stage has nothing more
     to ask, the other gestures of the desk; otherwise, whose recording this is. */
  function showStatus() {
    const source = hasVoice() ? 'srcvoice' : 'srcsample';
    setText(statusElement, statusKey || (isDone() ? 's6tip' : source));
    if (live) statusElement.textContent = '';   // while recording, the figure and the caption say it all
  }

  function recordingStarted(analyser) {
    statusKey = '';
    live = {
      analyser,
      samples: new Float32Array(analyser.fftSize),
      start: audioContext.currentTime,
    };
    showStatus();
  }

  async function record() {
    if (isRecording()) return;
    const thisTry = ++tries;
    stopPlaying();
    recordButton.disabled = true;
    statusKey = 'micask';
    showStatus();
    try {
      const voice = await recordVoice({
        stillWanted: () => thisTry === tries && isActive('s6'),
        onStarted: recordingStarted,
      });
      if (thisTry !== tries) return;   // taken back
      statusKey = '';
      if (voice) {
        useLatestRecording(true);
        // say whether the microphone heard anything, and let the reader hear what it recorded
        statusKey = recordingPeak < QUIET_RECORDING ? 'recquiet' : 'recdone';
        if (isActive('s6')) play('original');
      }
    } catch (error) {
      if (thisTry !== tries) return;
      statusKey = error.textKey || 'recno';
    }
    live = null;
    recordButton.disabled = false;
    showRecordButton();
    showStatus();
  }

  /* ---------- steps ---------- */

  function showCount() {
    countReadout.textContent = waveCount;
  }

  /* How alike the sum and the piece are, as a level from 0 to LIKENESS_LEVELS.length. */
  function likenessLevel() {
    const level = LIKENESS_LEVELS.findIndex((reached) => likeness < reached);
    return level < 0 ? LIKENESS_LEVELS.length : level;
  }

  /* The slider is at its end: there are no more waves to add. A noisy recording can get here with a
     sum that is still not like it. */
  function noMoreWaves() {
    return waveCount === WAVE_COUNTS[WAVE_COUNTS.length - 1];
  }

  /* What the reader should do next in this step: 'slider', 'rebuilt', 'original', 'next',
     'choose' and 'level' (both gestures on the desk), 'high' (the button "choose high"),
     or '' when the stage is done. */
  function nextAction(step) {
    const rebuiltIsNew = heard.rebuiltCount !== waveCount;   // not heard yet with this many waves
    if (step === STEP_ADD) {
      return wavesTouched && (likenessLevel() >= ALIKE_LEVEL || noMoreWaves()) ? 'next' : 'slider';
    }
    if (step === STEP_HEAR) {
      if (rebuiltIsNew) return 'rebuilt';
      return heard.original ? 'next' : 'original';
    }
    if (step === STEP_COUNT) return rebuiltIsNew ? 'rebuilt' : 'next';
    if (step === STEP_PLAY) {
      if (loweredHigh) return '';
      if (!levelsTouched) return chosenBars.size > 0 ? 'level' : 'choose';
      return highChosen() ? 'level' : 'high';
    }
    return 'next';
  }

  function isDone() {
    return steps.step === STEP_PLAY && nextAction(STEP_PLAY) === '';
  }

  /* The lead, the controls and the key idea of this moment. Called every frame.
     A control comes in when its turn comes. Step 2: "original" once the rebuilt recording has
     been heard; the slider and "record" once both have. Free play: the buttons once the reader
     has chosen a bar and moved it. Outside the step that asks for it, the slider is quiet. */
  function showGuidance(step) {
    const action = nextAction(step);
    steps.lead(live ? null : {
      slider: countControl,
      rebuilt: rebuiltButton,
      original: originalButton,
      next: steps.nextButton,
      high: highButton,
    }[action] || null);

    const heardBoth = step === STEP_HEAR && heard.rebuiltCount > 0 && heard.original;
    const sliderShown = step === STEP_ADD || heardBoth || step === STEP_NUMBERS || step === STEP_COUNT;
    const deskUsed = step === STEP_PLAY && levelsTouched;
    setVisible(countControl, sliderShown);
    setVisible(countReadout, sliderShown);
    setQuiet(countControl, step !== STEP_ADD);
    setQuiet(countReadout, step !== STEP_ADD);
    setVisible(rebuiltButton, step === STEP_HEAR || step === STEP_COUNT);
    setVisible(originalButton, (step === STEP_HEAR && heard.rebuiltCount > 0) || deskUsed);
    setQuiet(originalButton, step === STEP_PLAY);
    setVisible(recordButton, step === STEP_PIECE || heardBoth);
    for (const button of [mixButton, resetButton, allButton, lowButton, highButton]) {
      setVisible(button, deskUsed);
    }

    let idea = '';
    if (step === STEP_HEAR && action === 'next') idea = 's6k';
    if (step === STEP_COUNT) idea = 's6k3';   // not in free play: the figure needs the room
    showKeyIdea(keyIdea, idea);
    if (isDone() !== tipShown) {
      tipShown = isDone();
      showStatus();
    }
  }

  const steps = createSteps('s6', STEP_PLAY, (step) => {
    stopPlaying();
    if (!isRecording()) statusKey = '';   // what was said of the last try to record has been read
    showStatus();
    // in free play the reader drags knobs up and down: there, a drag must not scroll the page
    canvas.style.touchAction = step === STEP_PLAY ? 'none' : '';
    updateSum();   // free play and the other steps show different sums
    showGuidance(step);
  }, (step) => {
    // each step as it begins: one wave in the sum, nothing heard, the desk untouched
    if (step === STEP_ADD) {
      countSlider.value = 0;
      setWaveCount(WAVE_COUNTS[0]);
      wavesTouched = false;
    }
    if (step === STEP_HEAR) {
      heard.rebuiltCount = 0;
      heard.original = false;
    }
    if (step === STEP_PLAY) {
      levelsTouched = false;
      loweredHigh = false;
      chosenBars.clear();
      barGains.fill(1);
      mix = null;
    }
  });

  steps.remembers({
    get: () => ({
      recording: boxOf(recording), voice: boxOf(getVoice()), start: piece.start, waveCount, wavesTouched,
      rebuiltCount: heard.rebuiltCount, original: heard.original,
      barGains: [...barGains], chosenBars: [...chosenBars], levelsTouched, loweredHigh,
      statusKey, isLive: isRecording(), sounding: playing !== null && playing.what,
      quiet: { wholeAnalysis: boxOf(wholeAnalysis), rebuilt: boxOf(rebuilt), mix: boxOf(mix) },
    }),
    set({ quiet, ...kept }) {
      tries++;
      dropRecording();
      live = null;
      recordButton.disabled = false;
      stopPlaying();
      putVoiceBack(fromBox(kept.voice));
      if (recording !== fromBox(kept.recording)) showRecording(fromBox(kept.recording));
      ({ waveCount, wavesTouched, levelsTouched, loweredHigh, statusKey } = kept);
      heard.rebuiltCount = kept.rebuiltCount;
      heard.original = kept.original;
      barGains.set(kept.barGains);
      chosenBars.clear();
      kept.chosenBars.forEach((bar) => chosenBars.add(bar));
      wholeAnalysis = fromBox(quiet.wholeAnalysis) || wholeAnalysis;   // it takes long to make again
      rebuilt = fromBox(quiet.rebuilt);
      mix = fromBox(quiet.mix);
      dragging = '';
      deskDrag = null;
      countSlider.value = WAVE_COUNTS.indexOf(waveCount);
      if (piece.start !== kept.start) choosePiece(kept.start);
      updateSum();
      showCount();
      showRecordButton();
      showStatus();
      showCaption();
      showGuidance(steps.step);
    },
  });

  /* The caption of step 1 says, in words, how alike the sum and the original are. */
  function likenessCaption() {
    const said = t('s6c1n')(waveCount, likenessLevel());
    return nextAction(STEP_ADD) === 'next' && likenessLevel() < ALIKE_LEVEL
      ? said.split('\n')[0] + t('pressnext') : said;
  }

  /* The caption of step 2 says what to press next: the rebuilt recording, then the original
     to compare, then "next". */
  function hearCaption() {
    const action = nextAction(STEP_HEAR);
    if (action === 'rebuilt') return t(heard.rebuiltCount === 0 ? 's6c2' : 's6c2again');
    if (action === 'original') return t('s6c2o');
    return t('s6c2x');
  }

  function showCaption() {
    const step = steps.step;
    let text = '';
    if (live) {
      text = t('s6crec');
    } else if (step === STEP_PIECE) {
      text = t(hasVoice() ? 's6c0' : 's6c0ex');
    } else if (step === STEP_ADD) {
      text = wavesTouched ? likenessCaption() : t('s6c1');
    } else if (step === STEP_HEAR) {
      text = hearCaption();
    } else if (step === STEP_NUMBERS) {
      text = t('s6c3');
    } else if (step === STEP_COUNT) {
      const then = nextAction(STEP_COUNT) === 'rebuilt' ? 's6c4play' : 's6c4next';
      text = `${t('s6c4')(waveCount, NUMBERS_PER_WAVE * waveCount)} ${t(then)}`;
    } else {
      const action = nextAction(STEP_PLAY);
      if (action === 'level') text = t(highChosen() ? 's6c5down' : chosenBars.size > 1 ? 's6c5several' : 's6c5b');
      else text = t({ choose: 's6c5', high: 's6c5n', '': 's6c5end' }[action]);
    }
    steps.say(text);
  }

  /* ---------- pointer: a touch on the whole recording chooses another piece ---------- */

  function isOverOverview(y) {
    return lastLayout !== null && steps.step !== STEP_HEAR && y < lastLayout.overviewBottom + 12;
  }

  function choosePieceAt(x) {
    const { left, right } = lastLayout;
    const fraction = clamp((x - left) / (right - left), 0, 1);
    choosePiece(fraction * recording.samples.length - SLICE_SAMPLES / 2);
  }

  /* Free play: the bar under the pointer at (x, y); -1 outside the desk. */
  function barAt(x, y) {
    if (steps.step !== STEP_PLAY || lastLayout === null) return -1;
    const { deskLeft: left, deskRight: right, deskTop, deskBottom } = lastLayout;
    if (y < deskTop - 12 || y > deskBottom + 12 || x < left || x > right) return -1;
    return Math.min(bars.length - 1, Math.floor(bars.length * (x - left) / (right - left)));
  }

  /* The gestures on the desk:
       a tap on a bar                 chooses the bar, or lets go of it if it was chosen
       a drag sideways                chooses every bar from where the drag began to the pointer
       a drag up or down              raises or lowers every chosen bar; begun on a bar that
                                      is not chosen, it first chooses that bar alone
     Which drag it is, is decided once the pointer has moved GESTURE_STARTS px. */
  function onPointerDown(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (live) return;
    const bar = barAt(x, y);
    if (bar >= 0) {
      dragging = 'desk';
      deskDrag = { startX: x, startY: y, lastY: y, bar, kind: '' };   // kind: '', 'choose' or 'level'
    } else if (isOverOverview(y)) {
      dragging = 'piece';
      choosePieceAt(x);
    } else {
      return;
    }
    canvas.setPointerCapture(event.pointerId);   // the drag goes on outside the canvas
    event.preventDefault();
  }

  function chooseBarsBetween(firstBar, lastBar) {
    chosenBars.clear();
    for (let bar = Math.min(firstBar, lastBar); bar <= Math.max(firstBar, lastBar); bar++) {
      chosenBars.add(bar);
    }
  }

  function dragOnDesk(x, y) {
    const { deskLeft: left, deskRight: right, deskTop, deskBottom } = lastLayout;
    const drag = deskDrag;
    if (drag.kind === '') {
      const acrossX = Math.abs(x - drag.startX);
      const acrossY = Math.abs(y - drag.startY);
      if (Math.max(acrossX, acrossY) < GESTURE_STARTS) return;
      drag.kind = acrossX > acrossY ? 'choose' : 'level';
      if (drag.kind === 'level' && !chosenBars.has(drag.bar)) chooseBarsBetween(drag.bar, drag.bar);
    }
    if (drag.kind === 'choose') {
      const fraction = clamp((x - left) / (right - left), 0, 1);
      chooseBarsBetween(drag.bar, Math.min(bars.length - 1, Math.floor(bars.length * fraction)));
    } else {
      // the whole height of the desk is the whole range of a bar
      moveChosenBars(MOST_GAIN * (drag.lastY - y) / (deskBottom - deskTop));
      drag.lastY = y;
    }
  }

  function onPointerMove(event) {
    const [x, y] = pointerPosition(canvas, event);
    if (dragging === 'piece') choosePieceAt(x);
    else if (dragging === 'desk') dragOnDesk(x, y);
    else canvas.style.cursor = !live && (isOverOverview(y) || barAt(x, y) >= 0) ? 'pointer' : '';
  }

  function onPointerRelease() {
    const drag = dragging === 'desk' ? deskDrag : null;
    dragging = '';
    deskDrag = null;
    if (!drag) return;
    if (drag.kind === '') {   // a tap
      if (chosenBars.has(drag.bar)) chosenBars.delete(drag.bar);
      else chosenBars.add(drag.bar);
    }
    if (drag.kind === 'level') {   // the reader hears at once what the change does
      stopPlaying();
      play('mix');
    }
  }

  /* ---------- drawing: where things go ---------- */

  function computeLayout() {
    const { width, height } = view;
    const step = steps.step;
    const left = 16;
    const right = width - 28;
    const overviewTop = 30;   // room above for the name of the drawing
    const overviewBottom = overviewTop + Math.max(26, height * 0.1);
    const pieceTop = overviewBottom + 22;
    // the piece and the desk span the whole width, unless the figure is too short (see below)
    const layout = {
      left, right, overviewTop, overviewBottom, pieceTop, pieceShown: true,
      pieceLeft: left, pieceRight: right, deskLeft: left, deskRight: right,
    };

    if (step === STEP_PIECE) {   // the piece alone takes what is left
      layout.pieceBottom = height - 10;
      return layout;
    }
    let pieceShare = 0.25;   // of the height of the figure
    if (onComputer()) pieceShare = height > 700 && (step === STEP_ADD || step === STEP_NUMBERS) ? 0.44 : 0.36;
    layout.pieceBottom = pieceTop + LEGEND_HEIGHT + height * pieceShare;
    const belowPiece = layout.pieceBottom + 12;

    if (step === STEP_COUNT) {   // below the piece: the grid of numbers, with a line above and below
      layout.gridTop = belowPiece + 24;
      if (height - 24 - layout.gridTop < SMALLEST_GRID) {   // no room for both: the grid alone
        layout.pieceShown = false;
        layout.gridTop = pieceTop + 24;
      }
      layout.gridBottom = Math.min(height - 24, layout.gridTop + (onComputer() ? Infinity : height * 0.3));
      return layout;
    }
    if (step === STEP_PLAY) {   // below the piece: the mixing desk, with its names underneath
      layout.deskTop = belowPiece + 14;
      layout.deskBottom = height - 26;
      if (layout.deskBottom - layout.deskTop < SMALLEST_DESK) {   // side by side, both to the bottom
        const split = left + (right - left) * PIECE_SHARE;
        layout.pieceRight = split - 14;
        layout.deskLeft = split + 14;
        layout.pieceBottom = layout.deskBottom;
        layout.deskTop = pieceTop + LEGEND_HEIGHT + 16;   // under the legend, which is wider than the piece
      }
      return layout;
    }
    // below the piece: the rows of the pure waves
    layout.rowHeight = ROW_HEIGHT + (step === STEP_NUMBERS ? ROW_NUMBERS_HEIGHT : 0);
    // on a low figure the piece gives up some height, so that one row fits whole
    const lowestPieceEnd = pieceTop + LEGEND_HEIGHT + 30;
    layout.pieceBottom = Math.min(
      layout.pieceBottom, Math.max(lowestPieceEnd, height - 38 - layout.rowHeight),
    );
    layout.rowsTop = layout.pieceBottom + 12;
    const rowsSpace = height - 26 - layout.rowsTop;   // 16 px for "… and N more"
    layout.rowCount = clamp(Math.floor(rowsSpace / layout.rowHeight), 1, MOST_ROWS);
    // on a computer the rows share all the room
    if (onComputer()) layout.rowHeight = Math.max(layout.rowHeight, rowsSpace / layout.rowCount);
    return layout;
  }

  /* ---------- drawing ---------- */

  /* A whole recording, small, between top and bottom; and, while it is the sound that plays,
     a line that follows the sound. what: 'original', 'rebuilt', or 'any' for whichever plays. */
  function drawWhole(samples, what, left, right, top, bottom, alpha) {
    const middle = (top + bottom) / 2;
    const halfHeight = (bottom - top) * 0.45;
    const columnCount = Math.max(1, Math.round(right - left));
    const { lows, highs } = envelopeOf(samples, columnCount);
    pencilLine(ctx, left, middle, right, middle, COLOR.ink, 0.3);
    stroke(ctx, { color: COLOR.curve, alpha, width: 1 }, () => {
      for (let column = 0; column < columnCount; column++) {
        const x = left + column + 0.5;
        ctx.moveTo(x, middle - halfHeight * highs[column] / recordingPeak);
        ctx.lineTo(x, middle - halfHeight * lows[column] / recordingPeak + 0.6);
      }
    });
    const progress = playProgress();
    if (progress !== null && (what === 'any' || playing.what === what)) {
      const playX = left + (right - left) * progress;
      pencilLine(ctx, playX, top - 6, playX, bottom + 6, COLOR.a1, 0.9);
    }
  }

  /* At the top: the whole recording, small, with a box on the piece on show. */
  function drawOverview(layout) {
    const { left, right, overviewTop, overviewBottom } = layout;
    drawWhole(recording.samples, 'any', left, right, overviewTop, overviewBottom, 0.6);
    // that a touch here chooses another piece is said once the stage has nothing more to ask
    label(ctx, t(isDone() ? 'wholeaudiotap' : 'wholeaudio'), left, overviewTop - 12, { size: 12, alpha: 0.8 });

    // the box: as wide as the piece, but never too narrow to see
    const xOfSample = (sample) => left + (right - left) * sample / recording.samples.length;
    const boxWidth = Math.max(8, xOfSample(SLICE_SAMPLES) - xOfSample(0));
    const boxLeft = xOfSample(piece.start + SLICE_SAMPLES / 2) - boxWidth / 2;
    outlineRect(ctx, boxLeft, overviewTop, boxWidth, overviewBottom - overviewTop, {
      color: COLOR.a1, width: 1.8,
    });
    pencilLine(ctx, boxLeft, overviewBottom, layout.pieceLeft, layout.pieceTop - 4, COLOR.a1, 0.35);
    pencilLine(ctx, boxLeft + boxWidth, overviewBottom, layout.pieceRight, layout.pieceTop - 4, COLOR.a1, 0.35);
  }

  /* Step 2: the whole recording, and below, the whole recording rebuilt, each with its name.
     Both are drawn to the same scale: what the rebuilt one has lost shows as a thinner drawing. */
  function drawBothRecordings() {
    const { width, height } = view;
    const left = 16;
    const right = width - 28;
    const stripHeight = onComputer() ? (height - 94) / 2 : height * 0.3;   // 94 px: the names
    const originalTop = 34;
    const rebuiltTop = originalTop + stripHeight + 48;
    label(ctx, t('original'), left, originalTop - 10, { size: 14 });
    drawWhole(recording.samples, 'original', left, right, originalTop, originalTop + stripHeight, 0.6);
    label(ctx, t('rebuiltwith')(waveCount), left, rebuiltTop - 10, { size: 14, color: COLOR.curve });
    drawWhole(getRebuilt(), 'rebuilt', left, right, rebuiltTop, rebuiltTop + stripHeight, 0.9);
  }

  /* Which curve is which: a short line in the look of each curve, and its name. */
  function drawLegend(x, y) {
    const size = 12;
    const lineLength = 18;
    const gap = 6;   // between a line and its name
    const drawItem = (itemX, name, lineStyle, color) => {
      stroke(ctx, lineStyle, () => {
        ctx.moveTo(itemX, y - 4);
        ctx.lineTo(itemX + lineLength, y - 4);
      });
      label(ctx, name, itemX + lineLength + gap, y, { size, color, alpha: 0.85 });
    };
    const originalName = t('original');
    const secondX = x + lineLength + gap + labelWidth(ctx, originalName, size) + 22;
    drawItem(x, originalName, { color: COLOR.ink, alpha: 0.5, width: 1.2 }, COLOR.ink);
    const sumName = t(steps.step === STEP_PLAY ? 'yourmix' : 'sumofwaves');
    drawItem(secondX, sumName, { color: COLOR.curve, width: 2.6 }, COLOR.curve);
  }

  /* The piece: in step 0, every point the phone stores, on a faint line that lets the eye
     follow them; from step 1 on, that faint line and over it the sum of the pure waves chosen. */
  function drawPiece(layout) {
    const { pieceLeft: left, pieceRight: right, pieceTop, pieceBottom } = layout;
    const showsSum = steps.step >= STEP_ADD;
    const curveTop = pieceTop + LEGEND_HEIGHT;   // the legend, or the name, goes above the curves
    const middle = (curveTop + pieceBottom) / 2;
    const halfHeight = (pieceBottom - curveTop) * 0.45;
    const xOfPoint = (i) => left + (right - left) * i / (SLICE_SAMPLES - 1);
    const yOfValue = (value) => middle - halfHeight * (value - piece.mean) / piece.peak;
    pencilLine(ctx, left, middle, right, middle, COLOR.ink, 0.3);

    const xs = [];
    const originalYs = [];
    const sumYs = [];
    for (let i = 0; i < SLICE_SAMPLES; i += 2) {
      xs.push(xOfPoint(i));
      originalYs.push(yOfValue(piece.values[i]));
      sumYs.push(yOfValue(sum[i]));
    }

    // in free play the mix can be taller than the piece: the curves stay inside their box
    ctx.save();
    ctx.beginPath();
    ctx.rect(left - 4, curveTop, right - left + 8, pieceBottom - curveTop + 6);
    ctx.clip();
    stroke(ctx, { color: COLOR.ink, alpha: 0.6, width: 1.4 }, () => {
      xs.forEach((x, i) => {
        if (i === 0) ctx.moveTo(x, originalYs[i]);
        else ctx.lineTo(x, originalYs[i]);
      });
    });
    if (!showsSum) {
      for (let i = 0; i < SLICE_SAMPLES; i++) {
        dot(ctx, xOfPoint(i), yOfValue(piece.values[i]), 1.4, COLOR.curve, 0.95);
      }
      ctx.restore();
      label(ctx, t('thispiece'), left, pieceTop + 8, { size: 12, color: COLOR.a1, alpha: 0.9 });
      return;
    }
    penStroke(ctx, xs, sumYs, COLOR.curve, 2.6);
    ctx.restore();
    drawLegend(left, pieceTop + 8);
  }

  /* Free play, the mixing desk: the frequencies of the piece as bars, low notes at the left.
     A bar is as tall as its strongest wave is strong (the square root of it, so that the weak
     high notes can be seen too). The chosen bars stand out; a bar that has been moved keeps
     a mark at the height it had as recorded. */
  function drawDesk(layout) {
    const { deskLeft: left, deskRight: right, deskTop, deskBottom } = layout;
    const deskHeight = deskBottom - deskTop;
    const barWidth = (right - left) / bars.length;

    const strengths = new Float32Array(bars.length);   // of each bar, as recorded
    for (const sine of piece.sines) {
      const bar = barOfCycles[sine.cycles];
      if (bar >= 0) strengths[bar] = Math.max(strengths[bar], sine.amplitude);
    }
    const strongest = Math.max(1e-9, ...strengths);
    const heightOf = (strength) => Math.min(
      deskHeight,
      deskHeight * UNITY_HEIGHT * Math.sqrt(strength / strongest),
    );

    pencilLine(ctx, left, deskBottom, right, deskBottom, COLOR.ink, 0.5);
    for (let bar = 0; bar < bars.length; bar++) {
      const x = left + barWidth * bar;
      const width = Math.max(1, barWidth - 1.5);
      const isChosen = chosenBars.has(bar);
      if (isChosen) fillRect(ctx, x, deskTop, width, deskHeight, COLOR.a1, 0.16);

      const barHeight = heightOf(barGains[bar] * strengths[bar]);
      const color = isChosen ? COLOR.a1 : COLOR.curve;
      fillRect(ctx, x, deskBottom - barHeight, width, barHeight, color, isChosen ? 1 : 0.8);
      if (barGains[bar] !== 1) {
        const recordedY = deskBottom - heightOf(strengths[bar]);
        pencilLine(ctx, x, recordedY, x + width, recordedY, COLOR.ink, 0.9);
      }
    }
    const action = nextAction(STEP_PLAY);
    // while choosing a bar leads: a pulsing frame around the tallest bar, and "tap me"
    if (action === 'choose') {
      const tallest = Math.max(0, strengths.indexOf(strongest));
      const pulse = pulseAt(steps.seconds);
      outlineRect(
        ctx,
        left + barWidth * tallest - 3 - 2 * pulse,
        deskTop - 2 * pulse,
        barWidth + 6 + 4 * pulse,
        deskHeight + 2 * pulse,
        { color: COLOR.a1, alpha: 0.35 + 0.5 * pulse, width: 1.6 },
      );
      label(ctx, t('tapme'), clamp(left + barWidth * (tallest + 0.5), left + 30, right - 30), deskTop - 8, {
        size: 13, color: COLOR.a1, align: 'center', alpha: 0.95,
      });
    }
    // while moving the chosen bars leads, an arrow over them says which way to drag
    if (action === 'level' && chosenBars.size > 0) {
      const middleBar = [...chosenBars].reduce((sum, bar) => sum + bar, 0) / chosenBars.size;
      label(ctx, '↕', left + barWidth * (middleBar + 0.5), deskTop + 22 + 4 * pulseAt(steps.seconds), {
        size: 24, color: COLOR.a1, align: 'center', alpha: 1,
      });
    }
    label(ctx, t('lownotes'), left, deskBottom + 16, { size: 12, alpha: 0.8 });
    label(ctx, t('highnotes'), right, deskBottom + 16, { size: 12, align: 'right', alpha: 0.8 });
    const taken = Math.max(labelWidth(ctx, t('lownotes'), 12), labelWidth(ctx, t('highnotes'), 12));
    const room = right - left - 2 * taken - 16;
    if (levelsTouched && labelWidth(ctx, t('asrecorded'), 12) < room) {
      label(ctx, t('asrecorded'), (left + right) / 2, deskBottom + 16, {
        size: 12, align: 'center', alpha: 0.85,
      });
    }
  }

  /* One row per pure wave chosen, strongest first, as many as fit; then "… and N more".
     In step 3 each row shows its three numbers above the wave. */
  function drawRows(layout) {
    const { left, right, rowsTop, rowCount, rowHeight } = layout;
    const step = steps.step;
    const shown = Math.min(waveCount, rowCount);
    const strongest = piece.sines[0].amplitude || 1e-9;
    const showNumbers = step === STEP_NUMBERS;

    for (let row = 0; row < shown; row++) {
      const sine = piece.sines[row];
      const color = WAVE_COLORS[row % WAVE_COLORS.length];
      const rowTop = rowsTop + rowHeight * row;
      const waveTop = rowTop + (showNumbers ? ROW_NUMBERS_HEIGHT : 0);
      const waveHeight = rowTop + rowHeight - waveTop;
      const middle = waveTop + waveHeight / 2;
      const halfHeight = waveHeight * 0.38 * sine.amplitude / strongest;
      const waveY = (x) => {
        const along = (x - left) / (right - left);   // from 0 to 1 across the piece
        return middle - halfHeight * Math.cos(TAU * sine.cycles * along + sine.phase);
      };
      label(ctx, '+', left - 13, middle + 5, { size: 16, alpha: 0.9 });
      penCurve(ctx, left, right, waveY, color, 1.8, 1, 1.5);
      if (showNumbers) {
        dot(ctx, left, waveY(left), 3.5, color);   // where the wave starts: the third number
        // the frequency in times per second, to the nearest ten; the other two from 0 to 100:
        // the strength next to the strongest wave, the start as how far into one swing
        const frequency = 10 * Math.round(sine.cycles * recording.sampleRate / SLICE_SAMPLES / 10);
        const strength = Math.round(100 * sine.amplitude / strongest);
        const startsAt = Math.round(100 * (((sine.phase / TAU) % 1 + 1) % 1));
        const numbers = t('threenumbers')(frequency, strength, startsAt);
        label(ctx, numbers, left, rowTop + 12, { size: 12, color, alpha: 0.95 });
      }
    }
    if (waveCount > shown) {
      label(ctx, t('andmore')(waveCount - shown), left, rowsTop + rowHeight * shown + 12, {
        size: 12, alpha: 0.7, italic: true,
      });
    }
  }

  /* The last step: one cell per number that the piece takes point by point, and lit,
     the few numbers that travel instead. */
  function drawNumberGrid(layout) {
    const { left, right, gridTop, gridBottom } = layout;
    const rows = Math.ceil(SLICE_SAMPLES / GRID_COLUMNS);
    const cellWidth = (right - left) / GRID_COLUMNS;
    const cellHeight = (gridBottom - gridTop) / rows;
    label(ctx, t('gridis'), left, gridTop - 8, { size: 12, alpha: 0.8, italic: true });
    const lit = NUMBERS_PER_WAVE * waveCount;
    for (let cell = 0; cell < SLICE_SAMPLES; cell++) {
      const x = left + cellWidth * (cell % GRID_COLUMNS);
      const y = gridTop + cellHeight * Math.floor(cell / GRID_COLUMNS);
      const isLit = cell < lit;
      const width = Math.max(1, cellWidth - 1);     // 1 px left free between cells
      const height = Math.max(1, cellHeight - 1);
      fillRect(ctx, x, y, width, height, isLit ? COLOR.curve : COLOR.ink, isLit ? 1 : 0.22);
    }
    label(ctx, t('ofnumbers')(lit), left, gridBottom + 16, {
      size: 12, color: COLOR.curve, alpha: 0.95,
    });
  }

  /* While the microphone records: the sound as it comes in, and the seconds left, large. */
  function drawLiveRecording() {
    const { width, height } = view;
    const { analyser, samples, start } = live;
    analyser.getFloatTimeDomainData(samples);
    const middle = height * 0.55;
    const halfHeight = height * 0.3;
    const loudest = Math.max(0.05, peakOf(samples));
    const waveY = (x) => {
      const index = Math.floor((x - 16) / (width - 44) * (samples.length - 1));
      return middle - halfHeight * samples[index] / loudest;
    };
    penCurve(ctx, 16, width - 28, waveY, COLOR.curve, 2.4, 1, 2);

    const secondsLeft = RECORDING_SECONDS - (audioContext.currentTime - start);
    const pulse = pulseAt(steps.seconds);
    dot(ctx, width / 2 - 78, height * 0.14 - 8, 8, COLOR.a1, 0.5 + 0.5 * pulse);
    label(ctx, t('recnow')(Math.max(1, Math.ceil(secondsLeft))), width / 2 - 60, height * 0.14, {
      size: 26, color: COLOR.a1, alpha: 1,
    });
  }

  function draw(dt) {
    steps.seconds += dt;
    useLatestRecording();
    showCaption();
    showGuidance(steps.step);
    clear(view);
    if (live) {
      drawLiveRecording();
      return;
    }
    const step = steps.step;
    if (step === STEP_HEAR) {
      drawBothRecordings();
      return;
    }
    const layout = computeLayout();
    lastLayout = layout;
    drawOverview(layout);
    if (layout.pieceShown) drawPiece(layout);
    if (step === STEP_ADD || step === STEP_NUMBERS) drawRows(layout);
    if (step === STEP_PLAY) drawDesk(layout);
    if (step === STEP_COUNT) drawNumberGrid(layout);
  }

  /* ---------- start ---------- */

  countSlider.max = WAVE_COUNTS.length - 1;
  countSlider.addEventListener('input', () => setWaveCount(WAVE_COUNTS[Number(countSlider.value)]));
  originalButton.addEventListener('click', () => play('original'));
  rebuiltButton.addEventListener('click', () => play('rebuilt'));
  recordButton.addEventListener('click', record);
  mixButton.addEventListener('click', () => play('mix'));
  resetButton.addEventListener('click', resetDesk);
  allButton.addEventListener('click', () => chooseBars(0, bars.length - 1));
  lowButton.addEventListener('click', () => chooseBars(0, Math.floor(bars.length / 2) - 1));
  highButton.addEventListener('click', () => chooseBars(Math.floor(bars.length / 2), bars.length - 1));
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerRelease);
  canvas.addEventListener('pointercancel', onPointerRelease);

  showRecording(getRecording());
  showCount();
  showRecordButton();
  showStatus();
  steps.goTo(STEP_PIECE);

  return {
    view,
    draw,
    done: isDone,
    enter() {   // the reader may have recorded a voice in stage 3 since the last visit
      useLatestRecording();
      showRecordButton();
      showStatus();
    },
    leave() {   // the deck has already stopped every sound
      stopRecording();
      playing = null;
      showPlayButtons();
    },
    translate() {
      showCount();
      showCaption();
    },
  };
}
