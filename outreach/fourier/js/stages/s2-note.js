/* Stage 2 · a note is a frequency.
   A slider sets the frequency. The figure shows 3 metres of air vibrating at it (in slow motion,
   or at its real speed) and, below, the displacement of the air at each position.
   What leads: first "listen", then the slider, then the arrow to the next stage. */
import { TAU } from '../math.js';
import {
  COLOR, openCanvas, onComputer, clear, stroke, fillRect, penCurve, pencilLine, arrow, dot, label, mathLabel, axes,
  directionLabels,
} from '../draw.js';
import {
  byId, renderMath, setPressed, setVisible, showKeyIdea, createLead, createParts,
} from '../dom.js';
import { t, noteName, setText } from '../i18n.js';
import { startTone } from '../audio.js';
import { makeAirParticles, NARROW_SCREEN } from '../physics.js';

const SPEED_OF_SOUND = 343;        // m/s, in air
const LOWEST_FREQUENCY = 5;        // Hz, at the left end of the slider
const SLIDER_OCTAVES = 13;         // the slider spans 5 Hz to 40 960 Hz: more than an ear can hear
const LOWEST_HEARD = 20;           // Hz: about what a young ear can hear, from here…
const HIGHEST_HEARD = 20000;       // …to here
const SLIDER_MAX = 1000;           // the value of the slider at its right end (see index.html)
const CONCERT_A = 440;             // Hz
const METRES_SHOWN = 3;            // length of air the figure shows
const SLOW_MOTION_RATE = 0.5;      // Hz: how fast 440 Hz is drawn in slow motion
const FINEST_WAVE = 9;             // px: a shorter wave is drawn as a band
const MARGIN = 24;                 // px, left and right of the figure

