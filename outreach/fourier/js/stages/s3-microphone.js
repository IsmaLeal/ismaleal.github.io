/* Stage 3 · a microphone at one point in the middle of the air, told step by step.
   Steps: 0 a microphone, and the particle in front of it · 1 its displacement against time ·
   2 a real voice: record one, or use the example · 3 the whole recording, played ·
   4 the recording in slow motion, with the air it travels through: it advances on its own,
     a slider sets how slow, the sound plays slowed too while it can still be heard,
     and where the wave repeats, one repetition is marked with its frequency.
   The example recording is the file voice.mp3 next to this page; while that file does not exist,
   a synthetic signal (see recording.js).

   One thing leads at a time (see nextAction): "next"; then "record"; once there is a recording,
   "listen", then a tap on the graph; in slow motion the slider, then the box on the whole
   recording, then the arrow to the next stage. The side options (the example, record again,
   pause, sound) are quiet, and the last three come in only when their step has been done. */
import { TAU, clamp, smoothStep } from '../math.js';
import {
  COLOR, openCanvas, onComputer, clear, stroke, outlineRect, penCurve, pencilLine, arrow, dot, label, axes,
  directionLabels, pulseAt, textSize,
} from '../draw.js';
import {
  byId, setVisible, setPressed, setQuiet, pointerPosition, showKeyIdea, createSteps, boxOf, fromBox,
} from '../dom.js';
import { t, setText, noteName } from '../i18n.js';
import {
  audioContext, ensureAudio, stopAllSounds, isAnySoundPlaying, playSamples, playSamplesSlowed,
} from '../audio.js';
import { makeAirParticles, NARROW_SCREEN } from '../physics.js';
import {
  RECORDING_SECONDS, recordVoice, isRecording, stopRecording, dropRecording, getRecording, hasVoice, getExample,
} from '../recording.js';
import { isActive } from '../deck.js';

const LAST_STEP = 4;
const AIR_SECONDS = 0.008;         // sound held by the whole air drawn, from its left end to its right end
const MICROPHONE_AT = 0.5;         // where the microphone stands: 0 = left end of the air, 1 = right end
const TAP_SECONDS = 0.06;          // length of the loudest stretch, where step 3 says "tap me"
const PURE_GRAPH_SECONDS = 4;      // time that fits across the graph of the pure note

/* Step 4, the slow motion. The "slowdown" is how many times slower than real the recording runs. */
const MAX_SLOWDOWN = 150;          // at the right end of the slider; the left end is 1, the real speed
const SLIDER_MAX = 1000;           // the value of the slider at its right end (see index.html)
const CROSSING_SECONDS = 3.75;     // time on screen that a sound takes to cross the whole graph
const DENSE_SAMPLES = 8;           // from this many samples per pixel, a curve cannot show the sound
const ENVELOPE_SECONDS = 0.01;     // the loudness of the clip is measured in blocks this long
const QUIETEST_SCALE = 0.2;        // a quiet moment is enlarged at most 1 / 0.2 = 5 times
const LARGEST_DRAWN = 1.3;         // a sample is drawn at most this far beyond the full height
const SCALE_SPEED = 4;             // how fast the vertical scale follows the loudness, per second

/* Slowed sound is lower in pitch (see playSamplesSlowed in audio.js): a voice slowed about
   8 times falls below what an ear, or a small speaker, can give. So the sound fades out. */
const LOUD_UP_TO_SLOWDOWN = 6;     // full volume up to here…
const SILENT_FROM_SLOWDOWN = 8;    // …and silent from here on

/* Finding the period with which a voice repeats (see periodBefore). */
const PITCH_WINDOW_SECONDS = 0.04; // the stretch of sound examined
const LOWEST_PITCH = 70;           // Hz: a voice repeats between 70…
const HIGHEST_PITCH = 500;         // …and 500 times a second
const PITCH_SAMPLE_RATE = 12000;   // samples per second kept for the search: enough, and fast
const PERIODIC_ENOUGH = 0.8;       // 1 is a wave that repeats exactly; an "s" gives about 0
const SMALLEST_BRACKET = 14;       // px: a period narrower than this is not marked

/* The largest absolute value of samples[start … end - 1]; 0 if that stretch is empty. */
function peakBetween(samples, start, end) {
  let peak = 0;
  for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(samples[i]));
  return peak;
}

/* The lowest and the highest value of samples[start … end - 1], neither beyond 0. */
function rangeBetween(samples, start, end) {
  let low = 0;
  let high = 0;
  for (let i = start; i < end; i++) {
    low = Math.min(low, samples[i]);
    high = Math.max(high, samples[i]);
  }
  return [low, high];
}

/* The period, in seconds, with which the sound repeats just before endSeconds; null where it
   does not repeat (silence, or a noise such as an "s").

   The method is autocorrelation: slide a copy of the stretch along itself, and for each shift
   ("lag") measure how alike the two are, from -1 to 1. A wave that repeats is like itself again
   when the lag is one period, so the period is the first lag at which the likeness peaks. */
function periodBefore(samples, sampleRate, endSeconds, quietBelow) {
  const stride = Math.max(1, Math.round(sampleRate / PITCH_SAMPLE_RATE));   // keep 1 sample in `stride`
  const rate = sampleRate / stride;
  const count = Math.round(PITCH_WINDOW_SECONDS * rate);
  const first = Math.round(endSeconds * sampleRate) - (count - 1) * stride;
  if (first < 0 || first + (count - 1) * stride >= samples.length) return null;
  const stretch = new Float32Array(count);
  for (let i = 0; i < count; i++) stretch[i] = samples[first + i * stride];

  const shortestLag = Math.floor(rate / HIGHEST_PITCH);
  const longestLag = Math.ceil(rate / LOWEST_PITCH);
  // samples compared at every lag; the lags tried go one beyond longestLag (see the parabola below)
  const compared = count - longestLag - 1;

  let energy = 0;
  for (let i = 0; i < compared; i++) energy += stretch[i] * stretch[i];
  if (energy / compared < quietBelow * quietBelow) return null;   // too quiet to tell

  const likeness = new Float32Array(longestLag + 2);   // by lag
  let best = 0;
  for (let lag = shortestLag - 1; lag <= longestLag + 1; lag++) {
    let product = 0;
    let shiftedEnergy = 0;
    for (let i = 0; i < compared; i++) {
      product += stretch[i] * stretch[i + lag];
      shiftedEnergy += stretch[i + lag] * stretch[i + lag];
    }
    likeness[lag] = product / Math.sqrt(energy * shiftedEnergy + 1e-12);
    best = Math.max(best, likeness[lag]);
  }
  if (best < PERIODIC_ENOUGH) return null;

  // the first peak nearly as high as the best one: two periods are as alike as one, but come later
  for (let lag = shortestLag; lag <= longestLag; lag++) {
    const before = likeness[lag - 1];
    const here = likeness[lag];
    const after = likeness[lag + 1];
    if (here < 0.9 * best || here < before || here < after) continue;
    // the top of the parabola through the three values lies between two whole lags
    const bend = before - 2 * here + after;
    const exactLag = bend < 0 ? lag + 0.5 * (before - after) / bend : lag;
    return exactLag / rate;
  }
  return null;
}

