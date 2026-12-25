/* Stage 5 · the map: how much protein a region has and how well it cleans say how it ends (plane.js); and then the
   whole brain. All its regions begin at the point that the reader lets go. In the model of the report, equation (10),
   nothing passes between regions that have the same, so that they stay together: the point is the 83 of them, and the
   brain has at every moment the colour of the point. */
import { hideCard, showCard } from "../card.js";
import { byId, createSteps, showKeyIdea, tell, tr } from "../dom.js";
import { BRAIN, Plane, RAIN, STAIRS, TRAILS, TWINS } from "../plane.js";
import { lightOf } from "../region.js";

const TRIES = 3;                   // points let go, none of them clean at its end, before the reader is told where to try

export default function setup(world) {
  const { regions } = world;
  const caption = byId("s5cap");
  const key = byId("s5key");
  const ends = new Set();          // the ends of the brain that the reader has seen: ill or not
  let active = false;

  const sceneNow = () => steps.step + TRAILS;      // the first scene of the map is in the stage before

  const change = (state) => {
    const scene = sceneNow();
    if (scene === TRAILS ? plane.bothEnds : scene !== BRAIN && state === "rest") steps.ready();
    write();
  };
  const plane = new Plane(byId("c5map"), change);
  const small = new Plane(byId("c5small"), (state) => {
    if (state === "rest") {
      ends.add(small.lastIll);
      if (ends.size > 1) steps.ready();
    }
    write();
  }, (c, begins) => {
    brain.show(new Float32Array(regions.length).fill(lightOf(c)), { smooth: begins, phase: small.time * 0.8 });
  });
  const brain = world.brain("c5", {
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTap: (i, x, y, touch) => showCard(i === null ? null : regions[i], x, y, { touch }),
    onTurn: hideCard,
  });

  const steps = createSteps("s5", BRAIN - TRAILS, (step) => {
    const scene = step + TRAILS;
    hideCard();
    plane.pause();
    small.pause();
    if (scene < BRAIN) {
      plane.use(scene);
      if (active) plane.resume();
    } else {
      small.use(BRAIN);
      small.beside = 0;
      ends.clear();
      brain.show(new Float64Array(regions.length));
      if (active) small.resume();
    }
    write();
  });

  function write() {
    const scene = sceneNow();
    const { state } = scene === BRAIN ? small : plane;
    if (state === "held") return;       // the words stay as they are: the map must not move under the finger
    let told = state;
    if (scene === TRAILS && state === "rest" && !plane.bothEnds) told = plane.onlyIll >= TRIES ? "hint" : "one";
    if (scene === BRAIN && state === "rest") told = small.lastIll ? "all" : "none";
    if (scene === BRAIN && state === "rest" && ends.size < 2) told += "only";      // where to try
    tell(caption, tr(`s5c${scene}${told}`));
    const idea = {
      [TRAILS]: state === "rest" && plane.bothEnds, [RAIN]: state === "rest", [TWINS]: state === "rest", [STAIRS]: state === "rest",
      [BRAIN]: ends.size > 1 && state === "rest",
    }[scene];
    showKeyIdea(key, idea ? tr(`s5k${scene}`) : "");
    key.classList.remove("seen");
  }

  const show = () => { if (sceneNow() === BRAIN) { small.draw(); brain.draw(); } else plane.draw(); };
  steps.goTo(0);
  return {
    brain,
    enter() {
      active = true;
      steps.onScreen(true);
      if (sceneNow() === BRAIN) small.resume(); else plane.resume();
    },
    leave() {
      active = false;
      steps.onScreen(false);
      plane.pause();
      small.pause();
    },
    translate() { write(); show(); },
    redraw: show,
  };
}
