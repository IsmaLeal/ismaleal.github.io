/* Stage 2 · what "to spread" means, step by step: proteins that collide, in two rooms; two glasses and a pipe;
   four in a row, one of them larger; 83 of them, which turn into a dish seen from above; how long they take to get far; and the real brain with the
   spreading term alone, much faster than in the model. */
import { hideCard, showCard } from "../card.js";
import { Cloud } from "../cloud.js";
import { Crowd } from "../crowd.js";
import { byId, createSteps, fold, sayNote, showKeyIdea, tell, tr } from "../dom.js";
import { Many } from "../many.js";
import { fisherStep, PARAMS } from "../model.js";
import { Vessels } from "../vessels.js";

const [CROWD, TWO, FOUR, MANY, CLOUD, BRAIN] = [0, 1, 2, 3, 4, 5];
const CHAIN_OF_STEP = { [TWO]: "two", [FOUR]: "four" };
const MANY_TAPS = 4;
const FASTER = 1e6;                // the brain of this stage spreads this many times faster
const DT_FAST = 0.02;              // a shorter step, so that the sum stays stable at that speed
const UNITS_PER_SECOND = 2;        // of the model's time
const FADED = 0.06;                // when even the fullest region is below this, it has been diluted
const NEARLY = 0.02;               // or when it is this near the level of all the others, after many drops

