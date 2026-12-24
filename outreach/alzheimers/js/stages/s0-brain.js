/* Stage 0 · one brain, turned by hand. A tap on a region lights its fibres. Its switch has a third side, which
   no other stage has: the same thing as mathematicians see it. The regions leave the brain and stand in a
   ring (ring.js), and with them comes the matrix of the weights twice: in colours (matrix.js) and with its
   numbers (numbers.js); a point of the graph and its row in the two matrices light together.
   The reader is led to the two other sides of the switch, one at a time, and at the reader's own pace: no clock
   decides anything. A small circle beats on the corner of a side not pressed yet (.unseen in alzheimers.css).
   Its words come when the reader has looked at the brain: a region tapped, or the brain turned twice (LOOKED).
   On a computer they are under that side, until the brain is touched again; on a phone they take the place of
   what to do, over the switch, so that nothing covers the brain. */
import { hideCard, showCard } from "../card.js";
import { byId, fold, numberText, sayNote, setHighlighted, tell, tr } from "../dom.js";
import { edges } from "../edges.js";
import { MatrixView } from "../matrix.js";
import { NumberMatrix } from "../numbers.js";
import { Ring } from "../ring.js";

const LOOKED = 2;                  // turns of the brain that count as having looked at it; a region tapped is enough
// the phone layouts of alzheimers.css
const phone = window.matchMedia("(max-width: 860px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape)");

export default function setup(world) {
  const { regions, links, fibres, A, L } = world;
  const pair = byId("s0pair");
  const degree = regions.map((r, i) => links.filter(([a, b]) => a === i || b === i).length);
  let arrived = false;
  let graph = false;               // the third side of the switch is on
  const TIPS = ["simple", "graph"];      // the sides of the switch the reader is led to, in this order
  const pending = new Set(TIPS);         // those not pressed yet
  let looked = 0;                        // turns of the brain since the last side was pressed
  let telling = false;                   // the words of the next side are on the screen
  let turning = false;                   // the finger on the brain is turning it
  let explored = false;                  // a point of the graph or a matrix has been touched
  let done = false;                      // nothing is left to be led to
  const side = (mode) => pair.querySelector(`.edges [data-edges="${mode}"]`);
  const all = () => numberText(links.length, 0).replace(/\D/g, "");

  const nextSide = () => (graph ? null : TIPS.find((mode) => pending.has(mode)) || null);

  /* The arrow to the next stage: once the two sides have been pressed, and the graph or a matrix touched
     (or left for the brain). */
  function lead() {
    if (!pending.size && (explored || !graph)) done = true;
    setHighlighted(byId("next"), done);
  }
  function explore() {
    explored = true;
    lead();
  }

  /* The circle on the next side, and the words of each side in its button (the switch is made after this
     stage: js/main.js). */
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
          looked = 0;
          telling = false;
          fold(byId("s0"));        // the reader goes on: on a phone the brain takes the place of the first words
          stage.translate();
          lead();
        });
      }
      tip.textContent = tr(mode === "simple" ? "s0tipSimple" : "s0tipGraph", { all: all() });
    }
    if (edges.mode === "simple" && pending.delete("simple")) telling = false;      // pressed in another stage
    for (const mode of TIPS) {
      const b = side(mode);
      if (!b) continue;
      b.classList.toggle("unseen", mode === nextSide());
      b.classList.toggle("telling", telling && mode === nextSide());
    }
  }
  /* The reader has done something with the brain, and the finger is up. */
  function look(enough) {
    looked += 1;
    if (telling || !nextSide() || !(enough || looked >= LOOKED)) return;
    telling = true;
    byId("s0").dispatchEvent(new CustomEvent("told", { bubbles: true }));        // the texts, and the card after its region
  }

  const card = (i, x, y, touch) => showCard(i === null ? null : regions[i], x, y, {
    touch, line: i === null ? "" : tr("s0links", { n: degree[i] }),
  });
  const brain = world.brain("c0", {
    onHover: card,
    onTurn() { hideCard(); turning = true; fold(byId("s0"), true); },
    onTap(i, x, y, touch) {
      fold(byId("s0"), true);
      brain.focus = i;
      brain.selected = i;
      brain.requestDraw();
      card(i, x, y, touch);
      if (i !== null) look(true);
    },
  });
  brain.canvas.addEventListener("pointerdown", () => {
    if (!telling || phone.matches) return;
    telling = false;               // on a computer the words are over the figure: read, and out of the way
    looked = -Infinity;            // they do not come back by themselves: the circle stays, and the mouse on it shows them
    writeTips();
  });
  for (const end of ["pointerup", "pointercancel"]) {
    brain.canvas.addEventListener(end, () => {
      if (!turning) return;
      turning = false;
      look(false);
    });
  }
  phone.addEventListener("change", () => stage.translate());
  // the zoom buttons too: any touch of the brain, and on a phone it takes the place of the first words
  for (const b of pair.querySelectorAll(".zoom button")) b.addEventListener("click", () => fold(byId("s0"), true));

  const ring = new Ring(byId("c0ring"), brain, {
    onTap(i, x, y, touch) {
      card(i, x, y, touch);
      choose(matrix, i, i);
      choose(numbers, i, i);
      if (i !== null) explore();
    },
    onArrive() { if (!graph) pair.classList.remove("loose"); },
  });
  const matrix = new MatrixView(byId("c0mat"), A, L, links, () => {
    hideCard();
    ring.focus = matrix.row;
    ring.partner = null;           // a row of the picture: every fibre of its region
    ring.draw();
    choose(numbers, matrix.row, matrix.column);
  });
  const numbers = new NumberMatrix(byId("c0num"), A, () => {
    hideCard();
    ring.focus = numbers.row;
    ring.partner = numbers.column; // a number: the one fibre between its two regions
    ring.draw();
    choose(matrix, numbers.row, numbers.column);
  });
  function choose(view, row, column) {
    view.row = row;
    view.column = column;
    view.draw();
  }
  // the ring that goes over the picture of the matrix, "drag your finger": until a finger is on a matrix
  for (const id of ["c0mat", "c0num"]) byId(id).addEventListener("pointerdown", () => { byId("s0drag").hidden = true; explore(); });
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
    lead();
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
      writeTips();
      lead();
    },
    leave() {},
    redraw() { ring.draw(); matrix.draw(); numbers.draw(); },
    translate() {
      numbers.draw();
      writeTips();
      byId("s0cap").dataset.i18n = graph ? "s0hintGraph" : "s0hint";
      const [see, todo] = tr(byId("s0cap").dataset.i18n).split(" | ");
      const next = telling && phone.matches && nextSide();
      tell(byId("s0cap"), `${see} | ${next ? tr(next === "simple" ? "s0saySimple" : "s0sayGraph", { all: all() }) : todo}`);
      // with all the connections the note is empty: its words are those under the switch
      sayNote(byId("s0note"), graph || edges.mode === "simple" ? tr(graph ? "s0noteGraph" : "s0noteSimple", { some: fibres.mainCount }) : "");
    },
  };
  return stage;
}
