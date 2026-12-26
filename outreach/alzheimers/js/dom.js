/* The page's elements and its language: finding elements, writing texts and numbers, and the
   back / next controls of a stage that is told step by step (after ../zebra/js/dom.js). */
import { createUndo } from "../../undo.js";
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

/* A caption in its two parts, "what you see | what to do now": the second one has a look of its own (.do in
   alzheimers.css). A text with no " | " is only the first part. A part that is there already stays the same
   element, with its new words: what is moving on it (the finger that taps, a fold) goes on. Only the light round
   what to do now is born again with its new words (glint.js sees them written). */
export function tell(element, words) {
  if (element.dataset.told === words) return;
  element.dataset.told = words;
  const parts = words.split(" | ").map((part, i) => {
    const kind = i === 0 ? "see" : "do";
    const old = element.children[i];
    const span = old && old.className === kind ? old : document.createElement("span");
    span.className = kind;
    if (span.textContent !== part) span.textContent = part;
    return span;
  });
  if (parts.length !== element.children.length || parts.some((span, i) => span !== element.children[i])) element.replaceChildren(...parts);
}

/* The words of a stage go away on a phone once they have been read, for the figure to have their place (the
   phone blocks of alzheimers.css; on a computer they stay). fold(stage) puts the class "told" on it, for good:
   its title and its first words (.first) go, and the handle of the stage comes (.handle, main.js): the title
   in small, over what is left. It is called when the reader touches the figure, goes on to another step, or
   leaves the stage. A tap on the handle brings the words back, or takes them away again (reread, below).
   With `smooth`, on a phone, nothing vanishes or pops up: each piece that goes gets lower and fainter until it
   is gone, each piece that comes grows, and the figure follows all the while (shift). Meanwhile the stage says
   "folding" at every frame, and "told" again when that is over. */
const small = window.matchMedia("(max-width: 860px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape)");
const FOLD_MS = 550;               // as the transitions of the "what has been read" block of alzheimers.css

export function fold(stage, smooth = false) {
  if (stage.classList.contains("told") || stage.dataset.open) return;        // not while the page opens (opening.js)
  shift(stage, smooth, () => {
    stage.classList.add("told");
    if (!stage.classList.contains("steps")) turnPage(stage);
    stage.scrollTop = 0;
    stage.dispatchEvent(new CustomEvent("told", { bubbles: true }));
  });
}

/* The words that fold has taken away come back, or go again: the class "reread", little by little. */
export function reread(stage) {
  shift(stage, true, () => {
    stage.classList.toggle("reread");
    stage.scrollTop = 0;
  });
}

/* change() shows and hides pieces of the text of a stage (by its classes). With `smooth`, on a phone, those
   pieces grow or shrink in FOLD_MS. */
function shift(stage, smooth, change) {
  const before = smooth && small.matches && !lessMotion()
    ? [...stage.querySelectorAll(".txt *")].map((el) => {
      const style = getComputedStyle(el);
      return [el, style.display, el.getClientRects().length ? el.getBoundingClientRect().height : 0, style.marginTop, style.marginBottom];
    })
    : [];
  change();

  const gap = parseFloat(getComputedStyle(stage).rowGap) || 0;
  let last = null;
  for (const [el, display, height, top, bottom] of before) {
    const now = getComputedStyle(el);
    const going = now.display === "none";
    if (!el.isConnected || going === (display === "none") || (going ? display : now.display) === "inline") continue;
    if (going ? !height : !el.getClientRects().length) continue;         // inside a piece that is hidden itself
    // a piece of the column of the stage (its boxes in between give it their pieces): the gap after it goes with it
    let box = el.parentElement;
    while (box !== stage && getComputedStyle(box).display === "contents") box = box.parentElement;
    const piece = box === stage && getComputedStyle(stage).display === "flex";
    const there = going
      ? { height: `${height}px`, marginTop: top, marginBottom: bottom, opacity: 1 }
      : { height: `${el.getBoundingClientRect().height}px`, marginTop: now.marginTop, marginBottom: now.marginBottom, opacity: 1 };
    const away = { height: "0px", marginTop: "0px", marginBottom: piece ? `${-gap}px` : "0px", opacity: 0 };
    if (going) el.style.setProperty("display", display, "important");
    el.style.overflow = "hidden";
    const move = el.animate(going ? [there, { opacity: 0, offset: 0.6 }, away] : [away, { opacity: 0, offset: 0.4 }, there],
      { duration: FOLD_MS, easing: "ease-in-out", fill: going ? "forwards" : "none" });
    const done = () => { el.style.removeProperty("display"); el.style.removeProperty("overflow"); move.cancel(); };
    move.finished.then(done, done);
    last = move;
  }
  if (!last) return;
  const folding = () => {
    if (last.playState !== "running") return;
    stage.dispatchEvent(new CustomEvent("folding", { bubbles: true }));
    requestAnimationFrame(folding);
  };
  requestAnimationFrame(folding);
  last.finished.then(() => stage.dispatchEvent(new CustomEvent("told", { bubbles: true })), () => {});
}

