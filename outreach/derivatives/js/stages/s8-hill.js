/* Stage 8 · the ground changes in two directions. A hill, whose height h depends on x and on y,
   seen as the sheet of stage 6 was: x to the right, y away from the reader, h up. The reader
   drags a point over the hill. One thing more at each press of "go on":
     hill     the hill and the point
     close    the flat sheet that touches the hill at the point
     slopes   the two lines of the sheet through the point, along x and along y, and their two
              slopes written as partial derivatives
     arrow    on the sheet, the arrow that the two slopes give: it points where the climb is steepest
     fog      the hill is hidden; the reader follows the arrow to the top, and the way is drawn
     top      the hill is back, with the way on it: at the top the sheet is flat

   The colours: what is of x in REAL, as in stage 6; what is of y in ALONG_Y; the arrow in GUESS. */
import { TAU, clamp, mix } from '../math.js';
import { byId, createLead, pointerPosition, say, setVisible } from '../dom.js';
import { COLOR, GUESS, REAL, big, clear, dot, label, openCanvas, pulseAt, stroke, textWidth } from '../draw.js';
import { t } from '../i18n.js';

const ALONG_Y = '#E1AFED';      // --a3 of ../../outreach.css
const TOP = [0.6, 0.56];        // where the top of the hill is; the ground goes from 0 to 1 each way
const NARROW = { x: 5, y: 8, both: 3 };      // how fast the hill falls away from its top
const PER_CENT = 10;            // the hill is 100 m high and the ground 1 km wide: a slope of 1 is 10 %
const GRID = 18;                // pieces of the hill each way
const SHEET = 0.15;             // half the side of the flat sheet, on the ground
const START = [0.3, 0.22];      // where the point is at first
const LOST = [0.12, 0.85];      // where the point is when the fog comes
const ENOUGH = 0.3;             // how far the reader must drag the point before going on
const REACHED = 0.05;           // this near the top, the point is at the top
const WORDS = 17;
const MOMENTS = ['hill', 'close', 'slopes', 'arrow', 'fog', 'top'];
const LOW = [52, 84, 128], HIGH = [205, 200, 122];      // the colours of the foot and of the top

/* The height of the hill at a place of the ground, from 0 to 1, and its slope along x and along y. */
function hillAt(x, y) {
  const dx = x - TOP[0], dy = y - TOP[1];
  const height = Math.exp(-(NARROW.x * dx * dx + NARROW.y * dy * dy + NARROW.both * dx * dy));
  return {
    height,
    alongX: -height * (2 * NARROW.x * dx + NARROW.both * dy),
    alongY: -height * (2 * NARROW.y * dy + NARROW.both * dx),
  };
}

