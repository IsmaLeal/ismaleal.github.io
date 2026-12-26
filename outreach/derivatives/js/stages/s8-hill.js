/* Stage 8 · the ground changes in two directions. A hill, whose height h depends on x and on y,
   seen from a camera that the reader turns with a drag. The reader moves the point over the hill
   with the arrows of the keyboard or, on a screen that is touched, with a stick drawn in a
   corner: up is away from the reader, right is to the right, as the camera sees the hill. One
   thing more at each press of a button, whose words say what the press does ("go very close",
   "cut along x", "come back"…); where a part has something to try, the button comes once the
   reader has tried it:
     hill     the hill and the point; the reader moves the point
     close    the camera goes very close to the point, and there the flat sheet that touches the
              hill comes: so close, the hill is as flat as the sheet
     plane    the camera goes back, and the sheet stays; the reader moves the point, and the
              sheet follows
     cutX     the camera goes to the side and closer, and the hill is cut through the point along
              x: the cut is a climb of one direction, with its straight line at the point
     lineX    the camera goes back: that straight line is one line of the sheet, and its slope is
              written as the partial derivative along x
     cutY     the same cut along y
     slopes   back again: the two lines of the sheet and their two slopes
     arrow    on the sheet, the arrow that the two slopes give: it points where the climb is
              steepest; the reader moves the point, and the arrow turns
     fog      another hill, a crater, hidden; the reader follows the arrow to its top, and the way
              is drawn
     top      the crater is seen, with the way on it: at the top the sheet is flat
   While the hill is cut the camera is still. The arrows or the stick to the left and to the
   right, or a drag, move the point along the cut; up and down they move the point away from the
   camera and back, and the cut changes with the point.

   The colours: what is of x in REAL, as in stage 7; what is of y in ALONG_Y; the arrow in GUESS. */
import { TAU, clamp, mix, smoothStep } from '../math.js';
import { byId, createLead, createParts, pointerPosition, setVisible, tell } from '../dom.js';
import { COLOR, GUESS, REAL, big, clear, dot, drawLock, label, openCanvas, pulseAt, stroke, textWidth } from '../draw.js';
import { setText, t } from '../i18n.js';

const ALONG_Y = '#E1AFED';      // --a3 of ../../outreach.css
const TOP = [0.6, 0.56];        // where the top of the hill is; the ground goes from 0 to 1 each way
const NARROW = { x: 5, y: 8, both: 3 };      // how fast the hill falls away from its top
const PER_CENT = 10;            // the hill is 100 m high and the ground 1 km wide: a slope of 1 is 10 %
const GRID = 18;                // pieces of the hill each way
const SHEET_BLOCKS = 6;         // the flat sheet is painted in this many blocks each way, each at its distance
const SHEET_FINE = 10;          // and each block in this many small pieces each way: the edge of what the hill covers is smooth
const COVERED = 0.25;           // how much is seen of the part of the sheet that the hill covers
const SHEET_UPPER = '#E6ECF5', SHEET_LOWER = '#5B6B8C';      // the two faces of the flat sheet
const ARROW = { thin: 0.008, wide: 0.026, head: 0.042 };      // the flat arrow on the sheet, in sides of the ground: half its width, half the width of its head, the length of its head
const ARROW_LOWER = '#9A5F5A';  // the lower face of the arrow
const SHEET = 0.15;             // half the side of the flat sheet, on the ground
const START = [0.3, 0.22];      // where the point is at first
const LOST = [0.2, 0.16];       // where the point is when the fog comes
const ENOUGH = 0.3;             // how far the reader must move the point before going on
const TRIED = 0.12;             // and how far, in a later part that has something to try
const TRYING = ['plane', 'arrow'];      // those parts: the sheet follows the point, the arrow turns
const REACHED = 0.05;           // this near the top, the point is at the top
const FLAT = 0.02;              // with a slope less than this the sheet is flat, and there is no arrow
const WORDS = 17;
const MOMENTS = ['hill', 'close', 'plane', 'cutX', 'lineX', 'cutY', 'slopes', 'arrow', 'fog', 'top'];
const YAW = -0.5, PITCH = 0.5;  // the camera at first: turned a little, looking a little from above
const LOWEST = 0.2, HIGHEST = 1.3;      // how far from above the camera may look
const TOUCH = window.matchMedia?.('(pointer: coarse)').matches ?? false;      // a screen that is touched: the stick
const STICK = 36;               // px: how far the stick goes from its middle
const SPEED = 0.32;             // how much of the side of the ground the point goes in a second, at most
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const CLOSE = 14;               // how many times larger the hill is seen from very close
const CLOSE_SECONDS = 1.6;      // the camera going very close to the point, or back
const CUT_SECONDS = 1.3;        // the camera going to the side of a cut, or back
/* Where the camera goes for each cut: x, or y, to the right, and the ground seen from its edge. */
const SIDE = { x: 0, y: -TAU / 4 };
/* The colours of the foot and of the top of the hill: blues, for the gold of x and the purple of
   y to stand out on them. */
