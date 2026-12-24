/* An epidemic, by the SIR model: people stand still all over the screen, and in each place a part I of them is ill
   and a part R has been ill and is immune for a while; the rest, 1 − I − R, can catch it.
     I_t = B (1 − I − R) I − G I + D (I_xx + I_yy)      catching it from those near, getting over it
     R_t = G I − W R                                    immunity wears off, once nobody there is ill
   stepped with the explicit method. An outbreak grows as a ring that leaves immune people behind;
   two rings that meet put each other out. Now and then an outbreak starts by itself, and the
   reader's finger starts one where it lands. */
import { TAU } from '../math.js';
import { TICK } from './time.js';

const CELLS_ALONG = 120;       // cells along the longer side of the screen
const CATCH = 10 * TICK;       // B · tick
const HEAL = 2 * TICK;         // G · tick
const FORGET = 0.15 * TICK;    // W · tick
const SPREAD = 0.05;           // D · tick / cell²; the method is stable up to 0.25
const NOBODY = 0.01;           // below this part of ill people there is nobody ill
const OUTBREAK_RADIUS = 1.6;   // cells
const OUTBREAK_EVERY = 4.5;    // seconds between the outbreaks that start by themselves
const PEOPLE_ALONG = 62;       // people along the longer side of the screen
/* How a person is drawn, by the state of the place: [colour, opacity, radius in spacings]. */
const HEALTHY = ['#F4EFE6', 0.14, 0.13];
const ILL = [['#FEAC9E', 0.45, 0.2], ['#FEAC9E', 0.7, 0.27], ['#FEAC9E', 0.9, 0.33], ['#FFD9D0', 1, 0.38]];
const IMMUNE = [['#CDC87A', 0.22, 0.14], ['#CDC87A', 0.42, 0.16], ['#CDC87A', 0.65, 0.18]];
const LOOKS = [HEALTHY, ...ILL, ...IMMUNE];

export function createEpidemic() {
  let frame = null;
  let columns = 0;
  let rows = 0;
  let ill = null;            // I of each cell
  let illNext = null;
  let immune = null;         // R of each cell
  let people = null;         // of each person: x, y in px and the index of its cell
  let look = null;           // of each person: an index of LOOKS
  let spacing = 0;           // px between people
  let sinceOutbreak = 0;

  const cellAt = (px, py) => [px / frame.width * columns, py / frame.height * rows];

  /* Everybody who can catch it, around this cell, catches it. */
  function outbreak(column, row) {
    const reach = Math.ceil(3 * OUTBREAK_RADIUS);
    for (let j = Math.max(0, Math.floor(row - reach)); j <= Math.min(rows - 1, row + reach); j++) {
      for (let i = Math.max(0, Math.floor(column - reach)); i <= Math.min(columns - 1, column + reach); i++) {
        const cell = j * columns + i;
        const near = Math.exp(-((i - column) ** 2 + (j - row) ** 2) / OUTBREAK_RADIUS ** 2);
        ill[cell] += near * (1 - ill[cell] - immune[cell]);
      }
    }
  }

  function outbreakSomewhere() {
    const angle = TAU * Math.random();
    const away = 0.9 * frame.radius * Math.sqrt(Math.random());
    outbreak(...cellAt(frame.x + away * Math.cos(angle), frame.y + away * Math.sin(angle)));
  }

  function tick() {
    sinceOutbreak += TICK;
    if (sinceOutbreak >= OUTBREAK_EVERY) {
      sinceOutbreak = 0;
      outbreakSomewhere();
    }
    for (let j = 0; j < rows; j++) {
      // beyond an edge there is as much illness as at the edge: none crosses it
      const up = j > 0 ? -columns : 0;
      const down = j < rows - 1 ? columns : 0;
      for (let i = j * columns; i < (j + 1) * columns; i++) {
        const left = i > j * columns ? -1 : 0;
        const right = i < (j + 1) * columns - 1 ? 1 : 0;
        const around = ill[i + left] + ill[i + right] + ill[i + up] + ill[i + down] - 4 * ill[i];
        const caught = CATCH * (1 - ill[i] - immune[i]) * ill[i];
        const healed = HEAL * ill[i];
        const now = ill[i] + caught - healed + SPREAD * around;
        illNext[i] = now < NOBODY ? 0 : now;
        immune[i] += ill[i] > 0 ? healed : -FORGET * immune[i];
      }
    }
    [ill, illNext] = [illNext, ill];
  }

  function lookOf(cell) {
    if (ill[cell] > 0.03) return 1 + Math.min(ILL.length - 1, Math.floor(ill[cell] * ILL.length / 0.5));
    if (immune[cell] > 0.12) return 1 + ILL.length + Math.min(IMMUNE.length - 1, Math.floor(immune[cell] * IMMUNE.length / 0.85));
    return 0;
  }

  return {
    name: 'epidemic',

    start(newFrame) {
      frame = newFrame;
      const longer = Math.max(frame.width, frame.height);
      columns = Math.max(3, Math.round(frame.width * CELLS_ALONG / longer));
      rows = Math.max(3, Math.round(frame.height * CELLS_ALONG / longer));
      ill = new Float32Array(columns * rows);
      illNext = new Float32Array(columns * rows);
      immune = new Float32Array(columns * rows);

      // the people: rows of them, every other row half a step aside
      spacing = longer / PEOPLE_ALONG;
      const rowStep = spacing * Math.sqrt(3) / 2;
      const list = [];
      for (let j = 0; j * rowStep < frame.height + spacing; j++) {
        for (let x = (j % 2) * spacing / 2; x < frame.width + spacing; x += spacing) {
          const y = j * rowStep;
          const column = Math.min(columns - 1, Math.floor(x / frame.width * columns));
          const row = Math.min(rows - 1, Math.floor(y / frame.height * rows));
          list.push(x, y, row * columns + column);
        }
      }
      people = Float32Array.from(list);
      look = new Uint8Array(people.length / 3);

      sinceOutbreak = 0;
      outbreak(...cellAt(frame.x, frame.y));
    },

    tick,

    draw(ctx) {
      for (let person = 0; person < look.length; person++) look[person] = lookOf(people[3 * person + 2]);
      ctx.save();
      LOOKS.forEach(([color, opacity, radius], index) => {
        ctx.fillStyle = color;
        ctx.globalAlpha = opacity;
        ctx.beginPath();
        for (let person = 0; person < look.length; person++) {
          if (look[person] !== index) continue;
          const x = people[3 * person];
          const y = people[3 * person + 1];
          ctx.moveTo(x + radius * spacing, y);
          ctx.arc(x, y, radius * spacing, 0, TAU);
        }
        ctx.fill();
      });
      ctx.restore();
    },

    press(px, py) {
      outbreak(...cellAt(px, py));
    },

    drag(px, py) {
      outbreak(...cellAt(px, py));
    },

    release() {},
  };
}
