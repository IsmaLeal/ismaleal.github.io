/* The page: it loads the data, sets up the stages (sections of index.html, scripts in stages/), and moves
   between them with the dots, the arrow and the scroll.
   The other files: model.js (the equations), brain.js (the 3D drawing), cortex.js (the surface and the
   fibres with WebGL), fibres.js (which fibres, and their curves), vessel.js, vessels.js and growth.js (the
   glasses of the stages 2 and 3), liquid.js (the proteins that fill every glass), becomeglasses.js (two rooms that
   become two glasses), comecloser.js (from the dish to a small piece of it), region.js (one region that cleans), drain.js (the glass with a drain of stage 4),
   plane.js (the map of the stages 4 and 5), fireworks.js (the fireworks of the brain, in stage 6), timeline.js (a slider and a play button),
   card.js (the region card), names.js (the region names), colour.js, dom.js (elements, language, steps),
   edges.js (all the connections, or the main ones), texts.js (the words), loop.js (a drawing that moves),
   glint.js (a light round the red words that say what to do, when they change).
   Where the two rules come from: crowd.js (dots that cross between two rooms), many.js (83 glasses),
   cloud.js (how long they take to get far), meetings.js (a protein that spoils another when they meet) and dishes.js (each rule alone, and both).
   The first stage: opening.js (how it comes little by little), ring.js (the regions in a ring), matrix.js (the 83 x 83 matrix as a picture) and numbers.js
   (its numbers).
   A stage script exports a function of the world (below) that returns { brain, enter, leave, translate,
   redraw }: enter and leave when it comes on screen and goes; translate writes its texts again; redraw,
   if there is one, draws what is not its brain. brain is null in a stage without one (stages/sp-protein.js,
   with the film of misfold.js). */
import { Brain } from "./brain.js";
import { hideCard, moveCard } from "./card.js";
import { Cortex } from "./cortex.js";
import { byId, fold, foldOnTouch, lessMotion, reread, setGuided, setHighlighted, setLanguage, setPressed, tell, tr } from "./dom.js";
import { edges, onEdges, setEdges } from "./edges.js";
import { Fibres } from "./fibres.js";
import { lightOrders } from "./glint.js";
import { laplacian, PARAMS, simulate, stepCount } from "./model.js";
import s0 from "./stages/s0-brain.js";
import s1 from "./stages/s1-seed.js";
import s2 from "./stages/s2-spread.js";
import s3 from "./stages/s3-grow.js";
import s4 from "./stages/s4-drain.js";
import s5 from "./stages/s5-map.js";
import s6 from "./stages/s6-end.js";
import sp from "./stages/sp-protein.js";

// the stages in the order of the page: the id of the section of each one, and its script.
const STAGES = [
  { id: "s0", setup: s0 },
  { id: "sp", setup: sp },
  { id: "s1", setup: s1 },
  { id: "s2", setup: s2 },
  { id: "s3", setup: s3 },
  { id: "s4", setup: s4 },
  { id: "s5", setup: s5 },
  { id: "s6", setup: s6 },
];
let stages = [];
let active = 0;
let arrivedAt = 0;                 // when the stage on screen came
const READ_MS = 3000;              // a stage left sooner than this was only passed by: its words are still new

/* What every stage works with: the data, the runs of the model, and new brains. */
function makeWorld(regions, A) {
  const volumes = regions.map((r) => r.volume);
  const L = laplacian(A);
  const links = [];
  for (let i = 0; i < A.length; i += 1) {
    for (let j = i + 1; j < A.length; j += 1) {
      if (A[i][j] > 0) links.push([i, j, A[i][j]]);
    }
  }
  const fibres = new Fibres(regions, links);
  const runs = new Map();                     // simulations already computed
  return {
    regions,
    volumes,
    A,
    L,
    links,
    fibres,
    steps: stepCount(),
    run(seeds, withClearance, params = PARAMS) {
      const key = JSON.stringify([seeds, withClearance, params]);
      if (!runs.has(key)) runs.set(key, simulate(L, volumes, seeds, withClearance, params));
      return runs.get(key);
    },
    brain: (id, options) => new Brain(byId(id), regions, fibres, options),
  };
}

