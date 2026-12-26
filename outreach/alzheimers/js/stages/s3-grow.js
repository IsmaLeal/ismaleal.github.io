/* Stage 3 · what "to multiply" means, and what the two rules do together, step by step: proteins
   that spoil others when they meet; one region that grows; a dish where a drop only multiplies; one with both rules;
   and the brain with a switch for each rule.
   On the brain, everything is the model without clearance (Fisher-KPP, eq. 7 of the report), at its own pace. */
import { hideCard, showCard } from "../card.js";
import { byId, createSteps, lessMotion, numberText, say, setHighlighted, setPressed, showKeyIdea, tell, tr } from "../dom.js";
import { Dishes } from "../dishes.js";
import { Growth } from "../growth.js";
import { Meetings } from "../meetings.js";
import { DT, PARAMS } from "../model.js";
import { createTimeline } from "../timeline.js";
import { reached, SEED_BRAAK_I } from "./shared.js";

const [MEET, ONE, GROWS, DISH, SWITCHES] = [0, 1, 2, 3, 4];
const UNITS = 30;                  // of the model's time: by then the 83 regions are full
const SECONDS = 7.5;
const DROPS = 0.03;                // how far a drop travels along its fibre in one step of the model
const VERDICT = 12;                // of the model's time: long enough to see what one rule alone does
const NONE = [];

