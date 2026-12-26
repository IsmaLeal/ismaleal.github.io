/* Stage 10 · the answer to the question of the title: why a sound can be sent and a smell cannot.
   Two phones. The reader sends the recording: the wave goes into one phone, travels as a few
   numbers, and comes out of the other nearly the same, and is heard as it does. Then the reader
   sends a perfume: its molecules reach the phone, and nothing travels.

   What leads: "send the recording", then "send the perfume", then the arrow to the next stage. */
import { TAU, clamp, seededRandom, smoothStep } from '../math.js';
import {
  COLOR, openCanvas, onComputer, clear, stroke, fillRect, penCurve, pencilLine, dot, label,
} from '../draw.js';
import { byId, setVisible, setPressed, showKeyIdea, createLead, createParts } from '../dom.js';
import { t, setText } from '../i18n.js';
import { ensureAudio, playSamples, stopAllSounds } from '../audio.js';
import { getRecording } from '../recording.js';
import {
  SLICE_SAMPLES, loudestSliceStart, sinesOfSlice, analyseRecording, rebuildRecording,
} from '../slices.js';

/* The recording that comes out of the second phone: this many pure frequencies in every piece. */
const FREQUENCIES_SENT = 30;
const FREQUENCIES_DRAWN = 6;      // in the wave of the figure
/* The journey of the recording, in seconds since the press: the wave goes in, the numbers
   travel, and the wave comes out for as long as the sound lasts. */
const GOES_IN = 1.6;
const ARRIVES = 3.8;
const NUMBER_ROWS = 5;            // rows of numbers between the phones
const NUMBER_SECONDS = 1.3;       // a number takes this long from one phone to the other
const PERFUME_SECONDS = 4.5;      // from the press until the caption says what has happened
const FLIGHT_SECONDS = 1.3;       // a molecule takes this long from the bottle to the phone

/* The perfume: molecules of several shapes, each a ring of so many corners with a tail. */
const MOLECULE_COUNT = 26;
const RING_SIZES = [5, 6, 6, 3];
const MOLECULE_COLORS = [COLOR.a1, COLOR.a2, COLOR.a3];

