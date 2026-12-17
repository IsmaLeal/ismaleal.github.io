/* The optional stage, between the stages 3 and 4 · from the brain to a graph to a matrix, in seven steps:
   the regions leave the brain and stand in a ring (ring.js); a graph of five regions and its matrix of
   weights A; its Laplacian L = D - A, whose rows add up to zero; a row of L times the levels, which is the
   equation of one region (toygraph.js); then the real 83: the matrix A as a picture, where a cell is a
   fibre of the brain; a row of L as the equation of its region, with its own numbers; and the whole model
   in one line, dc/dt = -rho V^-1 L c + alpha c o (1 - c) (matrix.js).
   The mathematics are those of model.js: L = D - A (laplacian), and fisherStep for the signs and the
   volumes. Everything on the real brain is the model without clearance, seeded where the disease begins. */
import { hideCard, showCard } from "../card.js";
import { CHANGE, GROWTH, INK } from "../colour.js";
import { byId, createSteps, language, numberText, say, setHighlighted, setPressed, showKeyIdea, signedText, smallText, tr } from "../dom.js";
import { MatrixView } from "../matrix.js";
import { DT, fisherTerms, PARAMS } from "../model.js";
import { regionName } from "../names.js";
import { Ring } from "../ring.js";
import { createTimeline } from "../timeline.js";
import { TOY, ToyGraph } from "../toygraph.js";
import { SEED_BRAAK_I } from "./shared.js";

const [GRAPH, SMALL, LAPLACE, ROW, PICTURE, EQUATION, VECTOR] = [0, 1, 2, 3, 4, 5, 6];
const TOY_VIEWS = { [SMALL]: "weights", [LAPLACE]: "laplace", [ROW]: "row" };
const UNITS = 30;                  // of the model's time: by then the 83 regions are full
const SECONDS = 7.5;
const DROPS = 0.03;                // how far a drop travels along its fibre in one step of the model
const FRONT = 11;                  // when the wave is half way: the moment of the equation of one region
const PIECES = ["change", "scale", "matrix", "level", "growth"];
const FASTEST = PARAMS.alpha / 4;  // the largest growth, at c = 1/2
const SMALL_DIGITS = "₀₁₂₃₄₅₆₇₈₉";

const low = (i) => String(i + 1).replace(/\d/g, (d) => SMALL_DIGITS[d]);   // the number of a region, as a subscript

