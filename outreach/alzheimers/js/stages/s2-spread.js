/* Stage 2 · what "to spread" means, step by step: molecules that collide, in two rooms; two glasses and a pipe;
   glasses of different sizes; four in a row; 83 of them; how long they take to get far; and the real brain with the
   spreading term alone, much faster than in the model.
   After the last step, for the reader who asks for them, the maths of it: s2-maths.js. */
import { hideCard, showCard } from "../card.js";
import { Cloud } from "../cloud.js";
import { Crowd } from "../crowd.js";
import { byId, createSteps, numberText, say, sayNote, showKeyIdea, tell, tr } from "../dom.js";
import { Many } from "../many.js";
import { fisherStep, PARAMS } from "../model.js";
import { Vessels } from "../vessels.js";
import setupSpreadMaths from "./s2-maths.js";

const [CROWD, TWO, SIZES, FOUR, MANY, CLOUD, BRAIN] = [0, 1, 2, 3, 4, 5, 6];
const CHAIN_OF_STEP = { [TWO]: "two", [SIZES]: "sizes", [FOUR]: "four" };
const MATHS_STEPS = 6;             // the optional steps after it
const FASTER = 1e6;                // the brain of this stage spreads this many times faster
const DT_FAST = 0.02;              // a shorter step, so that the sum stays stable at that speed
const UNITS_PER_SECOND = 2;        // of the model's time
const FADED = 0.06;                // when even the fullest region is below this, it has been diluted

export default function setup(world) {
  const { regions, volumes, L } = world;
  const caption = byId("s2cap");
  const key = byId("s2key");
  const done = new Set();          // the steps whose idea the reader has seen happen
  const allVolume = volumes.reduce((a, b) => a + b, 0);
  let shown = "idle";              // the state that the caption tells
  let evened = false;              // the two rooms have evened out since they were last emptied
  let conc = new Float64Array(regions.length);
  let time = 0;
  let running = false;
  let active = false;

  const vessels = new Vessels(byId("c2toy"), (state) => {
    if (state === "even" && shown === "flow") finish();
    shown = state;
    write();
  });
  const crowd = new Crowd(byId("c2crowd"), (state) => {
    if (steps.step !== CROWD) return;
    if (state === "even" && shown === "flow") {
      evened = true;
      finish();
    }
    shown = state;
    write();
  });
  const cloud = new Cloud(byId("c2cloud"), (state) => {
    if (steps.step !== CLOUD) return;
    shown = state;
    if (state === "rest") finish();
    write();
  });
  const many = new Many(byId("c2many"), (state) => {
    if (steps.step !== MANY) return;
    if (state === "even" && shown === "flow") finish();
    shown = state;
    write();
  });
  const toys = { [CROWD]: crowd, [TWO]: vessels, [SIZES]: vessels, [FOUR]: vessels, [MANY]: many, [CLOUD]: cloud };
  const brain = world.brain("c2", {
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTurn: hideCard,
    onTap(i, x, y, touch) {
      if (i === null) { hideCard(); return; }
      conc[i] = 1;
      brain.selected = i;
      shown = "flow";
      showCard(regions[i], x, y, { touch });
      run();
    },
  });
  const maths = setupSpreadMaths(() => steps.ready());
  const steps = createSteps("s2", BRAIN, (step) => {
    hideCard();
    running = false;
    shown = "idle";
    evened = false;
    for (const toy of [crowd, vessels, many, cloud]) toy.pause();
    if (step > BRAIN) {
      maths.show(step - BRAIN - 1);
      return;
    }
    maths.hide();
    if (step < BRAIN) {
      if (step === CROWD) crowd.clear();
      else if (step === MANY) many.clear();
      else if (step === CLOUD) cloud.clear();
      else vessels.use(CHAIN_OF_STEP[step]);
      if (active) toys[step].resume();
    } else {
      conc = new Float64Array(regions.length);
      brain.selected = null;
      brain.show(conc);
    }
    write();
  }, MATHS_STEPS);

  function finish() {
    done.add(steps.step);
    steps.ready();
  }

  /* The brain: the spreading term alone, until the protein is too thin to see. */
  function run() {
    write();
    if (running) return;
    running = true;
    let before = performance.now();
    let owed = 0;                  // model time still to be computed
    const tick = (now) => {
      if (!running) return;
      owed += Math.min(0.05, Math.max(0, (now - before) / 1000)) * UNITS_PER_SECOND;
      before = now;
      for (; owed >= DT_FAST; owed -= DT_FAST) {
        conc = fisherStep(L, volumes, conc, { rho: PARAMS.rho * FASTER, alpha: 0 }, DT_FAST);
        time += DT_FAST;
      }
      brain.show(conc, { phase: time * 0.2 });
      if (Math.max(...conc) < FADED && shown === "flow") { shown = "even"; finish(); }
      // it goes on a little after that, until nothing can be seen to change
      if (Math.max(...conc) - evenLevel() < 0.005) running = false;
      write();
      if (running) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* The level of every region if the protein were shared out evenly. Spreading does not change it. */
  function evenLevel() {
    return conc.reduce((sum, c, i) => sum + c * volumes[i], 0) / allVolume;
  }

  function write() {
    const { step } = steps;
    if (steps.extra) return;       // the maths write their own texts
    const particles = step === CROWD || step === CLOUD;
    // those of the 83 glasses and of the brain are always the same: they never go while the reader plays
    tell(caption, tr(`s2c${step}${step === MANY || step === BRAIN ? "idle" : shown}`) || (particles ? "" : tr("s2c1held")));
    // those of the particles are there only while they can be seen to be true, and then always, also on a phone
    showKeyIdea(key, (particles ? shown === "even" || shown === "rest" : done.has(step)) ? tr(`s2k${step}`) : "");
    if (particles) key.classList.remove("seen");
    const lesson = (step === CROWD && evened) || (step === CLOUD && shown === "rest");
    showKeyIdea(byId("s2lesson"), lesson ? tr(`s2lesson${step}`) : "");
    sayNote(byId("s2note"), tr(`s2note${step}`));
    say(byId("s2read"), step === SIZES ? tr("s2total", { n: numberText(vessels.total()) }) : "");
  }

  byId("s2clear").addEventListener("click", () => {
    crowd.clear();
    shown = "idle";
    evened = false;
    crowd.resume();
    write();
  });

  steps.goTo(CROWD);
  return {
    brain,
    enter() {
      active = true;
      steps.onScreen(true);
      if (steps.extra) maths.redraw();
      else if (steps.step < BRAIN) toys[steps.step].resume();
      else if (shown === "flow") run();
      else brain.draw();
    },
    leave() {
      active = false;
      steps.onScreen(false);
      running = false;
      for (const toy of [crowd, vessels, many, cloud]) toy.pause();
      maths.leave();
    },
    translate() { write(); crowd.draw(); vessels.draw(); many.draw(); cloud.draw(); maths.translate(); },
    redraw() { crowd.draw(); vessels.draw(); many.draw(); cloud.draw(); maths.redraw(); },
  };
}