export default function setup() {
  const view = openCanvas('c2');
  const { ctx } = view;
  const particles = makeAirParticles(54, 5, 21);

  const slider = byId('s2f');
  const sliderLabel = slider.closest('label');
  const frequencyReadout = byId('s2fv');
  const listenButton = byId('s2snd');
  const realSpeedButton = byId('s2real');
  const equation = byId('s2eq');
  const caption = byId('s2cap');
  const keyIdea = byId('s2key');
  const lead = createLead('s2');

  let frequency = CONCERT_A;
  let asked = 0;             // where the slider is; the slider itself moves before the page is told
  let slowPhase = 0;         // phase of the wave as drawn in slow motion
  let atRealSpeed = false;
  let tone = null;           // the sound, while it plays
  let listened = false;      // has the reader pressed "listen"?
  let moved = false;         // has the reader moved the slider?

  /* ---------- controls ---------- */

  /* The slider is exponential, and it catches at 440 Hz. */
  function frequencyFromSlider() {
    const value = LOWEST_FREQUENCY * Math.pow(2, SLIDER_OCTAVES * asked / SLIDER_MAX);
    return Math.abs(value - CONCERT_A) < 3 ? CONCERT_A : value;
  }

  /* Where the slider sits for this frequency. */
  function sliderAt(hertz) {
    return Math.round(SLIDER_MAX * Math.log2(hertz / LOWEST_FREQUENCY) / SLIDER_OCTAVES);
  }

  function moveSlider(value) {
    asked = value;
    slider.value = value;
  }

  function showFrequency() {
    const hertz = Math.round(frequency);
    const wavelength = SPEED_OF_SOUND / frequency;
    frequencyReadout.textContent = `${hertz} Hz · ${noteName(frequency)}`;
    renderMath(equation, `\\begin{gathered} f = ${hertz}\\ \\mathrm{Hz} \\\\ `
      + `\\lambda = \\dfrac{c}{f} = \\dfrac{343\\ \\mathrm{m/s}}{${hertz}\\ \\mathrm{Hz}} `
      + `= ${wavelength.toFixed(wavelength < 0.1 ? 3 : 2)}\\ \\mathrm{m} \\end{gathered}`);
  }

  function showListenButton() {
    setPressed(listenButton, tone !== null);
    setText(listenButton, tone ? 'stop' : 'listen');
  }

  function showRealSpeedButton() {
    setPressed(realSpeedButton, atRealSpeed);
    setText(realSpeedButton, atRealSpeed ? 'slowmo' : 'realspeed');
  }

  /* One thing at a time: "listen" alone; then the slider comes in; once it has been moved,
     the key idea and the "real speed" button come in, and the arrow to the next stage leads.
     With the sound stopped before the slider has been moved, "listen" leads again. */
  function showGuidance() {
    let captionKey = 's2c0';
    let leading = listenButton;
    if (listened && tone) {
      captionKey = 's2c1';
      leading = sliderLabel;
    }
    if (listened && moved) {
      captionKey = 'godown';
      leading = null;
    }
    setText(caption, captionKey);
    lead(leading);
    setVisible(sliderLabel, listened);
    setVisible(frequencyReadout, listened);
    setVisible(realSpeedButton, listened && moved);
    showKeyIdea(keyIdea, listened && moved ? 's2k' : '');
    parts.show();
  }

  /* The parts of this stage: 0 "listen" alone · 1 the slider · 2 the slider has been moved.
     Each begins as the reader first found it: no sound, 440 Hz, in slow motion. */
  const parts = createParts('s2', 3, () => (listened ? (moved ? 2 : 1) : 0), (part) => {
    if (tone) tone.stop();
    tone = null;
    listened = part >= 1;
    moved = part >= 2;
    frequency = CONCERT_A;
    moveSlider(sliderAt(CONCERT_A));
    atRealSpeed = false;
    showFrequency();
    showListenButton();
    showRealSpeedButton();
    showGuidance();
  }, {
    get: () => ({ listened, moved, frequency, atRealSpeed, asked, sounding: tone !== null }),
    set(kept) {
      ({ listened, moved, frequency, atRealSpeed } = kept);
      moveSlider(kept.asked);
      if (tone && !kept.sounding) {
        tone.stop();
        tone = null;
      }
      if (tone) tone.setFrequency(frequency);
      showFrequency();
      showListenButton();
      showRealSpeedButton();
      showGuidance();
    },
  });

  slider.addEventListener('input', () => {
    asked = Number(slider.value);
    moved = true;
    showGuidance();
    frequency = frequencyFromSlider();
    showFrequency();
    if (tone) tone.setFrequency(frequency);
  });

  listenButton.addEventListener('click', () => {
    if (tone) {
      tone.stop();
      tone = null;
    } else {
      tone = startTone(frequency);
    }
    listened = true;
    showGuidance();
    showListenButton();
  });

  realSpeedButton.addEventListener('click', () => {
    atRealSpeed = !atRealSpeed;
    showRealSpeedButton();
  });

  /* ---------- drawing ---------- */

  function drawAir(layout, amplitude, sine) {
    const sparse = view.width < NARROW_SCREEN;
    for (const particle of particles) {
      if (sparse && !particle.inSparseCloud) continue;
      const restX = layout.left + particle.u * (layout.right - layout.left);
      const y = layout.airTop + particle.v * layout.airHeight;
      dot(ctx, restX + amplitude * sine(restX), y, particle.radius, COLOR.ink, 0.8);
    }
  }

  /* A bar one metre long, with a tick at each end. */
  function drawScaleBar(layout) {
    const { left, scaleY, pixelsPerMetre } = layout;
    const right = left + pixelsPerMetre;
    stroke(ctx, { color: COLOR.ink, alpha: 0.7, width: 1.2 }, () => {
      ctx.moveTo(left, scaleY);
      ctx.lineTo(right, scaleY);
      ctx.moveTo(left, scaleY - 4);
      ctx.lineTo(left, scaleY + 4);
      ctx.moveTo(right, scaleY - 4);
      ctx.lineTo(right, scaleY + 4);
    });
    label(ctx, '1 m', left + pixelsPerMetre / 2, scaleY + 16, { size: 12, align: 'center', alpha: 0.75 });
  }

  /* Displacement against position: the same wave as in the air, as a curve. */
  function drawGraph(layout, wavelengthPixels, sine) {
    const { left, right, graphY, graphHeight } = layout;
    axes(ctx, left, graphY, right + 6, graphHeight * 1.25, graphHeight * 1.15, t('position'), null);
    directionLabels(ctx, left, graphY, graphHeight * 1.25, graphHeight * 1.15);
    const curveY = (x) => graphY - graphHeight * sine(x);
    if (wavelengthPixels >= FINEST_WAVE) penCurve(ctx, left, right, curveY, COLOR.curve, 3.6);
    else fillRect(ctx, left, graphY - graphHeight, right - left, 2 * graphHeight, COLOR.curve, 0.45);
  }

  /* One wavelength, marked on the graph with two pencil lines and λ between them.
     The marks travel with the wave. */
  function drawWavelengthMark(layout, wavelengthPixels, waveNumber) {
    const { left, right, graphY, graphHeight } = layout;
    let start = left + ((slowPhase / waveNumber) % wavelengthPixels + wavelengthPixels * 0.25);
    if (start < left + 110) start += wavelengthPixels;   // clear of the "right / left" labels
    const end = start + wavelengthPixels;
    if (end >= right) return;                            // the wavelength does not fit: no mark

    const top = graphY - graphHeight * 1.15;
    const bottom = graphY + graphHeight * 1.05;
    const arrowY = graphY - graphHeight * 1.12;
    const middle = (start + end) / 2;
    pencilLine(ctx, start, top, start, bottom, COLOR.ink, 0.45);
    pencilLine(ctx, end, top, end, bottom, COLOR.ink, 0.45);
    arrow(ctx, middle, arrowY, end, arrowY, COLOR.ink, 1);
    arrow(ctx, middle, arrowY, start, arrowY, COLOR.ink, 1);
    mathLabel(ctx, [['λ', 'italic']], middle, arrowY - 6, { align: 'center', size: 16 });
  }

  function draw(dt) {
    const { width, height } = view;
    clear(view);

    // where things go: the air on top, the scale bar under it, the graph in what is left
    const left = MARGIN;
    const right = width - MARGIN;
    const airTop = 14;
    const airHeight = height * 0.46;
    const scaleY = airTop + airHeight + 14;
    const graphSpace = height - scaleY - 30;   // what is left under the scale bar and its label
    const layout = {
      left,
      right,
      airTop,
      airHeight,
      scaleY,
      pixelsPerMetre: (right - left) / METRES_SHOWN,
      graphY: scaleY + 30 + graphSpace / 2,
      graphHeight: graphSpace * (onComputer() ? 0.39 : 0.36),
    };

    // the wave: the air whose rest position is x is displaced by amplitude · sine(x) pixels
    const wavelengthPixels = (SPEED_OF_SOUND / frequency) * layout.pixelsPerMetre;
    const waveNumber = TAU / wavelengthPixels;
    slowPhase += dt * TAU * SLOW_MOTION_RATE * (frequency / CONCERT_A);
    // at real speed the phase is that of the true wave at this very moment: far too fast to follow
    const phase = atRealSpeed ? TAU * frequency * performance.now() / 1000 : slowPhase;
    // short waves get a small amplitude, so that neighbouring particles never cross
    const amplitude = Math.min(0.5 / waveNumber, 14);
    const sine = (x) => Math.sin(waveNumber * (x - left) - phase);

    drawAir(layout, amplitude, sine);
    drawScaleBar(layout);
    let remark = atRealSpeed ? 'realon' : '';
    if (frequency < LOWEST_HEARD) remark = 'toolow';
    if (frequency > HIGHEST_HEARD) remark = 'toohigh';
    if (remark) {
      label(ctx, t(remark), right, scaleY + 16, {
        size: 13, align: 'right', color: COLOR.a1, alpha: 0.9, italic: true,
      });
    }
    drawGraph(layout, wavelengthPixels, sine);
    if (!atRealSpeed && wavelengthPixels >= FINEST_WAVE) {
      drawWavelengthMark(layout, wavelengthPixels, waveNumber);
    }
  }

  /* ---------- start ---------- */

  moveSlider(sliderAt(CONCERT_A));  // a reload can restore the slider where the reader left it
  showFrequency();
  showGuidance();
  parts.begin();

  return {
    view,
    draw,
    done: () => listened && moved,
    leave() {   // the deck has already stopped the sound
      tone = null;
      showGuidance();
      showListenButton();
    },
    translate() {
      showFrequency();
      showListenButton();
      showRealSpeedButton();
    },
  };
}
