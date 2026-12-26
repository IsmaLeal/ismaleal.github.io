/* Stage 2 · the 60 degrees. You lie at the bottom; one star is fixed above you and the reader
   drags the other. Wherever the star goes it paints the paper: gold where the two stars are
   closer to each other than you are to either, lilac where you are closer to one of them.
   The game is to open the angle as far as possible without leaving the gold: the best anybody can
   do is the corner of the golden zone, the triangle with three equal sides, at 60 degrees.

   Lengths are in units of the distance between you and the fixed star. Points are [x, y] with you
   at [0, 0], x to the right and y up; the fixed star is at [0, 1].
   The golden zone: closer to the fixed star than you are (above the line y = 1/2) and within a
   distance 1 of it. */
import { clamp } from '../math.js';
import { byId, say, createBack, createFold, createLead, pointerPosition, setVisible, showKeyIdea } from '../dom.js';
import {
  COLOR, THEM, YOU, atMost, big, onComputer, openCanvas, clear, dot, label, lyingPerson, penStroke, pencilLine,
  stroke, touchMark,
} from '../draw.js';
import { t } from '../i18n.js';

const FIXED = [0, 1];
const START = [-0.22, 0.42];
const CORNER = [Math.sqrt(3) / 2, 0.5];     // of the golden zone: three equal sides
const SNAP = 0.055;             // the star clicks into a corner from this near
const BRUSH = 0.13;             // radius of what the star paints
const ZONE_ALPHA = 0.24;
const GOOD = 45;                // degrees: from here on, "almost"
const GRAB_REACH = 60;          // px
const GIVE_UP_SECONDS = 25;     // of trying before the button that shows the answer
const DEGREE = Math.PI / 180;

const length = ([x, y]) => Math.hypot(x, y);
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const angleOf = (star) => Math.abs(Math.atan2(star[0], star[1])) / DEGREE;

