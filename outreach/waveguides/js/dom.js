/* The page's elements and its language: finding elements, writing texts and numbers, and the
   back / next controls of a stage that is told step by step (grown from ../alzheimers/js/dom.js). */
import { createUndo } from "../../undo.js";
import { T } from "./texts.js";

const state = { lang: "es" };

// a reader who has asked the system for less motion: nothing moves unless the reader moves it
const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");

export function lessMotion() {
  return quiet.matches;
}

// a phone or a small tablet, upright or sideways (the same limits as in waveguides.css): what has been read
// there goes away, so that the screen is for the figure
export const small = window.matchMedia("(max-width: 860px), (max-height: 500px)");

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
  // a number and its unit stay on one line
  const text = (T[state.lang][key] || "").replace(/ (?=µm|%)/g, "\u00a0");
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

/* Makes a control pulse, to say "touch this next" (class .hint in waveguides.css). */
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

/* The small print of a step (id + "note"), by its key. On a phone it is shown only on the first step that has
   it: on the others it has the class "read". */
const printed = {};
export function sayNote(id, key, step = 0) {
  const note = byId(`${id}note`);
  say(note, key ? tr(key) : "");
  const first = (printed[`${id} ${key}`] ??= step);
  note.classList.toggle("read", first !== step);
}

/* What the reader has to do now, in the box over the figure (id + "do"). done: it has been done, so the box
   says how to go on. */
export function askFor(id, words, done = false) {
  const span = byId(`${id}do`);
  say(span, words);
  span.parentElement.classList.toggle("done", done);
}

/* Back takes back first what the reader has done (../../undo.js). What follows is common to the stages told step by step
   (createSteps) and to the others (createBack). On a phone, once nothing else is left to take back, it brings again
   the first words, which the reader has folded away (class "fresh", js/main.js, which hears the event "fold"). */
const folded = (stage) => small.matches && !stage.classList.contains("fresh");

function unfold(stage) {
  stage.classList.add("fresh");
  stage.dispatchEvent(new Event("fold"));
}

/* get() says under `held` whether a finger is on the figure: a drag then counts from the moment it begins, even when the
   touch itself has moved nothing yet. A touch that has moved nothing in the end is passed over by back.
   also(): what the reader sees change besides the words: two touches with another value of it are two things to undo. */
function undoIn(stage, { also = () => "", ...options }) {
  const words = [...stage.querySelectorAll(".do > span[id], .see, .key")];
  const own = () => JSON.stringify({ ...options.get(), quiet: null, held: null }, (key, value) => (value instanceof Set ? [...value] : value));
  const undo = createUndo(stage, {
    words: () => [...words.map((element) => element.textContent), also()].join("|"),
    ignore: () => small.matches && stage.classList.contains("fresh"),       // that touch only folds the first words
    ...options,
  });
  return {
    get any() { return undo.any; },
    clear: undo.clear,
    back() {
      for (;;) {
        const now = own();
        if (!undo.back()) return false;
        if (own() !== now) return true;
      }
    },
  };
}

/* Back in a stage that is not told step by step: a small button (id + "prev", .parts in ../outreach.css) in the box
   that says what to do, there only while there is something to take back. get, set, also: see createUndo and undoIn. */
export function createBack(id, options) {
  const stage = byId(id);
  const back = byId(`${id}prev`);
  const undo = undoIn(stage, { ...options, onChange: mark });
  function mark() { back.parentElement.hidden = !undo.any && !folded(stage); }
  stage.addEventListener("fold", mark);
  small.addEventListener("change", mark);
  back.addEventListener("click", () => { if (!undo.back()) unfold(stage); });
}