export default function setup() {
  const view = openCanvas('c10');
  const { ctx } = view;
  const soundButton = byId('s10snd');
  const smellButton = byId('s10smell');
  const caption = byId('s10cap');
  const keyIdea = byId('s10key');
  const lead = createLead('s10');

  let time = 0;                // seconds, the clock of the figure
  let sending = '';            // what is on show: '', 'sound' or 'smell'
  let sentAt = 0;              // `time` when it was sent
  let soundOut = false;        // the sound has started to come out of the second phone
  let rebuilt = null;          // made when first needed: see getRebuilt
  let arrived = false;         // the recording has got to the other side at least once
  let smellTried = false;      // the perfume has been sent, and nothing has come out

  const random = seededRandom(10);
  const molecules = Array.from({ length: MOLECULE_COUNT }, (_, index) => ({
    ring: RING_SIZES[index % RING_SIZES.length],
    color: MOLECULE_COLORS[index % MOLECULE_COLORS.length],
    leavesAt: 2.6 * index / MOLECULE_COUNT,     // seconds after the press
    height: random() * 2 - 1,                   // where it hits the phone: -1 bottom, 1 top
    bounce: 0.5 + 0.5 * random(),
    spin: (random() - 0.5) * 3,
    size: 3.2 + 1.4 * random(),
  }));

  /* The recording as it comes out of the second phone, and what the figure shows of it:
       samples, sampleRate   the recording it was made from
       sound                 the recording rebuilt
       wave(along)           a piece of it, from -1 to 1; along goes from 0 to 1
       numbers               the numbers of its strongest frequencies, three for each */
  function getRebuilt() {
    const { samples, sampleRate } = getRecording();
    if (rebuilt && rebuilt.samples === samples) return rebuilt;
    const sound = rebuildRecording(analyseRecording(samples), FREQUENCIES_SENT);
    const { sines } = sinesOfSlice(samples, loudestSliceStart(samples));
    const strongest = sines.slice(0, FREQUENCIES_DRAWN);
    const most = strongest.reduce((sum, { amplitude }) => sum + amplitude, 1e-9);
    const wave = (along) => strongest.reduce((sum, { cycles, amplitude, phase }) => (
      sum + amplitude * Math.cos(TAU * cycles * along + phase)
    ), 0) / most;
    const numbers = [];
    for (const { cycles, amplitude, phase } of sines.slice(0, 15)) {
      numbers.push(Math.round(cycles * sampleRate / SLICE_SAMPLES));
      numbers.push(Math.round(100 * amplitude / (sines[0].amplitude || 1)));
      numbers.push(Math.round(100 * (((phase / TAU) % 1 + 1) % 1)));
    }
    rebuilt = { samples, sampleRate, sound, wave, numbers };
    return rebuilt;
  }

  function soundSeconds() {
    const { sound, sampleRate } = getRebuilt();
    return sound.length / sampleRate;
  }

  /* ---------- controls ---------- */

  /* The caption, the lead and the key idea of this moment. Called every frame. */
  function showGuidance() {
    const now = time - sentAt;
    const smellOnItsWay = sending === 'smell' && now < PERFUME_SECONDS;
    let captionKey = 's10c0';
    let leading = soundButton;
    if (arrived) {
      captionKey = 's10c1';
      leading = smellButton;
    }
    if (smellTried) {
      captionKey = 's10c2';
      leading = null;
    }
    if (sending === 'sound') {
      captionKey = 's10in';
      if (now > GOES_IN) captionKey = 's10numbers';
      if (now > ARRIVES) captionKey = 's10out';
      leading = null;
    }
    if (smellOnItsWay) {
      captionKey = 's10smelling';
      leading = null;
    }
    if (caption.dataset.i18n !== captionKey) setText(caption, captionKey);
    lead(leading);
    setVisible(smellButton, arrived);
    setPressed(soundButton, sending === 'sound');
    setPressed(smellButton, smellOnItsWay);
    showKeyIdea(keyIdea, smellTried ? 's10k' : '');
    parts.show();
  }

  /* The parts of this stage: 0 nothing sent · 1 the recording has arrived · 2 the perfume has been
     sent, and nothing has come out. Each begins as the reader first found it, without the sound. */
  const parts = createParts('s10', 3, () => (smellTried ? 2 : arrived ? 1 : 0), (part) => {
    stopAllSounds();
    soundOut = false;
    arrived = part >= 1;
    smellTried = part >= 2;
    sending = part >= 2 ? 'smell' : '';
    sentAt = time - PERFUME_SECONDS;   // the perfume of part 2 has just got to the phone
  }, {
    get: () => ({ sending, arrived, smellTried, quiet: { since: time - sentAt } }),
    set({ quiet, ...kept }) {
      stopAllSounds();
      soundOut = false;
      ({ arrived, smellTried } = kept);
      sending = kept.sending === 'smell' ? 'smell' : '';   // the sound is not sent again by itself
      sentAt = time - quiet.since;
      showGuidance();
    },
  });

  function send(what) {
    stopAllSounds();
    ensureAudio();   // now, in the press: the sound itself comes later
    if (what === 'sound') getRebuilt();
    soundOut = false;
    sending = what;
    sentAt = time;
  }

  soundButton.addEventListener('click', () => send('sound'));
  smellButton.addEventListener('click', () => send('smell'));

  function advance(dt) {
    time += dt;
    const now = time - sentAt;
    if (sending === 'sound' && now > ARRIVES && !soundOut) {
      const { sound, sampleRate } = getRebuilt();
      playSamples(sound, sampleRate);
      soundOut = true;
      arrived = true;
    }
    if (sending === 'sound' && now > ARRIVES + soundSeconds()) sending = '';
    if (sending === 'smell' && now > PERFUME_SECONDS) smellTried = true;
  }

  /* ---------- drawing ---------- */

  function computeLayout() {
    const { width, height } = view;
    const phoneHeight = onComputer()
      ? Math.min(height * 0.8, width * 0.48) : Math.min(height * 0.62, width * 0.36, 340);
    return {
      phoneHeight,
      grown: onComputer() ? Math.max(1, phoneHeight / 340) : 1,   // what goes with the phones grows too
      phoneWidth: phoneHeight * 0.52,
      middle: height * 0.5,
      firstX: width * 0.31,    // the middle of each phone
      secondX: width * 0.75,
      left: 10,
      right: width - 14,
    };
  }

  function drawPhone(x, layout, name) {
    const { middle, phoneHeight, phoneWidth } = layout;
    const left = x - phoneWidth / 2;
    const top = middle - phoneHeight / 2;
    stroke(ctx, { color: COLOR.ink, alpha: 0.95, width: 2 }, () => {
      ctx.roundRect(left, top, phoneWidth, phoneHeight, phoneWidth * 0.14);
    });
    stroke(ctx, { color: COLOR.ink, alpha: 0.5, width: 1.2 }, () => {
      ctx.rect(left + 6, top + phoneHeight * 0.09, phoneWidth - 12, phoneHeight * 0.82);
      ctx.moveTo(x - phoneWidth * 0.14, top + phoneHeight * 0.95);
      ctx.lineTo(x + phoneWidth * 0.14, top + phoneHeight * 0.95);
    });
    label(ctx, t(name), x, top - 12, { size: 14, align: 'center', alpha: 0.95 });
  }

  /* The wave between two places, moving to the right. Of the way from left to right, it covers
     only the part from `gone` to `reached`, both from 0 to 1. */
  function drawWave(left, right, layout, gone, reached) {
    const from = left + (right - left) * clamp(gone, 0, 1);
    const to = left + (right - left) * clamp(reached, 0, 1);
    if (to - from < 4) return;
    const { wave } = getRebuilt();
    const waveHeight = layout.phoneHeight * 0.3;
    const across = 0.0016 * (right - left);   // the same wavelength in px on both sides
    const waveY = (x) => {
      const along = across * (x - left) / (right - left) - 0.12 * time;
      return layout.middle - waveHeight * wave((along % 1 + 1) % 1);
    };
    penCurve(ctx, from, to, waveY, COLOR.curve, 2.8, 1, 1.5);
  }

  /* Between the phones: the numbers, in rows, from the first phone to the second. */
  function drawNumbers(layout, now) {
    const { firstX, secondX, phoneWidth, phoneHeight, middle } = layout;
    const { numbers } = getRebuilt();
    const left = firstX + phoneWidth / 2 + 3;
    const right = secondX - phoneWidth / 2 - 3;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, right - left, view.height);
    ctx.clip();
    numbers.forEach((number, index) => {
      const row = index % NUMBER_ROWS;
      const departs = GOES_IN - 0.4 + 0.17 * Math.floor(index / NUMBER_ROWS) + 0.06 * row;
      const along = (now - departs) / NUMBER_SECONDS;
      if (along <= 0 || along >= 1) return;
      const x = left - 24 + (right - left + 48) * along;
      const y = middle + phoneHeight * 0.8 * ((row + 0.5) / NUMBER_ROWS - 0.5) + 5;
      label(ctx, `${number}`, x, y, { size: 14, align: 'center', color: COLOR.a2, alpha: 0.95 });
    });
    ctx.restore();
  }

  /* A bottle of perfume at the left end. Returns where the perfume comes out: [x, y]. */
  function drawBottle(layout) {
    const { left, middle, phoneHeight } = layout;
    const height = phoneHeight * (onComputer() ? 0.25 : 0.36);
    const width = height * 0.72;
    const top = middle - height * 0.2;
    stroke(ctx, { color: COLOR.a3, width: 1.8 }, () => {
      ctx.roundRect(left, top, width, height * 0.8, 5);
      ctx.rect(left + width * 0.34, top - height * 0.16, width * 0.32, height * 0.16);
      ctx.rect(left + width * 0.26, top - height * 0.38, width * 0.48, height * 0.22);
    });
    fillRect(ctx, left + 3, top + height * 0.36, width - 6, height * 0.44 - 3, COLOR.a3, 0.4);
    return [left + width * 0.8, top - height * 0.27];
  }

  function drawMolecule(x, y, { ring, size, color }, angle) {
    const cornerAt = (index, reach) => {
      const turned = angle + TAU * index / ring;
      return [x + reach * Math.cos(turned), y + reach * Math.sin(turned)];
    };
    const tail = cornerAt(0, size * 3.3);
    stroke(ctx, { color, alpha: 0.95, width: 1.3 }, () => {
      for (let index = 0; index < ring; index++) {
        if (index === 0) ctx.moveTo(...cornerAt(index, size * 1.6));
        else ctx.lineTo(...cornerAt(index, size * 1.6));
      }
      ctx.closePath();
      ctx.moveTo(...cornerAt(0, size * 1.6));
      ctx.lineTo(...tail);
    });
    dot(ctx, ...tail, size * 0.45, color, 0.95);
  }

  /* The molecules go from the bottle to the first phone, hit it and drift away. */
  function drawPerfume(layout, now) {
    const { firstX, phoneWidth, phoneHeight, middle } = layout;
    const [fromX, fromY] = drawBottle(layout);
    const wallX = firstX - phoneWidth / 2 - 9;
    for (const molecule of molecules) {
      const age = now - molecule.leavesAt;
      if (age <= 0) continue;
      const flight = Math.min(1, age / FLIGHT_SECONDS);
      const hitY = middle - molecule.height * phoneHeight * 0.44;
      // after the hit, away from the phone, slower and slower
      const drift = age > FLIGHT_SECONDS ? 1 - Math.exp(-0.9 * (age - FLIGHT_SECONDS)) : 0;
      const x = fromX + (wallX - fromX) * (flight - 0.75 * molecule.bounce * drift);
      const y = fromY + (hitY - fromY) * smoothStep(flight) - molecule.height * phoneHeight * 0.3 * drift;
      const wobble = 3 * Math.sin(2 * time + 9 * molecule.height);
      drawMolecule(x, y + wobble, { ...molecule, size: molecule.size * layout.grown }, molecule.spin * time);
    }
  }

  function draw(dt) {
    advance(dt);
    showGuidance();
    clear(view);
    const layout = computeLayout();
    const { firstX, secondX, phoneWidth, phoneHeight, middle, left, right } = layout;
    drawPhone(firstX, layout, 's10yours');
    drawPhone(secondX, layout, 's10friends');
    const between = (firstX + secondX) / 2;
    const now = time - sentAt;

    if (sending === 'smell') {
      pencilLine(ctx, firstX + phoneWidth / 2 + 6, middle, secondX - phoneWidth / 2 - 6, middle, COLOR.ink, 0.35);
      drawPerfume(layout, now);
      label(ctx, '?', secondX, middle + 14 * layout.grown, { size: 40 * layout.grown, align: 'center', alpha: 0.95 * smoothStep(now / 3) });
      return;
    }
    const intoPhone = firstX - phoneWidth / 2 - 6;
    const outOfPhone = secondX + phoneWidth / 2 + 6;
    if (sending === '') {   // at rest: the wave waits at the first phone; once sent, at the second too
      drawWave(left, intoPhone, layout, 0, 1);
      if (arrived) drawWave(outOfPhone, right, layout, 0, 1);
      return;
    }
    drawWave(left, intoPhone, layout, (now - 0.2) / (GOES_IN - 0.2), 1);
    drawNumbers(layout, now);
    if (now > GOES_IN && now < ARRIVES) {
      label(ctx, t('s10few'), between, middle + phoneHeight / 2 + 26, {
        size: 14, align: 'center', color: COLOR.a2,
      });
    }
    if (now > ARRIVES) drawWave(outOfPhone, right, layout, 0, (now - ARRIVES) / 0.5);
  }

  parts.begin();

  return {
    view,
    draw,
    done: () => smellTried,
    leave() {   // the deck has already stopped the sound
      if (sending === 'sound') sending = '';
    },
  };
}