export default function setup() {
  const view = openCanvas('c2');
  const { ctx } = view;
  const key = byId('s2key');
  const showButton = byId('s2show');
  const lead = createLead('s2');
  const fold = createFold('s2');

  let star = [...START];
  let trail = [[...START]];    // every place the star has painted
  let grabbed = null;          // from the finger to the star, while dragging
  let touched = false;
  let opening = false;         // the reader has been asked how far apart the gold lasts
  let record = 0;              // widest angle reached in the gold, in degrees
  let done = false;
  let reveal = 0;              // the whole zone fades in, from 0 to 1, once the corner is found
  let trying = 0;              // seconds since the first touch
  let time = 0;

  // what has been painted, kept on its own canvas
  const paper = document.createElement('canvas');
  const brush = paper.getContext('2d');
  let paperKey = '';
  let painted = 0;             // places of the trail already on the paper

  const isGold = (point) => apart(point, FIXED) <= Math.min(length(point), 1) + 1e-9;

  /* ---------- where things are on the canvas ---------- */

  function layout() {
    const { width, height } = view;
    const ground = height - big(28) - 6;
    const unit = Math.min((ground - 26) / 2, (width / 2 - 24) / 1.02);
    return { x: width / 2, ground, unit };
  }
  const toCanvas = (place, [x, y]) => [place.x + x * place.unit, place.ground - y * place.unit];

  /* The outline of the golden zone: the cut at half height, and the arc around the fixed star. */
  function zonePath(target, place) {
    const [cx, cy] = toCanvas(place, FIXED);
    target.beginPath();
    target.arc(cx, cy, place.unit, 30 * DEGREE, 150 * DEGREE, true);
    target.closePath();
  }

  function paint(place) {
    const ratio = view.element.width / view.width;
    const newKey = `${view.element.width} ${view.element.height}`;
    if (newKey !== paperKey) {
      paperKey = newKey;
      paper.width = view.element.width;
      paper.height = view.element.height;
      painted = 0;
    }
    if (painted === trail.length) return;
    brush.setTransform(ratio, 0, 0, ratio, 0, 0);
    const start = Math.max(0, painted - 1);
    const sweep = (color) => {
      brush.strokeStyle = color;
      brush.lineWidth = 2 * BRUSH * place.unit;
      brush.lineCap = 'round';
      brush.lineJoin = 'round';
      brush.beginPath();
      brush.moveTo(...toCanvas(place, trail[start]));
      for (let i = start; i < trail.length; i++) brush.lineTo(...toCanvas(place, trail[i]));
      brush.stroke();
    };
    brush.save();
    brush.beginPath();
    brush.rect(0, 0, view.width, place.ground);
    brush.clip();
    sweep(YOU);
    zonePath(brush, place);
    brush.clip();
    sweep(THEM);
    brush.restore();
    painted = trail.length;
  }

  /* ---------- the game ---------- */

  function finish() {
    if (done) return;
    done = true;
    record = 60;
  }

  function moveTo(point) {
    undo.did();
    const place = layout();
    const edgeX = (view.width / 2 - 8) / place.unit;
    star = [clamp(point[0], -edgeX, edgeX), clamp(point[1], 0.03, (place.ground - 10) / place.unit)];
    const corner = [Math.sign(star[0]) * CORNER[0], CORNER[1]];
    if (apart(star, corner) < SNAP) {
      star = corner;
      finish();
    } else if (isGold(star)) {
      record = Math.max(record, Math.floor(angleOf(star)));
      if (angleOf(star) < GOOD) opening = true;
    }
    if (apart(star, trail[trail.length - 1]) > 0.01) trail.push([...star]);
    if (onComputer()) fold.tell();       // the caption already answers; there nothing moves when the words turn grey
    update();
  }

  function caption() {
    const angle = angleOf(star);
    if (done && apart([Math.abs(star[0]), star[1]], CORNER) < 1e-6) return t('s2cDone');
    if (isGold(star)) {
      if (done) return t('s2cGoldDone');
      if (record < GOOD) return t('s2cGold');
      return t(opening && angle >= GOOD ? 's2cNear' : 's2cGoldBack');
    }
    if (angle > 60) return t(done ? 's2cWide' : 's2cWideBack')(angle);
    if (done) return t('s2cLostDone');
    return t(record > 0 ? 's2cLost' : 's2c0');
  }

  const captionElement = byId('s2cap');
  function update() {
    say(captionElement, caption(), !done);
    const helping = !done && trying > GIVE_UP_SECONDS;
    setVisible(showButton, helping);
    lead();
    showKeyIdea(key, done ? 's2k' : '');
  }

  const undo = createBack('s2', fold, {
    get: () => ({ star, trail, touched, opening, record, done, reveal, trying }),
    set(kept) {
      ({ star, trail, touched, opening, record, done, reveal, trying } = kept);
      grabbed = null;
      paperKey = '';         // what was painted after that goes: the paper is painted again
      update();
    },
  });

  showButton.addEventListener('click', () => moveTo(CORNER));

  /* ---------- dragging ---------- */

  const { element } = view;
  function pointOf(event) {
    const place = layout();
    const [x, y] = pointerPosition(element, event);
    return [(x - place.x) / place.unit, (place.ground - y) / place.unit];
  }
  element.addEventListener('pointerdown', (event) => {
    const point = pointOf(event);
    // near the star the drag is relative; anywhere else the star comes to the finger
    const near = apart(point, star) * layout().unit < GRAB_REACH;
    grabbed = near ? [star[0] - point[0], star[1] - point[1]] : [0, 0];
    if (!touched) undo.did();        // the angle comes in the place of what to touch
    touched = true;
    element.setPointerCapture?.(event.pointerId);
    if (!near) moveTo(point);
  });
  element.addEventListener('pointermove', (event) => {
    if (!grabbed) return;
    const point = pointOf(event);
    moveTo([point[0] + grabbed[0], point[1] + grabbed[1]]);
  });
  for (const end of ['pointerup', 'pointercancel']) {
    element.addEventListener(end, () => {
      if (grabbed && isGold(star)) opening = true;     // it went straight to a wide gold: what it was told there asks it
      grabbed = null;
    });
  }

  /* ---------- drawing ---------- */

  function drawZones(place) {
    paint(place);
    ctx.save();
    ctx.globalAlpha = ZONE_ALPHA;
    ctx.drawImage(paper, 0, 0, view.width, view.height);
    ctx.restore();
    if (reveal === 0) return;
    ctx.save();
    zonePath(ctx, place);
    ctx.globalAlpha = ZONE_ALPHA * reveal;
    ctx.fillStyle = THEM;
    ctx.fill();
    ctx.globalAlpha = 0.9 * reveal;
    ctx.strokeStyle = THEM;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
    // the two directions at 60 degrees from the fixed star: they touch the corners of the zone
    const you = toCanvas(place, [0, 0]);
    for (const side of [-1, 1]) {
      const reach = Math.min(2, (view.width / 2 - 4) / place.unit / CORNER[0]);
      const end = toCanvas(place, [side * CORNER[0] * reach, CORNER[1] * reach]);
      pencilLine(ctx, ...you, ...end, COLOR.ink, 0.8 * reveal);
      const tag = toCanvas(place, [side * CORNER[0] * Math.min(reach, 1.22), CORNER[1] * Math.min(reach, 1.22)]);
      label(ctx, '60°', clamp(tag[0] - side * 4, 16, view.width - 16), tag[1] - 12, { size: 16, align: 'center', alpha: reveal });
    }
  }

  function drawStar([x, y], color) {
    dot(ctx, x, y, 13, color, 0.18);
    dot(ctx, x, y, 6.5, COLOR.ink);
  }

  function draw(dt) {
    time += dt;
    if (touched && !done) {
      const before = trying;
      trying += dt;
      if (before <= GIVE_UP_SECONDS && trying > GIVE_UP_SECONDS) update();
    }
    if (done && reveal < 1) reveal = Math.min(1, reveal + dt / 1.2);
    clear(view);
    const place = layout();
    const gold = isGold(star);
    const color = gold ? THEM : YOU;
    const you = toCanvas(place, [0, 0]);
    const fixed = toCanvas(place, FIXED);
    const moving = toCanvas(place, star);
    drawZones(place);

    stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.55 }, () => {
      ctx.moveTo(0, place.ground);
      ctx.lineTo(view.width, place.ground);
    });

    // the three sides; the shortest one in the colour of whoever is closer, and all three when
    // they are equal
    const sides = [[fixed, moving], [you, moving], [you, fixed]];
    const shortest = gold ? 0 : length(star) <= 1 ? 1 : 2;
    const equal = apart([Math.abs(star[0]), star[1]], CORNER) < 1e-6;
    sides.forEach(([from, to], index) => {
      if (index === shortest || equal) penStroke(ctx, [from[0], to[0]], [from[1], to[1]], color, 6.5);
      else stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.7 }, () => {
        ctx.moveTo(...from);
        ctx.lineTo(...to);
      });
    });

    // the angle with which you see them
    const angle = angleOf(star);
    const side = star[0] < 0 ? -1 : 1;
    const arcRadius = Math.min(0.26 * place.unit, atMost(54));
    const up = -Math.PI / 2;
    stroke(ctx, { color, width: 2 }, () => {
      ctx.arc(you[0], you[1], arcRadius, up, up + side * angle * DEGREE, side < 0);
    });
    const half = side * Math.max(angle, 34) * DEGREE / 2;
    const tagRadius = arcRadius + big(24);
    // until the star is touched its own words are in that place
    if (touched) label(ctx, `${Math.round(angle)}°`, you[0] + tagRadius * Math.sin(half), you[1] - tagRadius * Math.cos(half), {
      size: 22, color, align: 'center', base: 'middle', alpha: 1,
    });

    lyingPerson(ctx, you[0], place.ground, 52, YOU);
    label(ctx, t('you'), you[0], place.ground + big(21), { size: 16, color: YOU, align: 'center' });
    drawStar(fixed, THEM);
    drawStar(moving, color);
    if (record > 0) {
      // above the highest place the gold reaches
      const top = Math.max(18, place.ground - 2 * place.unit - 12);
      label(ctx, t('s2record')(record), view.width - 6, top, { size: 17, color: THEM, align: 'right', alpha: 1 });
    }
    if (!touched) touchMark(ctx, ...moving, `◀ ${t('dragMe')} ▶`, time, 17);
  }

  update();
  return { view, draw, translate: update, done: () => done };
}
