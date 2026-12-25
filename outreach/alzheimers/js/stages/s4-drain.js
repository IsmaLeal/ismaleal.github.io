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
  let emptied = false;             // the reader has seen the drain win
  let less = false;                // the drain has been blocked: a lower level is asked for, until all is cleaned
  let blocked = false;             // it has been blocked at least once in this step: once all is cleaned, there is nothing left to try

  const glasses = new DrainGlasses(byId("c4"), byId("s4tag"), (state) => {
    const step = SCENES[steps.step];
    if (step === OPEN && state === "empty") { emptied = true; steps.ready(); }
    if (step === BLOCK && (state === "ill" || state === "clean")) less = state === "ill";
    if (step === BLOCK && state === "ill") blocked = true;
    if ((step === BLOCK || step === DROPS) && state === "ill") steps.ready();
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
    less = false;
    blocked = false;
    slider.value = "0";
    if (active) drawing().resume();
    write();
  });

  function write() {
    const step = SCENES[steps.step];
    const { state } = drawing();
    let told = step === DROPS && state === "clean" ? `clean${Math.min(2, glasses.drops)}` : state;
    if (step === MAP) told = `${map.placed}${state === "run" ? "run" : "idle"}`;
    const words = tr(`s4c${step}${told}`);
    const now = less ? "s4less" : step === BLOCK && state === "clean" && blocked ? "s4on" : null;      // what to do now, if not what the words say
    tell(caption, now ? `${words.split(" | ")[0]} | ${tr(now)}` : words);
    const key = { [OPEN]: emptied, [BLOCK]: state === "ill", [DROPS]: state === "ill", [MAP]: seenAll() }[step];
    showKeyIdea(byId("s4key"), key ? tr(`s4k${step}`) : "");
    byId("s4key").classList.remove("seen");
  }
  slider.addEventListener("input", () => {
    fold(byId("s4"));              // on a phone the glass takes the place of the first words
    glasses.open(Number(slider.value));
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
