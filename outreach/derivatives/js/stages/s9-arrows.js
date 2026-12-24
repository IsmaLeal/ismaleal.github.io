/* Stage 9 · an arrow at every place. A square sheet with a little arrow at every place: the
   arrow says how whatever is there changes. A ball left on the sheet follows the arrow under it.
   One thing more at each press of "go on":
     hill     the arrows of a hill seen from above (each points to where the climb is steepest);
              the reader taps to drop balls, and each press of "one step" moves every ball one
              rule of three along its arrow
     flow     a button starts and stops the balls flowing: very many very small steps
     comb     the arrows lie flat, and the reader combs them with a finger; a tap drops a ball
     world    the arrows of a pendulum, of a planet and of an epidemic, one button each. One ball,
              which the reader puts anywhere; beside the sheet the thing itself, where the ball says
     end      the same, and the last sentence
   Nothing moves unless the reader has pressed the button that starts the flow. */
import { TAU, clamp } from '../math.js';
import { byId, createLead, pointerPosition, say, setVisible } from '../dom.js';
import { COLOR, GUESS, REAL, big, clear, dot, label, openCanvas, pulseAt, stroke } from '../draw.js';
import { t } from '../i18n.js';
import { createTrail } from '../scenes/trail.js';
import { hillAt } from './s8-hill.js';

const MOMENTS = ['hill', 'flow', 'comb', 'world', 'end'];
const VIOLET = '#E1AFED';       // --a3 of ../../outreach.css
const BALL_COLORS = [REAL, GUESS, COLOR.ink, VIOLET];
const LOW = [0, 33, 71], HIGH = [70, 104, 150];      // the hill from above: low and high ground
const SHADES = 28;              // squares of ground each way
const STEP_SECONDS = 0.45;      // how long one step of "one step" follows its arrow
const SMALL = 0.008;            // seconds: the longest step while the balls flow
const STEPS_ENOUGH = 3;         // steps the reader must take before going on
const COMB_NODES = 25;          // the arrows the reader combs are kept at this many places each way
const COMB_REACH = 0.17;        // of the side of the sheet: how wide the finger combs
const COMB_SPEED = 0.22;        // sides of the sheet per second: how fast a ball goes over combed arrows
const COMB_ENOUGH = 0.5;        // sides of the sheet the reader must comb before going on
const TAP = 8;                  // px: a finger that moves less than this has tapped
const MOST_BALLS = 40;
const TRAIL = 700;              // places kept of the way of a ball
const APART = 0.004;            // of the side: a ball that has moved this far adds a place to its way

/* ---------- the arrows of the world ----------
   Each rule gives how fast a ball at (x, y) of the sheet moves, in sides of the sheet per second.
   x goes from 0 at the left to 1 at the right, y from 0 at the bottom to 1 at the top. */
