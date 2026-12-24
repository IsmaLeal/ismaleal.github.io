/* Stage 4 · the brain cleans, too: the glass gets a drain; the protein blocks it; the map where
   the reader moves the glass (plane.js); the same protein with two drains; and the same small drop again and again, until it wins. */
import { byId, createSteps, fold, showKeyIdea, tell, tr } from "../dom.js";
import { BLOCK, DrainGlasses, DROPS, OPEN, TWO } from "../drain.js";
import { Plane } from "../plane.js";

const MAP = "map";
const SCENES = [OPEN, BLOCK, MAP, TWO, DROPS];       // of the steps

export default function setup() {
  const caption = byId("s4cap");
  const slider = byId("s4open");
  let active = false;
  let emptied = false;             // the reader has seen the drain win

  const glasses = new DrainGlasses(byId("c4"), (state) => {
    const step = SCENES[steps.step];
    if (step === OPEN && state === "empty") { emptied = true; steps.ready(); }
    if ((step === BLOCK && state === "ill") || (step === TWO && state === "split") || (step === DROPS && state === "ill")) steps.ready();
    write();
  });
  const map = new Plane(byId("c4map"), (state) => {
    if (state === "moved") steps.ready();
    write();
  });
  const drawing = () => (SCENES[steps.step] === MAP ? map : glasses);
  let before = null;               // the step before this one
  const steps = createSteps("s4", SCENES.length - 1, (step) => {
    const goesOn = before === SCENES.indexOf(BLOCK) && step === before + 1;
    before = step;
    glasses.pause();
    map.pause();
    if (SCENES[step] === MAP) {
      map.use(0);
      if (goesOn && active) map.comeFrom(glasses.first);        // the same glass, now beside the map
    } else glasses.use(SCENES[step]);
    emptied = false;
    slider.value = "0";
    if (active) drawing().resume();
    write();
  });

  function write() {
    const step = SCENES[steps.step];
    const { state } = drawing();
    const told = step === DROPS && state === "clean" ? `clean${Math.min(2, glasses.drops)}` : state;
    tell(caption, tr(`s4c${step}${told}`));
    const key = { [OPEN]: emptied, [BLOCK]: state === "ill", [TWO]: state === "split", [DROPS]: state === "ill" }[step];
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