export default function setup(world) {
  const { regions } = world;
  const caption = byId("s3cap");
  const key = byId("s3key");
  const label = byId("s3pause");
  const tag = byId("s3tag");
  const on = { grow: false, spread: false };
  const seen = new Set();          // the combinations of the switches already watched to their verdict
  let toyDone = false;             // the glass has filled up by itself
  let toyState = "idle";
  let emptied = false;             // the glass has been let go with nothing in it
  let begun = false;               // one of the switches has been touched
  let verdict = false;             // the run of the switches has shown what it had to show
  let active = false;
  let close = false;               // the brain is seen from close to the two regions, with their label, until a touch

  // the glass has two things to show, in any order: it fills up from any level, and from nothing it does not
  const growth = new Growth(byId("c3toy"), (state) => {
    if (state === "full" && toyState !== "held") toyDone = true;
    if (state === "empty") emptied = true;
    if (toyDone && emptied) steps.ready();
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
  const grows = makeDishes(GROWS, "c3grows", ["grow"]);
  const dishes = makeDishes(DISH, "c3dish", ["both", "grow", "spread"]);
  const toys = [meetings, growth, grows, dishes];        // what each of the first steps plays with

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
    // every step begins as the first time
    if (step === MEET) { meetings.clear(); meetState = "idle"; }
    if (step === ONE) { growth.clear(); toyState = "idle"; toyDone = false; emptied = false; }
    if (step === GROWS || step === DISH) { toys[step].clear(); dishesDone.delete(step); }
    if (step === SWITCHES) { seen.clear(); begun = false; }
    if (step < SWITCHES) {
      timeline.pause();
      if (active) resumeToy();
    } else {
      verdict = false;
      on.grow = false;
      on.spread = false;
      jump(() => timeline.goTo(0));
      if (active) close = true;
    }
    if (step < SWITCHES) { close = false; label.hidden = true; }
    write();
    if (close) comeClose();
  });

  /* The brain from close to the two regions, and under them the label that says why those. */
  function comeClose() {
    label.hidden = false;
    const say = label.firstElementChild;
    const foot = 0.65 * say.lastElementChild.offsetHeight;       // the small button hangs from it
    const [x, y] = brain.comeClose(SEED_BRAAK_I, say.offsetHeight + foot);
    say.style.left = `${brain.canvas.offsetLeft + x}px`;
    say.style.top = `${brain.canvas.offsetTop + y + say.offsetHeight / 2}px`;
  }
  // a touch, anywhere but on what goes elsewhere: the label goes, and the brain goes away from there
  byId("s3").addEventListener("click", (event) => {
    if (!close || event.target.closest("a, .nav, .handle")) return;
    close = false;
    label.hidden = true;
    brain.goAway();
    write();
  });

  function resumeToy() {
    toys[steps.step].resume(lessMotion());
  }

  function flip(name) {
    on[name] = !on[name];
    begun = true;
    verdict = false;
    if (which() === "none") jump(() => timeline.goTo(0));
    else if (lessMotion()) jump(() => timeline.goTo(UNITS / DT));
    else timeline.start(true);
    write();
  }

  /* What to do now; what is seen is said under the brain (putTag). Which two regions these are is said once, before
     anything has been switched on. */
  function switchesText() {
    const state = which();
    // the two together have been seen, and with them all there was to try: nothing more to ask for
    if (verdict && state === "both") return "";
    if (seen.has("both") && (state === "none" || (verdict && seen.has("spread")))) return "";
    if (state === "none") {
      if (!seen.has("grow")) return begun ? ` | ${tr("s3c3none").split(" | ")[1]}` : tr("s3c3none");
      return tr(seen.has("spread") ? "s3c3noneBoth" : "s3c3noneSpread");
    }
    if (!verdict) return tr(state === "both" ? "s3c3bothRun" : "s3c3run");
    if (state === "grow" && !seen.has("spread")) return tr("s3c3growNext");
    if (state === "spread" && !seen.has("both")) return tr("s3c3spreadNext");
    return tr(`s3c3${state}`);
  }

  /* What is seen, in red in the drawing: with one rule, once it has shown what it does alone; with both, from the beginning. */
  function writeTag() {
    const state = which();
    const told = steps.step === SWITCHES && state !== "none" && (verdict || state === "both");
    if (told) tag.textContent = tr(`s3t${state}`);
    tag.classList.toggle("on", told);
    putTag();
  }
  /* Under the brain as it is at first; on a phone held sideways, where there is no room under it, at its left. */
  function putTag() {
    const { canvas } = brain;
    if (!canvas.clientWidth) return;
    const beside = canvas.offsetLeft > 60;
    tag.style.width = beside ? `${canvas.offsetLeft + 8}px` : "max-content";
    tag.style.maxWidth = beside ? "none" : `${Math.min(canvas.clientWidth, 420)}px`;
    const half = tag.offsetHeight / 2;
    const foot = canvas.offsetTop + canvas.clientHeight;
    const under = canvas.offsetTop + canvas.clientHeight / 2 + 30 * (brain.scale / brain.zoom) + 8;
    // on the smallest phones, once the last words have come, there is no room left for it: the brain is what is seen
    tag.style.opacity = !beside && under + 2 * half - foot > 0.2 * canvas.clientHeight ? 0 : "";
    tag.style.left = `${beside ? 0 : canvas.offsetLeft + (canvas.clientWidth - tag.offsetWidth) / 2}px`;
    tag.style.top = `${beside ? foot - half - 34 : Math.min(under + half, foot - half)}px`;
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
    } else if (step === GROWS) {
      tell(caption, tr(`s3dgrow${grows.state}`));
      showKeyIdea(key, "");
    } else if (step === DISH) {
      tell(caption, tr(`s3c2${dishes.state}`));
      showKeyIdea(key, dishesDone.has(DISH) ? tr("s3k2") : "");
      say(byId("s3dDval"), numberText(dishes.D, 1));
      say(byId("s3dAval"), numberText(dishes.alpha, 1));
    } else if (step === ONE) {
      const both = toyDone && emptied;
      // filled by hand after the empty glass: only its growing has not been seen
      const byHand = toyState === "full" && emptied && !toyDone;
      if (both && toyState === "empty") tell(caption, [tr("s3c1empty"), tr("s3c1fullAgain")].map((words, k) => words.split(" | ")[k]).join(" | "));
      else tell(caption, byHand ? ` | ${tr("s4less")}` : tr(both && toyState === "full" ? "s3c1fullAgain" : `s3c1${toyState}`));
      showKeyIdea(key, both ? tr("s3k1") : "");
    } else {
      tell(caption, switchesText());
      showKeyIdea(key, seen.has("both") ? tr("s3k3") : "");
      showKeyIdea(byId("s3lesson"), seen.has("both") ? tr("s3lesson5") : "");
    }
    writeTag();
    // while the label is there, nothing else asks for anything; what is hidden keeps its place
    for (const el of [caption, byId("s3grow").parentElement]) el.style.visibility = close ? "hidden" : "";
    // the two regions are marked until the protein leaves them
    const marked = which() === "both" ? NONE : SEED_BRAAK_I;
    if (step === SWITCHES && marked !== brain.marked) { brain.marked = marked; brain.requestDraw(); }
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

  steps.undoes({
    figures: () => (steps.step < SWITCHES ? [toys[steps.step]] : []),
    get: () => ({
      on, begun, close,
      quiet: { seen, verdict, toyDone, toyState, emptied, meetState, dropped: dishesDone.has(steps.step), frame: timeline.frame, playing: timeline.playing },
    }),
    set({ quiet, ...kept }) {
      Object.assign(on, kept.on);
      ({ begun, close } = kept);
      ({ verdict, toyDone, toyState, emptied, meetState } = quiet);
      seen.clear();
      for (const one of quiet.seen) seen.add(one);
      if (!quiet.dropped) dishesDone.delete(steps.step);
      byId("s3dD").value = String(dishes.D);
      byId("s3dA").value = String(dishes.alpha);
      hideCard();
      if (steps.step < SWITCHES) { if (active) resumeToy(); } else {
        jump(() => timeline.goTo(quiet.frame));
        if (active && quiet.playing) timeline.start(false);
      }
      write();
      if (close) comeClose();
    },
  });

  steps.goTo(MEET);
  return {
    brain,
    enter() {
      active = true;
      steps.onScreen(true);
      if (steps.step < SWITCHES) resumeToy();
      else if (which() !== "none" && timeline.frame < UNITS / DT) timeline.start(false);       // the run goes on from where it was left
      else timeline.refresh();
    },
    leave() {
      active = false;
      steps.onScreen(false);
      for (const toy of toys) toy.pause();
      timeline.pause();
    },
    translate() { write(); for (const toy of toys) toy.draw(); timeline.refresh(); if (close) comeClose(); },
    redraw() { for (const toy of toys) toy.draw(); if (close) comeClose(); putTag(); },
  };
}
