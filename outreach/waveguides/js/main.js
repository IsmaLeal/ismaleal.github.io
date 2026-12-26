/* The page: it sets up the stages (sections of index.html, scripts in stages/) and moves between them with
   the dots, the arrow and the scroll. Plain ES modules, no build step.
   The other files: fdtd.js (the simulation: Maxwell's equations on a grid, and the modes of a core) with kernel.js (its sums, made
   fast), paths.js
   (the line that a thread follows), scenes.js (the threads, the border and the pond that the simulation runs
   on), painter.js and view.js (the field drawn, on the graphics card or without it), sim.js (a simulation
   that runs while its stage is on screen), bender.js (a thread that the reader bends, stages 4 and 5), rays.js
   (rays at a border, stage 1), bendloss.js (the light that a bend lets out, worked out) and real.js (the board at
   real size, stage 6), yee.js (the cells of the grid, stage 2), spectrum.js (the modes counted, stage
   3), chart.js (the charts of the results), draw.js (arrows, words, handles), dom.js (elements, language,
   steps, formulas), texts.js (the words, and where every number comes from).
   A stage script exports a function that returns { enter, leave, translate, redraw }: enter and leave when
   it comes on screen and goes; translate writes its texts again; redraw draws its canvases again. */
import { byId, lessMotion, small, setHighlighted, setLanguage, setPressed, tr } from "./dom.js";
import s0 from "./stages/s0-title.js";
import s1 from "./stages/s1-border.js";
import s2 from "./stages/s2-grid.js";
import s3 from "./stages/s3-fibre.js";
import s4 from "./stages/s4-bend.js";
import s5 from "./stages/s5-message.js";
import s6 from "./stages/s6-lab.js";
import s7 from "./stages/s7-end.js";

const STAGES = [s0, s1, s2, s3, s4, s5, s6, s7];      // the section of each one is "s" + its number
let stages = [];
let active = 0;

function goTo(index) {
  byId(`s${index}`).scrollIntoView({ behavior: lessMotion() ? "auto" : "smooth" });
}

function setActive(index) {
  if (index !== active) stages[active].leave();
  active = index;
  document.querySelectorAll("#dots button").forEach((b, i) => b.setAttribute("aria-current", i === index ? "true" : "false"));
  setHighlighted(byId("next"), false);
  byId("next").classList.remove("guided");
  byId("next").hidden = index === STAGES.length - 1;
  stages[index].enter();
}

function applyLanguage(lang) {
  setLanguage(lang);
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = tr(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-label]")) el.setAttribute("aria-label", tr(el.dataset.i18nLabel));
  for (const b of document.querySelectorAll(".lang button")) setPressed(b, b.dataset.lang === lang);
  document.title = `${tr("title")} | Isma Leal`;
  for (const stage of stages) stage.translate();
}

function redrawAll() {
  for (const stage of stages) stage.redraw();
}