function goTo(index) {
  byId(STAGES[index].id).scrollIntoView({ behavior: lessMotion() ? "auto" : "smooth" });
}

function setActive(index) {
  if (index !== active) {
    stages[active].leave();
    const left = byId(STAGES[active].id);
    left.classList.remove("reread");
    if (!left.classList.contains("asking") && performance.now() - arrivedAt > READ_MS) fold(left);
    arrivedAt = performance.now();
  }
  hideCard();
  active = index;
  STAGES.forEach(({ id }, i) => byId(id).classList.toggle("here", i === index));       // the stage on the screen (alzheimers.css)
  document.querySelectorAll("#dots button").forEach((b, i) => b.setAttribute("aria-current", i === index ? "true" : "false"));
  setHighlighted(byId("next"), false);
  setGuided(false);
  byId("next").hidden = index === STAGES.length - 1;
  stages[index].enter();
  showWhere();
}

/* On a phone the title of a stage goes with its first words (fold in dom.js). Where they were stays the handle
   of the stage (.handle in alzheimers.css): the number, the title in small and the step, "2 · How it spreads ·
   5/6 ▾". A tap on it brings those words back under it, and another one takes them away. */
function showWhere() {
  const stage = byId(STAGES[active].id);
  const handle = stage.querySelector(".txt .handle");
  if (!handle) return;                                 // the stage of the seed: its words stay
  const title = stage.querySelector(".txt h1, .txt h2");
  const number = title.querySelector(".num");
  const words = title.querySelector("[data-i18n]") || title;
  const parts = [["n", number ? number.textContent : ""], ["t", words.textContent], ["c", title.dataset.count || ""], ["v", "▾"]];
  handle.replaceChildren(...parts.filter(([, text]) => text).map(([kind, text]) => {
    const span = document.createElement("span");
    span.className = kind;
    span.textContent = text;
    return span;
  }));
  handle.setAttribute("aria-label", tr("reread"));
  handle.setAttribute("aria-expanded", stage.classList.contains("reread") ? "true" : "false");
}

/* The words of a stage have gone, and its figure is larger: the card goes on beside its region. */
function followFold(event) {
  showWhere();
  const { brain } = stages[STAGES.findIndex((stage) => stage.id === event.target.id)];
  if (!brain || brain.selected === null) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (brain.selected === null) return;
    brain.draw();
    const { left, top } = brain.canvas.getBoundingClientRect();
    const [x, y] = brain.screen[brain.selected];
    moveCard(left + x, top + y);
  }));
}

/* While the words go little by little (fold in dom.js), at every frame. */
function followFolding(event) {
  const { brain } = stages[STAGES.findIndex((stage) => stage.id === event.target.id)];
  if (!brain || brain.selected === null) return;
  const { left, top } = brain.canvas.getBoundingClientRect();
  const [x, y] = brain.screen[brain.selected];
  moveCard(left + x, top + y);
}

function applyLanguage(lang) {
  setLanguage(lang);
  hideCard();
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-i18n]")) {
    if (el.classList.contains("caption")) tell(el, tr(el.dataset.i18n)); else el.textContent = tr(el.dataset.i18n);
  }
  for (const el of document.querySelectorAll("[data-i18n-label]")) el.setAttribute("aria-label", tr(el.dataset.i18nLabel));
  for (const b of document.querySelectorAll(".lang button")) setPressed(b, b.dataset.lang === lang);
  document.title = `${tr("title")} | Isma Leal`;
  for (const stage of stages) stage.translate();
  showWhere();
}

function redrawAll() {
  for (const stage of stages) {
    if (stage.brain) stage.brain.draw();
    if (stage.redraw) stage.redraw();
  }
}

/* Over every brain, a switch between all the connections and the main ones (edges.js). In a stage with a
   graph (stages/s0-brain.js) the switch has a third side: as mathematicians see it. */