/* Any stage: a touch of its figure or its controls folds its first words. Not of back, which may bring them again; next
   folds them by itself (createSteps). */
export function foldOnTouch(stage) {
  stage.addEventListener("click", (event) => {
    if (event.target.matches("canvas") || event.target.closest(".ctl:not(.nav), .eqn")) fold(stage);
  });
}

/* Each step shown is a new page of its stage. Small print and key ideas (sayNote, showKeyIdea) belong to the
   page where they were first written: on a later one they have the class "seen", and a phone hides them. */
const pages = new WeakMap();       // stage -> the number of its page
const firstPage = new WeakMap();   // element -> Map(text -> the page where it was first written)

function turnPage(stage) {
  pages.set(stage, (pages.get(stage) || 0) + 1);
}

function markSeen(element, text) {
  if (!firstPage.has(element)) firstPage.set(element, new Map());
  const first = firstPage.get(element);
  const page = pages.get(element.closest(".stage")) || 0;
  if (text && !first.has(text)) first.set(text, page);
  element.classList.toggle("seen", Boolean(text) && first.get(text) !== page);
}

export function sayNote(element, text) {
  say(element, text);
  markSeen(element, text);
}

/* Marks a button as pressed or not: the look (../outreach.css) and what a screen reader says. */
export function setPressed(button, pressed) {
  button.setAttribute("aria-pressed", pressed ? "true" : "false");
}

/* Makes a control pulse, to say "touch this next" (class .hint in alzheimers.css). */
export function setHighlighted(element, highlighted) {
  element.classList.toggle("hint", Boolean(highlighted));
}

/* While the reader is led step by step, a phone does not show the arrow to the next stage, which could be taken
   for the button of the step (class .guided in ../outreach.css). */
export function setGuided(guided) {
  byId("next").classList.toggle("guided", Boolean(guided));
}

/* The key idea of a moment, big in the text column: it fades in when its text changes. */
export function showKeyIdea(element, text) {
  markSeen(element, text);
  if (element.textContent === text) return;
  element.classList.remove("on");
  element.textContent = text;
  // two frames later, so that the browser draws the element once without the class and fades it in
  if (text) requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add("on")));
}

/* The parts of a stage that has no back / next buttons of its own: two small buttons (.parts in ../outreach.css) go to
   the part before and to the part after, whatever the reader has done. current(): the part the stage is in, from 0;
   goTo(part) puts the stage in it as it was when the reader first got there. Call show() when the part may have changed. */