export default function setup() {
  const view = openCanvas('c8');
  const { ctx, element } = view;
  const line = byId('s8line');
  const nextButton = byId('s8next');
  const lead = createLead('s8');

  let moment = 0;               // index in MOMENTS
  let [x, y] = START;           // where the point is, on the ground
  let dragged = 0;              // how far the reader has dragged the point, on the ground
  let grabbed = null;           // where the finger was last, while dragging
  let way = [];                 // the places gone through in the fog
  let time = 0;

  const name = () => MOMENTS[moment];
  const from = (other) => moment >= MOMENTS.indexOf(other);
  const canGoOn = () => (name() === 'hill' ? dragged >= ENOUGH : name() !== 'fog' && name() !== 'top');

  /* Where the scene goes, under the room for the formula, and the place on the canvas of a
     place of the ground at a height. */
  function layout() {
    const left = 14, right = view.width - 14;
    const top = 3 * big(WORDS) + 12, bottom = view.height - big(WORDS) - 8;
    const wide = right - left, high = bottom - top;
    const tall = Math.min(high, 1.25 * wide);           // the scene is never taller than this
    const originX = left + 0.05 * wide, originY = top + (high + 0.82 * tall) / 2;
    const across = [0.6 * wide, 0], away = [0.33 * wide, -0.3 * tall], up = -0.5 * tall;
    return {
      right,
      at: (gx, gy, height = 0) => [originX + across[0] * gx + away[0] * gy, originY + across[1] * gx + away[1] * gy + up * height],
      /* How far on the ground a move of the finger on the canvas is. */
      onGround: (px, py) => {
        const det = across[0] * away[1] - away[0] * across[1];
        return [(px * away[1] - away[0] * py) / det, (across[0] * py - across[1] * px) / det];
      },
    };
  }

  function update() {
    setVisible(nextButton, canGoOn());
    lead(canGoOn() ? nextButton : undefined);
    say(line, 's8' + (name() === 'hill' && dragged === 0 ? 'hill0' : name()));
  }

  nextButton.addEventListener('click', () => {
    moment = Math.min(MOMENTS.length - 1, moment + 1);
    if (name() === 'fog') {
      [x, y] = LOST;
      way = [[x, y]];
    }
    update();
  });

  /* ---------- dragging the point ---------- */

  element.addEventListener('pointerdown', (event) => {
    grabbed = pointerPosition(element, event);
    element.setPointerCapture?.(event.pointerId);
  });
  element.addEventListener('pointermove', (event) => {
    if (grabbed === null) return;
    const now = pointerPosition(element, event);
    const [moveX, moveY] = layout().onGround(now[0] - grabbed[0], now[1] - grabbed[1]);
    grabbed = now;
    const before = canGoOn();
    const first = dragged === 0;
    x = clamp(x + moveX, 0.03, 0.97);
    y = clamp(y + moveY, 0.03, 0.97);
    dragged += Math.hypot(moveX, moveY);
    if (name() === 'fog') {
      way.push([x, y]);
      if (Math.hypot(x - TOP[0], y - TOP[1]) < REACHED) {
        // at the top: the point goes to the very top, where both slopes are zero, and the fog lifts
        [x, y] = TOP;
        way.push([x, y]);
        grabbed = null;
        moment += 1;
      }
    }
    if (first || before !== canGoOn() || name() === 'top') update();
  });
  for (const end of ['pointerup', 'pointercancel']) {
    element.addEventListener(end, () => {
      grabbed = null;
    });
  }

  /* ---------- drawing ---------- */

  const path = (points) => {
    points.forEach(([px, py], index) => (index ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  };

  /* The ground with its two axes and the axis of h; in the fog, the ground is all there is. */
  function drawGround({ at }) {
    const foggy = name() === 'fog';
    ctx.save();
    ctx.fillStyle = COLOR.ink;
    ctx.globalAlpha = foggy ? 0.1 : 0.04;
    ctx.beginPath();
    path([at(0, 0), at(1, 0), at(1, 1), at(0, 1)]);
    ctx.fill();
    ctx.restore();
    stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.35 }, () => path([at(0, 0), at(0, 1), at(1, 1)]));
    stroke(ctx, { color: REAL, width: 2.5, cap: 'round' }, () => path([at(0, 0), at(1, 0)]));
    stroke(ctx, { color: ALONG_Y, width: 2.5, cap: 'round' }, () => path([at(1, 0), at(1, 1)]));
    stroke(ctx, { color: COLOR.ink, width: 1.6, alpha: 0.8 }, () => path([at(0, 0), at(0, 0, 1.15)]));
    const letter = { size: 17, italic: true, alpha: 1, base: 'middle' };
    const [midX, midY] = at(0.5, 0);
    label(ctx, 'x', midX, midY + big(13), { ...letter, color: REAL, align: 'center' });
    const [sideX, sideY] = at(1, 0.5);
    label(ctx, 'y', sideX + 10, sideY + 4, { ...letter, color: ALONG_Y });
    const [topX, topY] = at(0, 0, 1.15);
    label(ctx, 'h', topX + 8, topY + 4, letter);
  }

  /* The hill, in pieces from the farthest row to the nearest; each piece lighter the higher it
     is, and a little by how it faces the light. */
  function drawHill({ at }) {
    const corner = (i, j) => at(i / GRID, j / GRID, hillAt(i / GRID, j / GRID).height);
    for (let j = GRID - 1; j >= 0; j--) {
      for (let i = 0; i < GRID; i++) {
        const { height, alongX, alongY } = hillAt((i + 0.5) / GRID, (j + 0.5) / GRID);
        const light = clamp(0.82 + 0.12 * (alongY - alongX), 0.55, 1.1);
        const colour = LOW.map((low, k) => Math.round(clamp(mix(low, HIGH[k], height) * light, 0, 255)));
        ctx.save();
        ctx.fillStyle = `rgba(${colour.join(', ')}, 0.92)`;
        ctx.strokeStyle = COLOR.bg;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        path([corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  /* The way gone in the fog: on the ground while the fog lasts, on the hill afterwards. */
  function drawWay({ at }) {
    if (way.length < 2) return;
    const lifted = name() === 'top';
    stroke(ctx, { color: GUESS, width: 2.5, alpha: 0.9, cap: 'round', join: 'round' }, () => {
      path(way.map(([wx, wy]) => at(wx, wy, lifted ? hillAt(wx, wy).height : 0)));
    });
  }

  /* The point on the hill, its place on the ground under it; from "close" on, the flat sheet
     that touches the hill there; from "slopes" on, the two lines of the sheet; from "arrow" on,
     the arrow on the sheet. */
  function drawPoint({ at }) {
    const { height, alongX, alongY } = hillAt(x, y);
    const onSheet = (dx, dy) => at(x + dx, y + dy, height + alongX * dx + alongY * dy);
    const [px, py] = at(x, y, height);
    const [footX, footY] = at(x, y);
    stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.6, dash: [4, 4] }, () => path([[px, py], [footX, footY]]));
    dot(ctx, footX, footY, 3, COLOR.ink);
    if (from('close')) {
      ctx.save();
      ctx.fillStyle = COLOR.ink;
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      path([onSheet(-SHEET, -SHEET), onSheet(SHEET, -SHEET), onSheet(SHEET, SHEET), onSheet(-SHEET, SHEET)]);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.9, join: 'round' }, () => {
        path([onSheet(-SHEET, -SHEET), onSheet(SHEET, -SHEET), onSheet(SHEET, SHEET), onSheet(-SHEET, SHEET), onSheet(-SHEET, -SHEET)]);
      });
    }
    if (from('slopes')) {
      stroke(ctx, { color: REAL, width: 3.5, cap: 'round' }, () => path([onSheet(-SHEET, 0), onSheet(SHEET, 0)]));
      stroke(ctx, { color: ALONG_Y, width: 3.5, cap: 'round' }, () => path([onSheet(0, -SHEET), onSheet(0, SHEET)]));
    }
    if (from('arrow')) {
      // on the sheet, from the point up the steepest way; longer the steeper the climb
      const steep = Math.hypot(alongX, alongY);
      const length = 0.1 * Math.min(steep, 2.2);
      const [tipX, tipY] = onSheet(length * alongX / (steep || 1), length * alongY / (steep || 1));
      const size = Math.hypot(tipX - px, tipY - py);
      if (size > 6) {
        const ux = (tipX - px) / size, uy = (tipY - py) / size;
        stroke(ctx, { color: GUESS, width: 4.5, cap: 'round', join: 'round' }, () => {
          path([[px, py], [tipX, tipY]]);
          path([[tipX - 10 * ux + 7 * uy, tipY - 10 * uy - 7 * ux], [tipX, tipY], [tipX - 10 * ux - 7 * uy, tipY - 10 * uy + 7 * ux]]);
        });
      }
    }
    dot(ctx, px, py, 7, COLOR.ink);
    dot(ctx, px, py, 4.5, COLOR.bg);
    if (dragged > 0) return;
    const beat = pulseAt(time);
    stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(px, py, 14 + 6 * beat, 0, TAU);
    });
  }

  /* Over the scene: the two slopes of the sheet as partial derivatives, as large as fits. */
  function drawFormula({ right }) {
    const { alongX, alongY } = hillAt(x, y);
    const pieces = [
      { bottom: '∂x', color: REAL, value: alongX },
      { bottom: '∂y', color: ALONG_Y, value: alongY },
    ];
    const baseline = 1.5 * big(WORDS) + 4;
    // the width of the widest value, for the second derivative to stay where it is
    const room = (size) => textWidth(ctx, `= ${t('percent')(-88.8).replace('-', '−')}`, size);
    const write = (size, paint) => {
      let at = 14;
      for (const piece of pieces) {
        const width = textWidth(ctx, piece.bottom, size) + 8;
        if (paint) {
          const options = { size, align: 'center', italic: true, alpha: 1 };
          label(ctx, '∂h', at + width / 2, baseline - 0.3 * big(size), { ...options, base: 'alphabetic' });
          label(ctx, piece.bottom, at + width / 2, baseline + 0.3 * big(size), { ...options, color: piece.color, base: 'top' });
          stroke(ctx, { color: COLOR.ink, width: 1.6 }, () => path([[at, baseline], [at + width, baseline]]));
          const value = Math.abs(PER_CENT * piece.value) < 0.05 ? 0 : PER_CENT * piece.value;
          label(ctx, `= ${t('percent')(value).replace('-', '−')}`, at + width + 0.35 * big(size), baseline, { size, base: 'middle', alpha: 1 });
        }
        at += width + 0.35 * big(size) + room(size) + 0.9 * big(size);
      }
      return at - 0.9 * big(size);
    };
    let size = 25;
    while (size > 11 && write(size, false) > right) size -= 0.5;
    write(size, true);
  }

  function draw(dt) {
    time += dt;
    clear(view);
    const where = layout();
    drawGround(where);
    if (name() !== 'fog') drawHill(where);
    drawWay(where);
    drawPoint(where);
    if (from('slopes')) drawFormula(where);
  }

  update();
  return {
    draw,
    translate: update,
    done: () => name() === 'top',
    guided: () => name() !== 'top',
  };
}