const CATCH = 3.2, HEAL = 0.8;                 // the epidemic: S' = −B S I, I' = B S I − G I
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
  },
  /* An epidemic: x is the part of the people who are healthy, y the part who are ill. The two
     parts cannot be more than everybody: the sheet is the triangle under its diagonal. */
  epidemic: {
    axes: ['s9healthy', 's9ill'],
    start: [0.96, 0.04],
    flow: (x, y) => [0.45 * -CATCH * x * y, 0.45 * (CATCH * x * y - HEAL * y)],
    triangle: true,
  },
};
const WORLD = ['pendulum', 'planets', 'epidemic'];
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
  const tried = new Set();      // the rules of the world the reader has chosen
  let finger = null;            // { at, from, moved }: a finger on the sheet
  let around = 0;               // the angle of the planet around its sun
  let orbit = createTrail(260);
  let time = 0;

  const name = () => MOMENTS[moment];
  const from = (other) => moment >= MOMENTS.indexOf(other);
  const canGoOn = () => (name() === 'hill' ? steps >= STEPS_ENOUGH
    : name() === 'flow' ? flowed
      : name() === 'comb' ? combed >= COMB_ENOUGH && dropped > 0
        : name() === 'world' ? tried.size === WORLD.length : false);

  function update() {
    setVisible(stepButton, name() === 'hill');
    setVisible(playButton, from('flow'));
    for (const key of WORLD) {
      setVisible(ruleButtons[key], from('world'));
      ruleButtons[key].setAttribute('aria-pressed', rule === key ? 'true' : 'false');
    }
    setVisible(nextButton, canGoOn());
    playButton.textContent = flowing ? '❚❚' : '▶';
    lead(canGoOn() ? nextButton
      : name() === 'hill' && balls.length > 0 ? stepButton
        : name() === 'flow' ? playButton
          : from('world') && !flowing ? playButton : undefined);
    say(line, 's9' + (name() === 'hill' && dropped === 0 ? 'hill0' : name()));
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
    ball.x = clamp(ball.x, 0, 1);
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
      for (let i = 0; i < count; i++) {
        const [fastX, fastY] = flow(ball.x, ball.y);
        const [midX, midY] = flow(ball.x + fastX * each / 2, ball.y + fastY * each / 2);
        const at = [ball.x, ball.y];
        ball.x += midX * each;
        ball.y += midY * each;
        keepOn(ball);
        if (rule === 'planets') around += 1.3 * each / (NEAR + SPAN * at[0]) ** 2;
        const last = ball.way[ball.way.length - 1];
        if (last === null || Math.hypot(ball.x - last[0], ball.y - last[1]) > APART) {
          ball.way.push([ball.x, ball.y]);
          if (ball.way.length > TRAIL) ball.way.shift();
        }
      }
    }
    if (rule === 'planets' && balls.length > 0) orbit.add(...planetAt(balls[0]));
  }

  /* The arrows of one of the things of the world, with its one ball. */
  function choose(key) {
    rule = key;
    tried.add(key);
    balls = [];
    drop(...RULES[key].start);
    around = 0;
    orbit = createTrail(260);
  }

  /* ---------- the buttons ---------- */

  stepButton.addEventListener('click', () => {
    if (balls.length === 0) return;
    for (const ball of balls) stepBall(ball, STEP_SECONDS, true);
    steps++;
    update();
  });
  playButton.addEventListener('click', () => {
    flowing = !flowing;
    flowed = true;
    update();
  });
  for (const key of WORLD) {
    ruleButtons[key].addEventListener('click', () => {
      choose(key);
      update();
    });
  }
  nextButton.addEventListener('click', () => {
    if (!canGoOn()) return;
    moment++;
    if (name() === 'comb') {
      rule = 'comb';
      balls = [];
      dropped = 0;
    }
    if (name() === 'world') choose(WORLD[0]);
    update();
  });

  /* ---------- the finger ---------- */

  element.addEventListener('pointerdown', (event) => {
    const at = pointerPosition(element, event);
    const place = layout().onSheet(...at);
    if (!inside(...place)) return;
    finger = { at, from: at, moved: 0, ball: null };
    if (from('world')) {
      // the one ball goes under the finger
      finger.ball = balls[0];
      putBall(place);
    }
    element.setPointerCapture?.(event.pointerId);
  });
  function putBall([x, y]) {
    const ball = balls[0];
    ball.x = x;
    ball.y = y;
    keepOn(ball);
    ball.way = [[ball.x, ball.y]];
    orbit = createTrail(260);
  }
  element.addEventListener('pointermove', (event) => {
    if (finger === null) return;
    const now = pointerPosition(element, event);
    const { onSheet } = layout();
    finger.moved += Math.hypot(now[0] - finger.at[0], now[1] - finger.at[1]);
    if (finger.ball) putBall(onSheet(...now));
    else if (name() === 'comb' && finger.moved > TAP) {
      const before = canGoOn();
      combArrows(onSheet(...finger.at), onSheet(...now));
      if (before !== canGoOn()) update();
    }
    finger.at = now;
  });
  element.addEventListener('pointerup', () => {
    if (finger === null) return;
    // a tap leaves a ball
    if (!finger.ball && finger.moved <= TAP) {
      drop(...layout().onSheet(...finger.from));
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
    let side, left, top, frame = null;
    if (!from('world')) {
      side = Math.min(view.width - 2 * edge, view.height - 2 * edge);
      left = (view.width - side) / 2;
      top = (view.height - side) / 2;
    } else if (view.width > 1.2 * view.height) {
      side = Math.min(view.height - 2 * edge - words, view.width / 2 - words - edge);
      left = view.width / 2 + words + (view.width / 2 - words - edge - side) / 2;
      top = (view.height - words - side) / 2;
      frame = { x: view.width / 4, y: view.height / 2, radius: Math.min(view.width / 4, view.height / 2) - edge };
    } else {
      const above = 0.34 * view.height;
      side = Math.min(view.width - 2 * edge - words, view.height - above - edge - words);
      left = words + (view.width - words - side) / 2;
      top = above + (view.height - above - words - side) / 2;
      frame = { x: view.width / 2, y: above / 2, radius: Math.min(view.width / 2, above / 2) - edge };
    }
    return {
      side, left, top, frame,
      at: (x, y) => [left + side * x, top + side * (1 - y)],
      onSheet: (px, py) => [(px - left) / side, 1 - (py - top) / side],
    };
  }

  /* The ground of the hill seen from above: lighter where it is higher. */
  function drawGround({ side, left, top }) {
    const each = side / SHADES;
    for (let j = 0; j < SHADES; j++) {
      for (let i = 0; i < SHADES; i++) {
        const { height } = hillAt((i + 0.5) / SHADES, (j + 0.5) / SHADES);
        ctx.fillStyle = `rgb(${LOW.map((low, k) => Math.round(low + (HIGH[k] - low) * height)).join()})`;
        ctx.fillRect(left + i * each - 0.5, top + side - (j + 1) * each - 0.5, each + 1, each + 1);
      }
    }
  }

  function drawSheet({ side, left, top, at }) {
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
    const count = side > 430 ? 17 : 13, room = side / count;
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
    for (const [x, y, fastX, fastY, fast] of arrows) {
      const [px, py] = at(x, y);
      const long = 0.92 * room * Math.sqrt(Math.min(1, fast / fastest));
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
      label(ctx, t(axes[0]) + ' →', left + side / 2, top + side + 6, { size: 13, align: 'center', base: 'top', alpha: 0.8 });
      ctx.save();
      ctx.translate(left - 6, top + side / 2);
      ctx.rotate(-TAU / 4);
      label(ctx, t(axes[1]) + ' →', 0, 0, { size: 13, align: 'center', base: 'bottom', alpha: 0.8 });
      ctx.restore();
    }
  }

  function drawBalls({ at }) {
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
      // while the reader steps, each step is a straight link with its joints
      if (name() === 'hill') for (const place of ball.way) dot(ctx, ...at(...place), 3, ball.color);
    }
    for (const ball of balls) {
      const [px, py] = at(ball.x, ball.y);
      dot(ctx, px, py, 7.5, COLOR.bg);
      dot(ctx, px, py, 6, ball.color);
    }
  }

  /* Where the planet is around its sun, in radii of the frame of its drawing. */
  function planetAt(ball) {
    const far = (NEAR + SPAN * ball.x) / (NEAR + SPAN) * 0.95;
    return [far * Math.cos(around), -far * Math.sin(around)];
  }

  /* The thing itself, where the ball says. */
  function drawThing({ frame }) {
    const ball = balls[0];
    const { x, y, radius } = frame;
    if (rule === 'pendulum') {
      const angle = (ball.x - 0.5) * TAU, rod = 0.8 * radius;
      const pivot = [x, y - 0.1 * radius], weight = [pivot[0] + rod * Math.sin(angle), pivot[1] + rod * Math.cos(angle)];
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.75 }, () => {
        ctx.moveTo(...pivot);
        ctx.lineTo(...weight);
      });
      dot(ctx, ...pivot, 3, COLOR.ink);
      dot(ctx, ...weight, 0.11 * radius, ball.color);
    } else if (rule === 'planets') {
      orbit.draw(ctx, frame, ball.color, 1.6);
      dot(ctx, x, y, 0.09 * radius, REAL);
      const [px, py] = planetAt(ball);
      dot(ctx, x + radius * px, y + radius * py, 0.05 * radius, COLOR.ink);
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
    if (flowing) flowFor(dt);
    clear(view);
    const where = layout();
    drawSheet(where);
    drawBalls(where);
    if (where.frame) drawThing(where);
    if (name() === 'hill' && dropped === 0) {
      const beat = pulseAt(time);
      stroke(ctx, { color: COLOR.ink, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
        ctx.arc(...where.at(0.22, 0.26), 12 + 6 * beat, 0, TAU);
      });
    }
  }

  update();
  return { draw, translate: update, done: () => name() === 'end', guided: () => name() !== 'end' };
}
