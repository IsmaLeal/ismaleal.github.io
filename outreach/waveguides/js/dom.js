/* The page's elements and its language: finding elements, writing texts and numbers, and the
   back / next controls of a stage that is told step by step (a copy of ../alzheimers/js/dom.js). */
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

/* A number with its sign always written: +0,30 or −0,30 (a true minus sign). */
export function signedText(x, digits = 2) {
  const words = numberText(Math.abs(x), digits);
  if (Number(words.replace(",", ".")) === 0) return words;
  return `${x < 0 ? "−" : "+"}${words}`;
}

/* A number that may be very small, with two figures: 0,31 or 4,2 × 10⁻⁷. */
export function smallText(x) {
  if (x === 0) return "0";
  const power = Math.floor(Math.log10(Math.abs(x)));
  if (power >= -2) return numberText(x, power >= 0 ? 2 : 3).replace("-", "−");
  const raised = String(power).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
  return `${numberText(x / 10 ** power, 1).replace("-", "−")} × 10${raised}`;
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
   folds away, and a tap on the title brings it back. onStep(step) is called after every change.
   extraSteps: how many optional steps follow the last one (the maths of the stage). They are reached only
   by the button id + "maths", which takes the place of "next" on the last step; inside them the stage has
   the class "extra", the counter counts them apart (∑ 1/6), and "back" on the first one, or the button
   id + "close" on any of them, leads out again. */
export function createSteps(id, lastStep, onStep, extraSteps = 0) {
  const stage = byId(id);
  const back = byId(`${id}prev`);
  const next = byId(`${id}next`);
  const maths = byId(`${id}maths`);
  const close = byId(`${id}close`);
  const end = lastStep + extraSteps;
  const steps = { step: 0, extra: false };

  steps.goTo = (step) => {
    steps.step = Math.max(0, Math.min(end, step));
    steps.extra = steps.step > lastStep;
    back.disabled = steps.step === 0;
    next.disabled = steps.step === lastStep || steps.step === end;
    byId(`${id}count`).textContent = steps.extra
      ? `∑ ${steps.step - lastStep}/${extraSteps}`
      : `${steps.step + 1}/${lastStep + 1}`;
    setHighlighted(next, false);
    stage.classList.toggle("told", steps.step > 0);
    stage.classList.toggle("extra", steps.extra);
    stage.classList.remove("reread");
    for (const el of stage.querySelectorAll("[data-step]")) {
      el.hidden = !el.dataset.step.split(" ").includes(String(steps.step));
    }
    if (maths) {
      maths.hidden = steps.step !== lastStep;
      next.hidden = steps.step === lastStep;
      close.hidden = !steps.extra;
    }
    onStep(steps.step);
  };
  // the reader has done what this step asks for: the next button pulses, or the arrow to the next stage
  steps.ready = () => setHighlighted(steps.step === lastStep || steps.step === end ? byId("next") : next, true);

  back.addEventListener("click", () => steps.goTo(steps.step - 1));
  next.addEventListener("click", () => steps.goTo(steps.step + 1));
  if (maths) {
    // the button that was pressed goes away: the keyboard goes on from the one that takes its place
    maths.addEventListener("click", () => { steps.goTo(lastStep + 1); next.focus(); });
    close.addEventListener("click", () => { steps.goTo(lastStep); maths.focus(); });
  }
  stage.querySelector("h2").addEventListener("click", () => stage.classList.toggle("reread"));
  return steps;
}

/* Writes a formula with KaTeX (../vendor/katex) into an element, once KaTeX is there. */
export function setMaths(element, tex, display = false) {
  if (window.katex) window.katex.render(tex, element, { throwOnError: false, displayMode: display });
  else element.textContent = tex;
}

/* Writes a text whose $…$ parts are formulas: the words as text, each formula with KaTeX. */
export function sayMaths(element, words) {
  // nothing to do if it already says this, written with KaTeX if KaTeX is there now
  const key = `${Boolean(window.katex)}${words}`;
  if (element.dataset.said === key && element.dataset.shown === element.textContent) return;
  element.textContent = "";
  words.split(/(\$[^$]+\$)/).forEach((part) => {
    if (part.startsWith("$") && part.endsWith("$") && part.length > 1) {
      const span = document.createElement("span");
      setMaths(span, part.slice(1, -1));
      element.appendChild(span);
    } else if (part) {
      element.appendChild(document.createTextNode(part));
    }
  });
  element.dataset.said = key;
  element.dataset.shown = element.textContent;
}
