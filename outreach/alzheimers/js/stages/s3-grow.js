/* Stage 3 · what "to multiply" means, and what the two rules do together, step by step: proteins
   that spoil others when they meet; one region that grows; a dish where a drop only spreads; one where it only multiplies; one with both rules;
   the brain with a switch for each rule; and the equation, whose pieces light what they do.
   On the brain, everything is the model without clearance (Fisher-KPP, eq. 7 of the report), at its own pace.
   After the last step, for the reader who asks for them, the maths of it: s3-maths.js. */
import { hideCard, showCard } from "../card.js";
import { CHANGE, GROWTH, ROOM, SPREAD } from "../colour.js";
import { byId, createSteps, lessMotion, numberText, say, sayNote, setHighlighted, setPressed, showKeyIdea, tell, tr } from "../dom.js";
import { Dishes } from "../dishes.js";
import { Growth } from "../growth.js";
import { Meetings } from "../meetings.js";
import { DT, fisherTerms, PARAMS } from "../model.js";
import { createTimeline } from "../timeline.js";
import setupGrowthMaths from "./s3-maths.js";
import { reached, reachedText, SEED_BRAAK_I } from "./shared.js";

const [MEET, ONE, SPREADS, GROWS, DISH, SWITCHES, EQUATION] = [0, 1, 2, 3, 4, 5, 6];
const MATHS_STEPS = 7;             // the optional steps after the equation
const UNITS = 30;                  // of the model's time: by then the 83 regions are full
const SECONDS = 7.5;
const DROPS = 0.03;                // how far a drop travels along its fibre in one step of the model
const VERDICT = 12;                // of the model's time: long enough to see what one rule alone does
const FRONT = 11;                  // when the wave is half way: where the equation begins
const PIECES = ["change", "spread", "grow", "room"];
const COLOURS = { change: CHANGE, spread: SPREAD, grow: GROWTH, room: ROOM };
const FASTEST = PARAMS.alpha / 4;  // the largest growth, at c = 1/2

