/* Stage 0 · one brain, turned by hand. A tap on a region lights its fibres. Its switch has a third side, which
   no other stage has: the same thing as mathematicians see it. The regions leave the brain and stand in a
   ring (ring.js), and with them comes the matrix of the weights twice: in colours (matrix.js) and with its
   numbers (numbers.js); a point of the graph and its row in the two matrices light together.
   The reader is led to the two other sides of the switch, one at a time: a small circle beats on the corner of
   a side not pressed yet and a few words under it say what it shows (.unseen in alzheimers.css). The first
   comes when the reader has moved the brain, or after a while; the second, once the first has been pressed. */
import { hideCard, showCard } from "../card.js";
import { byId, fold, numberText, sayNote, tell, tr } from "../dom.js";
import { edges } from "../edges.js";
import { MatrixView } from "../matrix.js";
import { NumberMatrix } from "../numbers.js";
import { Ring } from "../ring.js";

export default function setup(world) {
  const { regions, links, fibres, A, L } = world;
  const pair = byId("s0pair");
  const degree = regions.map((r, i) => links.filter(([a, b]) => a === i || b === i).length);
  let arrived = false;
  let graph = false;               // the third side of the switch is on
  const TIPS = ["simple", "graph"];      // the sides of the switch the reader is led to, in this order
  const pending = new Set(TIPS);         // those not pressed yet
  let leading = null;                    // the timer of the next one
  const side = (mode) => pair.querySelector(`.edges [data-edges="${mode}"]`);
  const all = () => numberText(links.length, 0).replace(/\D/g, "");

  /* The words of each side, in its button (the switch is made after this stage: js/main.js). */
  function writeTips() {
    for (const mode of TIPS) {
      const b = side(mode);
      if (!b) continue;
      let tip = b.querySelector(".tip");
      if (!tip) {
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.setAttribute("aria-hidden", "true");
        tip = document.createElement("span");
        tip.className = "tip";
        b.append(dot, tip);
        b.addEventListener("click", () => {
          pending.delete(mode);
          b.classList.remove("unseen");
          lead(2500);
        });
      }
      tip.textContent = tr(mode === "simple" ? "s0tipSimple" : "s0tipGraph", { all: all() });
    }
  }
  /* In `ms`, the circle and the words of the first side not pressed yet; one at a time. */
  function lead(ms) {
    if (leading !== null || pair.querySelector(".edges .unseen")) return;
    leading = setTimeout(() => {
      leading = null;
      writeTips();
      if (edges.mode === "simple") pending.delete("simple");
      const mode = TIPS.find((m) => pending.has(m));
      if (mode && side(mode) && !graph) side(mode).classList.add("unseen");
    }, ms);
  }

  const card = (i, x, y, touch) => showCard(i === null ? null : regions[i], x, y, {
    touch, line: i === null ? "" : tr("s0links", { n: degree[i] }),
  });
  const brain = world.brain("c0", {
    onHover: card,
    onTurn() { hideCard(); lead(1200); },
    onTap(i, x, y, touch) {
      lead(1200);
      brain.focus = i;
      brain.selected = i;
      brain.requestDraw();
      card(i, x, y, touch);
    },
  });

  const ring = new Ring(byId("c0ring"), brain, {
    onTap(i, x, y, touch) {
      card(i, x, y, touch);
      choose(matrix, i, i);
      choose(numbers, i, i);
    },
    onArrive() { if (!graph) pair.classList.remove("loose"); },
  });
  const matrix = new MatrixView(byId("c0mat"), A, L, links, () => {
    hideCard();
    ring.focus = matrix.row;
    ring.draw();
    choose(numbers, matrix.row, matrix.column);
  });
  const numbers = new NumberMatrix(byId("c0num"), A, () => {
    hideCard();
    ring.focus = numbers.row;
    ring.draw();
    choose(matrix, numbers.row, numbers.column);
  });
  function choose(view, row, column) {
    view.row = row;
    view.column = column;
    view.draw();
  }
  for (const b of byId("s0numbers").querySelectorAll("button")) {
    b.addEventListener("click", () => {
      if (b.dataset.nzoom === "whole") numbers.whole();
      else numbers.zoomBy(b.dataset.nzoom === "in" ? 1.6 : 1 / 1.6);
    });
  }

  /* To the graph and its two matrices (true), or back to the brain (false). */
  function setGraph(on) {
    if (on === graph) return;
    graph = on;
    hideCard();
    fold(byId("s0"));
    pair.classList.toggle("graph", on);
    pair.classList.toggle("solo", !on);
    byId("s0matrix").hidden = !on;
    byId("s0numbers").hidden = !on;
    brain.draw();                  // at its new size: the ring begins where the brain has its regions
    pair.classList.add("loose");
    ring.go(on);
    if (on) { matrix.row = null; matrix.column = null; matrix.arrive(); numbers.open(); } else numbers.stop();
    stage.translate();
  }

  // the small print has been read too: the other one comes with the other set of connections
  byId("s0").addEventListener("told", () => stage.translate());

  const stage = {
    brain,
    get graph() { return graph; },
    setGraph,
    enter() {
      brain.draw();
      // the first time, once the surface is there, the brain turns into view
      if (!arrived && brain.cortex) { arrived = true; brain.arrive(); }
      lead(7000);
    },
    leave() {},
    redraw() { ring.draw(); matrix.draw(); numbers.draw(); },
    translate() {
      numbers.draw();
      writeTips();
      byId("s0cap").dataset.i18n = graph ? "s0hintGraph" : "s0hint";
      tell(byId("s0cap"), tr(byId("s0cap").dataset.i18n));
      // with all the connections the note is empty: its words are those under the switch
      sayNote(byId("s0note"), graph || edges.mode === "simple" ? tr(graph ? "s0noteGraph" : "s0noteSimple", { some: fibres.mainCount }) : "");
    },
  };
  return stage;
}