function bindPage() {
  STAGES.forEach((stage, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `${i + 1}`);
    b.addEventListener("click", () => goTo(i));
    li.appendChild(b);
    byId("dots").appendChild(li);
  });
  byId("next").addEventListener("click", () => goTo(Math.min(STAGES.length - 1, active + 1)));

  // which stage is on screen: the one that fills most of the deck
  const observer = new IntersectionObserver((entries) => {
    // on a busy page the entries of several frames come together, grouped by section: taken in order of time,
    // the last one to win is the section that is on screen now
    for (const entry of [...entries].sort((a, b) => a.time - b.time)) {
      const index = Number(entry.target.id.slice(1));
      if (entry.isIntersecting && entry.intersectionRatio > 0.6 && index !== active) setActive(index);
      else if (entry.isIntersecting) stages[index].redraw();     // it is coming into sight: its figure is ready
    }
  }, { root: byId("deck"), threshold: [0.02, 0.6] });
  STAGES.forEach((stage, i) => observer.observe(byId(`s${i}`)));

  // the keys that turn a page turn the stages
  document.addEventListener("keydown", (event) => {
    const by = { PageDown: 1, PageUp: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    goTo(Math.max(0, Math.min(STAGES.length - 1, active + by)));
  });

  for (const b of document.querySelectorAll(".lang button")) {
    b.addEventListener("click", () => applyLanguage(b.dataset.lang));
  }

  // On a phone every stage but the last starts with its heading and first paragraph alone, over the figure
  // (class "fresh"); the button under them, or a touch anywhere, takes them away, and only back brings them again
  // (dom.js, unfold).
  for (const stage of document.querySelectorAll(".stage:not(#s7)")) {
    const go = document.createElement("button");
    go.type = "button";
    go.className = "go";
    go.dataset.i18n = "go";
    stage.querySelector(".first").after(go);
    stage.classList.add("fresh");
    stage.addEventListener("click", (event) => {
      if (!small.matches || !stage.classList.contains("fresh") || event.target.closest("[id$='prev']")) return;
      stage.classList.remove("fresh");
      stage.dispatchEvent(new Event("fold"));
    });
    stage.addEventListener("fold", () => {
      stage.scrollTop = 0;
      stage.querySelector(".txt").scrollTop = 0;
      // its figure has another size now: it starts as when the stage comes on screen
      if (stage.id === `s${active}`) stages[active].enter();
    });
  }
  small.addEventListener("change", () => { for (const stage of stages) stage.translate(); });

  // On a phone the words that do not fit are scrolled in their own box (waveguides.css), and fade at its bottom
  // edge while there are more under it (class "more"); a formula wider than its box fades at its right edge
  // (class "wide").
  for (const stage of document.querySelectorAll(".stage")) {
    const words = stage.querySelector(".txt");
    const formulas = stage.querySelectorAll(".fx p");
    let asked = false;
    const measure = () => {
      asked = false;
      words.classList.toggle("more", words.scrollHeight - words.clientHeight - words.scrollTop > 6);
      for (const p of formulas) p.classList.toggle("wide", p.scrollWidth - p.clientWidth - p.scrollLeft > 3);
    };
    // once per frame at most, after whatever has changed the words
    const mark = () => { if (!asked) { asked = true; requestAnimationFrame(measure); } };
    words.addEventListener("scroll", mark, { passive: true });
    for (const p of formulas) p.addEventListener("scroll", mark, { passive: true });
    new MutationObserver(mark).observe(stage, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["hidden"] });
    new ResizeObserver(mark).observe(words);
    stage.addEventListener("click", mark);
    document.fonts.ready.then(mark, () => {});
  }

  // on a phone held sideways the figure needs its whole column: what to do goes with the text; the formulas and
  // the table go with it on any phone
  const low = window.matchMedia("(max-height: 500px)");
  const placeWords = () => {
    for (const box of document.querySelectorAll(".stage:not(#s7) .do")) {
      const stage = box.closest(".stage");
      stage.querySelector(low.matches ? ".txt" : ".fig").prepend(box);
    }
    for (const extra of document.querySelectorAll(".results, .fx")) {
      const stage = extra.closest(".stage");
      if (small.matches) stage.querySelector(".mhead").after(extra);
      else stage.querySelector(extra.matches(".fx") && stage.querySelector(".fig .results") ? ".fig .results" : ".fig .ctl").before(extra);
    }
  };
  for (const screen of [low, small]) screen.addEventListener("change", placeWords);
  if (small.matches) placeWords();

  // a figure changes its size when the window does, or when a text beside it folds away
  const sizes = new ResizeObserver(redrawAll);
  for (const canvas of document.querySelectorAll(".stage canvas")) sizes.observe(canvas);
}

function start() {
  stages = STAGES.map((setup) => setup());
  bindPage();
  applyLanguage("es");
  setActive(0);
  // the canvases that write words: again, once the font of the page is there
  document.fonts.load("16px \"Berenis ADF Pro\"").then(redrawAll, () => {});
  // the formulas: again, once KaTeX is there (it loads with defer, after this module may have run)
  if (!window.katex) window.addEventListener("load", () => { for (const stage of stages) stage.translate(); });
}

start();
