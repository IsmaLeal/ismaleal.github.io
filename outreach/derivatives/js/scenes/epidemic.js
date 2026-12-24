/* An epidemic: tiny people walk about the screen, and the SIR model decides how many of them are
   healthy, ill and immune at each moment. With S, I and R the parts of the people in each state,
     S_t = −B S I        the healthy catch it from the ill
     I_t = B S I − G I   the ill get over it
     R_t = G I           and are immune
   stepped with Euler's method. The model gives the counts; the people who change are the ones it
   would be in a street: the healthy person nearest to an ill one falls ill, and whoever has been
   ill the longest gets over it. When nobody is ill any more, immunity wears off, and somebody
   falls ill again. The reader's finger makes the nearest healthy person ill. */
import { TAU, clamp } from '../math.js';
import { TICK } from './time.js';

const CATCH = 1.7;             // B, per second
const HEAL = 0.36;             // G, per second
const FORGET = 0.3;            // the part of the immune who lose their immunity in a second, with nobody ill
const HEALTHY_AGAIN = 0.8;     // the part of healthy people at which somebody falls ill again
const ROOM = 34;               // px between people, at least
const MOST = 480;              // people, at most
const HEIGHT = 0.42;           // of a person, in times the room between people
const SPEED = 0.55;            // of a healthy person, in rooms per second; an ill one walks at half of it
const TURN = 1.6;              // how much a person can turn in a second, in radians
const FINGER_REACH = 2.2;      // how far from the finger a person can be and fall ill, in rooms
const STATES = [
  { color: '#F4EFE6', opacity: 0.5 },      // healthy
  { color: '#FEAC9E', opacity: 1 },        // ill
  { color: '#CDC87A', opacity: 0.85 },     // immune
];
const [HEALTHY, ILL, IMMUNE] = [0, 1, 2];

