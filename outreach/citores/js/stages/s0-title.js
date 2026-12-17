/* Stage 0 · the title: the sky of Citores looking north, turning around the Pole Star as it does
   through the night, much faster, and somebody lying on the ground. */
import { CALM, smoothStep } from '../math.js';
import { COLOR, YOU, openCanvas, clear, lyingPerson, stroke } from '../draw.js';
import { loadStars, TINTS } from '../stars.js';
import { turnLooking, turnAbout, combine, cameraAt, project, createStarPainter } from '../space.js';

const DEGREE = Math.PI / 180;
const LATITUDE = 42.4 * DEGREE;      // of Citores del Páramo
const LOOK_UP = 40 * DEGREE;         // height over the horizon of the middle of the canvas
const HALF_VIEW = 47 * DEGREE;       // from the middle of the canvas to its top edge
const TURN_SPEED = CALM ? 0 : 1.1 * DEGREE;   // per second: a whole turn in about five minutes
const TRAIL = 5 * DEGREE;            // how far back the trail of a star goes
const TRAIL_PIECES = 4;
const TRAIL_FAINTEST = 4.2;          // magnitude of the faintest star with a trail
const FADE_SECONDS = 2.5;
const NORTH = [0, 0, 1];
const HOME = [0, 0, 0];

export default function setup() {
  const view = openCanvas('c0');
  const { ctx } = view;
  let stars = null;
  let paintStars = null;
  let withTrail = [];
  let turned = 200 * DEGREE;
  let light = 0;

  // looking north with the horizon level: straight ahead is at LOOK_UP over the northern horizon
  const zenith = [Math.cos(LATITUDE), 0, Math.sin(LATITUDE)];
  const northward = [-Math.sin(LATITUDE), 0, Math.cos(LATITUDE)];
  const ahead = northward.map((value, i) => Math.cos(LOOK_UP) * value + Math.sin(LOOK_UP) * zenith[i]);
  const level = turnLooking(ahead, zenith);

  const cameraTurned = (angle, focal) => (
    cameraAt(HOME, combine(turnAbout(NORTH, angle), level), focal, view.width / 2, view.height / 2));

  function drawTrails(focal) {
    const cameras = Array.from({ length: TRAIL_PIECES + 1 }, (_, i) => cameraTurned(turned - TRAIL * i / TRAIL_PIECES, focal));
    for (let piece = 0; piece < TRAIL_PIECES; piece++) {
      TINTS.forEach((color, tint) => {
        stroke(ctx, { color, width: 1.1, alpha: 0.4 * light * (1 - piece / TRAIL_PIECES) }, () => {
          for (const i of withTrail) {
            if (stars.tint[i] !== tint) continue;
            const point = [stars.x[i], stars.y[i], stars.z[i]];
            const from = project(cameras[piece], point);
            const to = project(cameras[piece + 1], point);
            if (!from || !to || from[0] < 0 || from[0] > view.width) continue;
            ctx.moveTo(...from);
            ctx.lineTo(...to);
          }
        });
      });
    }
  }

  /* The high plain: a nearly flat line, with the person lying on it. */
  function drawGround(focal) {
    const { width, height } = view;
    const horizon = Math.min(height - 46, height / 2 + focal * Math.tan(LOOK_UP));
    const groundAt = (x) => horizon + 5 * Math.sin(x / 190 + 0.6) + 3 * Math.sin(x / 71);
    ctx.save();
    ctx.fillStyle = '#00142C';
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, groundAt(x));
    ctx.lineTo(width + 8, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.55 }, () => {
      for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, groundAt(x));
    });
    const x = width * 0.8;
    lyingPerson(ctx, x, groundAt(x), 46, YOU);
  }

  function draw(dt) {
    turned += TURN_SPEED * dt;
    clear(view);
    const focal = view.height / 2 / Math.tan(HALF_VIEW);
    if (stars) {
      light = Math.min(1, light + dt / FADE_SECONDS);
      paintStars(ctx, cameraTurned(turned, focal), view.width, view.height, smoothStep(light));
      if (!CALM) drawTrails(focal);
    }
    drawGround(focal);
  }

  loadStars().then((loaded) => {
    stars = loaded;
    paintStars = createStarPainter(stars);
    withTrail = [...stars.distance.keys()].filter((i) => stars.magnitude[i] < TRAIL_FAINTEST);
  }, () => {
    // without the stars, the ground and the title stay
  });

  return { view, draw, done: () => true };
}