export default function setup(world) {
  const { regions, volumes, L } = world;
  const caption = byId("s3cap");
  const key = byId("s3key");
  const on = { grow: false, spread: false };
  const seen = new Set();          // the combinations of the switches already watched to their verdict
  const touched = new Set();       // the pieces of the equation already touched
  let piece = null;
  let toyDone = false;
  let toyState = "idle";
  let verdict = false;             // the run of the switches has shown what it had to show
  let active = false;
  let strongest = 0;               // the largest spreading term of the whole run

  const growth = new Growth(byId("c3toy"), (state, level) => {
    if (state === "full" && toyState !== "held") { toyDone = true; steps.ready(); }
    toyState = state;
    if (state === "grow") toyState = level < 0.3 ? "low" : (level < 0.72 ? "mid" : "high");
    if (steps.step === ONE) write();
  });

  let meetState = "idle";
  let meetDone = false;
  const meetings = new Meetings(byId("c3meet"), (state, share) => {
    meetState = state;
    if (state === "run") meetState = share < 0.3 ? "low" : (share < 0.72 ? "mid" : "high");
    if (steps.step !== MEET) return;
    if (state === "full" && !meetDone) { meetDone = true; steps.ready(); }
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
  const dishes = makeDishes(DISH, "c3dish", ["both", "spread", "grow"]);
  const toys = [meetings, growth, spreads, grows, dishes];        // what each of the first steps plays with

  const brain = world.brain("c3", {
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTap: (i, x, y, touch) => showCard(i === null ? null : regions[i], x, y, { touch }),
    onTurn: hideCard,
  });

  const which = () => (on.grow ? (on.spread ? "both" : "grow") : (on.spread ? "spread" : "none"));

  function concentrations(k) {
    const both = steps.step === EQUATION;
    const params = {
      ...PARAMS,
      alpha: both || on.grow ? PARAMS.alpha : 0,
      rho: both || on.spread ? PARAMS.rho : 0,
    };
    return world.run(SEED_BRAAK_I, false, params).c[k];
  }

  /* What one piece of the equation is worth in each region, from 0 to 1 on its own scale. */
  function worth(conc) {
    if (piece === "grow") return conc;
    if (piece === "room") return conc.map((c) => 1 - c);
    const terms = fisherTerms(L, volumes, conc);
    if (piece === "change") return terms.growth.map((g, i) => Math.max(0, g + terms.spread[i]) / FASTEST);
    if (!strongest) {
      for (let k = 0; k <= UNITS / DT; k += 1) {
        const { spread } = fisherTerms(L, volumes, concentrations(k));
        strongest = Math.max(strongest, ...spread.map(Math.abs));
      }
    }
    return terms.spread.map((s) => Math.sqrt(Math.abs(s) / strongest));
  }

  const timeline = createTimeline("s3", {
    frames: UNITS / DT + 1,
    seconds: SECONDS,
    onFrame(k) {
      if (steps.step < SWITCHES || steps.extra) return;
      const conc = concentrations(k);
      let lens = null;
      if (steps.step === EQUATION && piece) {
        lens = { values: worth(conc), colour: COLOURS[piece], flow: piece === "spread" };
      }
      brain.show(conc, { phase: k * DROPS, lens, smooth: fading });
      say(byId("s3read"), reachedText(conc));
      if (steps.step !== SWITCHES || verdict || which() === "none") return;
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

  const maths = setupGrowthMaths(() => steps.ready());
  const steps = createSteps("s3", EQUATION, (step) => {
    hideCard();
    piece = null;
    for (const toy of toys) toy.pause();
    if (step > EQUATION) {
      timeline.pause();
      maths.show(step - EQUATION - 1);
      return;
    }
    maths.hide();
    if (step < SWITCHES) {
      timeline.pause();
      if (active) resumeToy();
    } else {
      verdict = false;
      if (step === SWITCHES) { on.grow = false; on.spread = false; }
      jump(() => timeline.goTo(step === SWITCHES ? 0 : FRONT / DT));
    }
    write();
  }, MATHS_STEPS);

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
    if (steps.extra) return;       // the maths write their own texts
    if (step === MEET) {
      tell(caption, tr(`s3c0${meetState}`));
      showKeyIdea(key, meetDone ? tr("s3k0") : "");
      sayNote(byId("s3note"), tr("s3note0"));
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
    } else if (step === SWITCHES) {
      tell(caption, switchesText());
      showKeyIdea(key, seen.has("both") ? tr("s3k3") : "");
      sayNote(byId("s3note"), tr("s3note3"));
    } else {
      tell(caption, tr(`s3c4${piece || "idle"}`));
      showKeyIdea(key, touched.size === PIECES.length ? tr("s3k4") : "");
      sayNote(byId("s3note"), tr("s3note"));
    }
    const next = nextSwitch();
    for (const name of ["grow", "spread"]) {
      setPressed(byId(`s3${name}`), on[name]);
      setHighlighted(byId(`s3${name}`), next === name);
    }
    for (const b of byId("s3eq").querySelectorAll("button")) {
      setPressed(b, b.dataset.piece === piece);
      setHighlighted(b, step === EQUATION && touched.size === 0 && b.dataset.piece === "spread");
    }
  }

  byId("s3grow").addEventListener("click", () => flip("grow"));
  byId("s3spread").addEventListener("click", () => flip("spread"));
  for (const b of byId("s3eq").querySelectorAll("button")) {
    b.addEventListener("click", () => {
      piece = piece === b.dataset.piece ? null : b.dataset.piece;
      if (piece) touched.add(piece);
      if (touched.size === PIECES.length) steps.ready();
      jump(timeline.refresh);
      write();
    });
  }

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
      maths.enter();
      if (steps.extra) return;
      if (steps.step < SWITCHES) resumeToy(); else timeline.refresh();
    },
    leave() {
      active = false;
      steps.onScreen(false);
      for (const toy of toys) toy.pause();
      timeline.pause();
      maths.leave();
    },
    translate() { write(); for (const toy of toys) toy.draw(); timeline.refresh(); maths.translate(); },
    redraw() { for (const toy of toys) toy.draw(); maths.redraw(); },
  };
}