const LOW = [40, 66, 110], HIGH = [150, 186, 226];

/* The other hill, the one of the fog: a crater. Its rim is a ring around the middle of the
   ground, higher on one side, where its one top is; inside the ring the ground is low. */
const CRATER = { middle: [0.5, 0.5], ring: 0.33, sharp: 45, low: 0.4, wide: 3 };
const CRATER_TOP = [CRATER.middle[0] + CRATER.ring * Math.cos(0.35), CRATER.middle[1] + CRATER.ring * Math.sin(0.35)];
const TOPS = { hill: TOP, crater: CRATER_TOP };

/* The height of a hill at a place of the ground, from 0 to 1, and its slope along x and along y.
   `land` says which hill: 'hill', the one of the whole stage, or 'crater', the one of the fog. */
export function hillAt(x, y, land = 'hill') {
  if (land === 'crater') {
    const dx = x - CRATER.middle[0], dy = y - CRATER.middle[1];
    const off = dx * dx + dy * dy - CRATER.ring ** 2;      // zero on the ring
    const rim = Math.exp(-CRATER.sharp * off * off);
    const tx = x - CRATER_TOP[0], ty = y - CRATER_TOP[1];
    const side = (1 - CRATER.low) * Math.exp(-CRATER.wide * (tx * tx + ty * ty));      // more near the top
    return {
      height: rim * (CRATER.low + side),
      alongX: rim * (-4 * CRATER.sharp * off * dx * (CRATER.low + side) - 2 * CRATER.wide * tx * side),
      alongY: rim * (-4 * CRATER.sharp * off * dy * (CRATER.low + side) - 2 * CRATER.wide * ty * side),
    };
  }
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
  let dragged = 0;              // how far the reader has moved the point, on the ground
  let since = 0;                // what `dragged` was when this part began
  let grabbed = null;           // { what: 'point' | 'camera' | 'stick', at: where the finger was last }, while dragging
  let stick = [0, 0];           // where the stick is held, each way from -1 to 1 (down and right are positive)
  const pressed = new Set();    // the arrows of the keyboard held down
  let active = false;           // is this stage the one on screen?
  let yaw = YAW, pitch = PITCH; // where the reader has put the camera
  let cutAlong = 'x';           // the direction of the cut being made or undone
  let nearing = 0;              // how far the camera is on its way to very close to the point, from 0 to 1
  let cutting = 0;              // how far the camera is on its way to the side of the cut, from 0 to 1
  let flat = false;             // at "arrow": is the point where there is none?
  let way = [];                 // the places gone through in the fog
  let land = 'hill';            // the hill under the point: 'crater' from the fog on
  const ground = (gx, gy) => hillAt(gx, gy, land);
  let time = 0;

  const name = () => MOMENTS[moment];
  const from = (other) => moment >= MOMENTS.indexOf(other);
  const wanted = () => (name() === 'cutX' ? 'x' : name() === 'cutY' ? 'y' : null);      // the cut of this moment
  const canGoOn = () => (name() === 'hill' ? dragged >= ENOUGH
    : TRYING.includes(name()) ? dragged - since >= TRIED : name() !== 'fog' && name() !== 'top');

  /* Where the scene goes, under the room for the formula, and the place on the canvas of a
     place of the ground at a height, for the camera as it is now. */
  function layout() {
    const left = 14, right = view.width - 14;
    const top = 3 * big(WORDS) + 12, floor = view.height - big(WORDS) - 8;
    // the stick, or the drawing of the arrows: in the bottom left corner; under the scene where the canvas is tall
    const upright = floor - top > 1.2 * (right - left);
    const control = upright ? [left + (right - left) / 2, floor - STICK - 6] : [left + STICK + 14, floor - STICK - 6];
    const bottom = upright ? floor - 2 * STICK - 22 : floor;
    const wide = right - left, high = bottom - top;
    const cut = smoothStep(cutting);
    // the camera: where the reader put it, or on its way to the side of the cut
    let turn = SIDE[cutAlong] - yaw;
    turn -= TAU * Math.round(turn / TAU);       // the short way round
    const angle = yaw + turn * cut, above = mix(pitch, 0, cut);
    // the ground and the hill fit, from wherever the reader looks
    const scale = Math.min(wide / 1.45, high / (1.42 * Math.sin(pitch) + 0.6 * Math.cos(pitch) + 0.05));
    const size = scale * mix(1, clamp(0.92 * wide / scale, 1, 1.4), cut);      // closer at the cut
    // px of one whole height of the hill: more where the canvas is tall and narrow
    const tall = size * clamp(high / scale - 1.42 * Math.sin(pitch) - 0.1, 0.6, 1);
    const centreX = left + wide / 2;
    const centreY = mix(top + high / 2 + 0.5 * tall * Math.cos(pitch), bottom - 0.12 * high, cut);
    const cos = Math.cos(angle), sin = Math.sin(angle), tilt = Math.sin(above);
    const far = (gx, gy, height = 0) => {
      const cx = gx - 0.5, cy = gy - 0.5;
      return [centreX + size * (cx * cos - cy * sin), centreY - size * tilt * (cx * sin + cy * cos) - tall * Math.cos(above) * height];
    };
    // from very close: everything larger around the point, and the point in the middle of the scene
    const near = smoothStep(nearing), closer = Math.exp(Math.log(CLOSE) * near);
    const [pointX, pointY] = far(x, y, ground(x, y).height);
    const middleX = mix(pointX, centreX, near), middleY = mix(pointY, top + high / 2, near);
    const steep = tall / size;      // how much a whole height of the hill is, beside the side of the ground
    return {
      right, cut, near, closer, control, size: size * closer, canvas: [view.width, view.height],
      /* How far from the camera a place at a height is: larger is farther. What is higher is
         nearer to a camera that looks from above. */
      away: (gx, gy, height) => ((gx - 0.5) * sin + (gy - 0.5) * cos) * Math.cos(above) - steep * height * Math.sin(above),
      /* Does the camera see the upper face of a sheet with these two slopes? */
      fromAbove: (alongX, alongY) => steep * (alongX * sin + alongY * cos) * Math.cos(above) + Math.sin(above) > 0,
      at: (gx, gy, height = 0) => {
        const [px, py] = far(gx, gy, height);
        return [middleX + closer * (px - pointX), middleY + closer * (py - pointY)];
      },
      /* How far on the ground a move of the finger on the canvas is. */
      onGround: (px, py) => [(px * cos - py * sin / tilt) / (size * closer), (-px * sin - py * cos / tilt) / (size * closer)],
    };
  }

  function update() {
    setVisible(nextButton, canGoOn());
    if (canGoOn()) setText(nextButton, 's8go' + name());      // its words say what a press does
    lead(canGoOn() ? nextButton : undefined);
    // a part with something to try asks for it until it has been tried
    const asking = (name() === 'hill' || TRYING.includes(name())) && !canGoOn();
    tell(line, 's8' + (name() === 'arrow' && flat ? 'flat' : name() + (asking ? '0' : '')), TOUCH);
    parts();
  }

  /* The fog comes: another hill, and the point lost on it. */
  function enterFog() {
    land = 'crater';
    [x, y] = LOST;
    way = [[x, y]];
  }
  /* A part begins. */
  function begin() {
    since = dragged;
    if (name() === 'fog') enterFog();
    update();
  }
  nextButton.addEventListener('click', () => {
    parts.clear();
    moment = Math.min(MOMENTS.length - 1, moment + 1);
    begin();
  });
  const parts = createParts('s8', {
    canBack: () => moment > 0,
    canOn: () => moment < MOMENTS.length - 1,
    back() {
      grabbed = null;
      moment--;
      if (name() === 'arrow') {           // out of the fog: the first hill again
        land = 'hill';
        [x, y] = START;
        way = [];
      }
      begin();
    },
    on() {
      grabbed = null;
      if (name() === 'fog') {             // the top, reached
        [x, y] = TOPS[land];
        way.push([x, y]);
      }
      moment++;
      begin();
    },
    undo: {
      sign: () => JSON.stringify([moment, x, y, yaw, pitch]),
      keep: () => ({ moment, x, y, dragged, since, yaw, pitch, flat, way, land }),
      restore(kept) {
        ({ moment, x, y, dragged, since, yaw, pitch, flat, way, land } = kept);
        grabbed = null;
        stick = [0, 0];
        update();
      },
    },
  });

  /* The point goes this far on the ground. */
  function movePoint(moveX, moveY) {
    const before = canGoOn();
    x = clamp(x + moveX, 0.03, 0.97);
    y = clamp(y + moveY, 0.03, 0.97);
    dragged += Math.hypot(moveX, moveY);
    if (name() === 'fog') {
      way.push([x, y]);
      if (Math.hypot(x - TOPS[land][0], y - TOPS[land][1]) < REACHED) {
        // at the top: the point goes to the very top, where both slopes are zero, and the fog lifts
        [x, y] = TOPS[land];
        way.push([x, y]);
        grabbed = null;
        moment += 1;
      }
    }
    if (before !== canGoOn() || name() === 'top') update();
  }

  /* ---------- moving the point, and turning the camera ---------- */

  /* Where the stick is held, for a finger at this place of the canvas. */
  function holdStick(at) {
    const [centreX, centreY] = layout().control;
    const far = Math.hypot(at[0] - centreX, at[1] - centreY) / STICK;
    stick = [(at[0] - centreX) / STICK / Math.max(1, far), (at[1] - centreY) / STICK / Math.max(1, far)];
  }
  element.addEventListener('pointerdown', (event) => {
    const at = pointerPosition(element, event);
    const [centreX, centreY] = layout().control;
    // on the stick, the stick; at a cut every other drag moves the point; otherwise it turns the camera
    const what = TOUCH && Math.hypot(at[0] - centreX, at[1] - centreY) < STICK + 18 ? 'stick'
      : wanted() !== null || cutting > 0 ? 'point' : 'camera';
    grabbed = { what, at };
    if (what === 'stick') holdStick(at);
    element.setPointerCapture?.(event.pointerId);
  });
  element.addEventListener('pointermove', (event) => {
    if (grabbed === null) return;
    const now = pointerPosition(element, event);
    const moveX = now[0] - grabbed.at[0], moveY = now[1] - grabbed.at[1];
    grabbed.at = now;
    if (grabbed.what === 'stick') {
      holdStick(now);
    } else if (grabbed.what === 'camera') {
      yaw += 0.008 * moveX;
      pitch = clamp(pitch + 0.006 * moveY, LOWEST, HIGHEST);
    } else if (cutting === 1) {
      // along the cut only, and only once the camera is at its side
      const along = moveX / layout().size;
      movePoint(cutAlong === 'x' ? along : 0, cutAlong === 'y' ? along : 0);
    }
  });
  /* The arrows of the keyboard move the point while this stage is on screen; they do not go on
     to the page, which would change of stage with the arrows up and down. */
  window.addEventListener('keydown', (event) => {
    if (!active || !(event.key in ARROWS) || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.tagName === 'INPUT') return;
    pressed.add(event.key);
    event.preventDefault();
    event.stopPropagation();
  }, true);
  window.addEventListener('keyup', (event) => pressed.delete(event.key));
  window.addEventListener('blur', () => pressed.clear());

  /* Which way the reader pushes, each way from -1 to 1: the stick, or the arrows held. */
  function pushed() {
    let [pushX, pushY] = stick;
    for (const key of pressed) {
      pushX += ARROWS[key][0];
      pushY += ARROWS[key][1];
    }
    const strength = Math.hypot(pushX, pushY);
    return strength > 1 ? [pushX / strength, pushY / strength] : [pushX, pushY];
  }

  /* The point goes the way the reader pushes, as the camera sees the hill; from very close, as fast on the canvas as from far. */
  function follow(dt, { onGround, closer }) {
    const [pushX, pushY] = pushed();
    const strength = Math.hypot(pushX, pushY);
    if (strength < 0.05 || name() === 'top') return;
    const far = strength * SPEED * dt / closer;
    if (cutting > 0) {
      // left and right, along the cut; up and down, away from the camera and back: the cut itself changes
      if (cutting < 1) return;
      const along = pushX * SPEED * dt, away = -pushY * SPEED * dt;
      if (cutAlong === 'x') movePoint(along, away);
      else movePoint(-away, along);
      return;
    }
    const [wayX, wayY] = onGround(pushX, pushY);
    const long = Math.hypot(wayX, wayY);
    movePoint(far * wayX / long, far * wayY / long);
  }

  for (const end of ['pointerup', 'pointercancel']) {
    element.addEventListener(end, () => {
      grabbed = null;
      stick = [0, 0];      // let go, the stick goes back to its middle
    });
  }

  /* ---------- drawing ---------- */

  const path = (points) => {
    points.forEach(([px, py], index) => (index ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  };

  /* The ground with its two axes and the axis of h; in the fog, the ground is all there is. */
  function drawGround({ at, cut }) {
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
    // at a cut, the letter of the cut goes under the ground, seen from its edge, and the other letter goes
    const [midX, midY] = at(0.5, -0.09);
    label(ctx, 'x', midX, midY + (cutAlong === 'x' ? 16 * cut : 0), { ...letter, color: REAL, align: 'center', alpha: cutAlong === 'x' ? 1 : 1 - cut });
    const [sideX, sideY] = at(1.09, 0.5);
    label(ctx, 'y', sideX, sideY + (cutAlong === 'y' ? 16 * cut : 0), { ...letter, color: ALONG_Y, align: 'center', alpha: cutAlong === 'y' ? 1 : 1 - cut });
    // at a cut the other direction is held still: its letter with a padlock, as in stage 7
    if (cut > 0) {
      const held = cutAlong === 'x' ? ['y', ALONG_Y] : ['x', REAL];
      const [lockX, lockY] = cutAlong === 'x' ? [midX + 46, midY + 16 * cut] : [sideX + 46, sideY + 16 * cut];
      label(ctx, held[0], lockX, lockY, { ...letter, color: held[1], align: 'center', alpha: cut });
      drawLock(ctx, lockX + 18, lockY, 13, held[1], cut);
      // and the name of the slope of the cut, with its curly d
      const along = cutAlong === 'x' ? ['x', REAL] : ['y', ALONG_Y];
      label(ctx, '∂h/', lockX + 78, lockY, { ...letter, align: 'right', alpha: cut });
      label(ctx, `∂${along[0]}`, lockX + 79, lockY, { ...letter, color: along[1], alpha: cut });
    }
    const [topX, topY] = at(0, 0, 1.15);
    label(ctx, 'h', topX + 8, topY + 4, letter);
  }

  /* The hill, in pieces, and from "close" on the flat sheet that touches the hill at the point,
     in pieces too: all of them painted from the farthest from the camera to the nearest, so that
     the hill hides the part of the sheet behind the hill, and the sheet the part of the hill
     behind the sheet. Each piece of the hill is lighter the higher it is, and a little by how
     it faces the light. The sheet is light on its upper face and dark on its lower face. At a
     cut, the pieces of the hill between the camera and the point go, those behind fade, and
     between them stands the face of the cut: the climb along one direction, with its edge in
     the colour of that direction. With `hidden`, in the fog, only the sheet is painted. */
  function drawHill({ at, away, fromAbove, cut, near: close, closer, size, canvas }, hidden = false) {
    // from close the pieces are smaller, twice at a time, and only those on the canvas are drawn
    const each = GRID * 2 ** Math.floor(Math.log2(closer) + 0.001);
    const corner = (i, j) => at(i / each, j / each, ground(i / each, j / each).height);
    const reach = Math.hypot(...canvas) / size;      // no farther from the point than this, on the ground
    const first = (value) => Math.max(0, Math.floor((value - reach) * each));
    const last = (value) => Math.min(each, Math.ceil((value + reach) * each));
    const pieces = [];
    for (let j = first(y); j < (hidden ? 0 : last(y)); j++) {
      for (let i = first(x); i < last(x); i++) {
        const gx = (i + 0.5) / each, gy = (j + 0.5) / each;
        const [px, py] = at(gx, gy, ground(gx, gy).height);
        const margin = 2 * size / each;
        if (px < -margin || px > canvas[0] + margin || py < -margin || py > canvas[1] + margin) continue;
        const near = cutAlong === 'x' ? gy < y : gx > x;      // between the camera at the side and the point
        pieces.push({ i, j, gx, gy, near, far: away(gx, gy, ground(gx, gy).height) });
      }
    }
    const paint = (piece, alpha) => {
      if (alpha <= 0.01) return;
      const { height, alongX, alongY } = ground(piece.gx, piece.gy);
      const light = clamp(0.9 + 0.06 * (alongY - alongX), 0.75, 1.06);      // gentle: no side of the hill goes grey
      const colour = LOW.map((low, k) => Math.round(clamp(mix(low, HIGH[k], height) * light, 0, 255)));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = `rgb(${colour.join(', ')})`;
      ctx.strokeStyle = COLOR.bg;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      path([corner(piece.i, piece.j), corner(piece.i + 1, piece.j), corner(piece.i + 1, piece.j + 1), corner(piece.i, piece.j + 1)]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    const things = pieces.map((piece) => ({
      far: piece.far,
      draw: () => paint(piece, cut === 0 ? 0.92 : piece.near ? 0.92 * (1 - cut) : mix(0.92, 0.3, cut)),
    }));
    if (cut > 0 && !hidden) {
      // the face of the cut, at the point
      const onCut = (u) => (cutAlong === 'x' ? [u, y] : [x, u]);
      const edge = [];
      for (let k = 0; k <= 60; k++) {
        const [gx, gy] = onCut(k / 60);
        edge.push(at(gx, gy, ground(gx, gy).height));
      }
      things.push({
        far: away(x, y, 0),
        draw: () => {
          ctx.save();
          ctx.globalAlpha = 0.85 * cut;
          ctx.fillStyle = `rgb(${LOW.join(', ')})`;
          ctx.beginPath();
          path([at(...onCut(0)), ...edge, at(...onCut(1))]);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          stroke(ctx, { color: cutAlong === 'x' ? REAL : ALONG_Y, width: 3, alpha: cut, cap: 'round', join: 'round' }, () => path(edge));
        },
      });
    }
    // the sheet: as large on the canvas from close as from far; it comes while the camera goes close
    const shown = (name() === 'close' ? close : 1) * (1 - cut);
    if (from('close') && shown > 0.01) {
      const { height, alongX, alongY } = ground(x, y);
      const half = SHEET / closer, block = 2 * half / SHEET_BLOCKS, side = block / SHEET_FINE;
      const onSheet = (dx, dy) => at(x + dx, y + dy, height + alongX * dx + alongY * dy);
      const upper = fromAbove(alongX, alongY);
      const fill = (cells, alpha) => {
        if (cells.length === 0) return;
        ctx.save();
        ctx.globalAlpha = (upper ? 0.72 : 0.85) * alpha;
        ctx.fillStyle = upper ? SHEET_UPPER : SHEET_LOWER;
        ctx.beginPath();
        for (const [dx, dy, long] of cells) {
          path([onSheet(dx, dy), onSheet(dx + long * side, dy), onSheet(dx + long * side, dy + side), onSheet(dx, dy + side)]);
          ctx.closePath();
        }
        ctx.fill();
        ctx.restore();
      };
      /* Near the point the sheet and the hill are almost one, and which is in front cannot be
         told by how far each is. It is told by the side: the hill under the sheet is behind a
         sheet seen from above, and in front of a sheet seen from below; and the other way round
         where the hill is over the sheet. The small pieces in front are painted block by block,
         each block over the hill around the point but under what is nearer to the camera. The
         small pieces that the hill covers there are still seen, faint, through the hill: the
         sheet stays whole. */
      const covered = [];
      for (let bj = 0; bj < SHEET_BLOCKS; bj++) {
        for (let bi = 0; bi < SHEET_BLOCKS; bi++) {
          const inFront = [];
          for (let fj = 0; fj < SHEET_FINE; fj++) {
            let before = null;
            for (let fi = 0; fi < SHEET_FINE; fi++) {
              const dx = -half + bi * block + fi * side, dy = -half + bj * block + fj * side;
              const sheetHeight = height + alongX * (dx + side / 2) + alongY * (dy + side / 2);
              const over = sheetHeight >= ground(x + dx + side / 2, y + dy + side / 2).height;
              // small pieces side by side that go to the same list are painted as one long piece
              const list = upper === over ? inFront : covered;
              if (fi > 0 && list === before) list[list.length - 1][2] += 1;
              else list.push([dx, dy, 1]);
              before = list;
            }
          }
          const midX = -half + (bi + 0.5) * block, midY = -half + (bj + 0.5) * block;
          things.push({
            far: away(x + midX, y + midY, height + alongX * midX + alongY * midY) - 2 / each,
            draw: () => fill(inFront, shown),
          });
        }
      }
      things.push({
        far: -Infinity,
        draw: () => {
          fill(covered, COVERED * shown);
          // the edge of the sheet
          stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.75 * shown, join: 'round' }, () => {
            path([onSheet(-half, -half), onSheet(half, -half), onSheet(half, half), onSheet(-half, half), onSheet(-half, -half)]);
          });
        },
      });
    }
    things.sort((a, b) => b.far - a.far);
    for (const thing of things) thing.draw();
  }

  /* The way gone in the fog: on the ground while the fog lasts, on the hill afterwards. */
  function drawWay({ at }) {
    if (way.length < 2) return;
    const lifted = name() === 'top';
    stroke(ctx, { color: GUESS, width: 2.5, alpha: 0.9, cap: 'round', join: 'round' }, () => {
      path(way.map(([wx, wy]) => at(wx, wy, lifted ? ground(wx, wy).height : 0)));
    });
  }

  /* The point on the hill, its place on the ground under it; from the cuts on, the two lines of the sheet; from "arrow" on,
     the arrow on the sheet. */
  function drawPoint({ at, cut, fromAbove }) {
    const { height, alongX, alongY } = ground(x, y);
    const onSheet = (dx, dy) => at(x + dx, y + dy, height + alongX * dx + alongY * dy);
    const [px, py] = at(x, y, height);
    const [footX, footY] = at(x, y);
    stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.6, dash: [4, 4] }, () => path([[px, py], [footX, footY]]));
    dot(ctx, footX, footY, 3, COLOR.ink);
    // each line of the sheet comes with its cut, as the straight line of the climb, and stays
    const cutOf = (along) => cut > 0 && cutAlong === along;
    // each with a dark edge, to stand out on the hill
    const sheetLine = (color, alpha, ends) => {
      stroke(ctx, { color: COLOR.bg, width: 7, cap: 'round', alpha: 0.8 * alpha }, () => path(ends));
      stroke(ctx, { color, width: 4, cap: 'round', alpha }, () => path(ends));
    };
    if (from('cutX') && !cutOf('y')) sheetLine(REAL, name() === 'cutX' ? cut : 1, [onSheet(-SHEET, 0), onSheet(SHEET, 0)]);
    if (from('cutY') && !cutOf('x')) sheetLine(ALONG_Y, name() === 'cutY' ? cut : 1, [onSheet(0, -SHEET), onSheet(0, SHEET)]);
    if (from('arrow')) {
      // on the sheet, from the point up the steepest way; longer the steeper the climb
      const steep = Math.hypot(alongX, alongY);
      // never so short that its way cannot be read, unless the ground is flat
      const length = steep < FLAT ? 0 : clamp(0.1 * steep, 0.055, 0.22);
      const [tipX, tipY] = onSheet(length * alongX / (steep || 1), length * alongY / (steep || 1));
      if (Math.hypot(tipX - px, tipY - py) > 6 || length > 0.03) {
        /* A flat arrow that lies on the sheet, so that it is seen as the sheet is: narrow from the
           side, wide from above, its upper face light and its lower face dark. Under it, on the
           ground, its shadow: where the arrow points, without the climb. */
        const wayX = alongX / steep, wayY = alongY / steep;
        const head = Math.min(ARROW.head, 0.6 * length);
        const shape = [[0, -ARROW.thin], [length - head, -ARROW.thin], [length - head, -ARROW.wide], [length, 0],
          [length - head, ARROW.wide], [length - head, ARROW.thin], [0, ARROW.thin]];
        const turned = shape.map(([along, across]) => [along * wayX - across * wayY, along * wayY + across * wayX]);
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.beginPath();
        path(turned.map(([dx, dy]) => at(x + dx, y + dy)));
        ctx.closePath();
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = GUESS;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        path(turned.map(([dx, dy]) => onSheet(dx, dy)));
        ctx.closePath();
        ctx.fillStyle = fromAbove(alongX, alongY) ? GUESS : ARROW_LOWER;
        ctx.strokeStyle = COLOR.bg;
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    dot(ctx, px, py, 7, COLOR.ink);
    dot(ctx, px, py, 4.5, COLOR.bg);
  }

  /* In its corner: the stick, on a screen that is touched; otherwise the four arrows of the
     keyboard, the ones held lit. A ring pulses around it until the reader has moved the point. */
  function drawControl({ control: [centreX, centreY] }) {
    if (name() === 'top') return;
    const beat = pulseAt(time);
    if (TOUCH) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = COLOR.bg;
      ctx.beginPath();
      ctx.arc(centreX, centreY, STICK + 8, 0, TAU);
      ctx.fill();
      ctx.restore();
      stroke(ctx, { color: COLOR.ink, width: 1.6, alpha: 0.7 }, () => ctx.arc(centreX, centreY, STICK + 8, 0, TAU));
      dot(ctx, centreX + STICK * stick[0], centreY + STICK * stick[1], 17, COLOR.ink);
      if (dragged === 0) {
        stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.95 - 0.5 * beat }, () => ctx.arc(centreX, centreY, STICK + 13 + 6 * beat, 0, TAU));
      }
      return;
    }
    const key = 24, gap = 4;
    for (const [name_, [wayX, wayY]] of Object.entries(ARROWS)) {
      // the arrow up over the arrow down, the other two at its sides
      const midX = centreX + wayX * (key + gap), midY = centreY + (wayY < 0 ? -(key + gap) / 2 : (key + gap) / 2);
      const held = pressed.has(name_);
      ctx.save();
      ctx.globalAlpha = held ? 1 : 0.85;
      ctx.fillStyle = held ? COLOR.ink : COLOR.bg;
      ctx.beginPath();
      ctx.roundRect(midX - key / 2, midY - key / 2, key, key, 5);
      ctx.fill();
      ctx.restore();
      stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.8 }, () => ctx.roundRect(midX - key / 2, midY - key / 2, key, key, 5));
      stroke(ctx, { color: held ? COLOR.bg : COLOR.ink, width: 2, cap: 'round', join: 'round' }, () => {
        path([[midX - 4 * wayX - 5 * wayY, midY - 4 * wayY - 5 * wayX], [midX + 4 * wayX, midY + 4 * wayY], [midX - 4 * wayX + 5 * wayY, midY - 4 * wayY + 5 * wayX]]);
      });
    }
    if (dragged === 0) {
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
        ctx.roundRect(centreX - 1.5 * key - gap - 7 - 3 * beat, centreY - key - gap / 2 - 7 - 3 * beat, 3 * key + 2 * gap + 14 + 6 * beat, 2 * key + gap + 14 + 6 * beat, 9);
      });
    }
  }

  /* Beside the stick or the arrows, at a cut: the ground from above, small, with the line of the
     cut through the point. It follows the point at once. */
  function drawMap({ control: [centreX, centreY], cut }) {
    if (cut === 0) return;
    const side = 2 * STICK + 4;
    const upright = centreX > view.width / 3;      // the control is in the middle: the map goes to its left
    const left = upright ? 14 + big(13) : centreX + STICK + 30 + big(13), top = centreY - side / 2;
    const px = (gx) => left + side * gx, py = (gy) => top + side * (1 - gy);
    ctx.save();
    ctx.globalAlpha = 0.85 * cut;
    ctx.fillStyle = COLOR.bg;
    ctx.fillRect(left, top, side, side);
    ctx.restore();
    stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.7 * cut }, () => ctx.rect(left, top, side, side));
    const letter = { size: 13, italic: true, base: 'middle', align: 'center', alpha: cut };
    label(ctx, 'x', left + side / 2, top + side + 0.75 * big(13), { ...letter, color: REAL });
    label(ctx, 'y', left - 0.6 * big(13), top + side / 2, { ...letter, color: ALONG_Y });
    stroke(ctx, { color: cutAlong === 'x' ? REAL : ALONG_Y, width: 3, alpha: cut, cap: 'round' }, () => {
      path(cutAlong === 'x' ? [[px(0), py(y)], [px(1), py(y)]] : [[px(x), py(0)], [px(x), py(1)]]);
    });
    ctx.save();
    ctx.globalAlpha = cut;
    dot(ctx, px(x), py(y), 5.5, COLOR.bg);
    dot(ctx, px(x), py(y), 4, COLOR.ink);
    ctx.restore();
  }

  /* Over the scene: the two slopes of the sheet as partial derivatives, as large as fits. */
  function drawFormula({ right }) {
    const { alongX, alongY } = ground(x, y);
    const pieces = [
      { bottom: '∂x', color: REAL, value: alongX, held: ['y', ALONG_Y] },
      { bottom: '∂y', color: ALONG_Y, value: alongY, held: ['x', REAL] },
    ].slice(0, from('slopes') ? 2 : 1);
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
          // under the derivative: the direction that is held still, with its padlock
          const heldY = baseline + 1.75 * big(size);
          label(ctx, piece.held[0], at + width / 2 - 9, heldY, { size: 0.7 * size, align: 'center', italic: true, alpha: 1, color: piece.held[1], base: 'middle' });
          drawLock(ctx, at + width / 2 + 9, heldY, 0.5 * size, piece.held[1]);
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

  /* The words follow whether there is an arrow: they say that there is none once the point rests
     there, not while the point goes past. */
  function lookForArrow() {
    const { alongX, alongY } = ground(x, y);
    const resting = grabbed === null && Math.hypot(...pushed()) < 0.05;
    const now = name() === 'arrow' && Math.hypot(alongX, alongY) < FLAT && (flat || resting);
    if (now === flat) return;
    flat = now;
    update();
  }

  function draw(dt) {
    time += dt;
    // the camera goes to the side of the cut of this moment; a cut along the other direction is undone first
    if (wanted() !== null && (cutting === 0 || cutAlong === wanted())) {
      cutAlong = wanted();
      cutting = Math.min(1, cutting + dt / CUT_SECONDS);
    } else {
      cutting = Math.max(0, cutting - dt / CUT_SECONDS);
    }
    nearing = clamp(nearing + (name() === 'close' ? 1 : -1) * dt / CLOSE_SECONDS, 0, 1);
    follow(dt, layout());
    lookForArrow();
    clear(view);
    const where = layout();
    drawGround(where);
    if (name() === 'fog') drawWay(where);
    drawHill(where, name() === 'fog');
    if (name() !== 'fog') drawWay(where);
    drawPoint(where);
    drawControl(where);
    drawMap(where);
    if (from('lineX')) drawFormula(where);
  }

  update();
  return {
    draw,
    translate: update,
    enter: () => {
      active = true;
    },
    leave: () => {
      active = false;
      pressed.clear();
    },
    done: () => name() === 'top',
    guided: () => name() !== 'top',
  };
}
