/* The page: it sets up the stages (sections of index.html, scripts in stages/) and moves between them with
   the dots, the arrow and the scroll. Plain ES modules, no build step.
   The other files: fdtd.js (the simulation: Maxwell's equations on a grid), scenes.js (the fibres, the
   interface and the pond that the simulation runs on), view.js (the field drawn on a canvas), sim.js (a
   simulation that runs while its stage is on screen), rays.js (rays at a border, stage 1), yee.js (the
   cells of the grid, stage 2), chart.js (the charts of the report's results), dom.js (elements, language,
   steps, formulas), texts.js (the words, and where every number comes from).
   A stage script exports a function that returns { enter, leave, translate, redraw }: enter and leave when
   it comes on screen and goes; translate writes its texts again; redraw draws its canvases again. */
import { byId, lessMotion, setHighlighted, setLanguage, setPressed, tr } from "./dom.js";
import s0 from "./stages/s0-title.js";
import s1 from "./stages/s1-border.js";
import s2 from "./stages/s2-grid.js";
import s3 from "./stages/s3-fibre.js";
import s4 from "./stages/s4-bend.js";
import s5 from "./stages/s5-end.js";

const STAGES = [s0, s1, s2, s3, s4, s5];      // the section of each one is "s" + its number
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
    for (const entry of entries) {
      const index = Number(entry.target.id.slice(1));
      if (entry.isIntersecting && entry.intersectionRatio > 0.6 && index !== active) setActive(index);
    }
  }, { root: byId("deck"), threshold: [0.6] });
  STAGES.forEach((stage, i) => observer.observe(byId(`s${i}`)));

  for (const b of document.querySelectorAll(".lang button")) {
    b.addEventListener("click", () => applyLanguage(b.dataset.lang));
  }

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
  document.fonts.load("16px \"Berenis ADF Pro\"").then(redrawAll);
  // the formulas: again, once KaTeX is there (it loads with defer, after this module may have run)
  if (!window.katex) window.addEventListener("load", () => { for (const stage of stages) stage.translate(); });
}

start();