/* A stage told step by step. In index.html it has two buttons: ← back (id + "prev") and next → (id +
   "next"), and the places of each step carry data-step with the numbers of the steps that show them.
   onStep(step) is called after every change. Back takes back first what the reader has done in this step, once the
   stage has called steps.undoes.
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
  const steps = { step: 0, extra: false, done: new Set(), guided: true };       // guided: until the last step is reached
  let undo = null;
  const mark = () => { back.disabled = steps.step === 0 && !(undo && undo.any) && !folded(stage); };
  stage.addEventListener("fold", mark);
  small.addEventListener("change", mark);

  steps.goTo = (step) => {
    steps.step = Math.max(0, Math.min(end, step));
    steps.extra = steps.step > lastStep;
    if (steps.step >= lastStep) steps.guided = false;
    next.disabled = steps.step === lastStep || steps.step === end;
    byId(`${id}count`).textContent = steps.extra
      ? `∑ ${steps.step - lastStep}/${extraSteps}`
      : `${steps.step + 1}/${lastStep + 1}`;
    if (steps.step > 0) stage.classList.remove("fresh");
    if (undo) undo.clear();                    // what was done in another step is not undone from here
    mark();
    stage.classList.toggle("extra", steps.extra);
    for (const el of stage.querySelectorAll("[data-step]")) {
      el.hidden = !el.dataset.step.split(" ").includes(String(steps.step));
    }
    if (maths) {
      maths.hidden = steps.step !== lastStep;
      next.hidden = steps.step === lastStep || steps.step === end;
      close.hidden = !steps.extra;
    }
    stage.scrollTop = 0;                       // on a phone the stage scrolls, on a computer its text
    stage.querySelector(".txt").scrollTop = 0;
    onStep(steps.step);
    steps.lead();
  };
  // the arrow to the next stage is not there, on a touch screen, while the stage is guided (outreach.css);
  // the control that pulses: "next" on a step that is done, the arrow to the next stage once the last step is
  // (the maths after it are not asked of the reader). The arrow is shared: the stage on screen calls this when
  // it comes
  steps.lead = () => {
    const last = steps.step >= lastStep;
    setHighlighted(next, !last && steps.done.has(steps.step));
    setHighlighted(byId("next"), last && steps.done.has(lastStep));
    byId("next").classList.toggle("guided", steps.guided);
  };
  // the reader has done what this step asks for
  steps.ready = (step = steps.step) => { steps.done.add(step); steps.lead(); };
  // the words for the box over the figure: the task of this step, or how to go on once it is done
  steps.ask = (task, done) => {
    const last = steps.step === lastStep;
    if (done && !steps.extra) askFor(id, tr(last ? "doneStage" : "doneStep"), true);
    else askFor(id, task || tr(last ? "readStage" : "readStep"));
  };

  /* What the reader does in a step can be taken back: get, set, also as in createBack. */
  steps.undoes = ({ get, set, ...rest }) => {
    undo = undoIn(stage, {
      ...rest,
      get() {
        const { quiet = null, ...own } = get();
        return { ...own, quiet: { own: quiet, done: [...steps.done] } };
      },
      set({ quiet, ...own }) {
        steps.done.clear();
        for (const step of quiet.done) steps.done.add(step);
        set({ ...own, quiet: quiet.own });
        steps.lead();
      },
      onChange: mark,
    });
  };

  steps.back = () => steps.goTo(steps.step - 1);        // createParts gives a stage another one
  back.addEventListener("click", () => {
    if (undo && undo.back()) return;
    if (steps.step === 0) unfold(stage); else steps.back();
  });
  next.addEventListener("click", () => steps.goTo(steps.step + 1));
  if (maths) {
    // the button that was pressed goes away: the keyboard goes on from the one that takes its place
    maths.addEventListener("click", () => { steps.goTo(lastStep + 1); (next.hidden ? back : next).focus(); });
    close.addEventListener("click", () => { steps.goTo(lastStep); maths.focus(); });
  }
  return steps;
}

/* Makes "back" of a stage told step by step (createSteps) lead to the step before as the stage was when the
   reader first got to that step. To be called before the first steps.goTo.
   snapshot(): the state of the stage, as a value of its own; restore(state): puts the stage back in it. */
export function createParts(steps, snapshot, restore) {
  const first = [];                            // the stage as it was when each step was first reached
  const goTo = steps.goTo;
  steps.goTo = (step) => {
    goTo(step);
    first[steps.step] ??= { state: snapshot(), done: [...steps.done] };
  };
  steps.back = () => {
    const was = first[steps.step - 1];
    steps.done.clear();
    for (const step of was.done) steps.done.add(step);
    restore(was.state);
    steps.goTo(steps.step - 1);
  };
}

/* A percentage for a reader: whole, but never "0 %" for something that is there. */
export function percent(x) {
  const p = 100 * x;
  return `${p > 0.1 && p < 1 ? numberText(p, 1) : Math.round(p)} %`;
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
