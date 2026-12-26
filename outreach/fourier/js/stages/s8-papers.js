/* Stage 8 · a paper that spins: how the frequencies of a sound are found, told step by step.
   Step 0  the microphone of stage 3 with a pencil stuck to it, over a paper that is still
   Step 1  the paper spins under the pencil: the reader looks for the speed at which all the
           ink falls on one side
   Step 2  three notes at once: the reader sweeps the speed of the paper and finds the three;
           a graph keeps how far the centre of the ink has gone at every speed tried
   Step 3  a little piece of the recording under many papers at once, each at its own speed,
           and a bar for each: the frequencies of the recording

   One thing leads at a time (see nextAction): "next", "listen" or the slider; in step 3, a
   paper to tap; then the arrow to the next stage.

   The mathematics. The pencil is x(t) from the centre of the paper, and the paper turns f times a
   second, so on the paper the ink falls at x(t)·e^(-2πi f t). The centre of the ink is the average of that
   over time: it is the Fourier transform of the sound at the frequency f. For a pure note of
   amplitude A under a paper that turns at its frequency, the centre is A/2 away from the middle. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, openCanvas, onComputer, clear, stroke, fillRect, penCurve, pencilLine, arrow, dot, label, labelWidth, pulseAt,
} from '../draw.js';
import {
  byId, setVisible, setPressed, setQuiet, pointerPosition, showKeyIdea, createSteps, boxOf, fromBox,
} from '../dom.js';
import { t, setText, noteName } from '../i18n.js';
import { startTone } from '../audio.js';
import { getRecording } from '../recording.js';
import { SLICE_SAMPLES, loudestSliceStart } from '../slices.js';

const STEP_STILL = 0;
const STEP_SPIN = 1;
const STEP_CHORD = 2;
const STEP_VOICE = 3;

/* The sounds under the pencil: lists of pure notes. The three of the chord are the harmonics
   4, 5 and 6 of CHORD_ROOT, so that one oscillator can play them. */
const CHORD_ROOT = 110;   // Hz
const ONE_NOTE = [{ hertz: 440, amplitude: 1 }];
const CHORD = [
  { hertz: 440, amplitude: 1 }, { hertz: 550, amplitude: 0.6 }, { hertz: 660, amplitude: 0.8 },
];

const SLOWEST_PAPER = 330;     // turns per second at the left end of the slider…
const FASTEST_PAPER = 770;     // …and at the right end
const FIRST_SPEED = 575;       // where the slider starts in step 1: no note there
const CATCH = 9;               // turns per second: this close to a note, the slider falls on it
const INK_SECONDS = 12 / 440;  // the ink on the paper is that of this much sound: 12, 15 and 18 swings
const DRAWN_SWINGS = 0.5;      // in slow motion the pencil goes to and fro this many times per second (at 440)
const INK_POINTS = 900;        // points of the line of ink
const EASE_PER_SECOND = 9;     // how fast the paper follows the slider
const PENCIL_REACH = 0.86;     // the pencil gets this far from the centre, 1 being the edge of the paper

/* Step 3. */
const PAPER_COUNT = 24;        // paper n turns n times during the piece
const PAPER_COLUMNS = [6, 8, 12];
const VOICE_TURNS = 0.05;      // paper n is drawn turning n times this, per second
const OFF_CENTRE = 0.3;        // a paper counts as off centre from this fraction of the furthest one
const TAP_TONE_SECONDS = 1.1;

const CENTRE_COLOR = COLOR.a1;
const HALF_COLOR = COLOR.a2;

/* What a pure note that swings `cycles` times more than the paper turns leaves of itself in the
   centre of the ink: 1 at the same speed, 0 a whole number of turns away. */
function leftInCentre(cycles) {
  return Math.abs(cycles) < 1e-6 ? 1 : Math.sin(Math.PI * cycles) / (Math.PI * cycles);
}