export function createParts(id, count, current, goTo) {
  const holder = document.createElement("div");
  holder.className = "parts";
  const [back, on] = [["part-back", "‹", "partback", -1], ["part-on", "›", "parton", 1]].map(([kind, sign, label, way]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = kind;
    button.textContent = sign;
    button.dataset.i18nLabel = label;
    button.addEventListener("click", () => { goTo(current() + way); parts.show(); });
    holder.append(button);
    return button;
  });
  byId(id).append(holder);
  const parts = {
    show() {
      const part = current();
      back.disabled = part <= 0;
      on.disabled = part >= count - 1;
    },
  };
  return parts;
}

/* A stage told step by step. In index.html it has two buttons: ← back (id + "prev") and next → (id +
   "next"), and the places of each step carry data-step with the numbers of the steps that show them.
   From the second step on (or once a figure has been touched) its first words are folded away (fold, above).
   onStep(step) is called after every change.
   Back takes back first what the reader has done in this step (../../undo.js), once the stage has called steps.undoes. */
export function createSteps(id, lastStep, onStep) {
  const stage = byId(id);
  const back = byId(`${id}prev`);
  const next = byId(`${id}next`);
  const steps = { step: 0 };
  let undo = null;
  const done = new Set();          // the steps where the reader has done what they ask for
  let reached = false;             // the reader has got to the last step: from then on the arrow is there
  let shown = false;               // the stage is the one on screen: only then is the arrow its own

  /* What leads: the next button on a step that is done; the arrow to the next stage once the last step is
     done. */
  function lead() {
    setHighlighted(next, done.has(steps.step) && !next.disabled);
    if (!shown) return;
    setHighlighted(byId("next"), done.has(lastStep));
    setGuided(!reached);
  }

  steps.goTo = (step) => {
    steps.step = Math.max(0, Math.min(lastStep, step));
    if (steps.step === lastStep) reached = true;
    back.disabled = steps.step === 0;
    if (undo) undo.clear();
    next.disabled = steps.step === lastStep;
    const count = `${steps.step + 1}/${lastStep + 1}`;
    byId(`${id}count`).textContent = count;
    stage.querySelector("h2").dataset.count = count;      // on a phone held upright it is written there
    lead();
    turnPage(stage);
    stage.classList.remove("reread");
    for (const el of stage.querySelectorAll("[data-step]")) {
      el.hidden = !el.dataset.step.split(" ").includes(String(steps.step));
    }
    stage.scrollTop = 0;           // on a phone, a step begins at its top
    onStep(steps.step);
    if (steps.step > 0) fold(stage);
    stage.dispatchEvent(new CustomEvent("told", { bubbles: true }));
  };
  // the reader has done what this step asks for
  steps.ready = () => { done.add(steps.step); lead(); };
  // the stage comes on screen (true) or goes (false)
  steps.onScreen = (on) => { shown = on; lead(); };

  /* What the reader does in a step can be taken back: figures(), get() and set(kept) are those of ../../undo.js. */
  steps.undoes = ({ get = () => ({}), set, ...rest }) => {
    undo = createUndo(stage, {
      ...rest,
      get() {
        const { quiet = null, ...own } = get();
        return { ...own, quiet: { own: quiet, ready: done.has(steps.step), told: stage.classList.contains("told") } };
      },
      set({ quiet, ...own }) {
        if (!quiet.ready) done.delete(steps.step);
        stage.classList.toggle("told", quiet.told);
        set({ ...own, quiet: quiet.own });
        lead();
        stage.dispatchEvent(new CustomEvent("told", { bubbles: true }));
      },
      onChange() { back.disabled = steps.step === 0 && !(undo && undo.any); },
    });
  };

  back.addEventListener("click", () => {
    if (undo && undo.back()) return;
    done.delete(steps.step - 1);   // the step before begins again
    steps.goTo(steps.step - 1);
  });
  next.addEventListener("click", () => steps.goTo(steps.step + 1));
  return steps;
}

/* Where a canvas is in its stage: what one canvas draws can go on in another one from the same place. */
export function cornerOf(canvas) {
  const [own, stage] = [canvas, canvas.closest(".stage")].map((e) => e.getBoundingClientRect());
  return [own.left - stage.left, own.top - stage.top];
}