export function createEpidemic() {
  let frame = null;
  let people = [];           // each: { x, y, heading, walked, state, since }
  let room = ROOM;
  let healthyPart = 1;       // S
  let illPart = 0;           // I
  let immunePart = 0;        // R
  let seconds = 0;
  const count = [0, 0, 0];   // people in each state

  function become(person, state) {
    count[person.state]--;
    count[state]++;
    person.state = state;
    person.since = seconds;
  }

  /* The person in this state for whom `measure` is smallest. */
  function pick(state, measure) {
    let best = null;
    let least = Infinity;
    for (const person of people) {
      if (person.state !== state) continue;
      const value = measure(person);
      if (value < least) [best, least] = [person, value];
    }
    return best;
  }

  const distanceTo = (x, y) => (person) => Math.hypot(person.x - x, person.y - y);

  /* One person falls ill by the model's count: the healthy one nearest to an ill one. */
  function infectNearest() {
    const ill = people.filter((person) => person.state === ILL);
    const next = pick(HEALTHY, (person) => Math.min(...ill.map((other) => Math.hypot(person.x - other.x, person.y - other.y))));
    become(next, ILL);
  }

  /* Somebody falls ill out of the model's count, which is then told. */
  function startWith(person) {
    become(person, ILL);
    healthyPart = Math.max(0, healthyPart - 1 / people.length);
    illPart += 1 / people.length;
  }

  function stepModel() {
    if (illPart === 0) {
      const forgotten = FORGET * immunePart * TICK;
      immunePart -= forgotten;
      healthyPart += forgotten;
      if (healthyPart > HEALTHY_AGAIN && count[HEALTHY] > 0) {
        const angle = TAU * Math.random();
        const away = 0.8 * frame.radius * Math.sqrt(Math.random());
        startWith(pick(HEALTHY, distanceTo(frame.x + away * Math.cos(angle), frame.y + away * Math.sin(angle))));
      }
      return;
    }
    const caught = CATCH * healthyPart * illPart * TICK;
    const healed = HEAL * illPart * TICK;
    healthyPart -= caught;
    illPart += caught - healed;
    immunePart += healed;
    if (illPart * people.length < 0.5) {       // less than half a person: nobody
      immunePart += illPart;
      illPart = 0;
    }
  }

  /* Makes the people agree with the counts of the model. */
  function matchPeople() {
    const ill = illPart === 0 ? 0 : Math.max(1, Math.round(illPart * people.length));
    while (count[ILL] < ill && count[HEALTHY] > 0 && count[ILL] > 0) infectNearest();
    while (count[ILL] > ill) become(pick(ILL, (person) => person.since), IMMUNE);
    const immune = Math.round(immunePart * people.length);
    while (count[IMMUNE] > immune) become(pick(IMMUNE, (person) => person.since), HEALTHY);
  }

  function walk(person) {
    const speed = (person.state === ILL ? 0.5 : 1) * SPEED * room;
    person.heading += TURN * (Math.random() - 0.5) * 2 * Math.sqrt(TICK);
    person.x += speed * Math.cos(person.heading) * TICK;
    person.y += speed * Math.sin(person.heading) * TICK;
    person.walked += speed * TICK;
    // at an edge of the screen a person turns back
    if (person.x < 0 || person.x > frame.width) person.heading = Math.PI - person.heading;
    if (person.y < 0 || person.y > frame.height) person.heading = -person.heading;
    person.x = clamp(person.x, 0, frame.width);
    person.y = clamp(person.y, 0, frame.height);
  }

  function tick() {
    seconds += TICK;
    stepModel();
    matchPeople();
    people.forEach(walk);
  }

  /* The lines of a person whose feet are at (x, y): body, two legs that swing as the person walks,
     two arms. Then the head, as a circle of its own path. */
  function traceBody(ctx, { x, y, walked }, height) {
    const swing = Math.sin(walked / (0.32 * height));
    const hip = y - 0.42 * height;
    const neck = y - 0.74 * height;
    ctx.moveTo(x, neck);
    ctx.lineTo(x, hip);
    ctx.lineTo(x + 0.2 * height * swing, y);
    ctx.moveTo(x, hip);
    ctx.lineTo(x - 0.2 * height * swing, y);
    ctx.moveTo(x - 0.17 * height * swing, hip - 0.04 * height);
    ctx.lineTo(x, neck + 0.06 * height);
    ctx.lineTo(x + 0.17 * height * swing, hip - 0.04 * height);
  }

  function traceHead(ctx, { x, y }, height) {
    const radius = 0.14 * height;
    ctx.moveTo(x + radius, y - 0.88 * height);
    ctx.arc(x, y - 0.88 * height, radius, 0, TAU);
  }

  return {
    name: 'epidemic',

    start(newFrame) {
      frame = newFrame;
      room = Math.max(ROOM, Math.sqrt(frame.width * frame.height / MOST));
      const many = Math.round(frame.width * frame.height / room ** 2);
      people = Array.from({ length: many }, () => ({
        x: frame.width * Math.random(),
        y: frame.height * Math.random(),
        heading: TAU * Math.random(),
        walked: room * Math.random(),
        state: HEALTHY,
        since: 0,
      }));
      count[HEALTHY] = many;
      count[ILL] = 0;
      count[IMMUNE] = 0;
      [healthyPart, illPart, immunePart] = [1, 0, 0];
      seconds = 0;
      startWith(pick(HEALTHY, distanceTo(frame.x, frame.y)));
    },

    tick,

    draw(ctx) {
      const height = HEIGHT * room;
      ctx.save();
      ctx.lineWidth = Math.max(1.3, 0.09 * height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      STATES.forEach(({ color, opacity }, state) => {
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.globalAlpha = opacity;
        ctx.beginPath();
        for (const person of people) if (person.state === state) traceBody(ctx, person, height);
        ctx.stroke();
        ctx.beginPath();
        for (const person of people) if (person.state === state) traceHead(ctx, person, height);
        ctx.fill();
      });
      ctx.restore();
    },

    press(px, py) {
      const near = pick(HEALTHY, distanceTo(px, py));
      if (near && Math.hypot(near.x - px, near.y - py) < FINGER_REACH * room) startWith(near);
    },

    drag(px, py) {
      this.press(px, py);
    },

    release() {},
  };
}
