/* A hundred dots, lilac and golden, that say out of every 100 pairs of stars in how many you are
   closer to one of them (lilac) and in how many they are closer to each other (golden); and you
   with two stars that open like scissors, the angle of those pairs. Stage 4 uses both.

   createHundred(view) gives an object with
     skip()                they are all counted at once
     restart()             none is counted, as at the start
     keep(), putBack(kept) how many are counted, as it is now and as it was
     draw(dt, area, yours, counting)
                           area: { x, y, width, height } free for them; yours: how many are lilac;
                           counting: are they being counted? They come out mixed, as the pairs do,
                           and then they sort themselves
     counted()             have they all come out?
   rowsHeight(width)       the height they need in that width, in rows of 20
   drawScissors(view, area, degree) draws you and the two stars. */
import { CALM, mix, smoothStep, TAU } from './math.js';
import {
  COLOR, THEM, YOU, HEAD_FROM_MIDDLE, atMost, big, dot as drawDot, label, labelWidth, lyingPerson, pencilLine, stroke,
} from './draw.js';
import { t } from './i18n.js';

const DEGREE = Math.PI / 180;
const COUNT = 100;
const COUNT_SECONDS = CALM ? 0.01 : 2.4;
const SORT_AFTER = CALM ? 0 : 0.5;       // seconds between the last dot and the sorting
const GLIDE = CALM ? 1000 : 6;           // per second: how quickly a dot goes to its place
const WORDS = 58;                        // px over the dots, for the two numbers and their words
const WORDS_WIDTH = 280;
const LARGEST_STEP = 42;                 // px from one dot to the next
const PERSON = 46;

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const [YOU_CHANNELS, THEM_CHANNELS] = [channels(YOU), channels(THEM)];
const between = (u) => `rgb(${YOU_CHANNELS.map((value, i) => Math.round(mix(THEM_CHANNELS[i], value, u))).join(' ')})`;

/* The height that they need when each of their rows is 20 dots, as wide as this. */
export const rowsHeight = (width) => big(WORDS) + width / 4;

export function createHundred(view) {
  const { ctx } = view;
  // where each dot comes out: a fixed shuffle, so that the two colours are mixed
  const shuffled = Array.from({ length: COUNT }, (_, i) => i);
  for (let i = COUNT - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  let out = 0;             // how many have come out, with a fraction
  let sinceLast = 0;       // seconds since the last one did
  let dots = null;         // { x, y, lilac } of each, as it is now

  return {
    counted: () => out >= COUNT,
    skip() {
      out = COUNT;
      sinceLast = SORT_AFTER;
    },
    restart() {
      out = 0;
      sinceLast = 0;
      dots = null;
    },
    keep: () => ({ out, sinceLast }),
    putBack(kept) {
      if (kept.out < out) dots = null;
      ({ out, sinceLast } = kept);
    },
    draw(dt, area, yours, counting) {
      if (counting) out = Math.min(COUNT, out + COUNT * dt / COUNT_SECONDS);
      if (out >= COUNT) sinceLast += dt;
      const room = area.height - big(WORDS);
      // in the rows that let the dots be largest: 10 by 10 or 20 by 5
      const columns = Math.min(area.width / 20, room / 5) > Math.min(area.width / 10, room / 10) ? 20 : 10;
      const rows = COUNT / columns;
      const step = Math.min(area.width / columns, room / rows, atMost(LARGEST_STEP));
      const left = area.x + (area.width - columns * step) / 2;
      const top = area.y + big(WORDS) + (room - rows * step) / 2;
      const spot = (i) => [left + step * (i % columns + 0.5), top + step * (Math.floor(i / columns) + 0.5)];

      const isSorted = sinceLast >= SORT_AFTER;
      const slotOf = (i) => (isSorted ? i : shuffled[i]);
      const glide = 1 - Math.exp(-dt * GLIDE);
      dots ??= shuffled.map((slot, i) => {
        const [x, y] = spot(slotOf(i));
        return { x, y, lilac: i < yours ? 1 : 0 };
      });
      let outYou = 0;
      let outThem = 0;
      dots.forEach((one, i) => {
        const [x, y] = spot(slotOf(i));
        one.x = mix(one.x, x, glide);
        one.y = mix(one.y, y, glide);
        one.lilac = mix(one.lilac, i < yours ? 1 : 0, glide);
        if (shuffled[i] < Math.floor(out)) {
          if (i < yours) outYou += 1;
          else outThem += 1;
          drawDot(ctx, one.x, one.y, 0.38 * step, between(one.lilac));
        } else {
          stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.35 }, () => ctx.arc(one.x, one.y, 0.33 * step, 0, TAU));
        }
      });
      if (out === 0) return;
      // the words need more room than small dots take
      const spread = Math.min(area.width, Math.max(columns * step, big(WORDS_WIDTH)));
      const start = area.x + (area.width - spread) / 2;
      const right = start + spread;
      const size = spread < big(WORDS_WIDTH) ? 13 : 15;
      const base = top - big(30);
      const isTight = labelWidth(ctx, t('s4you'), size) + labelWidth(ctx, t('s4them'), size) + 12 > spread;
      label(ctx, `${outYou}`, start, base, { size: 32, color: YOU, alpha: 1 });
      label(ctx, t(isTight ? 's4youShort' : 's4you'), start, base + big(19), { size, color: YOU });
      label(ctx, `${outThem}`, right, base, { size: 32, color: THEM, align: 'right', alpha: 1 });
      label(ctx, t(isTight ? 's4themShort' : 's4them'), right, base + big(19), { size, color: THEM, align: 'right' });
    },
  };
}

