/* Stage 9 · an arrow at every place. A square sheet with a little arrow at every place: the
   arrow says how whatever is there changes. A ball left on the sheet follows the arrow under it.
   A part whose thing is done brings the next by itself where the picture stays the same; where the
   picture changes, a button does it, and its words say how ("look from above", "take the hill
   away"…):
     stamp    the hill of stage 8 with its red arrow; the reader drags the point, and the arrow
              stays marked on the ground of every place the point goes by
     above    the camera goes over the hill: the ground is a map of arrows (each points to where
              the climb is steepest)
     hill     the reader taps a place to put there the car of the page, seen from above and turned
              the way its arrow points; each press of "one step" moves it one rule of three along
              the arrow under it. The arrow is drawn as long as that step is
     many     the reader taps more places: several start at once, each with its own way
     flow     a button starts and stops them flowing: very many very small steps
     bare     the hill goes from under the arrows, which stay, and the flow goes on
     comb     the arrows lie flat, and the reader combs them with a finger; a tap drops a ball: from
              here on, what follows the arrows is a ball
     world    eleven things of the world, one button each: a planet, a pendulum, a string, the
              weather, an epidemic… Each comes in steps that the reader makes: the thing alone,
              with the two numbers that say how it is, and an empty sheet; a touch of the sheet
              puts the ball there, and the ball is the thing (the reader moves it, and the thing
              follows); the ball moved and let go, the arrow at the ball, made of its two speeds;
              moved and let go again, all the arrows, and the button that makes the ball flow. With
              the arrows comes a dashed mark, with a word or two: the line that parts the sheet in
              two kinds of life of the thing (the pendulum that goes back and forth from the one
              that goes round), or the place or loop where every ball ends. Then four tries: a ring
              on the sheet says where to let the ball go, the sentence says what that place means
              for the thing, and the reader starts the flow; then the ring of the next try comes,
              and the ways of the tries before stay, faint. The first two tries are on one line
              from left to right, the last two on one line up or down: that line is drawn, and the
              name of its side of the sheet is lit
     end      once three of them are seen whole, a button brings the last sentence, and with it all
              the things at once, as on the title: each in its own small map, its ball following
              its arrows. A touch of one of them, or its button, goes back to that thing
   Nothing moves unless the reader has pressed the button that starts the flow. */
import { TAU, clamp, mix, smoothStep } from '../math.js';
import { byId, createLead, createParts, pointerPosition, setVisible, tell, tellWords } from '../dom.js';
import { COLOR, GUESS, REAL, big, clear, dot, label, openCanvas, pulseAt, stroke, textWidth } from '../draw.js';
import { setText, t } from '../i18n.js';
import { createTrail } from '../scenes/trail.js';
import { hillAt } from './s8-hill.js';
import { drawCar } from '../car.js';
import { MORE_MARKS, MORE_RULES, MORE_TRIES, drawSpeed } from './s9-more.js';

const MOMENTS = ['stamp', 'above', 'hill', 'many', 'flow', 'bare', 'comb', 'world', 'end'];
const CAMERA = { yaw: -0.5, pitch: 0.5 };      // how the hill is seen at first: as in stage 8
const START = [0.3, 0.22];      // where the point is at first, as in stage 8
const BRUSH = 0.1;              // of the side of the ground: the red arrow is stamped on the places this near the point
const STAMPED_ENOUGH = 0.3;     // the part of the places that must have their arrow before going on
const TURN_SECONDS = 1.8;       // the camera going over the hill, once the reader has gone on
const MESH = 14;                // lines of the hill each way
const VIOLET = '#E1AFED';       // --a3 of ../../outreach.css
const BALL_COLORS = [REAL, GUESS, COLOR.ink, VIOLET];
const LOW = [0, 33, 71], HIGH = [70, 104, 150];      // the hill from above: low and high ground
const SHADES = 28;              // squares of ground each way
const FADE_SECONDS = 1.2;       // how long the hill takes to go from under the arrows, once the reader has gone on
const MANY = 3;                 // starts at once the reader must have before going on
const SMALL = 0.008;            // seconds: the longest step while the balls flow
const STEPS_ENOUGH = 3;         // steps the reader must take before going on
const COMB_NODES = 25;          // the arrows the reader combs are kept at this many places each way
const COMB_REACH = 0.17;        // of the side of the sheet: how wide the finger combs
const COMB_SPEED = 0.22;        // sides of the sheet per second: how fast a ball goes over combed arrows
const COMB_ENOUGH = 0.5;        // sides of the sheet the reader must comb before going on
const TAP = 8;                  // px: a finger that moves less than this has tapped
const MOST_BALLS = 40;
const ARRIVED = 0.97;           // a car this high on the hill, whose top is 1, is at the top: it goes nowhere
const HEAD = 50;                // px at the top of the drawing kept for the button to go on
const TRAIL = 700;              // places kept of the way of a ball
const APART = 0.004;            // of the side: a ball that has moved this far adds a place to its way

/* ---------- the arrows of the world ----------
   Each rule gives how fast a ball at (x, y) of the sheet moves, in sides of the sheet per second.
   x goes from 0 at the left to 1 at the right, y from 0 at the bottom to 1 at the top. */
const CATCH = 3.2, HEAL = 0.8;                 // the epidemic: S' = −B S I, I' = B S I − G I
const FEW = 0.15, LIVE = [0.7, 0.4];              // hares and foxes
const SNAP = 0.9;                              // the spring: where on the sheet it breaks
const NEAR = 0.55, SPAN = 2;                   // the planet: its distance to the sun goes from NEAR to NEAR + SPAN
const RULES = {
  /* The hill: uphill, as fast as the hill is steep. */
  hill: {
    flow: (x, y) => {
      const { alongX, alongY } = hillAt(x, y);
      return [0.16 * alongX, 0.16 * alongY];
    },
  },
  /* A pendulum: x is its angle (a whole turn across the sheet, hanging still in the middle), y how
     fast it turns. angle' = turning, turning' = −sin(angle). The sheet goes round from right to left. */
  pendulum: {
    axes: ['s9angle', 's9speed'],
    start: [0.72, 0.5],
    flow: (x, y) => {
      const angle = (x - 0.5) * TAU, turning = (y - 0.5) * 6;
      return [1.5 * turning / TAU, -1.5 * Math.sin(angle) / 6];
    },
    round: true,
  },
  /* A planet that turns around its sun: x is its distance r to the sun, y how fast it moves away, v.
     r' = v, v' = 1/r³ − 1/r²: the turning throws it out, the sun pulls it in. */
  planets: {
    axes: ['s9far', 's9speed'],
    start: [0.5, 0.5],
    flow: (x, y) => {
      const far = NEAR + SPAN * x, leaving = (y - 0.5) * 2.4;
      return [1.3 * leaving / SPAN, 1.3 * (1 / far ** 3 - 1 / far ** 2) / 2.4];
    },
    far: true,                                               // it may go farther than the sheet shows, and come back
    turn: (x) => 1.3 / (NEAR + SPAN * x) ** 2,               // how fast it goes around its sun
    reach: (x) => 0.95 * (NEAR + SPAN * x) / (NEAR + SPAN),  // how far from the sun it is drawn, in radii of the frame
  },
  /* An epidemic: x is the part of the people who are healthy, y the part who are ill. The two
     parts cannot be more than everybody: the sheet is the triangle under its diagonal. */
  epidemic: {
    axes: ['s9healthy', 's9ill'],
    start: [0.96, 0.04],
    flow: (x, y) => [0.45 * -CATCH * x * y, 0.45 * (CATCH * x * y - HEAL * y)],
    triangle: true,
  },
  /* A weight on a spring: x is how far the spring is stretched, s, y the speed of the weight, v.
     s' = v, v' = −s − 0.25 v: the spring pulls back, friction slows. Stretched as far as SNAP of
     the sheet, the spring breaks. */
  spring: {
    axes: ['s9stretch', 's9speed'],
    start: [0.8, 0.5],
    flow: (x, y) => {
      const stretch = (x - 0.5) * 2, speed = (y - 0.5) * 3;
      return [1.5 * speed / 2, 1.5 * (-stretch - 0.25 * speed) / 3];
    },
  },
  /* Somebody who falls through the air: x is the speed of the fall, v, y the height.
     v' = 1 − v²: the weight speeds the fall up, the air slows it, and at v = 1 they are even.
     height' = −v. On the ground nothing changes any more. */
  skydiver: {
    axes: ['s9fall', 's9height'],
    start: [0.03, 0.96],
    flow: (x, y) => {
      const speed = 2 * x;
      return y <= 0 ? [0, 0] : [0.5 * (1 - speed * speed) / 2, -0.14 * speed];
    },
  },
  /* Hares and foxes: x is how many hares there are, H (1 is all that the field can feed), y how
     many foxes, F. H' = 4 H (H − FEW)(1 − H) − 1.65 H F: fewer hares than FEW do not find each
     other and die out. F' = F (2 H − 1.4). Either both die out, or they come to live together
     with LIVE[0] hares and LIVE[1] foxes. */
  hares: {
    axes: ['s9hares', 's9foxes'],
    start: [0.55, 0.2],
    flow: (x, y) => [1.5 * (4 * x * (x - FEW) * (1 - x) - 1.65 * x * y), 1.5 * y * (2 * x - 1.4)],
  },
  /* A heart, as one cell of it (the model of FitzHugh and Nagumo): x is its tension, v, y its
     tiredness, w. v' = v − v³/3 − w + 0.5, w' = 0.08 (v + 0.7 − 0.8 w). It beats by itself. */
  heart: {
    axes: ['s9tension', 's9tired'],
    start: [0.3, 0.3],
    flow: (x, y) => {
      const tension = (x - 0.5) * 5, tired = y * 3.5 - 1;
      return [5 * (tension - tension ** 3 / 3 - tired + 0.5) / 5, 5 * 0.08 * (tension + 0.7 - 0.8 * tired) / 3.5];
    },
  },
};
/* ---------- the marks ----------
   What parts the sheet of each thing, or where its balls end: dashed lines, points, and words. */