function addEdgeSwitches() {
  const groups = [];               // [the switch, its stage]
  for (const stage of stages) {
    const { brain } = stage;
    if (!brain) continue;
    const group = document.createElement("div");
    group.className = "edges";
    group.setAttribute("role", "group");
    group.dataset.i18nLabel = "edgesLabel";
    for (const mode of ["all", "simple"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.edges = mode;
      b.dataset.i18n = mode === "all" ? "edgesAll" : "edgesSimple";
      b.addEventListener("click", () => {
        if (stage.setGraph) stage.setGraph(false);
        setEdges(mode);
        mark();
      });
      group.appendChild(b);
    }
    if (stage.setGraph) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.edges = "graph";
      b.dataset.i18n = "edgesGraph";
      b.addEventListener("click", () => { stage.setGraph(true); mark(); });
      group.appendChild(b);
    }
    groups.push([group, stage]);
    brain.canvas.parentElement.appendChild(group);
  }
  const mark = () => {
    for (const [group, stage] of groups) {
      const mode = stage.graph ? "graph" : edges.mode;
      for (const b of group.querySelectorAll("button")) setPressed(b, b.dataset.edges === mode);
    }
  };
  mark();
  onEdges(() => {
    mark();
    for (const stage of stages) stage.translate();
    redrawAll();
  });
}

function bindPage() {
  addEdgeSwitches();
  // the + − reset buttons of each figure: they belong to the brain of their stage; data-zoom is the action
  for (const b of document.querySelectorAll(".zoom button")) {
    b.addEventListener("click", () => {
      const { brain } = stages[STAGES.findIndex((stage) => stage.id === b.closest(".stage").id)];
      hideCard();
      if (b.dataset.zoom === "reset") brain.resetZoom();
      else brain.zoomBy(b.dataset.zoom === "in" ? 1.25 : 0.8);
    });
  }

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

  for (const { id } of STAGES) foldOnTouch(byId(id));
  byId("deck").addEventListener("told", followFold);
  byId("deck").addEventListener("folding", followFolding);
  // the handle of each stage that has a title in its text: the first thing of that text
  for (const { id } of STAGES) {
    const stage = byId(id);
    if (!stage.querySelector(".txt h1, .txt h2")) continue;
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "handle";
    handle.addEventListener("click", () => {
      reread(stage);
      hideCard();
      showWhere();
    });
    stage.querySelector(".txt").prepend(handle);
  }

  // which stage is on screen: the one that fills most of the deck
  const observer = new IntersectionObserver((entries) => {
    // on a busy page the entries of several frames come together, grouped by section: taken in order of time,
    // the last one to win is the section that is on screen now
    for (const entry of [...entries].sort((a, b) => a.time - b.time)) {
      const index = STAGES.findIndex((stage) => stage.id === entry.target.id);
      if (entry.isIntersecting && entry.intersectionRatio > 0.6 && index !== active) setActive(index);
    }
  }, { root: byId("deck"), threshold: [0.6] });
  STAGES.forEach((stage) => observer.observe(byId(stage.id)));

  for (const b of document.querySelectorAll(".lang button")) {
    b.addEventListener("click", () => applyLanguage(b.dataset.lang));
  }

  // a figure changes its size when the window does, or when a text beside it folds away
  const sizes = new ResizeObserver(redrawAll);
  for (const canvas of document.querySelectorAll(".stage canvas")) sizes.observe(canvas);
  window.addEventListener("resize", hideCard);
}

async function start() {
  const base = new URL(".", import.meta.url);
  const load = async (path, kind) => {
    const answer = await fetch(new URL(path, base));
    if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
    return answer[kind]();
  };
  const [regions, connections] = await Promise.all([
    load("../data/regions.json", "json"),
    load("../data/connectivity.json", "json"),
  ]);
  const world = makeWorld(regions, connections.A2);
  stages = STAGES.map((stage) => stage.setup(world));
  bindPage();
  applyLanguage("es");
  lightOrders();
  setActive(0);
  // the glasses and the chart write on their canvas: again, once the font of the page is there
  document.fonts.load("16px \"Berenis ADF Pro\"").then(redrawAll);

  // the surface of the brain comes last: the page works without it
  const surface = await load("../data/cortex.bin", "arrayBuffer").catch((error) => { console.error(error); return null; });
  const cortex = surface && new Cortex(surface, regions, world.fibres);
  for (const { brain } of stages) {
    if (!brain) continue;
    brain.cortex = cortex;
    brain.draw();
  }
  await document.fonts.ready;
  world.loaded = true;             // the first stage opens now
  stages[active].enter();
}

start().catch((error) => {
  console.error(error);
});
