/* Stage 0 · one brain, turned by hand. A tap on a region lights its fibres. Its switch has a third side, which
   no other stage has: the same thing as mathematicians see it. The regions leave the brain and stand in a
   ring (ring.js), and beside them comes the matrix of the weights (matrix.js); a point of the graph and a
   row of the matrix light together. */
import { hideCard, showCard } from "../card.js";
import { byId, fold, numberText, sayNote, tell, tr } from "../dom.js";
import { edges } from "../edges.js";
import { MatrixView } from "../matrix.js";
import { Ring } from "../ring.js";

export default function setup(world) {
  const { regions, links, fibres, A, L } = world;
  const pair = byId("s0pair");
  const degree = regions.map((r, i) => links.filter(([a, b]) => a === i || b === i).length);
  let arrived = false;
  let graph = false;               // the third side of the switch is on

  const card = (i, x, y, touch) => showCard(i === null ? null : regions[i], x, y, {
    touch, line: i === null ? "" : tr("s0links", { n: degree[i] }),
  });
  const brain = world.brain("c0", {
    onHover: card,
    onTurn: hideCard,
    onTap(i, x, y, touch) {
      brain.focus = i;
      brain.selected = i;
      brain.requestDraw();
      card(i, x, y, touch);
    },
  });

  const ring = new Ring(byId("c0ring"), brain, {
    onTap(i, x, y, touch) {
      card(i, x, y, touch);
      matrix.row = i;
      matrix.column = i;
      matrix.draw();
    },
    onArrive() { if (!graph) pair.classList.remove("loose"); },
  });
  const matrix = new MatrixView(byId("c0mat"), A, L, links, () => {
    hideCard();
    ring.focus = matrix.row;
    ring.draw();
  });

  /* To the graph and its matrix (true), or back to the brain (false). */
  function setGraph(on) {
    if (on === graph) return;
    graph = on;
    hideCard();
    fold(byId("s0"));
    pair.classList.toggle("graph", on);
    pair.classList.toggle("solo", !on);
    byId("s0matrix").hidden = !on;
    brain.draw();                  // at its new size: the ring begins where the brain has its regions
    pair.classList.add("loose");
    ring.go(on);
    if (on) { matrix.row = null; matrix.column = null; matrix.arrive(); }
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
    },
    leave() {},
    redraw() { ring.draw(); matrix.draw(); },
    translate() {
      byId("s0cap").dataset.i18n = graph ? "s0hintGraph" : "s0hint";
      tell(byId("s0cap"), tr(byId("s0cap").dataset.i18n));
      sayNote(byId("s0note"), tr(graph ? "s0noteGraph" : (edges.mode === "simple" ? "s0noteSimple" : "s0note"), {
        all: numberText(links.length, 0).replace(/\D/g, ""), some: fibres.mainCount,
      }));
    },
  };
  return stage;
}
