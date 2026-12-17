/* Stage 2 · what "to spread" means, step by step: two glasses and a pipe; glasses of different sizes; four in
   a row; and the real brain with the spreading term alone, much faster than in the model.
   After the last step, for the reader who asks for them, the maths of it: s2-maths.js. */
import { hideCard, showCard } from "../card.js";
import { byId, createSteps, numberText, say, showKeyIdea, tr } from "../dom.js";
import { fisherStep, PARAMS } from "../model.js";
import { Vessels } from "../vessels.js";
import setupSpreadMaths from "./s2-maths.js";

const CHAIN_OF_STEP = ["two", "sizes", "four"];
const BRAIN_STEP = 3;
const MATHS_STEPS = 6;             // the optional steps after it
const FASTER = 1e6;                // the brain of this stage spreads this many times faster (s2note3 says so)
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
  let conc = new Float64Array(regions.length);
  let time = 0;
  let running = false;
  let active = false;

  const vessels = new Vessels(byId("c2toy"), (state) => {
    if (state === "even" && shown === "flow") finish();
    shown = state;
    write();
  });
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
  const steps = createSteps("s2", BRAIN_STEP, (step) => {
    hideCard();
    running = false;
    shown = "idle";
    if (step > BRAIN_STEP) {
      vessels.pause();
      maths.show(step - BRAIN_STEP - 1);
      return;
    }
    maths.hide();
    if (step < BRAIN_STEP) {
      vessels.use(CHAIN_OF_STEP[step]);
      if (active) vessels.resume();
    } else {
      vessels.pause();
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
    say(caption, tr(`s2c${step}${shown}`) || tr("s2c0held"));
    showKeyIdea(key, done.has(step) ? tr(`s2k${step}`) : "");
    say(byId("s2note"), tr(step === BRAIN_STEP ? "s2note3" : "s2note"));
    let readout = "";
    if (step === 1) readout = tr("s2total", { n: numberText(vessels.total()) });
    if (step === BRAIN_STEP && shown !== "idle") {
      readout = tr("s2most", { max: numberText(Math.max(...conc)), even: numberText(evenLevel(), 3) });
    }
    say(byId("s2read"), readout);
  }

  steps.goTo(0);
  return {
    brain,
    enter() {
      active = true;
      if (steps.extra) maths.redraw();
      else if (steps.step < BRAIN_STEP) vessels.resume();
      else if (shown === "flow") run();
      else brain.draw();
    },
    leave() {
      active = false;
      running = false;
      vessels.pause();
      maths.leave();
    },
    translate() { write(); vessels.draw(); maths.translate(); },
    redraw() { vessels.draw(); maths.redraw(); },
  };
}
