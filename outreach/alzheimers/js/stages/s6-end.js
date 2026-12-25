/* Stage 6 · the end. The reader paints the brain with a finger, and the model with clearance (equation (10) of the report,
   fullStep in model.js) runs on it, live: under the brain its two lines, and under each term a bar, as long as the
   term is large now. Then that same run is unfolded, also with a finger, from the brain into its 83 lines (threads.js);
   if nothing has been painted, a run from where the disease begins. And the thanks, and where all this comes from. */
import { byId, createSteps, lessMotion, showKeyIdea, tell, tr } from "../dom.js";
import { createLoop } from "../loop.js";
import { fullStep, fullTerms, PARAMS } from "../model.js";
import { lightOf } from "../region.js";
import { Threads } from "../threads.js";
import { DROPS_PER_STEP, SEED_BRAAK_I } from "./shared.js";

const PACE = 55;                   // steps of the model in a second
const TURN = 0.1;                  // radians in a second: the brain turns slowly while the model runs
const STILL = 1e-4;                // it is over when every region is as good as ill and nothing changes more than this in a step
const LIT = 0.5;                   // of the light of a region that is ill: half of the regions over it, and the brain is lit
const MOST = 3000;                 // steps that are kept

// the terms as they are written: those of the model of the report, in its letters
const LINES = [
  [["change", "\\dfrac{dp_i}{dt}", "eqProtein"], "=", ["spread", "-\\dfrac{\\rho}{v_i}\\textstyle\\sum_{j} L_{ij}\\,p_j", "eqSpread"], "+",
    ["growth", "(\\lambda_{\\text{crit}}-\\lambda_i)\\,p_i", "eqGrowth"], "-", ["brake", "\\alpha\\,p_i^2", "eqBrake"]],
  [["clear", "\\dfrac{d\\lambda_i}{dt}", "eqCleaning"], "=", ["wear", "-\\beta\\,p_i\\,(\\lambda_i-\\lambda_{\\min})", "eqWear"]],
];

export default function setup(world) {
  const { regions, L, volumes } = world;
  const n = regions.length;
  const caption = byId("s6cap");
  const emptyButton = byId("s6empty");
  let active = false;
  let run = null;                  // { state: { c, l }, history: [c of every step], phase, still }
  let most = {};                   // the largest that each term has been in this run
  let steps = null;
  let owed = 0;                    // steps of the model that the time gone by still asks for
  let own = true;                  // the run that is unfolded is the one the reader has painted

  /* ---------- the two lines ---------- */
  const bars = {};
  const labels = [];
  const math = (element, latex) => {
    if (window.katex) window.katex.render(latex, element, { throwOnError: false });
    else element.textContent = latex;
  };
  for (const line of LINES) {
    const row = document.createElement("p");
    for (const piece of line) {
      const span = document.createElement("span");
      if (typeof piece === "string") { span.className = "sign"; math(span, piece); } else {
        const [name, latex, key] = piece;
        span.className = `term ${name}`;
        const [formula, bar, label] = ["span", "i", "small"].map((tag) => document.createElement(tag));
        math(formula, latex);
        span.append(formula, bar, label);
        bars[name] = span;
        labels.push([label, key]);
      }
      row.append(span);
    }
    byId("s6eqs").append(row);
  }

  function light(terms) {
    for (const [name, element] of Object.entries(bars)) {
      const now = terms ? terms[name] : 0;
      most[name] = Math.max(most[name] || 0, now);
      element.style.setProperty("--now", (most[name] > 0 ? now / most[name] : 0).toFixed(3));
    }
  }

  /* ---------- the brain that is painted ---------- */
  const brain = world.brain("c6", { onStroke: paint });
  const newRun = () => ({ state: { c: new Float64Array(n), l: new Float64Array(n).fill(PARAMS.l0) }, history: [new Float64Array(n)], phase: 0, still: false });

  const step = (its) => {
    const before = its.state.c;
    fullStep(L, volumes, its.state);
    if (its.history.length < MOST) its.history.push(its.state.c);
    its.phase += DROPS_PER_STEP;
    its.still = its.state.c.every((c, i) => lightOf(c) > 0.98 && Math.abs(c - before[i]) < STILL);
  };

  const show = (smooth = false) => brain.show(run ? run.state.c.map(lightOf) : new Float64Array(n), { smooth, phase: run ? run.phase : 0 });

  function paint(i) {
    if (!run) { run = newRun(); most = {}; }
    const c = Float64Array.from(run.state.c);
    c[i] = Math.min(1, c[i] + PARAMS.c0);
    run.state.c = c;
    run.still = false;
    threads.forget();
    show();
    write();
    loop.start();
  }

  const loop = createLoop((seconds) => {
    owed = Math.min(8, owed + seconds * PACE);
    for (; owed >= 1 && !run.still; owed -= 1) step(run);
    if (!lessMotion()) brain.yaw += seconds * TURN;
    light(fullTerms(L, volumes, run.state));
    show();
    const lit = run.state.c.filter((c) => lightOf(c) > LIT).length > n / 2;
    if (lit) steps.ready();
    if (lit !== run.lit || run.still) { run.lit = lit; write(); }
    return !run.still;
  });

  function empty() {
    loop.stop();
    run = null;
    threads.forget();
    light(null);
    show(true);
    write();
  }
  emptyButton.addEventListener("click", empty);
  // with the keyboard: the arrows go from one region to another, and Enter paints it
  brain.canvas.addEventListener("keydown", (event) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (way) brain.hover = brain.towards(brain.hover, way);
    else if ((event.key === "Enter" || event.key === " ") && brain.hover !== null) paint(brain.hover);
    else return;
    event.preventDefault();
    brain.draw();
  });

  /* ---------- and its lines ---------- */
  const threads = new Threads(byId("c6lines"), brain, (open) => {
    if (open) steps.ready();
    write();
  });

  /* The run to its end, at once: the lines show all of it. */
  function finished() {
    own = Boolean(run);
    const its = run || newRun();
    if (!run) for (const i of SEED_BRAAK_I) its.state.c[i] = PARAMS.c0;
    while (!its.still && its.history.length < MOST) step(its);
    return its.history;
  }

  steps = createSteps("s6", 1, (now) => {
    loop.stop();
    threads.pause();
    if (now === 1 && !threads.ready) threads.take(finished());
    if (active) enter();
    write();
  });

  function write() {
    if (!steps) return;
    const first = steps.step === 0;
    emptyButton.hidden = !run;
    const told = first ? (!run ? "idle" : run.still ? "still" : "run") : !threads.seen ? "idle" : own ? "own" : "seen";
    tell(caption, tr(`s6c${steps.step}${told}`));
    showKeyIdea(byId("s6key"), first ? (run && (run.lit || run.still) ? tr("s6k0") : "") : tr("s6k1"));
    byId("s6key").classList.remove("seen");
  }

  function enter() {
    if (steps.step === 1) { threads.resume(); return; }
    show();
    light(run ? fullTerms(L, volumes, run.state) : null);
    if (run && !run.still) loop.start();
  }

  steps.goTo(0);
  return {
    brain,
    enter() { active = true; steps.onScreen(true); enter(); },
    leave() { active = false; steps.onScreen(false); loop.stop(); threads.pause(); },
    translate() {
      for (const [label, key] of labels) label.textContent = tr(key);
      write();
      threads.draw();
    },
    redraw() { threads.draw(); },
  };
}
