/* Stage 1 · the reader seeds a region, and the protein spreads along the connections (the full model).
   First only words: what to try, and a dare. The button under them brings the brain (class "asking" of the
   section, until then), with the dare again and, until the first seed, a line under the brain, where the count goes later. */
import { hideCard, showCard } from "../card.js";
import { byId, language, say, setGuided, setHighlighted } from "../dom.js";
import { regionName } from "../names.js";
import { createTimeline } from "../timeline.js";
import { DROPS_PER_STEP, RUN_SECONDS, reachedText } from "./shared.js";

export default function setup(world) {
  const { regions } = world;
  let seed = null;
  let active = false;
  let done = false;                // a seed has been followed to the end of its run

  const brain = world.brain("c1", {
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTurn: hideCard,
    onTap(i, x, y, touch) {
      if (i === null) { hideCard(); return; }
      seed = i;
      brain.selected = i;
      timeline.start(true);
      translate();
      showCard(regions[i], x, y, { touch });
    },
  });
  const timeline = createTimeline("s1", {
    frames: world.steps,
    seconds: RUN_SECONDS,
    onFrame(k) {
      const conc = seed === null ? null : world.run([seed], true).c[k];
      brain.show(conc, { phase: k * DROPS_PER_STEP });
      say(byId("s1read"), conc ? `${regionName(regions[seed], language())} · ${reachedText(conc)}` : "");
      if (conc && k === world.steps - 1) done = true;
      if (active) setHighlighted(byId("next"), done);
    },
  });

  function translate() {
    byId("s1play").disabled = seed === null;
    byId("s1slide").disabled = seed === null;
    byId("s1cap").hidden = seed !== null;
    byId("s1read").hidden = seed === null;
    timeline.refresh();
  }

  byId("s1go").addEventListener("click", () => {
    byId("s1").classList.remove("asking");
    setGuided(false);
    brain.draw();
    brain.arrive();
  });

  return {
    brain,
    enter() { active = true; setGuided(byId("s1").classList.contains("asking")); timeline.refresh(); },
    leave() { active = false; timeline.pause(); },
    translate,
  };
}
