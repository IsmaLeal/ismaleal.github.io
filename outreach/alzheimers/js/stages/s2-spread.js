/* Stage 2 · what "to spread" means, step by step: molecules that collide, in two rooms; two glasses and a pipe;
   glasses of different sizes; four in a row; how far the marked ones get among others; and the real brain with the
   spreading term alone, much faster than in the model.
   After the last step, for the reader who asks for them, the maths of it: s2-maths.js. */
import { hideCard, showCard } from "../card.js";
import { Cloud } from "../cloud.js";
import { Crowd } from "../crowd.js";
import { byId, createSteps, numberText, say, sayNote, showKeyIdea, tell, tr } from "../dom.js";
import { fisherStep, PARAMS } from "../model.js";
import { Vessels } from "../vessels.js";
import setupSpreadMaths from "./s2-maths.js";

const [CROWD, TWO, SIZES, FOUR, CLOUD, BRAIN] = [0, 1, 2, 3, 4, 5];
const CHAIN_OF_STEP = { [TWO]: "two", [SIZES]: "sizes", [FOUR]: "four" };
const MATHS_STEPS = 6;             // the optional steps after it
const FASTER = 1e6;                // the brain of this stage spreads this many times faster (s2note5 says so)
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
  const toys = { [CROWD]: crowd, [TWO]: vessels, [SIZES]: vessels, [FOUR]: vessels, [CLOUD]: cloud };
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
    for (const toy of [crowd, vessels, cloud]) toy.pause();
    if (step > BRAIN) {
      maths.show(step - BRAIN - 1);
      return;
    }
    maths.hide();
    if (step < BRAIN) {
      if (step === CROWD) crowd.clear();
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
    tell(caption, tr(`s2c${step}${shown}`, {
      a: numberText(cloud.reached[0] || 0, 1), b: numberText(cloud.reached[1] || 0, 1), c: numberText(cloud.reached[2] || 0, 1),
    }) || (step === CROWD ? "" : tr("s2c1held")));
    // that of the two rooms is there only while they are even, and then always, also on a phone
    showKeyIdea(key, (step === CROWD ? shown === "even" : done.has(step)) ? tr(`s2k${step}`) : "");
    if (step === CROWD) key.classList.remove("seen");
    showKeyIdea(byId("s2lesson"), step === CROWD && evened ? tr("s2lesson") : "");
    sayNote(byId("s2note"), step === CROWD ? "" : tr(`s2note${step}`) || tr("s2note"));
    let readout = "";
    if (step === SIZES) readout = tr("s2total", { n: numberText(vessels.total()) });
    if (step === BRAIN && shown !== "idle") {
      readout = tr("s2most", { max: numberText(Math.max(...conc)), even: numberText(evenLevel(), 3) });
    }
    say(byId("s2read"), readout);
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
      for (const toy of [crowd, vessels, cloud]) toy.pause();
      maths.leave();
    },
    translate() { write(); crowd.draw(); vessels.draw(); cloud.draw(); maths.translate(); },
    redraw() { crowd.draw(); vessels.draw(); cloud.draw(); maths.redraw(); },
  };
}