const SAMPLES = 80;
const curve = (y, from = 0, to = 1) => [...Array(SAMPLES + 1).keys()].map((i) => {
  const x = from + (to - from) * i / SAMPLES;
  return [x, y(x)];
});
/* The loop on which a ball that follows these arrows ends, if it ends on one. */
function loopOf(flow, start) {
  let [x, y] = start;
  const each = 0.004;
  const step = () => {
    const [fastX, fastY] = flow(x, y);
    const [midX, midY] = flow(x + fastX * each / 2, y + fastY * each / 2);
    x += midX * each;
    y += midY * each;
  };
  for (let i = 0; i < 60000; i++) step();
  const first = [x, y], loop = [first];
  let away = false;
  for (let i = 0; i < 60000; i++) {
    step();
    const far = Math.hypot(x - first[0], y - first[1]);
    if (far > 0.1) away = true;
    if (away && far < 0.008) break;
    const last = loop[loop.length - 1];
    if (Math.hypot(x - last[0], y - last[1]) > 0.006) loop.push([x, y]);
  }
  loop.push(first);
  return loop;
}
// the pendulum with just enough to stand upright: turning = ±2 cos(angle / 2)
const upright = (sign) => curve((x) => 0.5 + sign * 2 * Math.cos((x - 0.5) * TAU / 2) / 6);
// the planet with just enough to never come back: v = ±√(2/r − 1/r²)
const leaves = (sign) => curve((x) => {
  const far = NEAR + SPAN * x;
  return 0.5 + sign * Math.sqrt(2 / far - 1 / far ** 2) / 2.4;
});
/* The way that ends at this place, followed back in time until it leaves the sheet. */
function wayBack(flow, [x, y]) {
  const each = 0.003, way = [[x, y]];
  for (let i = 0; i < 40000 && x >= 0 && x <= 1 && y >= 0 && y <= 1; i++) {
    const [fastX, fastY] = flow(x, y);
    const [midX, midY] = flow(x - fastX * each / 2, y - fastY * each / 2);
    x -= midX * each;
    y -= midY * each;
    const last = way[way.length - 1];
    if (Math.hypot(x - last[0], y - last[1]) > 0.006) way.push([x, y]);
  }
  return way;
}
const heartLoop = loopOf(RULES.heart.flow, RULES.heart.start);
const heartTop = heartLoop.reduce((top, place) => (place[1] > top[1] ? place : top));
const MARKS = {
  pendulum: { lines: [upright(1), upright(-1)], words: [['s9swings', 0.5, 0.6], ['s9turnsRight', 0.5, 0.93], ['s9turnsLeft', 0.5, 0.07]] },
  planets: { lines: [leaves(1), leaves(-1)], words: [['s9returns', 0.72, 0.64], ['s9escapes', 0.74, 0.95], ['s9escapes', 0.74, 0.05]] },
  // with fewer healthy people than HEAL / CATCH of everybody, each day there are fewer ill
  epidemic: { lines: [[[HEAL / CATCH, 0], [HEAL / CATCH, 1 - HEAL / CATCH]]], words: [['s9fades', HEAL / CATCH / 2, 0.36], ['s9grows', 0.45, 0.36]] },
  // the spring breaks at SNAP; the way that just reaches SNAP parts the weights that break it from the others
  spring: {
    lines: [[[SNAP, 0], [SNAP, 1]], wayBack(RULES.spring.flow, [SNAP, 0.5])],
    points: [[0.5, 0.5]],
    words: [['s9rests', 0.5, 0.6], ['s9breaks', 0.3, 0.94]],
  },
  // at v = 1 the air holds as much as the weight pulls
  skydiver: { lines: [[[0.5, 0], [0.5, 1]]], words: [['s9faster', 0.25, 0.5], ['s9slower', 0.75, 0.5]] },
  // the way that ends with exactly FEW hares and no fox parts the fields that die out from the others
  hares: {
    lines: [wayBack(RULES.hares.flow, [FEW + 1e-4, 1e-3])],
    points: [LIVE],
    words: [['s9die', 0.2, 0.92], ['s9live', LIVE[0], LIVE[1] + 0.1]],
  },
  // the one place where the heart cell would stay still: tension −0.805, tiredness −0.131; the least push takes it away
  heart: {
    lines: [heartLoop],
    points: [[0.5 - 0.805 / 5, (1 - 0.131) / 3.5]],
    words: [['s9loop', 0.5, Math.min(0.95, heartTop[1] + 0.08)], ['s9calm', 0.5 - 0.805 / 5, (1 - 0.131) / 3.5 - 0.09]],
  },
};

Object.assign(RULES, MORE_RULES);
Object.assign(MARKS, MORE_MARKS);
// the seven of the title, in its order, and four more
const WORLD = ['planets', 'pendulum', 'waves', 'butterfly', 'epidemic', 'quantum', 'gravity', 'spring', 'skydiver', 'hares', 'heart'];
const SEEN_ENOUGH = 3;          // things of the world seen whole before the last sentence
const PARTS = 2;                // the step of a thing of the world at which one arrow is built from its two parts
const ARROWS = 3;               // the step at which the arrows come
/* The places the reader is asked to let the ball go from, one after another: two on one line from
   left to right (only what the horizontal side means changes), then two on one line up or down
   from one of those (only what the vertical side means changes). */
const TRIES = {
  pendulum: [[0.6, 0.5], [0.92, 0.5], [0.6, 0.75], [0.6, 0.95]],
  planets: [[0.225, 0.5], [0.7, 0.5], [0.7, 0.6], [0.7, 0.9]],
  epidemic: [[0.2, 0.03], [0.95, 0.03], [0.2, 0.3], [0.2, 0.7]],
  spring: [[0.6, 0.5], [0.86, 0.5], [0.6, 0.7], [0.6, 0.95]],
  skydiver: [[0.03, 0.95], [0.95, 0.95], [0.03, 0.5], [0.03, 0.15]],
  hares: [[0.08, 0.1], [0.3, 0.1], [0.3, 0.4], [0.3, 0.85]],
  heart: [[0.15, 0.2], [0.85, 0.2], [0.85, 0.5], [0.85, 0.9]],
};
const ACROSS = 2;               // the tries that go from left to right
Object.assign(TRIES, MORE_TRIES);
const STEPS = 8;                // the steps of each thing: the thing, the ball, the arrows, four tries
const NEAR_ENOUGH = 0.12;       // of the side: a ball let go this near the ring goes to the ring
const MOVED_BALL = 30;          // px: a ball dragged this far, and let go, has been moved
/* All the things at once, with the last sentence: where the ball of each begins, if not where its
   first step puts it (there some would stand still), and how each small map is drawn. */
const TOGETHER = { planets: [0.7, 0.6], gravity: [MORE_TRIES.gravity[0][0], 0.6] };
const SMALL_ARROWS = 6;         // arrows each way in a small map
const SMALL_TRAIL = 220;        // places kept of the way of its ball
const RESTED = 1.4;             // seconds: a ball that has not moved for this long begins again
const FIELD = 36;               // the most hares, and the most foxes, drawn in the field
// where each hare and each fox of the field is, in radii of the frame: always the same, and scattered
const scatter = (seed) => (Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1) * 1.7 - 0.85;
const SPOTS = [...Array(2 * FIELD).keys()].map((i) => [scatter(i + 1), scatter(i + 101.5)]);
const PEOPLE = 10;              // people each way in the drawing of the epidemic
// the order in which people fall ill: always the same, and scattered
const ORDER = [...Array(PEOPLE * PEOPLE).keys()].sort((a, b) => ((a * 61 + 11) % 101) - ((b * 61 + 11) % 101));