export default function setup(world) {
  const { regions, volumes, L, A, links } = world;
  const caption = byId("smcap");
  const done = new Set();          // the steps whose idea the reader has seen happen
  const touched = new Set();       // the pieces of the equation already touched
  let loose = false;               // GRAPH: the regions are in the ring
  let levelSet = 0;                // ROW: which of the sets of levels of the small graph
  let even = false;                // ROW: all the levels are equal
  let flown = false;               // PICTURE: the fibres have flown to their cells once
  let picked = false;              // the reader has chosen a cell of the picture
  let piece = null;                // VECTOR: the piece of the equation that is lit

  const run = () => world.run(SEED_BRAAK_I, false);
  const card = (i, x, y, touch) => showCard(i === null ? null : regions[i], x, y, { touch });

  const brain = world.brain("cm", {
    onHover: (i, x, y) => card(i, x, y, false),
    onTurn: hideCard,
    onTap(i, x, y, touch) {
      card(i, x, y, touch);
      if (i === null || steps.step === GRAPH || steps.step === VECTOR) return;
      // a region of the brain is a row of the matrix
      matrix.row = i;
      matrix.column = i;
      choose();
    },
  });
  const ring = new Ring(byId("cmring"), brain, {
    onTap: card,
    onArrive() {
      if (loose) finish();
      else byId("smpair").classList.remove("loose");
      write();
    },
  });
  const toy = new ToyGraph(byId("cmtoy"), () => {
    const { step } = steps;
    if (step === SMALL && toy.placed.size === TOY.edges.length && toy.row !== null) finish();
    if (step === LAPLACE && toy.phase === "L" && toy.row !== null) finish();
    write();
  });
  const matrix = new MatrixView(byId("cmmat"), A, L, links, () => {
    hideCard();
    choose();
  });

  /* The reader has chosen a cell of the picture, or a region of the brain: the brain shows that row. */
  function choose() {
    picked = true;
    const { row, column } = matrix;
    brain.focus = row;
    brain.selected = row;
    brain.partner = steps.step === PICTURE && column !== row && A[row][column] > 0 ? column : null;
    matrix.draw();
    brain.requestDraw();
    if (steps.step === PICTURE || steps.step === EQUATION) finish();
    write();
  }

  /* What one piece of the equation is worth in each region, from 0 to 1 on its own scale. */
  function lens(conc, terms) {
    if (piece === "change") return { values: terms.growth.map((g, i) => Math.max(0, g + terms.spread[i]) / FASTEST), colour: CHANGE };
    if (piece === "growth") return { values: terms.growth.map((g) => g / FASTEST), colour: GROWTH };
    if (piece === "scale") return { values: volumes.map((v) => v / Math.max(...volumes)), colour: INK };
    return null;
  }

  const timeline = createTimeline("sm", {
    frames: UNITS / DT + 1,
    seconds: SECONDS,
    onFrame(k) {
      if (steps.step !== VECTOR) return;
      const conc = run().c[k];
      const terms = fisherTerms(L, volumes, conc);
      matrix.levels = conc;
      matrix.columns = {
        change: terms.growth.map((g, i) => Math.max(0, g + terms.spread[i]) / FASTEST),
        growth: terms.growth.map((g) => g / FASTEST),
      };
      matrix.piece = piece;
      matrix.draw();
      brain.show(piece === "matrix" ? null : conc, { phase: k * DROPS, lens: lens(conc, terms), smooth: fading });
    },
  });
  let fading = false;              // the next frame is a jump, not the next moment of a run

  function jump(draw) {
    fading = true;
    draw();
    fading = false;
  }

  const steps = createSteps("sm", VECTOR, (step) => {
    hideCard();
    timeline.pause();
    piece = null;
    brain.focus = null;
    brain.selected = null;
    brain.partner = null;
    byId("smpair").classList.toggle("solo", step === GRAPH);
    byId("smpair").classList.toggle("wide", step === VECTOR);
    byId("smpair").classList.remove("loose");
    loose = false;
    ring.reset();
    if (step === GRAPH) {
      brain.show(null);
    } else if (step in TOY_VIEWS) {
      toy.use(TOY_VIEWS[step]);
      if (step === ROW) { even = false; toy.setLevels(TOY.levels[levelSet]); }
      toy.draw();
    } else if (step === PICTURE) {
      matrix.use("weights");
      brain.show(null);
      if (matrix.row !== null && picked) choose();
      if (!flown) { flown = true; matrix.arrive(); } else matrix.draw();
    } else if (step === EQUATION) {
      matrix.use("row");
      if (matrix.row === null) { matrix.row = SEED_BRAAK_I[0]; matrix.column = SEED_BRAAK_I[0]; }
      const conc = run().c[FRONT / DT];
      matrix.levels = conc;
      brain.focus = matrix.row;
      brain.selected = matrix.row;
      jump(() => brain.show(conc));
      matrix.draw();
    } else {
      matrix.use("product");
      jump(() => timeline.goTo(FRONT / DT));
    }
    write();
  });

  function finish() {
    if (done.has(steps.step)) return;
    done.add(steps.step);
    steps.ready();
  }

  /* The sum that a row of the small graph makes with the levels: 1·(0,8 − 0,2) + 3·(0,5 − 0,2)... */
  function rowSum(i) {
    const c = toy.levels;
    const terms = toy.neighbours(i).map(([j, w]) => `<span class="nb">${w}·(${numberText(c[j], 1)} − ${numberText(c[i], 1)})</span>`);
    return `${terms.join(" + ")} <span class="nb"><span class="op">=</span> <b class="spread">${signedText(toy.spread()[i], 1)}</b></span>`;
  }

  /* The equation of region i of the brain with its own numbers, at the moment FRONT of the run. */
  function ownEquation(i) {
    const conc = run().c[FRONT / DT];
    const terms = fisherTerms(L, volumes, conc);
    let sum = 0;                   // what the row of L gives with the levels
    for (let j = 0; j < conc.length; j += 1) sum += L[i][j] * conc[j];
    // each of the two results, and under it the numbers that it is made of
    const spread = `−(${numberText(PARAMS.rho)} / ${numberText(volumes[i], 0)}) · (${smallText(sum)})`;
    const growth = `${numberText(PARAMS.alpha, 1)} · ${numberText(conc[i])} · ${numberText(1 - conc[i])}`;
    return `<span class="op">=</span> <span class="t spread"><b>${smallText(terms.spread[i])}</b><span class="w">${spread}</span></span>`
      + ` <span class="op">+</span> <span class="t grow"><b>${smallText(terms.growth[i])}</b><span class="w">${growth}</span></span>`;
  }

  function captionKey() {
    const { step } = steps;
    if (step === GRAPH) return loose ? "smc0loose" : "smc0idle";
    if (step === SMALL) {
      if (toy.placed.size === 0) return "smc1idle";
      if (toy.placed.size < TOY.edges.length) return "smc1some";
      return toy.row === null ? "smc1all" : "smc1row";
    }
    if (step === LAPLACE) return `smc2${toy.phase}${toy.phase === "L" && toy.row !== null ? "row" : ""}`;
    if (step === ROW) return toy.row === null ? "smc3idle" : (even ? "smc3even" : "smc3row");
    if (step === PICTURE) {
      if (!picked) return "smc4idle";
      if (matrix.row === matrix.column) return "smc4row";
      return A[matrix.row][matrix.column] > 0 ? "smc4cell" : "smc4none";
    }
    if (step === EQUATION) return "smc5";
    return `smc6${piece || "idle"}`;
  }

  function write() {
    const { step } = steps;
    const name = (i) => regionName(regions[i], language());
    const i = toy.row ?? 0;
    say(caption, tr(captionKey(), { i: i + 1 }));
    showKeyIdea(byId("smkey"), done.has(step) ? tr(`smk${step}`) : "");
    say(byId("smnote"), tr(`smnote${step}`));
    say(byId("smfree"), tr(loose ? "smback" : "smfree"));
    setHighlighted(byId("smfree"), step === GRAPH && !loose && !done.has(GRAPH));
    // the small graph: the two cells of a fibre; the sum of a row; a row times the levels
    const [a, b, w] = TOY.edges[toy.edge ?? 0];
    say(byId("smcells"), toy.edge === null ? "" : `A${low(a)}${low(b)} = A${low(b)}${low(a)} = ${w}`);
    const cells = [0, 1, 2, 3, 4].map((j) => toy.value(i, j)).map((v) => (v < 0 ? `(−${-v})` : String(v)));
    say(byId("smsum"), toy.row === null ? "" : `${tr("smrowOf", { i: i + 1 })} ${cells.join(" + ")} = ${toy.rowSum(i)}`);
    for (const phase of ["A", "D", "L"]) {
      setPressed(byId(`sm${phase}`), toy.phase === phase);
      setHighlighted(byId(`sm${phase}`), step === LAPLACE && !done.has(LAPLACE) && phase === { A: "D", D: "L" }[toy.phase]);
    }
    say(byId("smrowi"), String(i + 1));
    byId("smrow").innerHTML = step === ROW && toy.row !== null ? rowSum(i) : "";
    setHighlighted(byId("smeven"), step === ROW && toy.row !== null && !even && !done.has(ROW));
    // the real brain: what the chosen cell is, and the equation of its row
    const { row, column } = matrix;
    let readout = "";
    if (step === PICTURE && row !== null && picked) {
      readout = row === column
        ? tr("smreadRow", { a: name(row), n: A[row].filter((v) => v > 0).length })
        : tr("smreadCell", { a: name(row), b: name(column), w: smallText(A[row][column]) });
    }
    if (step === EQUATION && row !== null) {
      readout = tr("smreadEq", { a: name(row), n: A[row].filter((v) => v > 0).length, v: numberText(volumes[row], 0) });
    }
    say(byId("smread"), readout);
    byId("smown").innerHTML = step === EQUATION && row !== null ? ownEquation(row) : "";
    for (const button of byId("smeq").querySelectorAll("button")) {
      setPressed(button, button.dataset.piece === piece);
      setHighlighted(button, step === VECTOR && touched.size === 0 && button.dataset.piece === "matrix");
    }
  }

  byId("smfree").addEventListener("click", () => {
    hideCard();
    loose = !loose;
    if (loose) { brain.draw(); byId("smpair").classList.add("loose"); }
    ring.go(loose);
    write();
  });
  for (const phase of ["A", "D", "L"]) {
    byId(`sm${phase}`).addEventListener("click", () => { toy.show(phase); write(); });
  }
  byId("smlevels").addEventListener("click", () => {
    levelSet = (levelSet + 1) % TOY.levels.length;
    even = false;
    toy.setLevels(TOY.levels[levelSet]);
    write();
  });
  byId("smeven").addEventListener("click", () => {
    even = true;
    toy.setLevels(TOY.levels[0].map(() => TOY.even));
    if (toy.row !== null) finish();
    write();
  });
  byId("smfly").addEventListener("click", () => matrix.arrive());
  for (const button of byId("smeq").querySelectorAll("button")) {
    button.addEventListener("click", () => {
      piece = piece === button.dataset.piece ? null : button.dataset.piece;
      if (piece) touched.add(piece);
      if (touched.size === PIECES.length) finish();
      jump(timeline.refresh);
      write();
    });
  }

  steps.goTo(GRAPH);
  return {
    brain,
    enter() {
      if (steps.step === VECTOR) timeline.refresh(); else brain.draw();
    },
    leave() { timeline.pause(); },
    translate() { write(); toy.draw(); if (steps.step === VECTOR) timeline.refresh(); },
    redraw() { toy.draw(); ring.draw(); matrix.draw(); },
  };
}