/* You, lying on the ground, and two stars `degree` degrees apart, with the 60 degrees of stage 2
   in pencil. */
export function drawScissors(view, area, degree) {
  const { ctx } = view;
  const x = area.x + area.width / 2;
  const reach = Math.max(30, Math.min(area.height - 34 - big(20), 0.62 * area.width));
  const ground = area.y + (area.height + reach + 18 - big(20)) / 2;
  const head = [x, ground - HEAD_FROM_MIDDLE[1] * PERSON];
  const isWide = degree >= 60;
  const color = isWide ? YOU : COLOR.ink;
  const tipOf = (side, angle, length) => [
    head[0] + side * length * Math.sin(angle * DEGREE / 2), head[1] - length * Math.cos(angle * DEGREE / 2),
  ];
  stroke(ctx, { color: COLOR.ink, width: 1.3, alpha: 0.45 }, () => {
    ctx.moveTo(area.x + 6, ground);
    ctx.lineTo(area.x + area.width - 6, ground);
  });
  for (const side of [-1, 1]) {
    pencilLine(ctx, ...head, ...tipOf(side, 60, reach), COLOR.a1, 0.65);
    label(ctx, '60°', ...tipOf(side, 60 + side * 2, reach + 12), { size: 14, color: COLOR.a1, align: 'center', alpha: 0.9 });
  }
  for (const side of [-1, 1]) {
    const tip = tipOf(side, degree, reach * 0.94);
    stroke(ctx, { color, width: isWide ? 2.6 : 1.6, alpha: 0.9 }, () => {
      ctx.moveTo(...head);
      ctx.lineTo(...tip);
    });
    drawDot(ctx, ...tip, 10, color, 0.18);
    drawDot(ctx, ...tip, 4.6, COLOR.ink);
  }
  const radius = 0.34 * reach;
  const half = degree * DEGREE / 2;
  stroke(ctx, { color, width: 1.8, alpha: smoothStep(degree / 8) }, () => {
    ctx.arc(...head, radius, -Math.PI / 2 - half, -Math.PI / 2 + half);
  });
  // the body to the left of the head, as if the stars were straight above the face
  lyingPerson(ctx, x - HEAD_FROM_MIDDLE[0] * PERSON, ground, PERSON, YOU);
  label(ctx, t('s4range')(degree), x, ground + big(20), { size: 17, color, align: 'center', alpha: 1 });
}
