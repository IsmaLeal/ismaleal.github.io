/* Stage 4 · the brain cleans, too: the glass gets a drain; the protein blocks it; the same
   small drop again and again, until it wins; and the map where the reader takes that glass from one place to another and
   lets it go (plane.js). */
import { byId, createSteps, fold, showKeyIdea, tell, tr } from "../dom.js";
import { BLOCK, DrainGlasses, DROPS, OPEN } from "../drain.js";
import { PLACES, Plane, TRAILS } from "../plane.js";

const MAP = "map";
const SCENES = [OPEN, BLOCK, DROPS, MAP];       // of the steps

export default function setup() {
  const caption = byId("s4cap");
  const slider = byId("s4open");
  let active = false;
  let opened = "0";                // where the slider of the drain is; the slider itself moves before the page is told
  let emptied = false;             // the reader has seen the drain win
  let refilled = false;            // and then, with the drain closed again, the glass fill
  const seen = new Set();          // how the levels let go have ended in the step BLOCK: first "clean", then "ill" (the marks of drain.js)

  const glasses = new DrainGlasses(byId("c4"), byId("s4tag"), (state) => {
    const step = SCENES[steps.step];
    if (step === OPEN && state === "empty") emptied = true;
    if (step === OPEN && state === "open" && emptied && glasses.still) { refilled = true; steps.ready(); }
    if (step === BLOCK && (state === "ill" || state === "clean")) {
      seen.add(state);
      if (seen.size > 1) steps.ready();          // the two endings have been seen
    }
    if (step === DROPS && state === "ill") steps.ready();
    write();
  });
  const map = new Plane(byId("c4map"), (state) => {
    if (seenAll()) steps.ready();
    if (state !== "held") write();       // in the hand, the words stay as they are: the map must not move under the finger
  });
  const seenAll = () => map.placed === PLACES.length;
  const drawing = () => (SCENES[steps.step] === MAP ? map : glasses);
  let before = null;               // the step before this one
  const steps = createSteps("s4", SCENES.length - 1, (step) => {
    const goesOn = before === SCENES.indexOf(DROPS) && step === before + 1;
    before = step;
    glasses.pause();
    map.pause();
    if (SCENES[step] === MAP) {
      map.use(TRAILS);
      if (goesOn && active) map.comeFrom(glasses.now);          // the same glass, now beside the map
    } else glasses.use(SCENES[step]);
    emptied = false;
    refilled = false;
    seen.clear();
    opened = "0";
    slider.value = opened;
    if (active) drawing().resume();
    write();
  });

  function write() {
    const step = SCENES[steps.step];
    const { state } = drawing();
    let told = step === DROPS && state === "clean" ? `clean${Math.min(2, glasses.drops)}` : state;
    if (step === MAP) told = `${map.placed}${state === "run" ? "run" : "idle"}`;
    let words = tr(`s4c${step}${told}`);
    // once a level has been let go and cleaned, the words of before are not needed again: only what to do
    if (step === BLOCK && seen.size && (state === "held" || state === "run")) words = ` | ${words.split(" | ")[1]}`;
    const both = seen.size > 1;
    let now = both && (state === "ill" || state === "clean") ? "s4on" : null;        // what to do now, if not what the words say
    if (refilled) now = "s4on";
    else if (step === OPEN && state === "open" && emptied) now = "s4wait";
    else if (step === OPEN && state === "open" && slider.value === slider.max) now = "s4wait";
    tell(caption, now ? `${words.split(" | ")[0]} | ${tr(now)}` : words);
    const key = { [OPEN]: refilled, [BLOCK]: both, [DROPS]: state === "ill", [MAP]: seenAll() }[step];
    showKeyIdea(byId("s4key"), key ? tr(`s4k${step}`) : "");
    byId("s4key").classList.remove("seen");
  }
  slider.addEventListener("input", () => {
    fold(byId("s4"));              // on a phone the glass takes the place of the first words
    opened = slider.value;
    glasses.open(Number(opened));
  });

  steps.undoes({
    figures: () => [drawing()],
    leave: ["aimed"],
    get: () => ({ opened, quiet: { emptied, refilled, seen } }),
    set({ quiet, ...kept }) {
      ({ opened } = kept);
      slider.value = opened;
      ({ emptied, refilled } = quiet);
      seen.clear();
      for (const one of quiet.seen) seen.add(one);
      if (active) drawing().resume();
      write();
    },
  });

  steps.goTo(0);
  return {
    brain: null,
    enter() { active = true; steps.onScreen(true); drawing().resume(); },
    leave() { active = false; steps.onScreen(false); drawing().pause(); },
    translate() { write(); drawing().draw(); },
    redraw() { drawing().draw(); },
  };
}