export default function setup() {
  const view = openCanvas('c8');
  const { ctx, element: canvas } = view;

  const keyIdea = byId('s8key');
  const listenButton = byId('s8snd');
  const speedControl = byId('s8sl');
  const speedSlider = byId('s8f');
  const speedReadout = byId('s8v');

  let clock = 0;              // seconds of real sound the pencil has drawn, in slow motion
  let speed = FIRST_SPEED;    // turns per second the slider asks for
  let drawnSpeed = 0;         // the speed of the paper as drawn now; follows `speed`
  let turn = 0;               // radians the paper has turned
  let tone = null;            // the sound, while it plays
  let listened = false;       // step 2: the reader has heard the three notes
  let touched = false;        // the reader has moved the slider in this step
  let matched = false;        // step 1: the reader has found the speed of the note
  const found = new Set();    // step 2: the notes found, by frequency
  let lastFound = null;       // …and the last one
  const tried = new Uint8Array(FASTEST_PAPER - SLOWEST_PAPER + 1);   // step 2: the speeds the paper has been at
  let voice = null;           // step 3, made when first needed: see getVoice
  let tapped = 0;             // step 3: the paper tapped last; 0 = none
  let tappedOff = false;      // …and whether an off-centre one has been tapped
  let tapTimer = 0;
  let papersOnShow = null;    // where the papers of step 3 were drawn in the last frame

  /* ---------- the model ---------- */

  function notesNow() {
    return steps.step === STEP_CHORD ? CHORD : ONE_NOTE;
  }

  /* Where the pencil is at a moment of the sound, from -1 to 1. */
  function pencilAt(seconds) {
    let sum = 0;
    let most = 0;
    for (const { hertz, amplitude } of notesNow()) {
      sum += amplitude * Math.cos(TAU * hertz * seconds);
      most += amplitude;
    }
    return sum / most;
  }

  /* The ink of the last INK_SECONDS, newest first, as if the paper had always turned at the
     speed drawn now: { xs, ys }, the radius of the paper being 1 / PENCIL_REACH. What fell
     `age` seconds ago has been carried by the paper since then. */
  function inkNow() {
    const xs = [];
    const ys = [];
    for (let i = 0; i <= INK_POINTS; i++) {
      const age = INK_SECONDS * i / INK_POINTS;
      const reach = pencilAt(clock - age);
      const carried = TAU * drawnSpeed * age;
      xs.push(reach * Math.cos(carried));
      ys.push(reach * Math.sin(carried));
    }
    return { xs, ys };
  }

  function average(values) {
    // the two ends of the line of ink count half: they are the ends of an interval
    let sum = -(values[0] + values[values.length - 1]) / 2;
    for (const value of values) sum += value;
    return sum / (values.length - 1);
  }

  /* How far from the middle the centre of the ink is with the paper at this speed; 1 = the pencil
     at its furthest. For several notes, the average over the moments of the sound. */
  function offCentreAt(paperSpeed) {
    let squares = 0;
    let most = 0;
    for (const { hertz, amplitude } of notesNow()) {
      squares += (amplitude / 2 * leftInCentre((hertz - paperSpeed) * INK_SECONDS)) ** 2;
      most += amplitude;
    }
    return Math.sqrt(squares) / most;
  }

  function noteAtSpeed() {
    return notesNow().find((note) => note.hertz === speed) || null;
  }

  /* ---------- step 3: the recording ---------- */

  /* The loudest piece of the recording under PAPER_COUNT papers:
       samples   the recording it was made from
       papers    { n, hertz, ink, centre: [x, y], off }: ink is a Path2D of the line on the
                 paper, in units of its radius; off is how far the centre is, the furthest being 1 */
  function getVoice() {
    const { samples, sampleRate } = getRecording();
    if (voice && voice.samples === samples) return voice;
    const start = loudestSliceStart(samples);
    let mean = 0;
    for (let i = 0; i < SLICE_SAMPLES; i++) mean += (samples[start + i] || 0) / SLICE_SAMPLES;
    let peak = 1e-9;
    for (let i = 0; i < SLICE_SAMPLES; i++) peak = Math.max(peak, Math.abs((samples[start + i] || 0) - mean));

    const papers = [];
    for (let n = 1; n <= PAPER_COUNT; n++) {
      const ink = new Path2D();
      const centre = [0, 0];
      for (let i = 0; i < SLICE_SAMPLES; i++) {
        const reach = PENCIL_REACH * ((samples[start + i] || 0) - mean) / peak;
        const x = reach * Math.cos(TAU * n * i / SLICE_SAMPLES);
        const y = reach * Math.sin(TAU * n * i / SLICE_SAMPLES);
        if (i === 0) ink.moveTo(x, y);
        else ink.lineTo(x, y);
        centre[0] += x / SLICE_SAMPLES;
        centre[1] += y / SLICE_SAMPLES;
      }
      papers.push({ n, hertz: n * sampleRate / SLICE_SAMPLES, ink, centre, off: Math.hypot(...centre) });
    }
    const furthest = Math.max(1e-9, ...papers.map((paper) => paper.off));
    for (const paper of papers) paper.off /= furthest;
    voice = { samples, papers };
    return voice;
  }

  function roundedHertz(paper) {
    return 10 * Math.round(paper.hertz / 10);
  }

  /* ---------- sound ---------- */

  function showListenButton() {
    setPressed(listenButton, tone !== null);
    setText(listenButton, tone ? 'stop' : 'listen');
  }

  function stopTone() {
    clearTimeout(tapTimer);
    if (tone) tone.stop();
    tone = null;
    showListenButton();
  }

  function toggleSound() {
    if (tone) {
      stopTone();
      return;
    }
    if (steps.step === STEP_CHORD) {
      const harmonics = new Array(6).fill(0);
      for (const { hertz, amplitude } of CHORD) harmonics[hertz / CHORD_ROOT - 1] = amplitude;
      tone = startTone(CHORD_ROOT, harmonics);
      listened = true;
    } else {
      tone = startTone(ONE_NOTE[0].hertz);
    }
    showListenButton();
  }

  /* The reader has tapped a paper: the pure note of its speed sounds for a moment. */
  function tapPaper(paper) {
    stopTone();
    tapped = paper.n;
    if (paper.off >= OFF_CENTRE) tappedOff = true;
    tone = startTone(paper.hertz);
    tapTimer = setTimeout(stopTone, 1000 * TAP_TONE_SECONDS);
  }

  /* ---------- steps ---------- */

  /* What the reader should do next: 'next', 'slider', 'listen', 'tap' (a paper of step 3), or
     '' when the stage is done. */
  function nextAction() {
    const step = steps.step;
    if (step === STEP_SPIN) return matched ? 'next' : 'slider';
    if (step === STEP_CHORD) {
      if (found.size === CHORD.length) return 'next';
      return listened ? 'slider' : 'listen';
    }
    if (step === STEP_VOICE) return tappedOff ? '' : 'tap';
    return 'next';
  }

  /* The lead, the controls and the key idea of this moment. Called every frame. */
  function showGuidance() {
    const step = steps.step;
    const action = nextAction();
    steps.lead({ next: steps.nextButton, slider: speedControl, listen: listenButton }[action] || null);

    const sliderShown = step === STEP_SPIN || (step === STEP_CHORD && listened);
    setVisible(speedControl, sliderShown);
    setVisible(speedReadout, sliderShown);
    setVisible(listenButton, step === STEP_CHORD || (step === STEP_SPIN && matched));
    setQuiet(listenButton, action !== 'listen');

    let idea = '';
    if (step === STEP_SPIN && matched) idea = 's8k1';
    if (step === STEP_CHORD && found.size > 0) idea = 's8k2';
    if (step === STEP_VOICE) idea = 's8k3';
    showKeyIdea(keyIdea, idea);
  }

  function spinCaption() {
    if (noteAtSpeed()) return t('s8c1ok');
    if (matched) return t('s8c1off');
    return t(touched ? 's8c1more' : 's8c1');
  }

  function chordCaption() {
    if (!listened) return t('s8c2');
    const missing = CHORD.length - found.size;
    const here = noteAtSpeed();
    if (here && here === lastFound) {
      const said = t('s8c2found')(noteName(here.hertz), here.hertz);
      return `${said} ${missing ? t('s8c2left')(missing) : t('pressnext')}`;
    }
    if (!missing) return t('s8c2ok');
    return touched ? t('s8c2left')(missing) : t('s8c2sweep');
  }

  function voiceCaption() {
    if (!tapped) return t('s8c3');
    const paper = getVoice().papers[tapped - 1];
    const said = t(paper.off >= OFF_CENTRE ? 's8c3off' : 's8c3centred')(roundedHertz(paper));
    return `${said} ${t(tappedOff ? 'godown' : 's8c3again')}`;
  }

  function showCaption() {
    const step = steps.step;
    if (step === STEP_SPIN) steps.say(spinCaption());
    else if (step === STEP_CHORD) steps.say(chordCaption());
    else if (step === STEP_VOICE) steps.say(voiceCaption());
    else steps.say(t('s8c0'));
  }

  function showSpeed() {
    speedReadout.textContent = t('turns')(Math.round(speed));
  }

  /* Puts the paper at this speed. */
  function setSpeed(newSpeed) {
    speed = newSpeed;
    speedSlider.value = Math.round(speed);
    showSpeed();
  }

  const steps = createSteps('s8', STEP_VOICE, (step) => {
    stopTone();
    touched = false;
    tapped = 0;
    lastFound = null;
    if (step === STEP_SPIN) {
      setSpeed(FIRST_SPEED);
      matched = false;
      drawnSpeed = 0;   // the paper starts from rest
    }
    if (step === STEP_CHORD) setSpeed(SLOWEST_PAPER);
    canvas.style.cursor = '';
    showGuidance();
  }, (step) => {
    // each step as it begins: the three notes not heard and none found, no paper tapped
    if (step === STEP_CHORD) {
      listened = false;
      found.clear();
      tried.fill(0);
    }
    if (step === STEP_VOICE) tappedOff = false;
  });

  steps.remembers({
    get: () => ({
      speed, touched, matched, listened, found: [...found], tried: [...tried], lastFound: boxOf(lastFound),
      tapped, tappedOff, sounding: tone !== null,
    }),
    set(kept) {
      if (!kept.sounding || steps.step === STEP_VOICE) stopTone();   // the note of a paper is a moment's
      ({ touched, matched, listened, tapped, tappedOff } = kept);
      lastFound = fromBox(kept.lastFound);
      found.clear();
      kept.found.forEach((hertz) => found.add(hertz));
      tried.set(kept.tried);
      setSpeed(kept.speed);
      showCaption();
      showGuidance();
    },
  });

  speedSlider.addEventListener('input', () => {
    const asked = Number(speedSlider.value);
    const note = notesNow().find(({ hertz }) => Math.abs(hertz - asked) <= CATCH);
    const before = speed;
    speed = note ? note.hertz : asked;
    touched = true;
    showSpeed();
    if (steps.step === STEP_SPIN && note) matched = true;
    if (steps.step === STEP_CHORD) {
      // a fast drag jumps over speeds: they count as tried too
      const from = Math.min(before, speed);
      const to = Math.max(before, speed);
      for (const { hertz } of CHORD) {
        if (hertz >= from && hertz <= to) found.add(hertz);
      }
      tried.fill(1, from - SLOWEST_PAPER, to - SLOWEST_PAPER + 1);
      if (note) lastFound = note;
    }
  });
  // on release, the knob goes to where the paper is
  speedSlider.addEventListener('change', () => { speedSlider.value = speed; });
  listenButton.addEventListener('click', toggleSound);

  /* ---------- pointer: step 3, a tap on a paper ---------- */

  function paperAt(event) {
    if (steps.step !== STEP_VOICE || !papersOnShow) return null;
    const [x, y] = pointerPosition(canvas, event);
    const { cells, barsTop, left, right } = papersOnShow;
    const cell = cells.find(({ centreX, centreY, reach }) => (
      Math.abs(x - centreX) <= reach && Math.abs(y - centreY) <= reach
    ));
    if (cell) return cell.paper;
    if (y < barsTop || x < left || x >= right) return null;
    return getVoice().papers[Math.floor(PAPER_COUNT * (x - left) / (right - left))];
  }

  canvas.addEventListener('click', (event) => {
    const paper = paperAt(event);
    if (paper) tapPaper(paper);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (steps.step === STEP_VOICE) canvas.style.cursor = paperAt(event) ? 'pointer' : '';
  });

  /* ---------- drawing: one paper ---------- */

  /* A round paper, one half tinted so that its turning can be seen. angle: how far it has turned. */
  function drawPaper(x, y, radius, angle, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-angle);   // on the canvas y grows downwards
    ctx.globalAlpha = 0.09 * alpha;
    ctx.fillStyle = COLOR.ink;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.17 * alpha;
    ctx.fillStyle = HALF_COLOR;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    ctx.globalAlpha = 0.6 * alpha;
    ctx.strokeStyle = COLOR.ink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  /* The centre of the ink, and an arrow to it from the middle of the paper. */
  function drawCentre(x, y, centreX, centreY, size) {
    if (Math.hypot(centreX - x, centreY - y) > 2.4 * size) {
      arrow(ctx, x, y, centreX, centreY, CENTRE_COLOR, size * 0.4);
    }
    dot(ctx, centreX, centreY, size, CENTRE_COLOR);
  }

  /* The membrane of the microphone, to the left of the paper, and stuck to it a pencil whose
     tip is on the paper: the three move together. */
  function drawPencil(x, y, radius, reach) {
    const tipX = x + radius * PENCIL_REACH * reach;
    const membraneRest = x - radius - radius * PENCIL_REACH - 10;
    const membraneX = membraneRest + radius * PENCIL_REACH * reach;
    const size = onComputer() ? clamp(radius / 170, 1, 2) : 1;   // of the pencil and the membrane
    stroke(ctx, { color: COLOR.a3, width: 3, cap: 'round' }, () => {
      ctx.moveTo(membraneX, y - 20 * size);
      ctx.lineTo(membraneX, y + 20 * size);
    });
    stroke(ctx, { color: COLOR.a3, width: 1.5, alpha: 0.85 }, () => {
      ctx.moveTo(membraneX, y);
      ctx.lineTo(tipX - 26 * size, y);
    });
    // the pencil: its body, the bare wood and the point
    fillRect(ctx, tipX - 50 * size, y - 4 * size, 38 * size, 8 * size, COLOR.a3);
    ctx.save();
    ctx.fillStyle = COLOR.ink;
    ctx.beginPath();
    ctx.moveTo(tipX - 12 * size, y - 4 * size);
    ctx.lineTo(tipX, y);
    ctx.lineTo(tipX - 12 * size, y + 4 * size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    dot(ctx, tipX, y, 2.6, COLOR.curve);
    return membraneRest;
  }

  /* ---------- drawing: steps 0 to 2 ---------- */

  /* Where things go. The paper has the microphone at its left. In a wide figure the graph goes at
     the right of the paper; in a tall one, below. */
  function computeLayout() {
    const { width, height } = view;
    let wide = width > 360 && width > 1.4 * height;
    let graphHeight = wide ? 0 : clamp(height * 0.34, Math.min(116, height * 0.48), 170);
    if (onComputer()) {   // the graph goes where the paper comes out larger; below, it takes the height left
      const largest = (space) => (space - 34) / (2 + 2 * PENCIL_REACH);   // radius that fits in this width
      wide = Math.min(height / 2, largest(width * 0.58)) > Math.min(height * 0.36, largest(width));
      graphHeight = wide ? 0 : clamp(height - 2 * largest(width) - 60, height * 0.28, height * 0.42);
    }
    const paperSpace = wide ? width * 0.58 : width;
    // the membrane goes PENCIL_REACH radii further left than the paper, and swings as much
    const radius = Math.min((height - graphHeight) / 2 - 16, (paperSpace - 34) / (2 + 2 * PENCIL_REACH));
    const taken = radius * (2 + 2 * PENCIL_REACH) + 20;   // width of the microphone and the paper
    const start = Math.max(8, (paperSpace - taken) / 2);
    return {
      wide,
      radius,
      paperX: start + taken - radius,
      paperY: wide ? height / 2 : (height - graphHeight) / 2 + 4,
      graphLeft: wide ? Math.max(paperSpace, start + taken) + 28 : 18,
      graphRight: width - 22,
      graphTop: wide ? height * 0.24 : height - graphHeight + (onComputer() ? 30 : 14),
      graphBottom: wide ? height * 0.74 : height - 34,
    };
  }

  function drawInk(layout) {
    const { paperX, paperY, radius } = layout;
    const { xs, ys } = inkNow();
    const scale = radius * PENCIL_REACH;
    stroke(ctx, { color: COLOR.curve, alpha: 0.85, width: 1.5, join: 'round' }, () => {
      for (let i = 0; i < xs.length; i++) {
        const x = paperX + scale * xs[i];
        const y = paperY - scale * ys[i];
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    });
    return [paperX + scale * average(xs), paperY - scale * average(ys)];
  }

  /* Steps 0 and 1: the sound over time, as in stage 3; its newest point, at the right, is where
     the pencil is now. */
  function drawSound(layout) {
    const { graphLeft: left, graphRight: right, graphTop: top, graphBottom: bottom } = layout;
    const middle = (top + bottom) / 2;
    const tall = Math.min((bottom - top) / 2 - 4, onComputer() ? 0.2 * (right - left) : 62);
    const secondsShown = 3.2 / 440;
    label(ctx, t('s8sound'), left, middle - tall - 12, { size: 13, color: COLOR.curve, alpha: 0.95 });
    pencilLine(ctx, left, middle, right, middle, COLOR.ink, 0.35);
    const soundY = (x) => middle - tall * pencilAt(clock - secondsShown * (right - x) / (right - left));
    penCurve(ctx, left, right, soundY, COLOR.curve, 2.8);
    dot(ctx, right, soundY(right), 4.5, COLOR.a3);
  }

  /* Step 2: how far the centre of the ink has gone, at every speed tried so far. */
  function drawTried(layout) {
    const { graphLeft: left, graphRight: right, graphTop: top, graphBottom: bottom } = layout;
    const xOf = (hertz) => left + (right - left) * (hertz - SLOWEST_PAPER) / (FASTEST_PAPER - SLOWEST_PAPER);
    const furthest = offCentreAt(CHORD[0].hertz);
    const yOf = (hertz) => bottom - (bottom - top - 22) * offCentreAt(hertz) / furthest;
    arrow(ctx, left, bottom, right + 10, bottom);
    label(ctx, t('s8off'), left, top - 8, { size: 13, color: CENTRE_COLOR, alpha: 0.95 });
    label(ctx, t('s8speed'), right + 8, bottom + 30, { size: 12, align: 'right', italic: true, alpha: 0.75 });

    ctx.save();
    ctx.fillStyle = CENTRE_COLOR;
    ctx.globalAlpha = 0.28;
    const step = (FASTEST_PAPER - SLOWEST_PAPER) / (right - left);   // turns per second in 1 px
    for (let x = left; x <= right; x++) {
      const hertz = SLOWEST_PAPER + step * (x - left);
      if (tried[Math.round(hertz) - SLOWEST_PAPER]) ctx.fillRect(x, yOf(hertz), 1, bottom - yOf(hertz));
    }
    ctx.restore();
    stroke(ctx, { color: CENTRE_COLOR, width: 2.2, join: 'round' }, () => {
      let drawing = false;
      for (let index = 0; index < tried.length; index++) {
        const hertz = SLOWEST_PAPER + index;
        if (tried[index] && drawing) ctx.lineTo(xOf(hertz), yOf(hertz));
        else if (tried[index]) ctx.moveTo(xOf(hertz), yOf(hertz));
        drawing = Boolean(tried[index]);
      }
    });
    for (const hertz of found) {
      label(ctx, noteName(hertz), xOf(hertz), yOf(hertz) - 8, { size: 15, align: 'center', color: COLOR.curve });
      label(ctx, `${hertz}`, xOf(hertz), bottom + 15, { size: 11, align: 'center', alpha: 0.85 });
    }
    // where the paper is now
    if (listened) dot(ctx, xOf(speed), yOf(speed), 5, CENTRE_COLOR);
  }

  function drawOnePaper(dt) {
    const step = steps.step;
    const target = step === STEP_STILL ? 0 : speed;
    drawnSpeed += (target - drawnSpeed) * Math.min(1, EASE_PER_SECOND * dt);
    if (Math.abs(target - drawnSpeed) < 0.3) drawnSpeed = target;
    const soundSeconds = dt * DRAWN_SWINGS / 440;
    clock += soundSeconds;
    turn += TAU * drawnSpeed * soundSeconds;
    // at the speed of a note the paper falls into step with it: the ink lands on the tinted half
    const note = noteAtSpeed();
    if (step !== STEP_STILL && note && drawnSpeed === speed) {
      const behind = TAU * note.hertz * clock - turn;
      turn += Math.atan2(Math.sin(behind), Math.cos(behind)) * Math.min(1, 3 * dt);
    }
    if (step === STEP_STILL) turn = 0;

    const layout = computeLayout();
    const { paperX, paperY, radius } = layout;
    drawPaper(paperX, paperY, radius, turn);
    pencilLine(ctx, paperX - radius, paperY, paperX + radius, paperY, COLOR.ink, 0.28);
    const [centreX, centreY] = drawInk(layout);
    const membraneX = drawPencil(paperX, paperY, radius, pencilAt(clock));
    if (step === STEP_STILL) {
      label(ctx, t('micro'), membraneX, paperY + (onComputer() ? 66 : 40), { size: 12, align: 'center', color: COLOR.a3 });
    } else {
      drawCentre(paperX, paperY, centreX, centreY, 6.5);
    }
    // in a tall figure of step 2 the name of the graph takes the place of this one
    if (step === STEP_SPIN || (step === STEP_CHORD && layout.wide)) {
      const name = t('s8centre');
      const half = labelWidth(ctx, name, 13) / 2;
      label(ctx, name, clamp(paperX, half + 4, view.width - half - 4), paperY + radius + 14, {
        size: 13, align: 'center', color: CENTRE_COLOR, alpha: 0.95,
      });
    }
    if (step === STEP_CHORD) drawTried(layout);
    else drawSound(layout);
  }

  /* ---------- drawing: step 3 ---------- */

  /* The papers in a grid, as large as the room allows, and a bar for each underneath. */
  function layOutPapers() {
    const { width, height } = view;
    const left = 14;
    const right = width - 14;
    const barsHeight = clamp(height * 0.24, 46, onComputer() ? Infinity : 130);
    const barsBottom = height - 20;
    const barsTop = barsBottom - barsHeight;
    const gridBottom = barsTop - 24;
    let best = null;
    for (const columns of PAPER_COLUMNS) {
      const rows = PAPER_COUNT / columns;
      const cellWidth = (right - left) / columns;
      const cellHeight = (gridBottom - 4) / rows;
      const size = Math.min(cellWidth, cellHeight);
      if (!best || size > best.size) best = { columns, cellWidth, cellHeight, size };
    }
    const cells = getVoice().papers.map((paper, index) => ({
      paper,
      centreX: left + best.cellWidth * (index % best.columns + 0.5),
      centreY: 4 + best.cellHeight * (Math.floor(index / best.columns) + 0.5),
      reach: best.size / 2,
      radius: best.size / 2 - 4,
    }));
    return { cells, left, right, barsTop, barsBottom };
  }

  function drawManyPapers() {
    papersOnShow = layOutPapers();
    const { cells, left, right, barsTop, barsBottom } = papersOnShow;
    const barWidth = (right - left) / PAPER_COUNT;
    label(ctx, t('s8bars'), left, barsTop - 8, { size: 13, color: CENTRE_COLOR, alpha: 0.95 });

    for (const { paper, centreX, centreY, radius, reach } of cells) {
      const isOff = paper.off >= OFF_CENTRE;
      const angle = TAU * VOICE_TURNS * paper.n * steps.seconds;
      drawPaper(centreX, centreY, radius, angle, isOff ? 1 : 0.55);

      // the ink is fixed to the paper and turns with it
      ctx.save();
      ctx.translate(centreX, centreY);
      ctx.rotate(-angle);
      ctx.scale(radius, radius);
      ctx.lineWidth = 0.9 / radius;
      ctx.strokeStyle = COLOR.curve;
      ctx.globalAlpha = isOff ? 0.8 : 0.4;
      ctx.stroke(paper.ink);
      ctx.restore();
      const [inkX, inkY] = paper.centre;   // ink falls against the turn: y grows downwards on the paper too
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      drawCentre(
        centreX,
        centreY,
        centreX + radius * (inkX * cos + inkY * sin),
        centreY + radius * (inkY * cos - inkX * sin),
        clamp(radius * 0.085, 2, 4.5),
      );

      if (paper.n === tapped) {
        stroke(ctx, { color: COLOR.a1, width: 2 }, () => ctx.arc(centreX, centreY, radius + 2, 0, TAU));
      } else if (!tapped && paper.off === 1) {
        const pulse = pulseAt(steps.seconds);
        stroke(ctx, { color: COLOR.a1, alpha: 0.4 + 0.6 * pulse, width: 2.4 }, () => {
          ctx.arc(centreX, centreY, Math.min(reach, radius + 1 + 3 * pulse), 0, TAU);
        });
      }

      const barX = left + barWidth * (paper.n - 1);
      const barHeight = Math.max(1, (barsBottom - barsTop) * paper.off);
      const color = paper.n === tapped ? COLOR.a1 : COLOR.curve;
      fillRect(ctx, barX + 1, barsBottom - barHeight, barWidth - 2, barHeight, color, isOff ? 0.95 : 0.45);
    }
    pencilLine(ctx, left, barsBottom, right, barsBottom, COLOR.ink, 0.5);
    label(ctx, t('lownotes'), left, barsBottom + 15, { size: 12, alpha: 0.8 });
    label(ctx, t('highnotes'), right, barsBottom + 15, { size: 12, align: 'right', alpha: 0.8 });
    if (tapped) {
      const x = clamp(left + barWidth * (tapped - 0.5), left + 70, right - 70);
      label(ctx, `${roundedHertz(cells[tapped - 1].paper)} Hz`, x, barsBottom + 15, {
        size: 13, align: 'center', color: COLOR.a1,
      });
    }
  }

  function draw(dt) {
    steps.seconds += dt;
    showCaption();
    showGuidance();
    clear(view);
    if (steps.step === STEP_VOICE) drawManyPapers();
    else drawOnePaper(dt);
  }

  /* ---------- start ---------- */

  speedSlider.min = SLOWEST_PAPER;
  speedSlider.max = FASTEST_PAPER;
  setSpeed(FIRST_SPEED);
  steps.goTo(STEP_STILL);

  return {
    view,
    draw,
    done: () => steps.step === STEP_VOICE && nextAction() === '',
    leave() {   // the deck has already stopped the sound
      clearTimeout(tapTimer);
      tone = null;
      showListenButton();
    },
    translate() {
      showSpeed();
      showListenButton();
      showCaption();
    },
  };
}