export default function setup() {
  const view = openCanvas('c3');
  const { ctx, element: canvas } = view;
  const particles = makeAirParticles(46, 4, 33);

  const recordButton = byId('s3rec');
  const exampleButton = byId('s3ex');
  const playButton = byId('s3play');
  const pauseButton = byId('s3pause');
  const slowdownSlider = byId('s3speed');
  const slowdownLabel = byId('s3slow');
  const slowdownReadout = byId('s3speedv');
  const statusElement = byId('s3st');
  const keyIdea = byId('s3key');

  let time = 0;               // seconds this stage has been on screen
  let pureGraphStart = 0;     // `time` when the graph of the pure note began

  // the recording on show: { samples, sampleRate, peak, note }, or null before there is one;
  // note: what the status line says of it, as a key of texts.js; '' = nothing
  let clip = null;
  let overview = null;        // the whole clip as one low-high pair per pixel column
  let playStart = -1;         // audio clock when the clip began to play; -1 when it has not
  let envelope = null;        // the loudest sample of each ENVELOPE_SECONDS of the clip
  let loudestMoment = 0;      // the centre of the loudest stretch of the clip, in seconds

  // step 4, the slow motion
  let slowTime = 0;           // the moment of the clip under the microphone, in seconds
  let slowdown = MAX_SLOWDOWN;
  let asked = SLIDER_MAX;     // where the slider is; the slider itself moves before the page is told
  let running = true;         // is the slow motion advancing? (the pause button)
  let soundWanted = true;     // the sound button
  let slowSound = null;       // the slowed sound, while it plays
  let slowSoundClock = 0;     // the audio clock at the last frame in which slowSound played
  let shownPeak = 1;          // the sample value drawn at full height; follows the loudness

  // while the microphone is on
  let analyser = null;        // gives the latest sound of the microphone; null when not recording
  let liveSamples = null;     // that latest sound
  let recordingStart = 0;     // audio clock when the recording began
  let livePeak = 0.05;        // the loudest sample heard lately; falls slowly
  let liveGraph = null;       // the recording so far, one low-high pair per pixel column

  // what the reader has done so far, for the guidance (see nextAction)
  let tries = 0;              // recordings and examples asked for, or given up: only the last one counts
  let recordFailed = false;   // the last try to record failed: the example leads
  let played = false;         // the clip on show has been played, by itself or with "listen"
  let sliderMoved = false;    // step 4: the reader has moved the slow-motion slider…
  let voiceReached = false;   // …as far as where the voice can be heard…
  let sliderReleased = false; // …and has let go of it
  let boxDragged = false;     // step 4: the reader has dragged the box on the whole recording
  let boxAt = -1;             // …and the moment where the reader left it; -1 = not dragged
  let dragging = false;
  let lastLayout = null;      // the layout of the last frame, for the pointer

  /* ---------- the clip ---------- */

  function clipDuration() {
    return clip.samples.length / clip.sampleRate;
  }

  /* The value of the clip at a time in seconds; 0 outside the clip. */
  function sampleAt(seconds) {
    const index = Math.round(seconds * clip.sampleRate);
    return index >= 0 && index < clip.samples.length ? clip.samples[index] : 0;
  }

  function isPlaying() {
    return Boolean(
      clip && audioContext && playStart >= 0 && isAnySoundPlaying()
      && audioContext.currentTime - playStart < clipDuration(),
    );
  }

  /* The loudest sample of each ENVELOPE_SECONDS of the clip. */
  function computeEnvelope() {
    const { samples, sampleRate } = clip;
    const blockLength = Math.max(1, Math.round(ENVELOPE_SECONDS * sampleRate));
    const blocks = new Float32Array(Math.ceil(samples.length / blockLength));
    for (let block = 0; block < blocks.length; block++) {
      const start = block * blockLength;
      blocks[block] = peakBetween(samples, start, Math.min(samples.length, start + blockLength));
    }
    return blocks;
  }

  /* The centre, in seconds, of the stretch TAP_SECONDS long with the most energy. */
  function findLoudestMoment() {
    const { samples, sampleRate } = clip;
    const wanted = Math.round(TAP_SECONDS * sampleRate);
    const windowLength = Math.max(1, Math.min(samples.length, wanted));
    let energy = 0;        // of the window that ends at sample i
    let bestEnergy = -1;
    let bestStart = 0;
    for (let i = 0; i < samples.length; i++) {
      energy += samples[i] * samples[i];
      if (i >= windowLength) energy -= samples[i - windowLength] * samples[i - windowLength];
      if (i >= windowLength - 1 && energy > bestEnergy) {
        bestEnergy = energy;
        bestStart = i - windowLength + 1;
      }
    }
    return (bestStart + windowLength / 2) / sampleRate;
  }

  function setClip(samples, sampleRate, note = '') {
    const peak = Math.max(1e-9, peakBetween(samples, 0, samples.length));
    showClip({ samples, sampleRate, peak, note });
    played = false;
    jumpTo(loudestMoment);
  }

  function showClip(newClip) {
    clip = newClip;
    overview = null;
    if (!clip) return;
    envelope = computeEnvelope();
    loudestMoment = findLoudestMoment();
  }

  function play() {
    if (!clip || !ensureAudio()) return;
    stopAllSounds();
    playSamples(clip.samples, clip.sampleRate);
    playStart = audioContext.currentTime;
    played = true;
  }

  function showStatus(key) {
    setText(statusElement, key);
  }

  /* ---------- step 4: the slow motion ---------- */

  /* Seconds of sound that fit across the whole graph: fewer, the slower the motion. */
  function graphSeconds() {
    return CROSSING_SECONDS / slowdown;
  }

  /* The sample value to draw at full height around the moment shown: the loudest sample from
     the left end of the graph to a little ahead, so that the scale opens before a loud sound
     arrives. A quiet moment stays small instead of being blown up to fill the graph. */
  function peakAroundSlowTime() {
    const firstBlock = Math.max(0, Math.floor((slowTime - graphSeconds()) / ENVELOPE_SECONDS));
    const lastBlock = Math.min(
      envelope.length - 1,
      Math.floor((slowTime + graphSeconds() / SCALE_SPEED) / ENVELOPE_SECONDS),
    );
    let peak = QUIETEST_SCALE * clip.peak;
    for (let block = firstBlock; block <= lastBlock; block++) peak = Math.max(peak, envelope[block]);
    return peak;
  }

  /* A sample as a fraction of the full height of the graph. */
  function scaled(sample) {
    return clamp(sample / shownPeak, -LARGEST_DRAWN, LARGEST_DRAWN);
  }

  function stopSlowSound() {
    if (slowSound) slowSound.stop();
    slowSound = null;
  }

  /* Moves the slow motion to a moment of the clip. */
  function jumpTo(seconds) {
    slowTime = clamp(seconds, 0, clipDuration());
    shownPeak = peakAroundSlowTime();
    stopSlowSound();   // the next frame starts the sound again, from the new moment
  }

  /* The slider is exponential: from 1, the real speed, at the left end to MAX_SLOWDOWN at the right. */
  function slowdownFromSlider() {
    return Math.pow(MAX_SLOWDOWN, asked / SLIDER_MAX);
  }

  function moveSlider(value) {
    asked = value;
    slowdownSlider.value = value;
  }

  /* 1 while the slowed voice can be heard well, falling to 0 where it cannot be heard at all. */
  function slowSoundVolume() {
    const fadeLength = SILENT_FROM_SLOWDOWN - LOUD_UP_TO_SLOWDOWN;
    return clamp((SILENT_FROM_SLOWDOWN - slowdown) / fadeLength, 0, 1);
  }

  function tuneSlowSound() {
    if (!slowSound) return;
    slowSound.setSlowdown(slowdown);
    slowSound.setVolume(slowSoundVolume());
  }

  /* Starts or stops the slowed sound, so that it plays exactly while it should. */
  function updateSlowSound() {
    const audible = slowdown < SILENT_FROM_SLOWDOWN;
    const audioReady = audioContext && audioContext.state === 'running';
    const wanted = soundWanted && running && !dragging && audible && audioReady && isActive('s3');
    if (!wanted) {
      stopSlowSound();
    } else if (!slowSound) {
      slowSound = playSamplesSlowed(clip.samples, clip.sampleRate, slowTime, slowdown);
      slowSoundClock = audioContext.currentTime;
      tuneSlowSound();
    }
  }

  /* One frame of slow motion: dt seconds on screen are dt / slowdown seconds of sound. */
  function advanceSlowMotion(dt) {
    updateSlowSound();
    if (running && !dragging) {
      let elapsed = dt;
      if (slowSound) {
        // with sound, the picture follows the clock of the sound, so that the two stay together
        elapsed = audioContext.currentTime - slowSoundClock;
        slowSoundClock = audioContext.currentTime;
      }
      slowTime += elapsed / slowdown;
      if (slowTime > clipDuration()) jumpTo(0);   // at the end, start again
    }
    shownPeak += (peakAroundSlowTime() - shownPeak) * Math.min(1, SCALE_SPEED * dt);
  }

  function showSlowdown() {
    const rounded = slowdown < 10 ? Math.round(slowdown * 10) / 10 : Math.round(slowdown);
    slowdownReadout.textContent = rounded === 1 ? t('realspeed') : t('slower')(rounded);
  }

  function showPauseButton() {
    setText(pauseButton, running ? 'pause' : 'play');
  }

  /* In step 3 the button plays the recording once; in step 4 it switches the slowed sound on
     and off, and is a side option. */
  function showPlayButton() {
    const inSlowMotion = steps.step === 4;
    setText(playButton, inSlowMotion ? 'sound' : 'listen');
    setPressed(playButton, inSlowMotion && soundWanted);
    setQuiet(playButton, inSlowMotion);
  }

  /* ---------- recording ---------- */

  /* The recording could not be made: say why; the example leads instead. */
  function recordingFailed(statusKey) {
    showStatus(statusKey);
    recordFailed = true;
  }

  function setRecordingControlsDisabled(disabled) {
    recordButton.disabled = disabled;
    exampleButton.disabled = disabled;
    steps.nextButton.disabled = disabled;
  }

  /* What was asked for, a recording or the example, does not come any more. */
  function giveUp() {
    tries++;
    if (isRecording()) dropRecording();
    recordingEnded();
  }

  /* The microphone is on and recording: from now on the figure shows the live sound. */
  function recordingStarted(liveAnalyser) {
    showStatus('');
    analyser = liveAnalyser;
    liveSamples = new Float32Array(analyser.fftSize);
    liveGraph = null;
    livePeak = 0.05;
    recordingStart = audioContext.currentTime;
    setRecordingControlsDisabled(true);
  }

  function recordingEnded() {
    analyser = null;
    setRecordingControlsDisabled(false);
  }

  /* Shows the reader's voice as the clip of this stage, from the step of the whole recording. */
  function showVoice(recording) {
    setClip(recording.samples, recording.sampleRate);
    if (isActive('s3')) {
      steps.goTo(3);
      play();
    } else {
      steps.goTo(2);
    }
  }

  async function record() {
    if (isRecording()) return;
    stopSlowSound();
    stopAllSounds();
    if (steps.step !== 2) steps.jump(2);
    playStart = -1;
    recordFailed = false;
    showStatus('micask');
    const thisTry = ++tries;

    let recording = null;
    try {
      recording = await recordVoice({
        stillWanted: () => thisTry === tries && isActive('s3') && steps.step === 2,
        onStarted: recordingStarted,
      });
    } catch (error) {
      if (thisTry !== tries) return;
      recordingEnded();
      if (steps.step === 2) recordingFailed(error.textKey || 'recno');
      return;
    }
    if (thisTry !== tries) return;   // taken back
    recordingEnded();
    if (!recording) {   // given up: the reader moved on while the browser asked for permission
      if (steps.step === 2) showStatus('');
      return;
    }
    showStatus('');
    showVoice(recording);
  }

  /* The example recording from the file voice.mp3, or null if there is no such file. */
  async function fetchExampleFile(context) {
    try {
      const response = await fetch('voice.mp3');
      if (!response.ok) return null;
      const decoded = await context.decodeAudioData(await response.arrayBuffer());
      return {
        samples: new Float32Array(decoded.getChannelData(0)),
        sampleRate: decoded.sampleRate,
      };
    } catch (error) {
      return null;
    }
  }

  async function useExample() {
    if (isRecording()) return;
    recordFailed = false;
    const context = ensureAudio();
    if (!context) return;

    const thisTry = ++tries;
    const fromFile = await fetchExampleFile(context);
    if (thisTry !== tries) return;   // the reader has gone back, or recorded
    const example = fromFile || getExample();
    setClip(example.samples, example.sampleRate, fromFile ? '' : 'exsynth');
    if (isActive('s3')) {
      steps.goTo(3);
      play();
    }
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'next', 'record', 'example', 'listen', 'tap' (the graph of
     the whole recording), 'slider', 'box' (the box on the small whole recording), or '' when
     there is nothing to do here now: the microphone is recording, the recording is playing,
     or the stage is done. */
  function nextAction() {
    const step = steps.step;
    if (step < 2) return 'next';
    if (step === 2) {
      if (isRecording()) return '';
      return recordFailed ? 'example' : 'record';
    }
    if (step === 3) {
      if (isPlaying()) return '';
      return played ? 'tap' : 'listen';
    }
    if (!sliderReleased) return 'slider';
    return boxDragged ? '' : 'box';
  }

  function isDone() {
    return steps.step === LAST_STEP && nextAction() === '';
  }

  const steps = createSteps('s3', LAST_STEP, (step) => {
    giveUp();
    recordFailed = false;
    showStatus(step >= 3 ? clip.note : '');   // what was said of the microphone belongs to step 2
    if (step === 1) pureGraphStart = time;

    setVisible(exampleButton, step === 2);
    setVisible(slowdownLabel, step === 4);
    setVisible(slowdownReadout, step === 4);
    showPlayButton();

    stopSlowSound();
    if (step !== 3) {   // the recording played at its real speed belongs to step 3 only
      stopAllSounds();
      playStart = -1;
    }
    if (step === 4) {
      running = true;
      showPauseButton();
      shownPeak = peakAroundSlowTime();
    }
    showGuidance();
  }, (step) => {
    // steps 3 and 4 show a recording: the reader's voice, or the example if there is none yet
    if (step >= 3 && !clip) {
      const { samples, sampleRate } = getRecording();
      setClip(samples, sampleRate, hasVoice() ? '' : 'exsynth');
    }
    if (step === 3) played = false;
    if (step === 4) {   // the slow motion as it begins: at its slowest, at the loudest moment, with sound
      sliderMoved = false;
      voiceReached = false;
      sliderReleased = false;
      boxDragged = false;
      boxAt = -1;
      soundWanted = true;
      slowdown = MAX_SLOWDOWN;
      moveSlider(SLIDER_MAX);
      showSlowdown();
      jumpTo(loudestMoment);
    }
  });

  steps.remembers({
    get: () => ({
      clip: boxOf(clip), recording: isRecording(), recordFailed, played, sounding: steps.step === 3 && isPlaying(),
      status: statusElement.dataset.i18n || '',
      sliderMoved, voiceReached, sliderReleased, boxDragged, boxAt, slowdown, running, soundWanted,
      quiet: { slowTime, asked },
    }),
    set({ quiet, ...kept }) {
      giveUp();
      stopAllSounds();
      playStart = -1;
      if (clip !== fromBox(kept.clip)) showClip(fromBox(kept.clip));
      ({
        recordFailed, played, sliderMoved, voiceReached, sliderReleased, boxDragged, boxAt, slowdown, running,
        soundWanted,
      } = kept);
      dragging = false;
      moveSlider(quiet.asked);
      showSlowdown();
      if (clip) jumpTo(quiet.slowTime);
      showStatus(kept.status);
      showPauseButton();
      showPlayButton();
      showGuidance();
    },
  });

  /* The caption, the lead and the controls of this moment. Called every frame.
     A control comes in when its turn comes: "listen" with the whole recording; "record again"
     once that recording has been heard; in slow motion, "pause", "sound" and "record again"
     once the reader has moved the slider and dragged the box. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction();
    const done = isDone();
    steps.lead({
      next: steps.nextButton,
      record: recordButton,
      example: exampleButton,
      listen: playButton,
      slider: slowdownLabel,
    }[action] || null);

    setText(recordButton, hasVoice() ? 'recagain' : 'recvoice');
    setVisible(recordButton, step === 2 || (step === 3 && action === 'tap') || done);
    setVisible(playButton, step === 3 || done);
    setVisible(pauseButton, done);
    showKeyIdea(keyIdea, step === 4 && sliderReleased ? 's3k' : '');
    // next to "record again", a line says what to try; it never replaces another message
    const shownStatus = statusElement.dataset.i18n || '';
    if (done && shownStatus === '') showStatus('s3tip');
    if (!done && shownStatus === 's3tip') showStatus('');
    showCaption(action);
  }

  function showCaption(action) {
    const step = steps.step;
    let text = t('s3c' + step);
    if (step === 2 && analyser) {
      const secondsLeft = RECORDING_SECONDS - (audioContext.currentTime - recordingStart);
      text = t('s3crec')(Math.max(1, Math.ceil(secondsLeft)));
    } else if (step === 2 && action === 'example') {
      text = t('s3c2example');
    } else if (step === 2 && hasVoice()) {
      text = t('s3c2again');
    } else if (step === 3) {
      text = t({ '': 's3c3playing', listen: 's3c3listen', tap: 's3c3' }[action]);
    } else if (step === 4 && action === 'slider') {
      text = t(sliderMoved ? 's3c4moving' : 's3c4');
    } else if (step === 4) {
      text = t(action === 'box' ? 's3c4box' : 'godown');
    }
    steps.say(text);
  }

  /* ---------- pointer ----------
     Step 3: a tap on the graph chooses a moment and goes to step 4.
     Step 4: dragging along the small whole recording moves the slow motion there. */

  function timeAtX(x) {
    const { left, right } = lastLayout;
    return clamp((x - left) / (right - left), 0, 1) * clipDuration();
  }

  function isOverGraph(y) {
    const { graphTop, overviewTop, overviewBottom } = lastLayout;
    if (steps.step === 3) return y > graphTop - 10;
    if (steps.step === 4) return y > overviewTop - 14 && y < overviewBottom + 14;
    return false;
  }

  function onPointerDown(event) {
    if (!lastLayout || !clip) return;
    const [x, y] = pointerPosition(canvas, event);
    if (!isOverGraph(y)) return;
    if (steps.step === 3) {
      const before = steps.now();
      jumpTo(timeAtX(x));
      steps.jump(4, before);
      return;
    }
    boxDragged = true;
    dragging = true;
    boxAt = timeAtX(x);
    jumpTo(boxAt);
    canvas.setPointerCapture(event.pointerId);   // the drag goes on outside the canvas
    event.preventDefault();
  }

  function onPointerMove(event) {
    if (!lastLayout || !clip) return;
    const [x, y] = pointerPosition(canvas, event);
    if (dragging) {
      boxAt = timeAtX(x);
      jumpTo(boxAt);
      return;
    }
    canvas.style.cursor = isOverGraph(y) ? 'pointer' : '';
  }

  function onPointerRelease() {
    dragging = false;
  }

  /* ---------- drawing: where things go ---------- */

  function computeLayout() {
    const { width, height } = view;
    const left = 24;
    const right = width - 40;
    const airTop = 36;
    // the air fills the figure until the graph needs the room under it
    let shrunk = 1;
    if (steps.step === 0) shrunk = 0;
    if (steps.step === 1) shrunk = smoothStep(steps.seconds / 0.9);
    const tallest = onComputer() ? height - airTop - 10 : height * 0.7;
    const airHeight = Math.max(36, tallest + (height * 0.24 - tallest) * shrunk);

    // the pure note of steps 0 to 2: a sine that travels along the air
    const wavelength = (right - left) * 0.45;
    const waveNumber = TAU / wavelength;
    const noteAmplitude = 0.5 / waveNumber;   // small enough that neighbours never cross
    const angularSpeed = TAU * 0.5;
    const noteAt = (x, seconds) => (
      noteAmplitude * Math.sin(waveNumber * (x - left) - angularSpeed * seconds)
    );

    return {
      left,
      right,
      microphoneX: left + (right - left) * MICROPHONE_AT,
      airTop,
      airHeight,
      airMiddle: airTop + airHeight / 2,
      graphTop: airTop + airHeight + 30,
      graphBottom: height - 8,
      overviewTop: 0,       // set by drawSlowMotion, the only step that has an overview
      overviewBottom: 0,
      noteAmplitude,
      noteAt,
    };
  }

  /* ---------- drawing: the air ---------- */

  /* Returns the displacement function of this frame: displacement(x) is how far, in pixels,
     the air whose rest position is x has moved. What moves the air depends on the step. */
  function displacementNow(layout, dt) {
    const { left, right, microphoneX, noteAt } = layout;
    const step = steps.step;
    const voiceAmplitude = Math.max(4, (right - left) * 0.025);   // largest swing for a voice
    // seconds the sound takes from x to the microphone; negative to the right of the microphone,
    // where the sound arrives later than at the microphone
    const delay = (x) => (microphoneX - x) / (right - left) * AIR_SECONDS;

    if (step <= 1 || (step === 2 && !analyser)) {
      return (x) => noteAt(x, time);
    }
    if (step === 2) {   // recording: the live sound
      analyser.getFloatTimeDomainData(liveSamples);
      const loudest = peakBetween(liveSamples, 0, liveSamples.length);
      livePeak = Math.max(0.02, livePeak * 0.995, loudest);
      const sampleRate = audioContext.sampleRate;
      const newest = liveSamples.length - 1;
      // the air to the right of the microphone moves with sound the microphone has already heard,
      // so the newest sample is not at the microphone: it is this many samples behind it
      const samplesPastMicrophone = Math.round(-delay(right) * sampleRate);
      return (x) => {
        const index = newest - samplesPastMicrophone - Math.round(delay(x) * sampleRate);
        return voiceAmplitude * liveSamples[index] / livePeak;
      };
    }
    if (step === 3) {   // the recording at its real speed, while it plays
      const playTime = isPlaying() ? audioContext.currentTime - playStart : -1;
      if (playTime < 0) return () => 0;
      return (x) => voiceAmplitude * sampleAt(playTime - delay(x)) / clip.peak;
    }
    // step 4: the slow motion
    advanceSlowMotion(dt);
    return (x) => voiceAmplitude * scaled(sampleAt(slowTime - delay(x)));
  }

  /* A plate at the left end of the air, which moves with the air next to it. */
  function drawVocalCords(layout, displacement) {
    const { left, airTop, airHeight } = layout;
    const plateX = left - 10 + displacement(left);
    stroke(ctx, { color: COLOR.a1, width: 3, cap: 'round' }, () => {
      ctx.moveTo(plateX, airTop + 4);
      ctx.lineTo(plateX, airTop + airHeight - 4);
    });
    label(ctx, t('vocal'), left - 14, airTop - 12, { size: 12, color: COLOR.a1, alpha: 0.85 });
  }

  function drawAir(layout, displacement) {
    const { left, right, airTop, airHeight } = layout;
    const sparse = view.width < NARROW_SCREEN;
    for (const particle of particles) {
      if (sparse && !particle.inSparseCloud) continue;
      const restX = left + particle.u * (right - left);
      const y = airTop + particle.v * airHeight;
      dot(ctx, restX + displacement(restX), y, particle.radius, COLOR.ink, 0.78);
    }
  }

  /* The microphone, and the particle in front of it: its rest position (pencil),
     how far it has moved (arrow), and the particle itself. */
  function drawMicrophone(layout, swing) {
    const { microphoneX, airTop, airHeight, airMiddle } = layout;

    // the icon: a capsule, and the arc of the stand under it
    ctx.save();
    ctx.strokeStyle = COLOR.a1;
    ctx.fillStyle = COLOR.a1;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(microphoneX, airTop - 16, 5, 7.5, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(microphoneX, airTop - 16, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
    label(ctx, t('micro'), microphoneX + 14, airTop - 12, {
      size: 12, color: COLOR.a1, alpha: 0.85,
    });

    pencilLine(ctx, microphoneX, airTop, microphoneX, airTop + airHeight, COLOR.ink, 0.5);
    if (Math.abs(swing) > 3) {
      arrow(ctx, microphoneX, airMiddle - 12, microphoneX + swing, airMiddle - 12, COLOR.a1, 1.3);
    }
    dot(ctx, microphoneX + swing, airMiddle, 5.5, COLOR.a1);
  }

  /* ---------- drawing: the graphs ---------- */

  /* How much of its room a graph takes above its zero line, and as much below. */
  function graphShare() {
    return onComputer() ? 0.39 : 0.36;
  }

  /* Axes of a displacement-against-time graph whose zero line is at y. */
  function drawTimeAxes(layout, y, graphHeight) {
    const { left, right } = layout;
    axes(ctx, left, y, right + 8, graphHeight * 1.25, graphHeight * 1.15, t('time'), null);
    // on a short graph the "right / left" labels would not fit
    if (graphHeight > 26) directionLabels(ctx, left, y, graphHeight * 1.25, graphHeight * 1.15);
  }

  /* A sound too dense to draw as a curve: one vertical line per pixel column,
     from the lowest to the highest value of the sound in that column.
     columns: { lows, highs, count }; graph: { zeroY, height } */
  function drawColumns(layout, columns, peak, graph, alpha) {
    stroke(ctx, { color: COLOR.curve, alpha, width: 1 }, () => {
      for (let column = 0; column < columns.count; column++) {
        const x = layout.left + column + 0.5;
        ctx.moveTo(x, graph.zeroY - graph.height * columns.highs[column] / peak);
        ctx.lineTo(x, graph.zeroY - graph.height * columns.lows[column] / peak + 0.6);
      }
    });
  }

  /* Steps 1 and 2: the pure note at the microphone against time.
     The newest point is under the microphone; the past scrolls away to the left. */
  function drawPureNoteGraph(layout, graph, swing) {
    const { left, right, microphoneX, airTop, airHeight, noteAmplitude, noteAt } = layout;
    const { zeroY } = graph;
    drawTimeAxes(layout, zeroY, graph.height);

    const elapsed = time - pureGraphStart;
    const drawnSoFar = (right - left) * elapsed / PURE_GRAPH_SECONDS;
    const curveStart = Math.max(left, microphoneX - drawnSoFar);
    if (microphoneX - curveStart > 2) {
      const curveY = (x) => {
        const secondsAgo = PURE_GRAPH_SECONDS * (microphoneX - x) / (right - left);
        return zeroY - graph.height * noteAt(microphoneX, time - secondsAgo) / noteAmplitude;
      };
      penCurve(ctx, curveStart, microphoneX, curveY, COLOR.curve, 3.2);
    }

    const pointY = zeroY - graph.height * swing / noteAmplitude;
    pencilLine(ctx, microphoneX, airTop + airHeight, microphoneX, pointY, COLOR.a1, 0.6);
    if (Math.abs(pointY - zeroY) > 6) {
      arrow(ctx, microphoneX, zeroY, microphoneX, pointY, COLOR.a1, 1.4);
    }
    dot(ctx, microphoneX, pointY, 5, COLOR.a1);
  }

  /* Step 2, while the microphone records: the whole recording, drawn as it comes in. */
  function drawLiveGraph(layout, graph, columnCount, dt) {
    const { left } = layout;
    const { zeroY } = graph;
    if (!liveGraph || liveGraph.lows.length !== columnCount) {
      liveGraph = {
        lows: new Float32Array(columnCount),
        highs: new Float32Array(columnCount),
        count: 0,   // columns filled so far
      };
    }

    // the newest samples, spread over the columns that this frame adds
    const elapsed = audioContext.currentTime - recordingStart;
    const columnNow = Math.floor(clamp(elapsed / RECORDING_SECONDS, 0, 1) * columnCount);
    const total = liveSamples.length;
    const newCount = Math.min(total, Math.max(1, Math.round(dt * audioContext.sampleRate)));
    const firstNew = total - newCount;
    const span = Math.max(1, columnNow - liveGraph.count);
    for (let column = liveGraph.count; column < columnNow; column++) {
      const offset = column - liveGraph.count;
      const start = firstNew + Math.floor(offset / span * newCount);
      const end = Math.max(start + 1, firstNew + Math.floor((offset + 1) / span * newCount));
      const [low, high] = rangeBetween(liveSamples, start, end);
      liveGraph.lows[column] = low;
      liveGraph.highs[column] = high;
    }
    liveGraph.count = Math.max(liveGraph.count, columnNow);

    drawTimeAxes(layout, zeroY, graph.height);
    drawColumns(layout, liveGraph, livePeak, graph, 0.9);
    const newestY = zeroY - graph.height * liveSamples[total - 1] / livePeak;
    dot(ctx, left + liveGraph.count, newestY, 5, COLOR.a1);
    label(ctx, `${RECORDING_SECONDS} s`, left + 8, zeroY + 18, { size: 12, alpha: 0.6 });
  }

  /* The whole clip as one low-high pair per pixel column.
     Computed again only when the number of columns changes, that is, with the width. */
  function getOverview(columnCount) {
    if (!overview || overview.count !== columnCount) {
      const lows = new Float32Array(columnCount);
      const highs = new Float32Array(columnCount);
      const samplesPerColumn = clip.samples.length / columnCount;
      for (let column = 0; column < columnCount; column++) {
        const start = Math.floor(column * samplesPerColumn);
        const end = Math.floor((column + 1) * samplesPerColumn);
        [lows[column], highs[column]] = rangeBetween(clip.samples, start, end);
      }
      overview = { lows, highs, count: columnCount };
    }
    return overview;
  }

  /* Step 3: the whole recording. A line follows the sound while it plays and, while the tap
     leads, a pulsing circle marks the loudest moment: where to tap. */
  function drawWholeRecording(layout, graph, columnCount, pulse) {
    const { left, right } = layout;
    const { zeroY } = graph;
    drawTimeAxes(layout, zeroY, graph.height);
    drawColumns(layout, getOverview(columnCount), clip.peak, graph, 0.9);
    label(ctx, `${clipDuration().toFixed(1)} s`, left + 8, zeroY + 18, { size: 12, alpha: 0.6 });

    if (isPlaying()) {
      const playX = left + (right - left) * (audioContext.currentTime - playStart) / clipDuration();
      const top = zeroY - graph.height * 1.2;
      const bottom = zeroY + graph.height * 1.1;
      pencilLine(ctx, playX, top, playX, bottom, COLOR.a1, 0.9);
    }

    if (nextAction() !== 'tap') return;
    const tapX = left + (right - left) * loudestMoment / clipDuration();
    stroke(ctx, { color: COLOR.a1, alpha: 0.35 + 0.5 * pulse, width: 1.6 }, () => {
      ctx.arc(tapX, zeroY, 14 + 5 * pulse, 0, TAU);
    });
    const atRight = tapX > (left + right) / 2;   // the words go to the side with more room
    label(ctx, t('tapme'), tapX + (atRight ? -26 : 26), zeroY + textSize(16), {
      size: 14, color: COLOR.a1, align: atRight ? 'right' : 'left', alpha: 0.95,
    });
  }

  /* Step 4, above: the whole recording, small, with a box on the stretch that the graph below
     shows. Returns the box as { left, width, bottom }. */
  function drawOverview(layout, columnCount, pulse) {
    const { left, right, microphoneX, graphTop, graphBottom } = layout;
    const top = graphTop;
    const height = Math.max(28, (graphBottom - graphTop) * 0.2);
    const bottom = top + height;
    const zeroY = (top + bottom) / 2;
    layout.overviewTop = top;
    layout.overviewBottom = bottom;
    pencilLine(ctx, left, zeroY, right, zeroY, COLOR.ink, 0.3);
    drawColumns(layout, getOverview(columnCount), clip.peak, { zeroY, height: height * 0.45 }, 0.6);

    // the box: from the oldest sound drawn in the graph below to the sound now at the microphone,
    // but never too narrow to grab
    const xOfMoment = (seconds) => left + (right - left) * seconds / clipDuration();
    const drawnSeconds = graphSeconds() * (microphoneX - left) / (right - left);
    const oldestX = xOfMoment(Math.max(0, slowTime - drawnSeconds));
    const newestX = xOfMoment(slowTime);
    const boxWidth = Math.max(16, newestX - oldestX);
    const boxLeft = (oldestX + newestX) / 2 - boxWidth / 2;
    outlineRect(ctx, boxLeft, top, boxWidth, height, { color: COLOR.a1, width: 1.8 });

    if (nextAction() === 'box') {   // while the box leads: a pulsing frame around it, and "drag me"
      outlineRect(
        ctx,
        boxLeft - 3 - 3 * pulse,
        top - 3 - 3 * pulse,
        boxWidth + 6 + 6 * pulse,
        height + 6 + 6 * pulse,
        { color: COLOR.a1, alpha: 0.3 + 0.5 * pulse, width: 1.4 },
      );
      const labelX = clamp(boxLeft + boxWidth / 2, left + 60, right - 60);
      label(ctx, '◀ ' + t('dragme') + ' ▶', labelX, top - 8, {
        size: 13, color: COLOR.a1, align: 'center', alpha: 0.95,
      });
    }
    return { left: boxLeft, width: boxWidth, bottom };
  }

  /* A sound too dense for a curve, ending under the microphone: one vertical line per pixel,
     from the lowest to the highest value of the sound in that pixel. The pixels are counted
     from the start of the clip, not from the microphone, so that the lines do not flicker
     as the sound scrolls. */
  function drawDenseSound(layout, zeroY, height, secondsPerPixel) {
    const { left, microphoneX } = layout;
    const { samples, sampleRate } = clip;
    const samplesPerPixel = secondsPerPixel * sampleRate;
    const newestPixel = Math.floor(slowTime / secondsPerPixel);
    const oldestPixel = Math.max(0, newestPixel - Math.floor(microphoneX - left));
    stroke(ctx, { color: COLOR.curve, alpha: 0.9, width: 1 }, () => {
      for (let pixel = oldestPixel; pixel <= newestPixel; pixel++) {
        const start = Math.floor(pixel * samplesPerPixel);
        const end = Math.min(samples.length, Math.floor((pixel + 1) * samplesPerPixel));
        const [low, high] = rangeBetween(samples, start, end);
        const x = microphoneX - (slowTime - pixel * secondsPerPixel) / secondsPerPixel;
        ctx.moveTo(x, zeroY - height * scaled(high));
        ctx.lineTo(x, zeroY - height * scaled(low) + 0.6);
      }
    });
  }

  /* Where the wave repeats: a bracket over the last repetition before the microphone. */
  function drawPeriodBracket(layout, y, periodPixels) {
    const { microphoneX } = layout;
    stroke(ctx, { color: COLOR.a2, width: 1.6 }, () => {
      ctx.moveTo(microphoneX - periodPixels, y + 5);
      ctx.lineTo(microphoneX - periodPixels, y);
      ctx.lineTo(microphoneX, y);
      ctx.lineTo(microphoneX, y + 5);
    });
  }

  /* The notes at the right of the microphone: what the bracket means (the period, the frequency
     and the note, as in stage 2), and what the slowed sound does to that frequency.
     top: of the first line; on a short graph the lines go higher, to stay above the axis (axisY).
     frequency: of the wave, in Hz; null where the wave does not repeat. */
  function drawSlowMotionNotes(top, axisY, frequency) {
    const x = view.width - 4;
    const options = { size: 12, color: COLOR.a2, align: 'right', alpha: 0.95 };
    const lines = [];
    if (frequency) {
      lines.push(t('period')(Math.round(frequency), noteName(frequency)));
    }
    if (soundWanted && slowdown >= SILENT_FROM_SLOWDOWN) {
      lines.push(t('tooslow'));
    } else if (soundWanted && frequency && slowdown > 1) {
      lines.push(t('heardat')(Math.round(frequency / slowdown)));
    }
    const firstLine = Math.min(top, axisY - 8 - textSize(15) * (lines.length - 1));
    lines.forEach((line, i) => label(ctx, line, x, firstLine + textSize(15) * i, options));
  }

  /* Step 4, below: the stretch in the box, slowed down. The newest point is under the
     microphone; two pencil lines open the box out onto the stretch of the graph it shows. */
  function drawSlowMotionGraph(layout, box) {
    const { left, right, microphoneX, airTop, airHeight, graphBottom } = layout;
    const top = box.bottom + 26;
    const zeroY = (top + graphBottom) / 2;
    const height = (graphBottom - top) * graphShare();
    pencilLine(ctx, box.left, box.bottom, left, top - 6, COLOR.a1, 0.35);
    pencilLine(ctx, box.left + box.width, box.bottom, microphoneX, top - 6, COLOR.a1, 0.35);
    drawTimeAxes(layout, zeroY, height);

    const secondsPerPixel = graphSeconds() / (right - left);
    if (secondsPerPixel * clip.sampleRate >= DENSE_SAMPLES) {
      drawDenseSound(layout, zeroY, height, secondsPerPixel);
    } else {
      const curveY = (x) => {
        const secondsAgo = (microphoneX - x) * secondsPerPixel;
        return zeroY - height * scaled(sampleAt(slowTime - secondsAgo));
      };
      penCurve(ctx, left, microphoneX, curveY, COLOR.curve, 2.8, 1, 1.5);
    }

    const pointY = zeroY - height * scaled(sampleAt(slowTime));
    pencilLine(ctx, microphoneX, airTop + airHeight, microphoneX, pointY, COLOR.a1, 0.6);
    dot(ctx, microphoneX, pointY, 5, COLOR.a1);

    const notesTop = zeroY - height * 1.15;
    const period = periodBefore(clip.samples, clip.sampleRate, slowTime, 0.05 * clip.peak);
    const periodPixels = period === null ? 0 : period / secondsPerPixel;
    // the bracket is drawn only where it can be seen: not too narrow, not wider than the curve
    const periodShows = periodPixels >= SMALLEST_BRACKET && periodPixels <= microphoneX - left;
    if (periodShows) drawPeriodBracket(layout, notesTop, periodPixels);
    drawSlowMotionNotes(notesTop + textSize(14), zeroY, periodShows ? 1 / period : null);
  }

  function draw(dt) {
    const layout = computeLayout();
    lastLayout = layout;
    const step = steps.step;
    clear(view);
    time += dt;
    steps.seconds += dt;
    showGuidance();

    const displacement = displacementNow(layout, dt);
    const swing = displacement(layout.microphoneX);   // of the particle at the microphone
    drawVocalCords(layout, displacement);
    drawAir(layout, displacement);
    drawMicrophone(layout, swing);
    if (step === 0) return;

    // the graph takes what is left under the air
    const { left, right, graphTop, graphBottom } = layout;
    const graph = {
      zeroY: (graphTop + graphBottom) / 2,
      height: (graphBottom - graphTop) * graphShare(),
    };
    const columnCount = Math.max(1, Math.round(right - left));   // one per pixel across the graph
    const pulse = pulseAt(steps.seconds);

    if (step === 1 || (step === 2 && !analyser)) {
      drawPureNoteGraph(layout, graph, swing);
    } else if (step === 2) {
      drawLiveGraph(layout, graph, columnCount, dt);
    } else if (step === 3) {
      drawWholeRecording(layout, graph, columnCount, pulse);
    } else {
      const box = drawOverview(layout, columnCount, pulse);
      drawSlowMotionGraph(layout, box);
    }
  }

  /* ---------- start ---------- */

  recordButton.addEventListener('click', record);
  exampleButton.addEventListener('click', useExample);
  playButton.addEventListener('click', () => {
    if (steps.step === 3) {
      play();
      return;
    }
    soundWanted = !soundWanted;
    if (soundWanted) ensureAudio();
    showPlayButton();
  });
  pauseButton.addEventListener('click', () => {
    running = !running;
    showPauseButton();
  });
  slowdownSlider.addEventListener('input', () => {
    asked = Number(slowdownSlider.value);
    slowdown = slowdownFromSlider();
    sliderMoved = true;
    if (slowdown < SILENT_FROM_SLOWDOWN) voiceReached = true;
    showSlowdown();
    tuneSlowSound();
  });
  slowdownSlider.addEventListener('change', () => {   // the reader has let go of the slider
    if (voiceReached) sliderReleased = true;
    else sliderMoved = false;   // still too slow to be heard: the caption asks for it again
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerRelease);
  canvas.addEventListener('pointercancel', onPointerRelease);
  showSlowdown();
  steps.goTo(0);

  return {
    view,
    draw,
    done: isDone,
    enter() {   // the reader may have recorded a new voice in stage 6
      if (clip && hasVoice() && clip.samples !== getRecording().samples) showVoice(getRecording());
    },
    leave() {   // the deck has already stopped every sound
      slowSound = null;
      stopRecording();
      if (statusElement.dataset.i18n === 'micask') showStatus('');
    },
    translate() {
      showGuidance();
      showSlowdown();
    },
  };
}
