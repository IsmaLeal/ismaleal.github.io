/* Stage 5 · the map: how much protein a region has and how well it cleans say how it ends (plane.js); and then the
   whole brain, with the model of the report, equation (10): the point is what falls on the two regions of the seeds
   and how well all the regions clean at the beginning. */
import { hideCard, showCard } from "../card.js";
import { CHANGE, GROWTH, ROOM } from "../colour.js";
import { byId, createSteps, lessMotion, showKeyIdea, tell, tr } from "../dom.js";
import { createLoop } from "../loop.js";
import { DT, fullStep, PARAMS } from "../model.js";
import { BRAIN, Plane, POINT, RAIN, STAIRS, TRAILS, TWINS } from "../plane.js";
import { reached, SEED_BRAAK_I } from "./shared.js";

const PACE = 7;                    // of the model's time, per second, at the beginning
const FASTER = 2.6;                // seconds in which that pace is multiplied by e: the last regions take very long
const ENOUGH = 260;                // of the model's time: by then, if only the seeds are ill, that is how it stays
const LONGEST = 4000;

export default function setup(world) {
  const { regions, volumes, L } = world;
  const caption = byId("s5cap");
  const key = byId("s5key");
  const ends = new Set();          // the ends of the brain that the reader has seen
  let active = false;
  let now = null;                  // { c, l, time, seconds }: the brain that runs
  let last = null;                 // how the last one ended: "none", "two" or "all"

  const change = (state) => {
    const { step } = steps;
    if (step === POINT ? state === "moved" : step === TRAILS ? plane.bothEnds : step !== BRAIN && state === "rest") steps.ready();
    write();
  };
  const plane = new Plane(byId("c5map"), change);
  const small = new Plane(byId("c5small"), write, (c, l) => {
    now = {
      c: Float64Array.from(regions, (_, i) => (SEED_BRAAK_I.includes(i) ? c : 0)),
      l: new Float64Array(regions.length).fill(l),
      start: l, time: 0, seconds: 0,
    };
    small.startBrain(SEED_BRAAK_I);
    small.track(now.c, now.l);
    brain.marked = SEED_BRAAK_I;
    brain.show(now.c, { smooth: true });
    loop.start();
  });
  const brain = world.brain("c5", {
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTap: (i, x, y, touch) => showCard(i === null ? null : regions[i], x, y, { touch }),
    onTurn: hideCard,
  });

  const loop = createLoop((seconds) => {
    if (!now) return false;
    now.seconds += seconds;
    const units = lessMotion() ? LONGEST : PACE * Math.exp(now.seconds / FASTER) * seconds;
    for (let owed = Math.max(1, Math.round(units / DT)); owed > 0; owed -= 1) {
      fullStep(L, volumes, now);
      now.time += DT;
      small.track(now.c, now.l);
      if (over()) break;
    }
    brain.show(now.c, { phase: now.seconds * 0.8 });
    small.draw();
    if (!over()) return true;
    const count = reached(now.c);
    last = count === 0 ? "none" : count === regions.length ? "all" : "two";
    ends.add(last);
    if (last === "all") brain.marked = [];
    now = null;
    if (ends.size > 1) steps.ready();
    small.mark({ none: ROOM, two: CHANGE, all: GROWTH }[last]);
    return false;
  });

  /* Whether the brain that runs has got to its end. Below the critical cleaning every region falls ill, sooner or
     later; over it only the seeds can. */
  function over() {
    if (now.time > LONGEST) return true;
    const most = Math.max(...now.c);
    if (most < 0.002 && now.start > PARAMS.lcrit) return true;
    if (now.start < PARAMS.lcrit) return reached(now.c) === regions.length || most === 0;
    return now.time > ENOUGH;
  }

  const steps = createSteps("s5", BRAIN, (step) => {
    hideCard();
    plane.pause();
    small.pause();
    loop.stop();
    now = null;
    last = null;
    if (step < BRAIN) {
      plane.use(step);
      if (active) plane.resume();
    } else {
      small.use(BRAIN);
      small.beside = 0;
      brain.marked = SEED_BRAAK_I;
      brain.show(new Float64Array(regions.length));
      if (active) small.resume();
    }
    write();
  });

  function write() {
    const { step } = steps;
    const { state } = step === BRAIN ? small : plane;
    if (state === "held") return;       // the words stay as they are: the map must not move under the finger
    let told = state;
    if (step === TRAILS && state === "rest" && !plane.bothEnds) told = "one";
    if (step === BRAIN && state === "rest") told = last;
    tell(caption, tr(`s5c${step}${told}`));
    const idea = {
      [TRAILS]: state === "rest" && plane.bothEnds, [RAIN]: state === "rest", [TWINS]: state === "rest", [STAIRS]: state === "rest",
      [BRAIN]: ends.size > 1 && state === "rest",
    }[step];
    showKeyIdea(key, idea ? tr(`s5k${step}`) : "");
    key.classList.remove("seen");
  }

  const show = () => { if (steps.step === BRAIN) { small.draw(); brain.draw(); } else plane.draw(); };
  steps.goTo(POINT);
  return {
    brain,
    enter() {
      active = true;
      steps.onScreen(true);
      if (steps.step === BRAIN) { small.resume(); if (now) loop.start(); } else plane.resume();
    },
    leave() {
      active = false;
      steps.onScreen(false);
      plane.pause();
      small.pause();
      loop.stop();
    },
    translate() { write(); show(); },
    redraw: show,
  };
}
