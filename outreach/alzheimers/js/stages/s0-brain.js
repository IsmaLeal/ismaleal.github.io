/* Stage 0 · one brain, turned by hand. A tap on a region lights its fibres. */
import { hideCard, showCard } from "../card.js";
import { byId, numberText, sayNote, tr } from "../dom.js";
import { edges } from "../edges.js";

export default function setup(world) {
  const { regions, links, fibres } = world;
  const degree = regions.map((r, i) => links.filter(([a, b]) => a === i || b === i).length);
  let arrived = false;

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

  // the small print has been read too: the other one comes with the other set of connections
  byId("s0").addEventListener("told", () => stage.translate());

  const stage = {
    brain,
    enter() {
      brain.draw();
      // the first time, once the surface is there, the brain turns into view
      if (!arrived && brain.cortex) { arrived = true; brain.arrive(); }
    },
    leave() {},
    translate() {
      sayNote(byId("s0note"), tr(edges.mode === "simple" ? "s0noteSimple" : "s0note", {
        all: numberText(links.length, 0).replace(/\D/g, ""), some: fibres.mainCount,
      }));
    },
  };
  return stage;
}
