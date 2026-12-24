/* Stage 3 · what "to multiply" means, and what the two rules do together, step by step: proteins
   that spoil others when they meet; one region that grows; a dish where a drop only multiplies; one where it only spreads; one with both rules;
   and the brain with a switch for each rule.
   On the brain, everything is the model without clearance (Fisher-KPP, eq. 7 of the report), at its own pace. */
import { hideCard, showCard } from "../card.js";
import { byId, createSteps, lessMotion, numberText, say, sayNote, setHighlighted, setPressed, showKeyIdea, tell, tr } from "../dom.js";
import { Dishes } from "../dishes.js";
import { Growth } from "../growth.js";
import { Meetings } from "../meetings.js";
import { DT, PARAMS } from "../model.js";
import { createTimeline } from "../timeline.js";
import { reached, SEED_BRAAK_I } from "./shared.js";

const [MEET, ONE, GROWS, SPREADS, DISH, SWITCHES] = [0, 1, 2, 3, 4, 5];
const UNITS = 30;                  // of the model's time: by then the 83 regions are full
const SECONDS = 7.5;
const DROPS = 0.03;                // how far a drop travels along its fibre in one step of the model
const VERDICT = 12;                // of the model's time: long enough to see what one rule alone does

export default function setup(world) {
  const { regions } = world;
  const caption = byId("s3cap");
  const key = byId("s3key");
  const on = { grow: false, spread: false };
  const seen = new Set();          // the combinations of the switches already watched to their verdict
  let toyDone = false;
  let toyState = "idle";
  let verdict = false;             // the run of the switches has shown what it had to show
  let active = false;

  const growth = new Growth(byId("c3toy"), (state) => {
    if (state === "full" && toyState !== "held") { toyDone = true; steps.ready(); }
    toyState = state;
    if (steps.step === ONE) write();
  });

  let meetState = "idle";
  const meetings = new Meetings(byId("c3meet"), (state) => {
    meetState = state;
    if (steps.step !== MEET) return;
    if (state === "full") steps.ready();
    write();
  });
  const dishesDone = new Set();    // the steps with dishes whose drop has shown what it had to show
  const makeDishes = (step, id, names) => new Dishes(byId(id), names, (state) => {
    if (steps.step !== step) return;
    if (state === "rest" && !dishesDone.has(step)) { dishesDone.add(step); steps.ready(); }
    write();
  });
  const spreads = makeDishes(SPREADS, "c3spreads", ["spread"]);
  const grows = makeDishes(GROWS, "c3grows", ["grow"]);
  const dishes = makeDishes(DISH, "c3dish", ["both", "grow", "spread"]);
  const toys = [meetings, growth, grows, spreads, dishes];        // what each of the first steps plays with

  const brain = world.brain("c3", {
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTap: (i, x, y, touch) => showCard(i === null ? null : regions[i], x, y, { touch }),
    onTurn: hideCard,
  });

  const which = () => (on.grow ? (on.spread ? "both" : "grow") : (on.spread ? "spread" : "none"));

  function concentrations(k) {
    const params = {
      ...PARAMS,
      alpha: on.grow ? PARAMS.alpha : 0,
      rho: on.spread ? PARAMS.rho : 0,
    };
    return world.run(SEED_BRAAK_I, false, params).c[k];
  }

  const timeline = createTimeline("s3", {
    frames: UNITS / DT + 1,
    seconds: SECONDS,
    onFrame(k) {
      if (steps.step < SWITCHES) return;
      const conc = concentrations(k);
      brain.show(conc, { phase: k * DROPS, smooth: fading });
      if (verdict || which() === "none") return;
      if (which() === "both" ? reached(conc) === regions.length : k * DT >= VERDICT) {
        verdict = true;
        seen.add(which());
        if (seen.has("both")) steps.ready();
        write();
      }
    },
  });
  let fading = false;              // the next frame is a jump, not the next moment of a run

  function jump(draw) {
    fading = true;
    draw();
    fading = false;
  }

  const steps = createSteps("s3", SWITCHES, (step) => {
    hideCard();
    for (const toy of toys) toy.pause();
    if (step < SWITCHES) {
      timeline.pause();
      if (active) resumeToy();
    } else {
      verdict = false;
      on.grow = false;
      on.spread = false;
      jump(() => timeline.goTo(0));
    }
    write();
  });

  function resumeToy() {
    toys[steps.step].resume(lessMotion());
  }

  function flip(name) {
    on[name] = !on[name];
    verdict = false;
    if (which() === "none") jump(() => timeline.goTo(0));
    else if (lessMotion()) jump(() => timeline.goTo(UNITS / DT));
    else timeline.start(true);
    write();
  }

  function switchesText() {
    const state = which();
    if (state === "none") return tr("s3c3none");
    if (!verdict) return tr(state === "both" ? "s3c3bothRun" : "s3c3run");
    if (state === "grow" && !seen.has("spread")) return tr("s3c3growNext");
    if (state === "spread" && !seen.has("both")) return tr("s3c3spreadNext");
    return tr(`s3c3${state}`);
  }

  /* The switch to touch next: first what multiplies, then what spreads alone, then both. */
  function nextSwitch() {
    if (steps.step !== SWITCHES || seen.has("both") || (which() !== "none" && !verdict)) return null;
    let goal = { grow: true, spread: true };
    if (!seen.has("grow")) goal = { grow: true, spread: false };
    else if (!seen.has("spread")) goal = { grow: false, spread: true };
    return ["grow", "spread"].find((name) => on[name] !== goal[name]) || null;
  }

  function write() {
    const { step } = steps;
    if (step === MEET) {
      // the two ideas are there while the box is full, each time, also on a phone
      const full = meetState === "full";
      tell(caption, tr(`s3c0${meetState}`));
      showKeyIdea(key, full ? tr("s3k0") : "");
      key.classList.remove("seen");
      showKeyIdea(byId("s3lesson"), full ? tr("s3lesson0") : "");
      sayNote(byId("s3note"), "");
    } else if (step === SPREADS || step === GROWS) {
      tell(caption, step === SPREADS ? tr(`s3dspread${spreads.state}`) : tr(`s3dgrow${grows.state}`));
      showKeyIdea(key, "");
      sayNote(byId("s3note"), "");
    } else if (step === DISH) {
      tell(caption, tr(`s3c2${dishes.state}`));
      showKeyIdea(key, dishesDone.has(DISH) ? tr("s3k2") : "");
      sayNote(byId("s3note"), dishesDone.has(DISH) ? tr("s3note2") : "");
      say(byId("s3dDval"), numberText(dishes.D, 1));
      say(byId("s3dAval"), numberText(dishes.alpha, 1));
    } else if (step === ONE) {
      tell(caption, tr(`s3c1${toyState}`));
      showKeyIdea(key, toyDone ? tr("s3k1") : "");
      sayNote(byId("s3note"), "");
    } else {
      tell(caption, switchesText());
      showKeyIdea(key, seen.has("both") ? tr("s3k3") : "");
      showKeyIdea(byId("s3lesson"), seen.has("both") ? tr("s3lesson5") : "");
      sayNote(byId("s3note"), "");
    }
    const next = nextSwitch();
    for (const name of ["grow", "spread"]) {
      setPressed(byId(`s3${name}`), on[name]);
      setHighlighted(byId(`s3${name}`), next === name);
    }
  }

  byId("s3grow").addEventListener("click", () => flip("grow"));
  byId("s3spread").addEventListener("click", () => flip("spread"));

  // the speed of each rule in the dishes: it counts from now on, or for the next drop
  byId("s3dD").addEventListener("input", (event) => { dishes.D = Number(event.target.value); write(); });
  byId("s3dA").addEventListener("input", (event) => { dishes.alpha = Number(event.target.value); write(); });
  byId("s3dD").value = String(dishes.D);
  byId("s3dA").value = String(dishes.alpha);

  steps.goTo(MEET);
  return {
    brain,
    enter() {
      active = true;
      steps.onScreen(true);
      if (steps.step < SWITCHES) resumeToy(); else timeline.refresh();
    },
    leave() {
      active = false;
      steps.onScreen(false);
      for (const toy of toys) toy.pause();
      timeline.pause();
    },
    translate() { write(); for (const toy of toys) toy.draw(); timeline.refresh(); },
    redraw() { for (const toy of toys) toy.draw(); },
  };
}
