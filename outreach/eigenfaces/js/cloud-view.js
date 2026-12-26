/* A cloud of faces (cloud.js) that the reader turns and goes into: the camera, the fingers and
   the zoom slider. Stages 5 and 9 each have one, and draw their own lines and names over it.

   One finger (or the mouse) turns the cloud, two fingers come nearer, the slider does the same,
   and a press that does not move is a tap. Left alone, the cloud turns slowly by itself.

     createCloudView({ cloudCanvas, canvas, zoomSlider, onTap, cursorAt })
       cloudCanvas   the <canvas> of the cloud (WebGL)
       canvas        the <canvas> over it, the one that gets the fingers
       zoomSlider    an <input type="range">, 0 (far) to 100 (near)
       onTap(x, y)   optional: the reader tapped there
       cursorAt(x, y)  optional: the cursor for a mouse that hovers there ('' for the usual one)
     returns null if the browser cannot draw the cloud; otherwise an object with
       cloud         the cloud (see cloud.js)
       wanted        { turn, target, zoom }: where the camera is going. turn is a quaternion,
                     target a place of the cloud, zoom 0 to 100
       far           the distance of the camera at zoom 0; a stage may change it
       still         true: the cloud does not turn by itself
       turned        radians that the reader has turned the cloud
       wentInside    the reader has zoomed in
       fingers()     how many fingers are on the cloud
       touched()     the reader has just done something: the cloud waits before turning again
       move(dt, lift = 0)   one frame of the camera; lift as in cloud.js
       kept(), putBack(kept)   how the reader has turned the cloud and gone into it, to undo it
                     (undoes in dom.js)
       distanceAt(zoom), zoomFor(distance)   between the slider and the distance of the camera */
import { clamp } from './math.js';
import { COLOR, fillRect, label, labelWidth, textSize } from './draw.js';
import { pointerPosition, onPointerMoves, asTouch } from './dom.js';
import { createCloud, turnAbout, combine, between } from './cloud.js';

const FAR = 15;                    // the distance of the camera with the slider at its start …
const NEAR = 1.6;                  // … and at its end
const TURN_PER_PIXEL = 0.006;      // radians
const DRIFT = 0.07;                // radians per second that the cloud turns by itself
const REST_SECONDS = 5;            // after the reader touches it, the cloud waits this long
const INSIDE_ZOOM = 55;            // the slider from here on counts as "inside"
const WHEEL_PAUSE_MS = 400;        // turns of the wheel nearer in time than this are one touch
const TAP_REACH = 6;               // px: a press that moves less than this is a tap
const PAD = 10;

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/* A label on a dark band, so that it reads over the faces. (x, y): its middle, its baseline. */
export function drawBand(view, text, x, y, size, color) {
  const { ctx } = view;
  const width = labelWidth(ctx, text, size);
  const height = textSize(size);
  const left = clamp(x - width / 2, PAD, Math.max(PAD, view.width - PAD - width));
  fillRect(ctx, left - 6, y - height * 0.95, width + 12, height * 1.35, COLOR.bg, 0.8);
  label(ctx, text, left, y, { size, color, alpha: 1 });
}

