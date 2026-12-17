/* The page's elements and its language: finding elements, writing texts and numbers, and the
   back / next controls of a stage that is told step by step (after ../zebra/js/dom.js). */
import { T } from "./texts.js";

const state = { lang: "es" };

// a reader who has asked the system for less motion: nothing moves unless the reader moves it
const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");

export function lessMotion() {
  return quiet.matches;
}

export function byId(id) {
  return document.getElementById(id);
}

export function language() {
  return state.lang;
}

export function setLanguage(lang) {
  state.lang = lang;
}

/* The text with this key in the language of the page; {name} in it is replaced by values.name. */
export function tr(key, values = {}) {
  const text = T[state.lang][key] || "";
  return text.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? values[name] : whole));
}

export function numberText(x, digits = 2) {
  return x.toLocaleString(state.lang === "es" ? "es-ES" : "en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/* Writes only when the text changes: captions are read aloud by screen readers when they change. */
export function say(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

/* Marks a button as pressed or not: the look (../outreach.css) and what a screen reader says. */
export function setPressed(button, pressed) {
  button.setAttribute("aria-pressed", pressed ? "true" : "false");
}

/* Makes a control pulse, to say "touch this next" (class .hint in alzheimers.css). */
export function setHighlighted(element, highlighted) {
  element.classList.toggle("hint", Boolean(highlighted));
}

/* The key idea of a moment, big in the text column: it fades in when its text changes. */
export function showKeyIdea(element, text) {
  if (element.textContent === text) return;
  element.classList.remove("on");
  element.textContent = text;
  // two frames later, so that the browser draws the element once without the class and fades it in
  if (text) requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add("on")));
}

/* A stage told step by step. In index.html it has two buttons: ← back (id + "prev") and next → (id +
   "next"), and the places of each step carry data-step with the numbers of the steps that show them.
   From the second step on the stage has the class "told": on a phone its first paragraph, read already,
   folds away, and a tap on the title brings it back. onStep(step) is called after every change. */
export function createSteps(id, lastStep, onStep) {
  const stage = byId(id);
  const back = byId(`${id}prev`);
  const next = byId(`${id}next`);
  const steps = { step: 0 };

  steps.goTo = (step) => {
    steps.step = Math.max(0, Math.min(lastStep, step));
    back.disabled = steps.step === 0;
    next.disabled = steps.step === lastStep;
    byId(`${id}count`).textContent = `${steps.step + 1}/${lastStep + 1}`;
    setHighlighted(next, false);
    stage.classList.toggle("told", steps.step > 0);
    stage.classList.remove("reread");
    for (const el of stage.querySelectorAll("[data-step]")) {
      el.hidden = !el.dataset.step.split(" ").includes(String(steps.step));
    }
    onStep(steps.step);
  };
  // the reader has done what this step asks for: the next button pulses, or the arrow to the next stage
  steps.ready = () => setHighlighted(steps.step < lastStep ? next : byId("next"), true);

  back.addEventListener("click", () => steps.goTo(steps.step - 1));
  next.addEventListener("click", () => steps.goTo(steps.step + 1));
  stage.querySelector("h2").addEventListener("click", () => stage.classList.toggle("reread"));
  return steps;
}
