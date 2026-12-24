/* Planets around a sun. Each one obeys Newton's law of gravity, r'' = −GM r / |r|³, stepped with
   the leapfrog method, which keeps an orbit closed for as long as the scene runs. The reader
   throws a new planet: it appears under the finger and leaves with the speed of the drag; a
   touch without a drag leaves it on a circle. */
import { TAU } from '../math.js';
import { COLOR, dot, stroke } from '../draw.js';
import { TICK } from './time.js';
import { createTrail } from './trail.js';

/* Lengths are in radii of the frame, times in seconds. */
const YEAR = 15;                       // seconds a planet at distance 1 takes to go around
const GM = (TAU / YEAR) ** 2;
const STEPS_PER_TICK = 4;
const SUN_RADIUS = 0.055;              // a planet that comes closer falls into the sun
const LOST = 5;                        // a planet farther than this has left for good
const TRAIL_SAMPLES = 150;
const TICKS_PER_SAMPLE = 2;
const THROW = 1.6;                     // speed of a thrown planet, per length of the drag
const TAP = 0.05;                      // a drag shorter than this is a touch
const MOST_THROWN = 8;
const FIRST = [
  // distance, angle, speed as a fraction of that of a circle, radius in px, colour
  [0.27, 0.6, 1, 2.6, COLOR.ink],
  [0.45, 2.9, 1, 3.4, COLOR.a1],
  [0.62, 0.2, 1.08, 4.4, COLOR.curve],
  [0.97, 3.4, 1, 3.2, COLOR.ink],
];
const THROWN_COLORS = [COLOR.a1, COLOR.ink, COLOR.curve];

export function createPlanets() {
  let frame = null;
  let planets = [];
  let thrown = 0;            // planets the reader has thrown since the scene started
  let held = null;           // the planet under the finger: { x, y, toX, toY }
  let ticks = 0;

  /* The speed of a circle around the sun through (x, y), anticlockwise on the screen. */
  function circling(x, y, fraction = 1) {
    const distance = Math.hypot(x, y);
    const speed = fraction * Math.sqrt(GM / distance);
    return [speed * y / distance, -speed * x / distance];
  }

  function addPlanet(x, y, vx, vy, size, color, byReader) {
    planets.push({ x, y, vx, vy, size, color, byReader, trail: createTrail(TRAIL_SAMPLES) });
  }

  function pull(planet, seconds) {
    const distance = Math.hypot(planet.x, planet.y);
    const factor = -GM * seconds / distance ** 3;
    planet.vx += factor * planet.x;
    planet.vy += factor * planet.y;
  }

  function tick() {
    const step = TICK / STEPS_PER_TICK;
    for (const planet of planets) {
      for (let i = 0; i < STEPS_PER_TICK; i++) {
        pull(planet, step / 2);
        planet.x += planet.vx * step;
        planet.y += planet.vy * step;
        pull(planet, step / 2);
      }
      if (ticks % TICKS_PER_SAMPLE === 0) planet.trail.add(planet.x, planet.y);
    }
    planets = planets.filter((planet) => {
      const distance = Math.hypot(planet.x, planet.y);
      return distance > SUN_RADIUS && distance < LOST;
    });
    ticks++;
  }

  const toUnits = (x, y) => [(x - frame.x) / frame.radius, (y - frame.y) / frame.radius];

  return {
    name: 'planets',

    start(newFrame) {
      frame = newFrame;
      planets = [];
      thrown = 0;
      held = null;
      for (const [distance, angle, fraction, size, color] of FIRST) {
        const x = distance * Math.cos(angle);
        const y = distance * Math.sin(angle);
        addPlanet(x, y, ...circling(x, y, fraction), size, color, false);
      }
      for (let i = 0; i < TRAIL_SAMPLES * TICKS_PER_SAMPLE; i++) tick();   // the trails are there from the start
    },

    tick,

    draw(ctx) {
      const { x, y, radius } = frame;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.3);
      glow.addColorStop(0, 'rgba(205, 200, 122, 0.5)');
      glow.addColorStop(0.3, 'rgba(205, 200, 122, 0.12)');
      glow.addColorStop(1, 'rgba(205, 200, 122, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - radius * 0.3, y - radius * 0.3, radius * 0.6, radius * 0.6);
      dot(ctx, x, y, radius * SUN_RADIUS, COLOR.curve);

      for (const planet of planets) {
        planet.trail.draw(ctx, frame, planet.color, 1.6);
        dot(ctx, x + radius * planet.x, y + radius * planet.y, planet.size, planet.color);
      }
      if (held) {
        const fromX = x + radius * held.x;
        const fromY = y + radius * held.y;
        stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.6, dash: [2, 5], cap: 'round' }, () => {
          ctx.moveTo(fromX, fromY);
          ctx.lineTo(x + radius * held.toX, y + radius * held.toY);
        });
        dot(ctx, fromX, fromY, 3.4, COLOR.ink);
      }
    },

    press(px, py) {
      const [x, y] = toUnits(px, py);
      held = { x, y, toX: x, toY: y };
    },

    drag(px, py) {
      [held.toX, held.toY] = toUnits(px, py);
    },

    release() {
      const { x, y } = held;
      const pullX = held.toX - x;
      const pullY = held.toY - y;
      held = null;
      if (Math.hypot(x, y) <= SUN_RADIUS) return;
      const speed = Math.hypot(pullX, pullY) < TAP ? circling(x, y) : [THROW * pullX, THROW * pullY];
      const ofReader = planets.filter((planet) => planet.byReader);
      if (ofReader.length >= MOST_THROWN) planets.splice(planets.indexOf(ofReader[0]), 1);
      addPlanet(x, y, ...speed, 3.4, THROWN_COLORS[thrown % THROWN_COLORS.length], true);
      thrown++;
    },
  };
}
