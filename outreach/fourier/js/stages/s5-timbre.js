/* Stage 5 · timbre.
   Eight bars set how strongly each harmonic of one note sounds. The reader drags them
   (or uses the keyboard), hears the result and sees the wave that the eight sines add up to.
   What leads: first "listen", then the bars of the figure, then the arrow to the next stage. */
import { TAU, clamp } from '../math.js';
import {
  COLOR, openCanvas, onComputer, clear, outlineRect, fillRect, penCurve, pencilLine, arrow, label, labelWidth,
  mathLabel, harmonicNameParts, axes, pulseAt,
} from '../draw.js';
import {
  byId, renderMath, pointerPosition, setPressed, setVisible, showKeyIdea, createLead, createParts,
} from '../dom.js';
import { t, setText } from '../i18n.js';
import { startTone } from '../audio.js';
import { DRAWN_AMPLITUDES } from '../physics.js';

const HARMONICS = 8;
const FUNDAMENTAL = 220;          // Hz
const SMALLEST_AMPLITUDE = 0.03;  // a bar dragged below this drops to 0
const KEY_STEP = 0.1;             // what + and − change an amplitude by
const PERIODS_DRAWN = 3;          // periods of the fundamental in the wave at the bottom

export default function setup() {
  const view = openCanvas('c5');
  const { ctx, element: canvas } = view;
  const listenButton = byId('s5snd');
  const pureButton = byId('s5pure');
  const stringButton = byId('s5str');
  const caption = byId('s5cap');
  const keyIdea = byId('s5key');
  const lead = createLead('s5');

  const amplitudes = [1, 0, 0, 0, 0, 0, 0, 0];   // of harmonics 1 to 8, each from 0 to 1
  let tone = null;            // the sound, while it plays
  let dragging = false;
  let selected = 0;           // the bar the keyboard changes
  let listened = false;       // has the reader pressed "listen"?
  let touched = false;        // has the reader raised a bar other than the first yet?
  let heard = false;          // has the reader heard the note with that change?
  let bars = null;            // where the bars were drawn in the last frame, for the pointer

  /* ---------- changing the amplitudes ---------- */

  function amplitudesChanged() {
    if (tone) tone.setHarmonics(amplitudes);
    view.stale = true;
  }

  /* One thing at a time: "listen" alone; then the figure says "drag me"; once a bar has been
     changed and the change heard, the key idea and the two presets come in, and the arrow to the
     next stage leads. A bar changed with no sound: "listen" leads. */
  function showGuidance() {
    if (tone && touched) heard = true;
    let captionKey = listened ? 's5c1' : 's5c0';
    if (touched) captionKey = heard ? 's5c2' : 's5c1silent';
    setText(caption, captionKey);
    lead(heard || (listened && !touched) ? null : listenButton);
    setVisible(pureButton, heard);
    setVisible(stringButton, heard);
    showKeyIdea(keyIdea, heard ? 's5k' : '');
    parts.show();
  }

  /* The parts of this stage: 0 "listen" alone · 1 the bars say "drag me" · 2 a bar has been changed.
     Each begins as the reader first found it: no sound, and the first harmonic alone; in the last,
     the bars of the string, for a reader who has changed none. */
  const parts = createParts('s5', 3, () => (heard ? 2 : listened ? 1 : 0), (part) => {
    if (tone) tone.stop();
    tone = null;
    listened = part >= 1;
    touched = part >= 2;
    heard = part >= 2;
    selected = 0;
    setAmplitudes(part >= 2 ? DRAWN_AMPLITUDES : [1]);
    showListenButton();
    showGuidance();
  }, {
    get: () => ({ amplitudes: amplitudes.slice(), listened, touched, heard, sounding: tone !== null, quiet: { selected } }),
    set({ quiet, ...kept }) {
      if (tone && !kept.sounding) {
        tone.stop();
        tone = null;
      }
      ({ listened, touched, heard } = kept);
      ({ selected } = quiet);
      dragging = false;
      setAmplitudes(kept.amplitudes);
      showListenButton();
      showGuidance();
    },
  });

  /* The reader has changed a bar, with the pointer or with the keyboard. With the first one alone
     the note is still pure: the other bars are still to be raised. */
  function barTouched() {
    if (touched || !amplitudes.slice(1).some((amplitude) => amplitude > 0)) return;
    touched = true;
    showGuidance();
  }

  function setAmplitudes(values) {
    amplitudes.fill(0);
    values.forEach((value, i) => { amplitudes[i] = value; });
    amplitudesChanged();
  }

  /* The pointer is at this event: the bar under it takes the height of the pointer. */
  function dragBar(event) {
    if (!bars) return;
    const [x, y] = pointerPosition(canvas, event);
    const index = Math.floor((x - bars.left) / bars.spacing);
    if (index < 0 || index >= HARMONICS) return;
    selected = index;
    amplitudes[index] = clamp((bars.baseline - y) / bars.fullHeight, 0, 1);
    if (amplitudes[index] < SMALLEST_AMPLITUDE) amplitudes[index] = 0;
    amplitudesChanged();
    barTouched();
  }

  /* Keyboard, when the canvas has the focus: ← → choose a bar, + − change it. */
  function onKeyDown(event) {
    if (event.key === 'ArrowLeft') {
      selected = (selected + HARMONICS - 1) % HARMONICS;
    } else if (event.key === 'ArrowRight') {
      selected = (selected + 1) % HARMONICS;
    } else if (event.key === '+' || event.key === '=') {
      parts.does(() => changeSelected(KEY_STEP));
    } else if (event.key === '-') {
      parts.does(() => changeSelected(-KEY_STEP));
    } else {
      return;
    }
    event.preventDefault();
    amplitudesChanged();
  }

  function changeSelected(amount) {
    amplitudes[selected] = clamp(amplitudes[selected] + amount, 0, 1);
    barTouched();
  }

  function showListenButton() {
    setPressed(listenButton, tone !== null);
    setText(listenButton, tone ? 'stop' : 'listen');
  }

  pureButton.addEventListener('click', () => setAmplitudes([1]));
  stringButton.addEventListener('click', () => setAmplitudes(DRAWN_AMPLITUDES));
  listenButton.addEventListener('click', () => {
    if (tone) {
      tone.stop();
      tone = null;
    } else {
      tone = startTone(FUNDAMENTAL, amplitudes);
    }
    listened = true;
    showGuidance();
    showListenButton();
  });

  canvas.tabIndex = 0;   // lets the canvas take the keyboard focus
  canvas.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    canvas.setPointerCapture(event.pointerId);   // the drag goes on when the pointer leaves the canvas
    dragBar(event);
  });
  canvas.addEventListener('pointermove', (event) => { if (dragging) dragBar(event); });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });

  /* ---------- drawing ---------- */

  function drawBars(left, right) {
    const { baseline, fullHeight, spacing } = bars;
    arrow(ctx, left, baseline, right + 6, baseline);
    const over = onComputer() ? 26 : 14;   // px: the name of the axis is clear of the wide bars
    arrow(ctx, left, baseline + 4, left, baseline - fullHeight - over - 4);
    label(ctx, t('amplitude'), left + 8, baseline - fullHeight - over, {
      size: 13, alpha: 0.75, italic: true, base: 'top',
    });

    const barWidth = Math.min(spacing * 0.42, onComputer() ? 64 : 30);
    for (let i = 0; i < HARMONICS; i++) {
      const centre = bars.left + spacing * (i + 0.5);
      const barHeight = amplitudes[i] * fullHeight;
      pencilLine(ctx, centre, baseline, centre, baseline - fullHeight, COLOR.ink, 0.25);
      fillRect(ctx, centre - barWidth / 2, baseline - barHeight, barWidth, barHeight, COLOR.curve, 0.9);
      mathLabel(ctx, harmonicNameParts(i + 1), centre, baseline + 20, { align: 'center', size: 14 });

      const keyboardIsHere = document.activeElement === canvas && i === selected;
      if (keyboardIsHere) {
        outlineRect(ctx, centre - barWidth / 2 - 4, baseline - fullHeight - 4, barWidth + 8, fullHeight + 8, {
          color: COLOR.a1, dash: [3, 3],
        });
      }
      if (listened && !touched && i === 2) drawDragMe(centre, barWidth);
    }
  }

  /* While the bars lead: a pulsing frame around the third bar, and "drag me" above it, clear of
     the name of the axis. */
  function drawDragMe(centre, barWidth) {
    const { baseline, fullHeight } = bars;
    const pulse = pulseAt(performance.now() / 1000);
    const grow = 3 * pulse;
    outlineRect(
      ctx,
      centre - barWidth / 2 - 5 - grow,
      baseline - fullHeight - 5 - grow,
      barWidth + 10 + 2 * grow,
      fullHeight + 10 + 2 * grow,
      { color: COLOR.a1, alpha: 0.35 + 0.5 * pulse, width: 1.6 },
    );
    const words = '↕ ' + t('dragme');
    const axisNameEnd = bars.left + 2 + labelWidth(ctx, t('amplitude'), 13);
    const wordsX = Math.max(centre, axisNameEnd + 10 + labelWidth(ctx, words, 14) / 2);
    label(ctx, words, wordsX, baseline - fullHeight - 14, {
      size: 14, color: COLOR.a1, align: 'center', alpha: 0.95,
    });
  }

  /* The sum of the eight sines, drawn over three periods and scaled to fill its graph. */
  function drawWave(left, right, height) {
    const graphY = height * 0.79;
    const graphHeight = height * (onComputer() ? 0.18 : 0.16);
    axes(ctx, left, graphY, right + 6, graphHeight * 1.2, graphHeight * 1.1, t('time'), null);

    // u counts periods of the fundamental
    const waveAt = (u) => {
      let sum = 0;
      for (let n = 1; n <= HARMONICS; n++) sum += amplitudes[n - 1] * Math.sin(TAU * n * u);
      return sum;
    };
    let peak = 1e-9;
    for (let u = 0; u < 1; u += 0.002) peak = Math.max(peak, Math.abs(waveAt(u)));

    const curveY = (x) => graphY - graphHeight * waveAt(PERIODS_DRAWN * (x - left) / (right - left)) / peak;
    penCurve(ctx, left, right, curveY, COLOR.curve, 3.2, 1, 1.5);
  }

  function draw() {
    const { width, height } = view;
    const left = 40;
    const right = width - 24;
    const firstBarLeft = left + 6;
    bars = {
      left: firstBarLeft,
      spacing: (right - firstBarLeft) / HARMONICS,
      baseline: height * 0.44,
      // of a bar with amplitude 1; on a low figure it leaves the words above it whole
      fullHeight: onComputer() ? height * 0.44 - 34 : Math.min(height * 0.34, height * 0.44 - 32),
    };
    clear(view);
    drawBars(left, right);
    drawWave(left, right, height);
    view.stale = false;
  }

  /* ---------- start ---------- */

  renderMath(byId('s5eq'),
    `\\begin{gathered} p(t) = \\sum_{n=1}^{8} a_n \\sin(2\\pi\\, n f_1 t) \\\\ `
    + `f_1 = ${FUNDAMENTAL}\\ \\mathrm{Hz} \\end{gathered}`);
  showGuidance();
  parts.begin();

  return {
    view,
    draw,
    done: () => heard,
    leave() {   // the deck has already stopped the sound
      tone = null;
      showListenButton();
    },
    translate: showListenButton,
  };
}