export default function setup() {
  const view = openCanvas('c9');
  const { ctx, element } = view;
  const line = byId('s9line');
  const stepButton = byId('s9step');
  const playButton = byId('s9play');
  const nextButton = byId('s9next');
  const ruleButtons = Object.fromEntries(WORLD.map((rule) => [rule, byId('s9' + rule)]));
  const lead = createLead('s9');

  let moment = 0;
  let rule = 'hill';            // the arrows on the sheet: one of RULES, or 'comb'
  let balls = [];               // each: { x, y, color, way: the places it has been, null where the way breaks }
  let dropped = 0;              // balls the reader has dropped
  let steps = 0;                // presses of "one step" with a ball on the sheet
  let flowing = false;          // do the balls flow? The reader starts and stops it
  let flowed = false;           // has the reader started it?
  let combed = 0;               // how far the reader has combed, in sides of the sheet
  const comb = new Float32Array(2 * COMB_NODES * COMB_NODES);      // the combed arrows
  let shown = 0;                // the step of the thing of the world: 0 the thing, 1 the ball, 2 the arrows
  const seen = new Set();       // the things of the world seen whole
  let closing = false;          // is the last sentence on?
  let ended = false;            // has the reader got to it?
  let placed = false;           // in a try: is the ball where the ring says?
  let tried = false;            // in a try: has the reader started the flow from there?
  let past = [];                // the ways of the tries before: { way, color }
  let finger = null;            // { at, from, moved }: a finger on the sheet
  let starts = 0;               // times the reader has started the flow
  let puts = 0;                 // times the ball of a thing of the world has been put somewhere
  let around = 0;               // the angle of the planet around its sun
  let orbit = createTrail(260);
  let time = 0;
  let fade = 0;                 // how far the hill has gone from under the arrows: 0 to 1
  let stepsMany = 0;            // presses of "one step" with several starts
  let together = [];            // with the last sentence: the ball of each thing, { key, x, y, way, color, still }
  let point = [...START];       // the point on the hill, while the reader stamps its arrow
  const stamped = new Set();    // the places of the ground that have their arrow: 'i,j'
  let turned = 0;               // how far the camera has gone over the hill: 0 to 1

  const name = () => MOMENTS[moment];
  const from = (other) => moment >= MOMENTS.indexOf(other);
  /* Is the button to go on there? Only where a press changes the picture: its words say how.
     Everywhere else the next thing comes when the reader has done what the words ask for. */
  const canGoOn = () => (name() === 'stamp' ? stamped.size >= STAMPED_ENOUGH * arrowsAcross(layout().side) ** 2
    : name() === 'flow' ? flowed
    : name() === 'bare' ? true
      : name() === 'comb' ? combed >= COMB_ENOUGH && dropped > 0
        : name() === 'world' ? shown === STEPS - 1 && tried && seen.size >= SEEN_ENOUGH : false);
  /* The thing of the world after this one that the reader has not seen yet, if any. */
  const nextUnseen = () => [...WORLD.slice(WORLD.indexOf(rule) + 1), ...WORLD].find((key) => !seen.has(key));
  /* The ring of the try that is on. */
  const target = () => (from('world') && shown > ARROWS ? TRIES[rule][shown - ARROWS - 1] : null);
  /* Is the ring of the next try there already? Once the flow of this step has been started. */
  const upcoming = () => from('world') && shown < STEPS - 1 && ((shown === ARROWS && flowed) || (shown > ARROWS && tried));
  /* The ring to take the ball to, if any: that of the next try, or that of the try that is on. */
  const ring = () => (upcoming() ? TRIES[rule][shown - ARROWS] : placed ? null : target());
  /* In a try: is the ball near enough to the ring to go to it? */
  const atRing = () => target() !== null && Math.hypot(balls[0].x - target()[0], balls[0].y - target()[1]) <= NEAR_ENOUGH;
  /* In the flow over the hill: is there no car, or none that still has where to go? */
  const nobodyGoes = () => name() === 'flow' && balls.every(({ x, y }) => hillAt(x, y).height > ARRIVED);
  // the side of the sheet that the tries now change: 'x' or 'y'
  const changing = () => {
    const index = from('world') ? shown - ARROWS - (upcoming() ? 0 : 1) : -1;
    return index < 0 ? null : index < ACROSS ? 'x' : 'y';
  };

  function update() {
    setVisible(stepButton, ['hill', 'many', 'flow'].includes(name()) && balls.length > 0);
    setVisible(playButton, from('flow') && (!from('world') || shown >= ARROWS));
    for (const key of WORLD) {
      setVisible(ruleButtons[key], from('world'));
      ruleButtons[key].setAttribute('aria-pressed', rule === key ? 'true' : 'false');
    }
    setVisible(nextButton, canGoOn());
    if (canGoOn()) setText(nextButton, 's9go' + name());      // its words say what a press does
    playButton.textContent = flowing ? '❚❚' : '▶';
    const leading = canGoOn() ? nextButton
      : name() === 'hill' && balls.length > 0 ? stepButton
        : name() === 'many' && balls.length >= MANY ? stepButton
        : name() === 'flow' ? (nobodyGoes() ? undefined : playButton)
          : from('world') && shown === ARROWS && !flowed ? playButton
            : !flowing && !tried && atRing() ? playButton
              : from('world') && shown === STEPS - 1 && tried ? ruleButtons[nextUnseen()] : undefined;
    lead(leading);
    // on a narrow screen the buttons of the things are one row that slides: the one that leads, or else the one chosen, comes in sight
    const inSight = Object.values(ruleButtons).includes(leading) ? leading : ruleButtons[rule];
    if (from('world') && inSight) {
      const row = inSight.parentElement;
      if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: inSight.offsetLeft - (row.clientWidth - inSight.offsetWidth) / 2, behavior: 'smooth' });
    }
    if (closing) tell(line, 's9end');
    else if (from('world')) tellWords(line, worldWords());
    else tell(line, 's9' + wordsBefore());
    parts();
  }
  /* Which words a part before the things of the world has: by what the reader has done in it. */
  function wordsBefore() {
    if (name() === 'stamp') return stamped.size === 0 ? 'stamp0' : canGoOn() ? 'stampDone' : 'stamp';
    // from above, until the car has a place: the same words while the camera goes and once it is there
    if (name() === 'above' || (name() === 'hill' && dropped === 0)) return 'above';
    if (name() === 'hill') return 'hill';
    if (name() === 'many') return balls.length >= MANY ? 'many' : 'many0';
    if (name() === 'flow') return flowed ? 'flowDone' : !flowing && nobodyGoes() ? 'nobody' : 'flow';
    if (name() === 'bare') return 'bare';
    return !flowed ? 'comb0' : canGoOn() ? 'combDone' : 'comb';
  }
  /* The words of a step of a thing of the world: what the step says and, in red, what the reader has
     not done yet. The sentences of a thing keep their numbers: the step of the two parts of an
     arrow is between its second and its third. */
  function worldWords() {
    const see = shown === PARTS ? t('s9parts')(t(RULES[rule].axes[0]), t(RULES[rule].axes[1])) : t('s9' + rule + (shown < PARTS ? shown + 1 : shown));
    let todo = null;
    if (shown === 0) todo = t('s9tap');
    else if (shown === 1) todo = t('s9move');
    else if (shown === PARTS) todo = t('s9moveArrow');
    else if (shown === ARROWS && !flowed) todo = t('s9press');
    else if (shown > ARROWS && !tried) todo = atRing() ? t('s9press') : t('s9ring');
    else if (upcoming()) todo = t(shown === ARROWS ? 's9ring' : 's9ringNext');
    // after its last try: another thing, until enough of them have been seen
    else if (!canGoOn() && nextUnseen()) todo = t('s9other')(t(nextUnseen()));
    return see + (todo ? ' | ' + todo : '');
  }

  /* ---------- the arrows ---------- */

  /* How fast a ball at this place moves. */
  function flow(x, y) {
    if (rule !== 'comb') return RULES[rule].flow(x, y);
    // between the four combed arrows around the place
    const gx = clamp(x, 0, 1) * (COMB_NODES - 1), gy = clamp(y, 0, 1) * (COMB_NODES - 1);
    const i = Math.min(COMB_NODES - 2, Math.floor(gx)), j = Math.min(COMB_NODES - 2, Math.floor(gy));
    const u = gx - i, v = gy - j;
    const out = [0, 0];
    for (const [di, dj, weight] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) {
      const k = 2 * ((j + dj) * COMB_NODES + i + di);
      out[0] += weight * comb[k];
      out[1] += weight * comb[k + 1];
    }
    return out;
  }

  /* The finger has gone from one place of the sheet to another: the arrows near it turn its way. */
  function combArrows([fromX, fromY], [toX, toY]) {
    const far = Math.hypot(toX - fromX, toY - fromY);
    if (far < 1e-5) return;
    const wayX = COMB_SPEED * (toX - fromX) / far, wayY = COMB_SPEED * (toY - fromY) / far;
    for (let j = 0; j < COMB_NODES; j++) {
      for (let i = 0; i < COMB_NODES; i++) {
        const near = Math.hypot(i / (COMB_NODES - 1) - toX, j / (COMB_NODES - 1) - toY) / COMB_REACH;
        if (near >= 1) continue;
        const much = Math.min(1, 14 * far) * (1 - near) ** 2;
        const k = 2 * (j * COMB_NODES + i);
        comb[k] += much * (wayX - comb[k]);
        comb[k + 1] += much * (wayY - comb[k + 1]);
      }
    }
    combed += far;
  }

  /* ---------- the balls ---------- */

  const inside = (x, y) => x >= 0 && x <= 1 && y >= 0 && y <= 1 && !(RULES[rule]?.triangle && x + y > 1);

  function drop(x, y) {
    balls.push({ x, y, color: BALL_COLORS[dropped % BALL_COLORS.length], way: [[x, y]] });
    if (balls.length > MOST_BALLS) balls.shift();
    dropped++;
  }

  /* Keeps a ball on the sheet. On a sheet that goes round, a ball that leaves by a side comes
     back by the other, and its way breaks there. */
  function keepOn(ball) {
    if (RULES[rule]?.round && (ball.x < 0 || ball.x > 1)) {
      ball.x -= Math.floor(ball.x);
      ball.way.push(null, [ball.x, ball.y]);
    }
    // a planet may go farther than the sheet shows, and come back
    ball.x = clamp(ball.x, 0, RULES[rule]?.far ? 9 : 1);
    ball.y = clamp(ball.y, 0, 1);
    if (RULES[rule]?.triangle && ball.x + ball.y > 1) {
      const over = (ball.x + ball.y - 1) / 2;
      ball.x -= over;
      ball.y -= over;
    }
  }

  /* One step of a ball along the arrow under it: a rule of three. With `joint` the place it
     reaches is always kept, to be drawn as a joint of its way. */
  function stepBall(ball, seconds, joint) {
    const [fastX, fastY] = flow(ball.x, ball.y);
    ball.x += fastX * seconds;
    ball.y += fastY * seconds;
    keepOn(ball);
    const last = ball.way[ball.way.length - 1];
    if (joint || last === null || Math.hypot(ball.x - last[0], ball.y - last[1]) > APART) {
      ball.way.push([ball.x, ball.y]);
      if (ball.way.length > TRAIL) ball.way.shift();
    }
  }

  /* The balls flow for this long: very small steps, each begun with half a step to see where the
     arrows turn, so that a ball that goes round comes back to where it was. */
  function flowFor(seconds) {
    const count = Math.ceil(seconds / SMALL), each = seconds / count;
    for (const ball of balls) {
      if (finger?.ball === ball) continue;
      for (let i = 0; i < count && !ball.gone; i++) {
        const at = [ball.x, ball.y];
        if (RULES[rule]?.step) {
          // a thing with more numbers than the sheet shows moves them all, and says where the ball is
          [ball.x, ball.y] = RULES[rule].step(each);
        } else {
          const [fastX, fastY] = flow(ball.x, ball.y);
          const [midX, midY] = flow(ball.x + fastX * each / 2, ball.y + fastY * each / 2);
          ball.x += midX * each;
          ball.y += midY * each;
        }
        keepOn(ball);
        if (RULES[rule]?.turn) around += RULES[rule].turn(at[0]) * each;
        if (RULES[rule]?.lost?.(ball)) ball.gone = true;
        // a weight that stretches the spring as far as SNAP breaks it
        if (rule === 'spring' && ball.x >= SNAP) ball.gone = true;
        const last = ball.way[ball.way.length - 1];
        if (last === null || Math.hypot(ball.x - last[0], ball.y - last[1]) > APART) {
          ball.way.push([ball.x, ball.y]);
          if (ball.way.length > TRAIL) ball.way.shift();
        }
      }
    }
    if (RULES[rule]?.turn && balls.length > 0 && !balls[0].gone) orbit.add(...planetAt(balls[0]));
  }

  /* The arrows of one of the things of the world, with its one ball. */
  function choose(key) {
    rule = key;
    shown = 0;
    flowing = false;
    flowed = false;
    closing = false;
    placed = false;
    tried = false;
    past = [];
    balls = [];
    drop(...RULES[key].start);
    RULES[key].place?.(...RULES[key].start);
    around = 0;
    orbit = createTrail(260);
  }

  /* ---------- all the things at once ---------- */

  /* The ball of one of them is put where it begins. */
  function restart(item) {
    [item.x, item.y] = TOGETHER[item.key] ?? RULES[item.key].start;
    item.way = [];
    item.still = 0;
    RULES[item.key].place?.(item.x, item.y);
  }
  /* The last sentence has come: every thing has its ball, and they all flow. */
  function beginTogether() {
    together = WORLD.map((key, index) => ({ key, color: BALL_COLORS[index % BALL_COLORS.length] }));
    together.forEach(restart);
    flowing = true;
    flowed = true;
  }
  /* They all flow for this long. A ball that leaves its map, or that has come to rest, begins again. */
  function flowTogether(seconds) {
    const count = Math.ceil(seconds / SMALL), each = seconds / count;
    for (const item of together) {
      const law = RULES[item.key];
      const before = [item.x, item.y];
      for (let i = 0; i < count; i++) {
        if (law.step) [item.x, item.y] = law.step(each);
        else {
          const [fastX, fastY] = law.flow(item.x, item.y);
          const [midX, midY] = law.flow(item.x + fastX * each / 2, item.y + fastY * each / 2);
          item.x += midX * each;
          item.y += midY * each;
        }
        if (law.round && (item.x < 0 || item.x > 1)) {
          item.x -= Math.floor(item.x);
          item.way.push(null);
        }
      }
      const last = item.way[item.way.length - 1];
      if (!last || Math.hypot(item.x - last[0], item.y - last[1]) > APART) {
        item.way.push([item.x, item.y]);
        if (item.way.length > SMALL_TRAIL) item.way.shift();
      }
      item.still = Math.hypot(item.x - before[0], item.y - before[1]) < 0.02 * seconds ? item.still + seconds : 0;
      const gone = item.y < -0.05 || item.y > 1.05 || item.x < -0.05 || (!law.far && item.x > 1.05) || law.lost?.(item)
        || (item.key === 'spring' && item.x >= SNAP) || (item.key === 'skydiver' && item.y <= 0);
      if (gone || item.still > RESTED) restart(item);
    }
  }
  /* Where the small map of each thing is: in rows, as large as fits under the room of the button
     to go on, with the name of the thing under each. */
  function placeTogether() {
    const columns = view.width > view.height ? 4 : 3, rows = Math.ceil(WORLD.length / columns);
    const gap = 12, words = big(13) + 8, top = 14;
    const side = Math.min((view.width - (columns + 1) * gap) / columns, (view.height - top - rows * (words + gap)) / rows);
    return WORLD.map((key, index) => {
      const row = Math.floor(index / columns), inRow = Math.min(columns, WORLD.length - row * columns);
      const left = (view.width - inRow * side - (inRow - 1) * gap) / 2 + (index - row * columns) * (side + gap);
      return { key, side, left, top: top + row * (side + words + gap) };
    });
  }
  function drawTogether() {
    const cells = placeTogether();
    cells.forEach(({ key, side, left, top }, index) => {
      const law = RULES[key], item = together[index];
      const at = (x, y) => [left + side * x, top + side * (1 - y)];
      stroke(ctx, { color: COLOR.ink, width: 1.1, alpha: 0.45, join: 'round' }, () => {
        if (law.triangle) {
          ctx.moveTo(...at(0, 0));
          ctx.lineTo(...at(1, 0));
          ctx.lineTo(...at(0, 1));
          ctx.closePath();
        } else ctx.rect(left, top, side, side);
      });
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, side, side);
      ctx.clip();
      // its arrows, faint: the fastest as long as the room between two
      const arrows = [];
      let fastest = 1e-9;
      for (let j = 0; j < SMALL_ARROWS; j++) {
        for (let i = 0; i < SMALL_ARROWS; i++) {
          const x = (i + 0.5) / SMALL_ARROWS, y = (j + 0.5) / SMALL_ARROWS;
          if (law.triangle && x + y > 1) continue;
          const [fastX, fastY] = law.flow(x, y), fast = Math.hypot(fastX, fastY);
          fastest = Math.max(fastest, fast);
          arrows.push([x, y, fastX, fastY, fast]);
        }
      }
      if (law.tame) fastest = Math.min(fastest, 3 * arrows.map((arrow) => arrow[4]).sort((a, b) => a - b)[arrows.length >> 1]);
      for (const [x, y, fastX, fastY, fast] of arrows) {
        const long = 0.8 * (side / SMALL_ARROWS) * Math.sqrt(Math.min(1, fast / fastest));
        if (long < 2) continue;
        const [px, py] = at(x, y), ux = fastX / fast, uy = -fastY / fast;
        flatArrow([px - ux * long / 2, py - uy * long / 2], [px + ux * long / 2, py + uy * long / 2], COLOR.ink, 1, 0.3);
      }
      // the way of its ball, and the ball
      stroke(ctx, { color: item.color, width: 2, alpha: 0.9, join: 'round', cap: 'round' }, () => {
        let pen = false;
        for (const place of item.way) {
          if (place === null) pen = false;
          else if (pen) ctx.lineTo(...at(...place));
          else {
            ctx.moveTo(...at(...place));
            pen = true;
          }
        }
      });
      dot(ctx, ...at(item.x, item.y), 5.5, COLOR.bg);
      dot(ctx, ...at(item.x, item.y), 4.2, item.color);
      ctx.restore();
      label(ctx, t(key), left + side / 2, top + side + 5, { size: 13, align: 'center', base: 'top', alpha: 0.9 });
    });
  }

  /* ---------- the buttons ---------- */

  stepButton.addEventListener('click', () => {
    if (balls.length === 0) return;
    for (const ball of balls) stepBall(ball, hillStep(layout().side), true);
    steps++;
    if (name() === 'many') stepsMany++;
    // three steps taken: more cars may come; several cars have taken a step: they may flow
    if (name() === 'hill' && steps >= STEPS_ENOUGH) moment = MOMENTS.indexOf('many');
    else if (name() === 'many' && balls.length >= MANY && stepsMany >= 1) moment = MOMENTS.indexOf('flow');
    update();
  });
  playButton.addEventListener('click', () => {
    if (!flowing && nobodyGoes()) return;
    // in a try, a ball that already was near the ring goes to the ring, as one let go there
    if (!flowing && !placed && atRing()) {
      putBall(target());
      placed = true;
    }
    flowing = !flowing;
    if (flowing) starts++;
    flowed = true;
    if (placed) tried = true;
    update();
  });
  for (const key of WORLD) {
    ruleButtons[key].addEventListener('click', () => {
      // from the last sentence, back among the things: the steps go on and back there, and the sentence comes again
      if (name() === 'end') moment = MOMENTS.indexOf('world');
      choose(key);
      update();
    });
  }
  nextButton.addEventListener('click', () => {
    if (!canGoOn()) return;
    parts.clear();
    goOn();
  });
  /* A try begins, or begins again: the ball waits where it is, in the colour of the try. */
  function beginTry() {
    balls[0].way = [[balls[0].x, balls[0].y]];
    balls[0].color = BALL_COLORS[Math.max(0, shown - ARROWS) % BALL_COLORS.length];
    flowing = false;
    placed = false;
    tried = false;
  }
  /* The arrows to comb, with no ball yet: if the flow is stopped, the words ask to start it. */
  function beginComb() {
    rule = 'comb';
    balls = [];
    dropped = 0;
    flowed = flowing;
  }
  const parts = createParts('s9', {
    canBack: () => moment > 0 || shown > 0,
    canOn: () => name() !== 'end',
    on: () => goOn(),
    back() {
      finger = null;
      flowing = false;
      if (name() === 'world' && shown > 0) {
        // the step before of the thing of the world: the way of the try that is left goes
        if (shown > ARROWS) past.pop();
        shown--;
        beginTry();
      } else if (name() === 'end') {
        moment--;
        closing = false;
        // the thing that was on: its numbers are again those of its ball
        RULES[rule].place?.(balls[0].x, balls[0].y);
      } else {
        moment--;
        if (name() === 'above') moment--;      // the camera does not stay on its way: the hill from its side again
        if (name() === 'comb') {
          beginComb();
        } else {
          // the hill again: with its arrows whole, and no car on it but in the part of the many
          rule = 'hill';
          fade = 0;
          if (name() !== 'many') {
            balls = [];
            dropped = 0;
          }
          if (name() === 'hill') steps = 0;
          if (name() === 'stamp') turned = 0;
          stepsMany = 0;
        }
      }
      update();
    },
    undo: {
      // to stop the flow is not one more thing: ‹ goes to before its start
      sign: () => JSON.stringify([name() === 'above' ? 'hill' : name(), rule, shown, dropped, steps, starts, flowed, combed, placed, tried, puts, point, stamped.size]),
      keep: () => ({
        moment, rule, balls, dropped, steps, flowing, flowed, combed, comb, shown, seen, closing, placed, tried, past, around, stepsMany, together, point, stamped,
        orbit: orbit.keep(),
        numbers: WORLD.filter((key) => RULES[key].keep).map((key) => [key, RULES[key].keep()]),
      }),
      restore(kept) {
        ({ moment, rule, balls, dropped, steps, flowing, flowed, combed, shown, closing, placed, tried, past, around, stepsMany, together, point } = kept);
        comb.set(kept.comb);
        for (const [set, was] of [[seen, kept.seen], [stamped, kept.stamped]]) {
          set.clear();
          for (const one of was) set.add(one);
        }
        orbit.recall(kept.orbit);
        for (const [key, numbers] of kept.numbers) RULES[key].recall(numbers);
        finger = null;
        update();
      },
    },
  });
  function goOn() {
    if (from('world') && shown < STEPS - 1) {
      // the next step of the thing of the world
      shown++;
      if (shown === ARROWS) seen.add(rule);
      if (shown > ARROWS) {
        // a try: the way so far stays, faint; the ball waits, in another colour, for the reader
        past.push({ way: [...balls[0].way, [balls[0].x, balls[0].y]], color: balls[0].color });
        beginTry();
      }
      update();
      return;
    }
    moment++;
    closing = name() === 'end';
    if (closing) {
      ended = true;
      beginTogether();
    }
    if (name() === 'hill') turned = 1;        // the camera is over the hill
    if (name() === 'comb') beginComb();
    if (name() === 'world') choose(WORLD[0]);
    update();
  }

  /* ---------- the finger ---------- */

  element.addEventListener('pointerdown', (event) => {
    const at = pointerPosition(element, event);
    if (name() === 'above') return;
    if (closing) {
      // a touch of one of the small maps: that thing again, from its beginning
      const cell = placeTogether().find(({ left, top, side }) => at[0] >= left && at[0] <= left + side && at[1] >= top && at[1] <= top + side);
      if (!cell) return;
      moment = MOMENTS.indexOf('world');
      choose(cell.key);
      update();
      return;
    }
    if (name() === 'stamp') {
      // anywhere on the drawing: the point goes the way the finger goes
      finger = { at, from: at, moved: 0, ball: null, point: true };
      element.setPointerCapture?.(event.pointerId);
      return;
    }
    const place = layout().onSheet(...at);
    if (!inside(...place)) return;
    finger = { at, from: at, moved: 0, ball: null };
    if (from('world')) {
      if (shown === 0) {
        // the first touch of the sheet puts the ball there: the ball is the thing
        shown = 1;
        finger.first = true;
      } else if (upcoming()) {
        // the ball is taken to the ring of the next try: the way so far stays, faint
        past.push({ way: [...balls[0].way, [balls[0].x, balls[0].y]], color: balls[0].color });
        shown++;
        beginTry();
      }
      // the one ball goes under the finger
      finger.ball = balls[0];
      putBall(place);
      update();
    }
    element.setPointerCapture?.(event.pointerId);
  });
  function putBall([x, y]) {
    const ball = balls[0];
    puts++;
    ball.x = x;
    ball.y = y;
    keepOn(ball);
    ball.way = [[ball.x, ball.y]];
    ball.gone = false;
    RULES[rule]?.place?.(ball.x, ball.y);
    around = 0;                 // the planet always starts at the same side of its sun
    orbit = createTrail(260);
  }
  element.addEventListener('pointermove', (event) => {
    if (finger === null) return;
    const now = pointerPosition(element, event);
    const { onSheet } = layout();
    finger.moved += Math.hypot(now[0] - finger.at[0], now[1] - finger.at[1]);
    if (finger.point) {
      const [moveX, moveY] = camera().onGround(now[0] - finger.at[0], now[1] - finger.at[1]);
      movePoint(moveX, moveY);
    } else if (finger.ball) putBall(onSheet(...now));
    else if (name() === 'comb' && finger.moved > TAP) {
      const before = canGoOn();
      combArrows(onSheet(...finger.at), onSheet(...now));
      if (before !== canGoOn()) update();
    }
    finger.at = now;
  });
  element.addEventListener('pointerup', () => {
    if (finger === null) return;
    // a tap leaves a ball; on the hill, at first, it puts the one who climbs there
    if (!finger.point && !finger.ball && finger.moved <= TAP) {
      if (name() === 'hill') {
        balls = [];
        dropped = 0;
      }
      drop(...layout().onSheet(...finger.from));
      update();
    }
    const goal = target();
    if (finger.ball && goal) {
      // in a try: a ball let go near the ring goes to the ring, and waits for the reader to start the flow
      placed = Math.hypot(finger.ball.x - goal[0], finger.ball.y - goal[1]) <= NEAR_ENOUGH;
      if (placed) {
        putBall(goal);
        flowing = false;
      }
      update();
    } else if (finger.ball && !finger.first && finger.moved > MOVED_BALL && (shown === 1 || shown === PARTS)) {
      // the ball has been moved, and let go: its arrow comes, and after it all the arrows
      shown++;
      if (shown === ARROWS) seen.add(rule);
      update();
    }
    finger = null;
  });
  element.addEventListener('pointercancel', () => {
    finger = null;
  });

  /* ---------- drawing ---------- */

  /* Where the sheet is and, once the things of the world come, the frame of their drawing beside
     it (above it, on a canvas taller than wide). */
  function layout() {
    const edge = 12, words = from('world') ? big(13) + 10 : 0;
    const height = view.height - HEAD;      // under the button to go on
    // beside the sheet, the drawing of the thing has the left half, or a little less on a high canvas, where the
    // sheet can grow; a third on a narrow canvas, where the sheet needs the room
    const tallest = height - 2 * edge - words;      // the largest sheet that the height allows
    const beside = view.width < 700 ? 0.32 * view.width : clamp(view.width - tallest - words - edge, 0.44 * view.width, 0.5 * view.width);
    let side, left, top, frame = null;
    if (!from('world')) {
      side = Math.min(view.width - 2 * edge, height - 2 * edge);
      left = (view.width - side) / 2;
      top = (height - side) / 2;
    } else if (Math.min(height - 2 * edge - words, view.width - beside - words - edge)
      >= Math.min(view.width - 2 * edge - words, 0.66 * height - edge - words)) {
      // beside the sheet or above it: whichever leaves the larger sheet
      side = Math.min(height - 2 * edge - words, view.width - beside - words - edge);
      left = beside + words + (view.width - beside - words - edge - side) / 2;
      top = (height - words - side) / 2;
      frame = { x: beside / 2, y: height / 2, radius: Math.max(0, Math.min(beside / 2, height / 2) - edge) };
    } else {
      const above = 0.34 * height;
      side = Math.min(view.width - 2 * edge - words, height - above - edge - words);
      left = words + (view.width - words - side) / 2;
      top = above + (height - above - words - side) / 2;
      frame = { x: view.width / 2, y: above / 2, radius: Math.max(0, Math.min(view.width / 2, above / 2) - edge) };
    }
    top += HEAD;
    if (frame) frame.y += HEAD;
    return {
      side, left, top, frame,
      at: (x, y) => [left + side * x, top + side * (1 - y)],
      onSheet: (px, py) => [(px - left) / side, 1 - (py - top) / side],
    };
  }

  /* ---------- the hill of stage 8, and its red arrow stamped on the ground ---------- */

  /* Where a place of the ground at a height is on the canvas, for the camera as it is now: from
     the side, as in stage 8, to straight above, where the ground is exactly the sheet. */
  function camera() {
    const { side, left, top } = layout();
    const over = smoothStep(turned);
    const yaw = mix(CAMERA.yaw, 0, over), pitch = mix(CAMERA.pitch, TAU / 4, over);
    const size = side * mix(0.72, 1, over), tall = 0.55 * size * Math.cos(pitch);
    const cos = Math.cos(yaw), sin = Math.sin(yaw), tilt = Math.sin(pitch);
    const centreX = left + side / 2, centreY = top + side / 2 + mix(0.17 * side, 0, over);
    return {
      over, side,
      at: (gx, gy, height = 0) => [
        centreX + size * ((gx - 0.5) * cos - (gy - 0.5) * sin),
        centreY - size * tilt * ((gx - 0.5) * sin + (gy - 0.5) * cos) - tall * height,
      ],
      /* How far on the ground a move of the finger on the canvas is. */
      onGround: (px, py) => [(px * cos - py * sin / tilt) / size, (-px * sin - py * cos / tilt) / size],
    };
  }

  /* The point goes this far on the ground, and its arrow is stamped on the places near it. */
  function movePoint(moveX, moveY) {
    const before = canGoOn(), first = stamped.size === 0;
    point = [clamp(point[0] + moveX, 0.03, 0.97), clamp(point[1] + moveY, 0.03, 0.97)];
    const count = arrowsAcross(layout().side);
    for (let j = 0; j < count; j++) {
      for (let i = 0; i < count; i++) {
        if (Math.hypot((i + 0.5) / count - point[0], (j + 0.5) / count - point[1]) <= BRUSH) stamped.add(i + ',' + j);
      }
    }
    if (first || before !== canGoOn()) update();
  }

  /* An arrow drawn flat on the canvas from one place to another. */
  function flatArrow(from, to, color, width, alpha) {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (long < 2 || alpha <= 0) return;
    const wayX = (to[0] - from[0]) / long, wayY = (to[1] - from[1]) / long, head = Math.min(3.2 * width, 0.5 * long);
    stroke(ctx, { color, width, alpha, cap: 'round', join: 'round' }, () => {
      ctx.moveTo(...from);
      ctx.lineTo(...to);
      ctx.moveTo(to[0] - head * (wayX + 0.6 * wayY), to[1] - head * (wayY - 0.6 * wayX));
      ctx.lineTo(...to);
      ctx.lineTo(to[0] - head * (wayX - 0.6 * wayY), to[1] - head * (wayY + 0.6 * wayX));
    });
  }

  /* The hill seen from where the camera is, the point on it with its red arrow, and on the ground
     the arrows stamped so far: red near the point, grey where the point has left. While the
     camera goes over the hill, the places with no arrow yet get theirs. */
  function drawHill() {
    const { at, over, side } = camera();
    const high = (gx, gy) => hillAt(gx, gy).height;
    // the ground, in the shades it has from above
    for (let j = 0; j < SHADES; j++) {
      for (let i = 0; i < SHADES; i++) {
        const height = high((i + 0.5) / SHADES, (j + 0.5) / SHADES);
        ctx.fillStyle = `rgb(${LOW.map((low, k) => Math.round(low + (HIGH[k] - low) * height)).join()})`;
        ctx.beginPath();
        ctx.moveTo(...at(i / SHADES, j / SHADES));
        ctx.lineTo(...at((i + 1) / SHADES, j / SHADES));
        ctx.lineTo(...at((i + 1) / SHADES, (j + 1) / SHADES));
        ctx.lineTo(...at(i / SHADES, (j + 1) / SHADES));
        ctx.fill();
      }
    }
    // the arrows on the ground
    const count = arrowsAcross(side), step = hillStep(side);
    for (let j = 0; j < count; j++) {
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5) / count, y = (j + 0.5) / count, has = stamped.has(i + ',' + j);
        const [fastX, fastY] = RULES.hill.flow(x, y);
        const near = name() === 'stamp' && Math.hypot(x - point[0], y - point[1]) <= BRUSH;
        flatArrow(at(x, y), at(x + fastX * step, y + fastY * step), near ? GUESS : COLOR.ink, near ? 2.2 : 1.2, has ? (near ? 1 : 0.7) : 0.7 * over);
      }
    }
    // the hill over the ground, as a net; it goes as the camera comes over it
    for (let k = 0; k <= MESH; k++) {
      for (const along of [(u) => [k / MESH, u], (u) => [u, k / MESH]]) {
        stroke(ctx, { color: COLOR.ink, width: 1, alpha: 0.32 * (1 - over), join: 'round' }, () => {
          for (let n = 0; n <= 40; n++) {
            const [gx, gy] = along(n / 40);
            const place = at(gx, gy, high(gx, gy));
            if (n) ctx.lineTo(...place);
            else ctx.moveTo(...place);
          }
        });
      }
    }
    // the point, its red arrow on the hill, and the same arrow fallen flat under it
    const [x, y] = point, { height, alongX, alongY } = hillAt(x, y);
    const [fastX, fastY] = RULES.hill.flow(x, y);
    const toX = x + 2 * fastX * step, toY = y + 2 * fastY * step;
    const rise = (toX - x) * alongX + (toY - y) * alongY;      // along the sheet that touches the hill at the point
    const gone = 1 - over;
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.6 * gone, dash: [3, 4] }, () => {
      ctx.moveTo(...at(x, y, height));
      ctx.lineTo(...at(x, y));
    });
    flatArrow(at(x, y), at(toX, toY), GUESS, 2.6, gone);
    flatArrow(at(x, y, height), at(toX, toY, height + rise), GUESS, 4, gone);
    ctx.save();
    ctx.globalAlpha = gone;
    dot(ctx, ...at(x, y, height), 7, COLOR.ink);
    ctx.restore();
    if (name() === 'stamp' && stamped.size === 0) {
      const beat = pulseAt(time);
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.95 - 0.5 * beat }, () => ctx.arc(...at(x, y, height), 14 + 6 * beat, 0, TAU));
    }
  }

  /* How many arrows the sheet has each way. */
  const arrowsAcross = (side) => (side > 430 ? 17 : 13);
  /* How long one step on the hill follows its arrow, in seconds: so long that the longest step is
     the room between two arrows. The arrows of the hill are drawn as long as that step is. */
  const fastestOnHill = {};
  function hillStep(side) {
    const count = arrowsAcross(side);
    if (!fastestOnHill[count]) {
      let fastest = 1e-9;
      for (let j = 0; j < count; j++) {
        for (let i = 0; i < count; i++) fastest = Math.max(fastest, Math.hypot(...RULES.hill.flow((i + 0.5) / count, (j + 0.5) / count)));
      }
      fastestOnHill[count] = fastest;
    }
    return 0.92 / (count * fastestOnHill[count]);
  }

  /* The ground of the hill seen from above: lighter where it is higher. */
  function drawGround({ side, left, top }) {
    if (fade >= 1) return;
    const each = side / SHADES;
    ctx.save();
    ctx.globalAlpha = 1 - fade;
    for (let j = 0; j < SHADES; j++) {
      for (let i = 0; i < SHADES; i++) {
        const { height } = hillAt((i + 0.5) / SHADES, (j + 0.5) / SHADES);
        ctx.fillStyle = `rgb(${LOW.map((low, k) => Math.round(low + (HIGH[k] - low) * height)).join()})`;
        ctx.fillRect(left + i * each - 0.5, top + side - (j + 1) * each - 0.5, each + 1, each + 1);
      }
    }
    ctx.restore();
  }

  function drawSheet({ side, left, top, at }, withArrows) {
    if (rule === 'hill') drawGround({ side, left, top });
    stroke(ctx, { color: COLOR.ink, width: 1.2, alpha: 0.5, join: 'round' }, () => {
      if (RULES[rule]?.triangle) {
        ctx.moveTo(...at(0, 0));
        ctx.lineTo(...at(1, 0));
        ctx.lineTo(...at(0, 1));
        ctx.closePath();
      } else ctx.rect(left, top, side, side);
    });
    // the arrows: the fastest one is as long as the room between two of them
    const count = arrowsAcross(side), room = side / count;
    const arrows = [];
    let fastest = 1e-9;
    for (let j = 0; j < count; j++) {
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5) / count, y = (j + 0.5) / count;
        if (RULES[rule]?.triangle && x + y > 1) continue;
        const [fastX, fastY] = flow(x, y);
        const fast = Math.hypot(fastX, fastY);
        fastest = Math.max(fastest, fast);
        arrows.push([x, y, fastX, fastY, fast]);
      }
    }
    if (rule === 'comb') fastest = COMB_SPEED;
    if (RULES[rule]?.tame) {
      // a few huge arrows: the longest is drawn as three times the one in the middle of them all
      const sorted = arrows.map((arrow) => arrow[4]).sort((a, b) => a - b);
      fastest = Math.min(fastest, 3 * sorted[sorted.length >> 1]);
    }
    for (const [x, y, fastX, fastY, fast] of withArrows ? arrows : []) {
      const [px, py] = at(x, y);
      // on the hill an arrow is as long as the step along it
      const long = rule === 'hill' ? fast * hillStep(side) * side : 0.92 * room * Math.sqrt(Math.min(1, fast / fastest));
      if (long < 2.5) {
        dot(ctx, px, py, 1.1, 'rgba(244, 239, 230, 0.45)');
        continue;
      }
      const ux = fastX / fast, uy = -fastY / fast;
      const tipX = px + ux * long / 2, tipY = py + uy * long / 2, head = Math.min(4.5, 0.4 * long);
      stroke(ctx, { color: COLOR.ink, width: 1.3, alpha: 0.62, cap: 'round', join: 'round' }, () => {
        ctx.moveTo(px - ux * long / 2, py - uy * long / 2);
        ctx.lineTo(tipX, tipY);
        ctx.moveTo(tipX - head * (ux - 0.7 * uy), tipY - head * (uy + 0.7 * ux));
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(tipX - head * (ux + 0.7 * uy), tipY - head * (uy - 0.7 * ux));
      });
    }
    // what the two sides of the sheet are
    const axes = RULES[rule]?.axes;
    if (axes) {
      const lit = changing();
      label(ctx, t(axes[0]) + ' →', left + side / 2, top + side + 6, { size: 13, align: 'center', base: 'top', alpha: lit === 'x' ? 1 : 0.8, color: lit === 'x' ? GUESS : COLOR.ink });
      ctx.save();
      ctx.translate(left - 6, top + side / 2);
      ctx.rotate(-TAU / 4);
      label(ctx, t(axes[1]) + ' →', 0, 0, { size: 13, align: 'center', base: 'bottom', alpha: lit === 'y' ? 1 : 0.8, color: lit === 'y' ? GUESS : COLOR.ink });
      ctx.restore();
    }
  }

  /* The marks of the thing of the world: dashed lines, points and their words. */
  function drawMarks({ at, side }) {
    const size = 13 * clamp(side / 20 / big(13), 0.72, 1);      // smaller words on a small sheet
    const { lines = [], points = [], words = [] } = MARKS[rule] ?? {};
    for (const places of lines) {
      stroke(ctx, { color: VIOLET, width: 2.4, alpha: 0.95, dash: [7, 5], join: 'round' }, () => {
        places.forEach((place, i) => (i ? ctx.lineTo(...at(...place)) : ctx.moveTo(...at(...place))));
      });
    }
    for (const place of points) {
      stroke(ctx, { color: VIOLET, width: 2.4, alpha: 0.95 }, () => ctx.arc(...at(...place), 9, 0, TAU));
      dot(ctx, ...at(...place), 3, VIOLET);
    }
    for (const [key, x, y] of words) {
      const [px, py] = at(x, y), wide = textWidth(ctx, t(key), size) + 8, tall = big(size) + 4;
      ctx.save();
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = COLOR.bg;
      ctx.fillRect(px - wide / 2, py - tall / 2, wide, tall);
      ctx.restore();
      label(ctx, t(key), px, py, { size, color: VIOLET, align: 'center', base: 'middle', alpha: 1 });
    }
  }

  /* The red arrow at a ball and its two parts: along x in the colour of x of stage 8, along y in
     that of y. On the hill it is as long as one step. */
  function drawParts(ball, at) {
    if (ball.gone) return;
    const { side } = layout();
    const [fastX, fastY] = flow(ball.x, ball.y);
    let long;
    if (rule === 'hill') {
      // as long as one step, or longer where a step is too short for its two parts to be seen
      long = Math.max(hillStep(side), 64 / (side * Math.max(1e-9, Math.hypot(fastX, fastY))));
    } else {
      // of a thing of the world: the fastest arrow of the sheet is a quarter of its side
      let fastest = 1e-9;
      for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) fastest = Math.max(fastest, Math.hypot(...flow((i + 0.5) / 9, (j + 0.5) / 9)));
      long = 0.25 / Math.max(fastest, Math.hypot(fastX, fastY));
    }
    const from = at(ball.x, ball.y), corner = at(ball.x + fastX * long, ball.y), to = at(ball.x + fastX * long, ball.y + fastY * long);
    flatArrow(from, corner, REAL, 3, 1);
    flatArrow(corner, to, VIOLET, 3, 1);
    flatArrow(from, to, GUESS, 3.4, 1);
  }

  function drawBalls({ at }) {
    // the line of the tries, and where each try before began
    const goal = upcoming() ? TRIES[rule][shown - ARROWS] : target(), [left, low] = at(0, 0), [right, high] = at(1, 1);
    if (goal) {
      stroke(ctx, { color: GUESS, width: 2, alpha: 0.75 }, () => {
        if (changing() === 'x') {
          ctx.moveTo(left, at(...goal)[1]);
          ctx.lineTo(right, at(...goal)[1]);
        } else {
          ctx.moveTo(at(...goal)[0], low);
          ctx.lineTo(at(...goal)[0], high);
        }
      });
    }
    for (const { way, color } of past) {
      stroke(ctx, { color, width: 1.8, alpha: 0.4, join: 'round', cap: 'round' }, () => {
        let pen = false;
        for (const place of way) {
          if (place === null) pen = false;
          else if (pen) ctx.lineTo(...at(...place));
          else {
            ctx.moveTo(...at(...place));
            pen = true;
          }
        }
      });
    }
    for (const { way, color } of past.slice(1)) {
      dot(ctx, ...at(...way[0]), 5, COLOR.bg);
      dot(ctx, ...at(...way[0]), 3.5, color);
    }
    // where the reader is asked to let the ball go
    if (ring()) {
      const beat = pulseAt(time);
      stroke(ctx, { color: GUESS, width: 2.6, alpha: 1 - 0.45 * beat }, () => ctx.arc(...at(...ring()), 12 + 6 * beat, 0, TAU));
    }
    for (const ball of balls) {
      stroke(ctx, { color: ball.color, width: 2.2, alpha: 0.9, join: 'round', cap: 'round' }, () => {
        let pen = false;
        for (const place of ball.way) {
          if (place === null) pen = false;
          else if (pen) ctx.lineTo(...at(...place));
          else {
            ctx.moveTo(...at(...place));
            pen = true;
          }
        }
        if (pen) ctx.lineTo(...at(ball.x, ball.y));
      });
      if (name() === 'hill' || (from('world') && shown === PARTS)) drawParts(ball, at);
      // while the reader steps, each step is a straight link with its joints
      if (name() === 'hill' || name() === 'many') for (const place of ball.way) dot(ctx, ...at(...place), 3, ball.color);
    }
    for (const ball of balls) {
      const [px, py] = at(ball.x, ball.y);
      if (rule === 'hill') {
        // the car of the page, seen from above, turned the way its arrow points; where there is
        // no arrow (at the top) it keeps the way it had
        const [fastX, fastY] = flow(ball.x, ball.y);
        if (Math.hypot(fastX, fastY) > 1e-3) ball.heading = Math.atan2(fastX, fastY);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ball.heading ?? 0);
        ctx.scale(0.8, 0.8);
        drawCar(ctx, 0, 0, ball.color);
        ctx.restore();
        continue;
      }
      dot(ctx, px, py, 7.5, COLOR.bg);
      dot(ctx, px, py, 6, ball.color);
    }
  }

  /* Where the planet is around its sun, in radii of the frame of its drawing. */
  function planetAt(ball) {
    const far = RULES[rule].reach(ball.x);
    return [far * Math.cos(around), -far * Math.sin(around)];
  }

  /* The thing itself, where the ball says. */
  function drawThing({ frame }) {
    const ball = balls[0];
    const { x, y, radius } = frame;
    if (RULES[rule].draw) {
      RULES[rule].draw(ctx, frame, ball, { orbit, at: planetAt });
      return;
    }
    if (rule === 'pendulum') {
      const angle = (ball.x - 0.5) * TAU, rod = 0.8 * radius;
      const pivot = [x, y - 0.1 * radius], weight = [pivot[0] + rod * Math.sin(angle), pivot[1] + rod * Math.cos(angle)];
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.75 }, () => {
        ctx.moveTo(...pivot);
        ctx.lineTo(...weight);
      });
      dot(ctx, ...pivot, 3, COLOR.ink);
      dot(ctx, ...weight, 0.11 * radius, ball.color);
      // its speed: along its swing, the way the angle grows
      const fast = 0.9 * radius * (ball.y - 0.5);
      drawSpeed(ctx, ...weight, fast * Math.cos(angle), -fast * Math.sin(angle));
    } else if (rule === 'planets') {
      orbit.draw(ctx, frame, ball.color, 1.6);
      dot(ctx, x, y, 0.09 * radius, REAL);
      const [px, py] = planetAt(ball);
      dot(ctx, x + radius * px, y + radius * py, 0.05 * radius, COLOR.ink);
      // its speed away from its sun
      const far = Math.hypot(px, py) || 1, leaving = 0.6 * radius * (ball.y - 0.5);
      drawSpeed(ctx, x + radius * px, y + radius * py, leaving * px / far, leaving * py / far);
    } else if (rule === 'spring') {
      // a wall at the left, the spring, the weight, on a floor
      const wall = x - 0.85 * radius, weight = x + 0.1 * radius + 0.55 * radius * (ball.x - 0.5) * 2, half = 0.13 * radius;
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.6 }, () => {
        ctx.moveTo(wall, y - 0.3 * radius);
        ctx.lineTo(wall, y + half);
        ctx.lineTo(x + 0.9 * radius, y + half);
      });
      stroke(ctx, { color: COLOR.ink, width: 1.8, alpha: 0.85, join: 'round' }, () => {
        // broken, the spring hangs short from the wall
        const turns = 9, end = ball.gone ? wall + 0.3 * radius : weight - half;
        ctx.moveTo(wall, y);
        for (let i = 0; i < 2 * turns; i++) ctx.lineTo(wall + (end - wall) * (i + 0.5) / (2 * turns), y + (i % 2 ? 0.07 : -0.07) * radius);
        ctx.lineTo(end, y);
      });
      ctx.fillStyle = ball.color;
      ctx.fillRect(weight - half, y - half, 2 * half, 2 * half);
      if (!ball.gone) drawSpeed(ctx, weight, y - half - 8, 0.7 * radius * (ball.y - 0.5), 0);
    } else if (rule === 'skydiver') {
      // the ground, and the one who falls: faster, longer lines of air above
      const floor = y + 0.85 * radius, py = floor - 1.7 * radius * ball.y - 0.04 * radius, fast = 2 * ball.x;
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.6 }, () => {
        ctx.moveTo(x - 0.6 * radius, floor);
        ctx.lineTo(x + 0.6 * radius, floor);
      });
      if (ball.y > 0) {
        stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.55, cap: 'round' }, () => {
          for (const off of [-0.07, 0, 0.07]) {
            ctx.moveTo(x + off * radius, py - 0.07 * radius);
            ctx.lineTo(x + off * radius, py - (0.07 + 0.16 * fast) * radius);
          }
        });
      }
      dot(ctx, x, py, 0.045 * radius, ball.color);
    } else if (rule === 'hares') {
      // the hares, small and pale; the foxes, larger
      const hares = Math.round(FIELD * ball.x), foxes = Math.round(FIELD * ball.y);
      for (let i = 0; i < hares; i++) dot(ctx, x + radius * SPOTS[i][0], y + radius * SPOTS[i][1], 0.03 * radius, 'rgba(244, 239, 230, 0.8)');
      for (let i = 0; i < foxes; i++) dot(ctx, x + radius * SPOTS[FIELD + i][0], y + radius * SPOTS[FIELD + i][1], 0.05 * radius, GUESS);
    } else if (rule === 'heart') {
      // larger the more tension it has
      const size = radius * (0.5 + 0.1 * (ball.x - 0.5) * 5);
      ctx.save();
      ctx.globalAlpha = 1 - 0.75 * clamp(ball.y, 0, 1);      // the more tired, the paler
      ctx.fillStyle = GUESS;
      ctx.beginPath();
      ctx.moveTo(x, y + 0.75 * size);
      ctx.bezierCurveTo(x - 1.5 * size, y - 0.2 * size, x - 0.6 * size, y - 1.05 * size, x, y - 0.4 * size);
      ctx.bezierCurveTo(x + 0.6 * size, y - 1.05 * size, x + 1.5 * size, y - 0.2 * size, x, y + 0.75 * size);
      ctx.fill();
      ctx.restore();
    } else {
      // of a hundred people: the ill, those who have been ill (all who are neither healthy nor ill), the healthy
      const all = PEOPLE * PEOPLE, ill = Math.round(all * ball.y), healthy = Math.min(all - ill, Math.round(all * ball.x));
      const room = 1.5 * radius / PEOPLE;
      ORDER.forEach((person, turn) => {
        const px = x + (person % PEOPLE - (PEOPLE - 1) / 2) * room, py = y + (Math.floor(person / PEOPLE) - (PEOPLE - 1) / 2) * room;
        const over = turn < all - healthy - ill;
        if (over) dot(ctx, px, py, 0.26 * room, 'rgba(205, 200, 122, 0.8)');
        else if (turn < all - healthy) dot(ctx, px, py, 0.34 * room, GUESS);
        else dot(ctx, px, py, 0.26 * room, 'rgba(244, 239, 230, 0.45)');
      });
    }
  }

  function draw(dt) {
    time += dt;
    if (from('bare')) fade = Math.min(1, fade + dt / FADE_SECONDS);
    if (flowing && !closing && (!from('world') || shown >= ARROWS)) flowFor(dt);
    clear(view);
    if (name() === 'above') {
      turned = Math.min(1, turned + dt / TURN_SECONDS);
      if (turned === 1) {
        // the camera is over the hill: the ground is the map, and the car may have its place
        moment = MOMENTS.indexOf('hill');
        update();
      }
    }
    if (name() === 'stamp' || name() === 'above') {
      drawHill();
      return;
    }
    if (closing) {
      if (flowing) flowTogether(dt);
      drawTogether();
      return;
    }
    const where = layout();
    drawSheet(where, !from('world') || shown >= ARROWS);      // until the arrows of a thing come: its sheet with none
    if (from('world') && shown === 0) {
      // the sheet with no ball yet: a ring beats where a touch would put it
      const beat = pulseAt(time);
      stroke(ctx, { color: GUESS, width: 2.6, alpha: 1 - 0.45 * beat }, () => {
        ctx.arc(...where.at(...RULES[rule].start), 12 + 6 * beat, 0, TAU);
      });
    } else {
      if (from('world') && shown >= ARROWS) drawMarks(where);
      drawBalls(where);
    }
    if (where.frame) drawThing(where);
    if ((name() === 'hill' && dropped === 0) || (!flowing && nobodyGoes())) {
      const beat = pulseAt(time);
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
        ctx.arc(...where.at(0.22, 0.26), 12 + 6 * beat, 0, TAU);
      });
    }
  }

  update();
  return { draw, translate: update, done: () => ended, guided: () => !ended };
}