export function createCloudView({ cloudCanvas, canvas, zoomSlider, onTap, cursorAt }) {
  const cloud = createCloud(cloudCanvas);
  if (!cloud) return null;

  const pointers = new Map();   // the fingers on the canvas: id → [x, y]
  let pressedAt = null;         // where a press that may be a tap began
  let resting = 0;              // seconds until the cloud turns by itself again
  let zoomShown = 0;            // where the zoom has got to, on its way to wanted.zoom

  const cloudView = {
    cloud,
    wanted: { turn: [0, 0, 0, 1], target: [0, 0, 0], zoom: 0 },
    far: FAR,
    still: false,
    turned: 0,
    wentInside: false,
    fingers: () => pointers.size,
    touched() { resting = REST_SECONDS; },
    kept: () => ({
      turn: wanted.turn, zoom: wanted.zoom, still: cloudView.still, wentInside: cloudView.wentInside,
      turned: cloudView.turned,
    }),
    putBack({ turn, zoom, still, wentInside, turned }) {
      Object.assign(wanted, { turn, zoom });
      Object.assign(cloudView, { still, wentInside, turned });
    },
    distanceAt: (zoom) => cloudView.far * (NEAR / cloudView.far) ** (zoom / 100),
    zoomFor: (distance) => 100 * Math.log(distance / cloudView.far) / Math.log(NEAR / cloudView.far),
  };
  const { wanted } = cloudView;

  function setZoom(zoom) {
    wanted.zoom = clamp(zoom, 0, 100);
    if (wanted.zoom >= INSIDE_ZOOM) cloudView.wentInside = true;
  }

  /* Turns the cloud as if the reader's hand were on it: across and down, in radians. */
  function turnBy(across, down) {
    const turn = combine(turnAbout([0, 1, 0], across), turnAbout([1, 0, 0], down));
    wanted.turn = combine(turn, wanted.turn);
    cloud.camera.turn = combine(turn, cloud.camera.turn);
  }

  cloudView.move = (dt, lift = 0) => {
    const { camera } = cloud;
    resting = Math.max(0, resting - dt);
    if (!calm.matches && !cloudView.still && resting === 0 && pointers.size === 0) {
      turnBy(DRIFT * dt, 0);
    }
    const share = calm.matches ? 1 : 1 - Math.exp(-3.2 * dt);
    camera.turn = between(camera.turn, wanted.turn, share);
    camera.target = camera.target.map((value, i) => value + (wanted.target[i] - value) * share);
    camera.lift += (lift - camera.lift) * share;
    zoomShown += (wanted.zoom - zoomShown) * share;
    camera.distance = cloudView.distanceAt(zoomShown);
    const shown = String(Math.round(wanted.zoom));
    if (zoomSlider.value !== shown) zoomSlider.value = shown;
  };

  /* ---------- pointer: one finger turns, two come nearer, a tap chooses ---------- */

  function fingerGap() {
    const [[ax, ay], [bx, by]] = [...pointers.values()];
    return Math.max(10, Math.hypot(ax - bx, ay - by));
  }

  function onPointerDown(event) {
    const spot = pointerPosition(canvas, event);
    pointers.set(event.pointerId, spot);
    pressedAt = pointers.size === 1 ? spot : null;
    canvas.setPointerCapture(event.pointerId);
    resting = REST_SECONDS;
    event.preventDefault();
  }

  function onPointerMove(event) {
    const [x, y] = pointerPosition(canvas, event);
    const before = pointers.get(event.pointerId);
    if (!before) {
      canvas.style.cursor = cursorAt?.(x, y) || 'grab';
      return;
    }
    resting = REST_SECONDS;
    if (pressedAt && Math.hypot(x - pressedAt[0], y - pressedAt[1]) < TAP_REACH) return;
    pressedAt = null;
    if (pointers.size === 2) {
      const gap = fingerGap();
      pointers.set(event.pointerId, [x, y]);
      setZoom(wanted.zoom + 100 * Math.log(fingerGap() / gap) / Math.log(cloudView.far / NEAR));
      return;
    }
    pointers.set(event.pointerId, [x, y]);
    canvas.style.cursor = 'grabbing';
    const [across, down] = [(x - before[0]) * TURN_PER_PIXEL, (y - before[1]) * TURN_PER_PIXEL];
    cloudView.turned += Math.hypot(across, down);
    turnBy(across, down);
  }

  function onPointerRelease(event) {
    pointers.delete(event.pointerId);
    const press = pressedAt;
    pressedAt = null;
    if (press && event.type !== 'pointercancel') onTap?.(...press);
  }

  let lastWheel = -Infinity;    // when the wheel last turned, in ms
  /* On a trackpad, pinching arrives as a wheel with Ctrl; the plain wheel scrolls the page. */
  function onWheel(event) {
    if (!event.ctrlKey) return;
    event.preventDefault();
    resting = REST_SECONDS;
    const starts = event.timeStamp - lastWheel > WHEEL_PAUSE_MS;
    lastWheel = event.timeStamp;
    asTouch(canvas, () => setZoom(wanted.zoom - event.deltaY * 0.4), starts);
  }

  zoomSlider.addEventListener('input', () => {
    resting = REST_SECONDS;
    setZoom(Number(zoomSlider.value));
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  onPointerMoves(canvas, onPointerMove);
  canvas.addEventListener('pointerup', onPointerRelease);
  canvas.addEventListener('pointercancel', onPointerRelease);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.style.touchAction = 'none';   // a finger turns the cloud, it does not scroll the page

  return cloudView;
}
