/* Stage 4 · the brain cleans, too: the glass gets a drain; the protein blocks it; the same protein with two drains;
   and the same small drop again and again, until it wins. */
import { byId, createSteps, showKeyIdea, tell, tr } from "../dom.js";
import { BLOCK, DrainGlasses, DROPS, OPEN, TWO } from "../drain.js";

export default function setup() {
  const caption = byId("s4cap");
  const slider = byId("s4open");
  let active = false;
  let emptied = false;             // the reader has seen the drain win

  const glasses = new DrainGlasses(byId("c4"), (state) => {
    const { step } = steps;
    if (step === OPEN && state === "empty") { emptied = true; steps.ready(); }
    if ((step === BLOCK && state === "ill") || (step === TWO && state === "split") || (step === DROPS && state === "ill")) steps.ready();
    write();
  });
  const steps = createSteps("s4", DROPS, (step) => {
    glasses.pause();
    glasses.use(step);
    emptied = false;
    slider.value = "0";
    if (active) glasses.resume();
    write();
  });

  function write() {
    const { step } = steps;
    const { state } = glasses;
    const told = step === DROPS && state === "clean" ? `clean${Math.min(2, glasses.drops)}` : state;
    tell(caption, tr(`s4c${step}${told}`));
    const key = { [OPEN]: emptied, [BLOCK]: state === "ill", [TWO]: state === "split", [DROPS]: state === "ill" }[step];
    showKeyIdea(byId("s4key"), key ? tr(`s4k${step}`) : "");
    byId("s4key").classList.remove("seen");
  }
  slider.addEventListener("input", () => glasses.open(Number(slider.value)));

  steps.goTo(OPEN);
  return {
    brain: null,
    enter() { active = true; steps.onScreen(true); glasses.resume(); },
    leave() { active = false; steps.onScreen(false); glasses.pause(); },
    translate() { write(); glasses.draw(); },
    redraw() { glasses.draw(); },
  };
}