export default function setup(world) {
  const { regions, volumes, L } = world;
  const caption = byId("s2cap");
  const key = byId("s2key");
  const done = new Set();          // the steps whose idea the reader has seen happen
  const allVolume = volumes.reduce((a, b) => a + b, 0);
  let shown = "idle";              // the state that the caption tells
  let led = false;                 // the first words have been read: what to do in the two rooms is on the screen
  let fromLast = false;            // there was already something in the last of the four when they were let go
  let evened = false;              // the two rooms have evened out since they were last emptied
  let conc = new Float64Array(regions.length);
  let time = 0;
  let running = false;
  let taps = 0;                    // on the brain
  let active = false;

  const vessels = new Vessels(byId("c2toy"), (state) => {
    if (state === "even" && (shown === "flow" || done.has(steps.step))) finish();
    if (state === "flow" && shown !== "flow") fromLast = vessels.levels[vessels.levels.length - 1] > 0.05;
    shown = state;
    write();
  });
  const crowd = new Crowd(byId("c2crowd"), (state) => {
    if (steps.step !== CROWD) return;
    if (state !== "idle") led = true;            // a room touched before the button
    if (state === "even" && shown === "flow") {
      evened = true;
      finish();
    }
    shown = state;
    write();
  });
  const cloud = new Cloud(byId("c2cloud"), byId("s2tag"), (state) => {
    if (steps.step !== CLOUD) return;
    shown = state;
    if (state === "rest") finish();
    write();
  });
  const many = new Many(byId("c2many"), byId("c2dish"), (state) => {
    if (steps.step !== MANY) return;
    if (state === "dish" && many.touched) finish();
    shown = state;
    write();
  });
  const toys = { [CROWD]: crowd, [TWO]: vessels, [FOUR]: vessels, [MANY]: many, [CLOUD]: cloud };
  const brain = world.brain("c2", {
    wider: 1.08,
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTurn: hideCard,
    onTap(i, x, y, touch) {
      if (i === null) { hideCard(); return; }
      conc[i] = 1;
      taps += 1;
      if (taps === MANY_TAPS) finish();         // so many take very long to even out: the way on is open before
      brain.selected = i;
      shown = "flow";
      showCard(regions[i], x, y, { touch });
      run();
    },
  });
  let before = null;               // the step before this one
  const steps = createSteps("s2", BRAIN, (step) => {
    const goesOn = active && before === step - 1;
    before = step;
    hideCard();
    running = false;
    shown = "idle";
    evened = false;
    for (const toy of [crowd, vessels, many, cloud]) toy.pause();
    if (step < BRAIN) {
      if (step === CROWD) { crowd.clear(); led = false; crowd.reminds = false; }
      else if (step === MANY) many.clear();
      else if (step === CLOUD) cloud.clear();
      else vessels.use(CHAIN_OF_STEP[step]);
      if (goesOn && step === TWO) vessels.comeFrom(crowd.now);        // the same proteins, now as a level
      if (goesOn && step === CLOUD) cloud.comeFrom(many.leave());     // the same dish, from much closer
      if (active) toys[step].resume();
    } else {
      conc = new Float64Array(regions.length);
      taps = 0;
      brain.selected = null;
      brain.show(conc);
    }
    write();
  });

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
      if (Math.max(...conc) < Math.max(FADED, evenLevel() + NEARLY) && shown === "flow") { shown = "even"; finish(); }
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
    const particles = step === CROWD || step === CLOUD;
    // that of the brain is always the same, and the 83 glasses have one and their dish another: they never go while
    // the reader plays. What to do on the dish comes when the glasses have turned into it
    const said = { [MANY]: many.turned ? many.state : "idle", [BRAIN]: "idle" }[step] || shown;
    const waits = step === CROWD && !led;
    if (led && !crowd.reminds) { crowd.reminds = true; crowd.draw(); }
    byId("s2go").hidden = !waits;
    byId("s2clear").parentElement.hidden = step !== CROWD || waits;         // nothing to empty yet
    let words = waits ? tr("s2c0idle").split(" | ")[0] : tr(`s2c${step}${said}`) || (particles ? "" : tr("s2c1held"));
    // let go level with the rest, before anything has run: what to do is still what it was
    let todo = said === "even" && !particles && !done.has(step) ? tr(`s2c${step}idle`) : "";
    if (step === FOUR && said === "flow" && fromLast) todo = tr("s2c0flow");
    if (todo) words = `${words.split(" | ")[0]} | ${todo.split(" | ")[1]}`;
    tell(caption, words);
    // those of the particles are there only while they can be seen to be true, and then always, also on a phone;
    // the 83 glasses have none. That of their dish has its place from the moment the dish is there, so that the dish does
    // not move under the finger, and it is seen from the first touch on
    const holds = shown === "even" || shown === "rest";
    showKeyIdea(key, (particles ? holds : step === MANY ? many.state === "dish" : done.has(step)) ? tr(`s2k${step}`) : "");
    key.classList.toggle("waiting", step === MANY && !many.touched);
    if (particles || step === MANY) key.classList.remove("seen");
    const lesson = (step === CROWD && evened) || (step === CLOUD && shown === "rest");
    showKeyIdea(byId("s2lesson"), lesson ? tr(`s2lesson${step}`) : "");
    sayNote(byId("s2note"), tr(`s2note${step}`));
  }

  byId("s2go").addEventListener("click", () => {
    led = true;
    fold(byId("s2"), true);
    write();
  });
  byId("s2clear").addEventListener("click", () => {
    crowd.clear();
    shown = "idle";
    evened = false;
    crowd.resume();
    write();
  });

  const own = () => ({ [MANY]: [many, many.dish], [BRAIN]: [] })[steps.step] || [toys[steps.step]];
  steps.undoes({
    figures: own,
    leave: ["chosen"],
    get: () => ({ led, conc, taps, fromLast, evened, selected: brain.selected, quiet: { shown, seen: done.has(steps.step) } }),
    set(kept) {
      ({ led, conc, taps, fromLast, evened } = kept);
      shown = kept.quiet.shown;
      if (!kept.quiet.seen) done.delete(steps.step);
      hideCard();
      if (steps.step === BRAIN) {
        running = false;
        brain.selected = kept.selected;
        brain.show(conc);
        if (active && shown === "flow") run();
      } else {
        if (!led) crowd.reminds = false;
        if (active) toys[steps.step].resume();
      }
      write();
    },
  });

  steps.goTo(CROWD);
  return {
    brain,
    enter() {
      active = true;
      steps.onScreen(true);
      if (steps.step < BRAIN) toys[steps.step].resume();
      else if (shown === "flow") run();
      else brain.draw();
    },
    leave() {
      active = false;
      steps.onScreen(false);
      running = false;
      for (const toy of [crowd, vessels, many, cloud]) toy.pause();
    },
    translate() { write(); crowd.draw(); vessels.draw(); many.draw(); cloud.draw(); },
    redraw() { crowd.draw(); vessels.draw(); many.draw(); cloud.draw(); },
  };
}
