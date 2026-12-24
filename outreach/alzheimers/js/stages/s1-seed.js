/* Stage 1 · the reader seeds a region, and the protein spreads along the connections: the model without
   clearance, which comes in the last stage, so that the colours get to the end of their scale.
   First only words: what to try, and a dare. The button under them brings the brain (class "asking" of the
   section, until then), with the dare again and, until the first seed, a line under the brain, where the name of the region goes later. */
import { hideCard, showCard } from "../card.js";
import { byId, language, say, setGuided, setHighlighted } from "../dom.js";
import { regionName } from "../names.js";
import { DT } from "../model.js";
import { createTimeline } from "../timeline.js";
import { DROPS_PER_STEP, RUN_SECONDS } from "./shared.js";

// Without clearance the whole brain is full (0.99 or more) at time 33.5 at the latest, whatever the seed: the run
// ends there, or two thirds of it would show nothing new.
const FRAMES = Math.round(35 / DT) + 1;

const FULL = 0.5;                  // from here on a region is seen as full

export default function setup(world) {
  const { regions } = world;
  let seed = null;
  let active = false;
  let done = false;                // the reader has seen the whole brain fill up, or has tried a second region

  const brain = world.brain("c1", {
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTurn: hideCard,
    onTap(i, x, y, touch) {
      if (i === null) { hideCard(); return; }
      if (seed !== null) done = true;
      seed = i;
      brain.selected = i;
      timeline.start(true);
      translate();
      showCard(regions[i], x, y, { touch });
    },
  });
  const timeline = createTimeline("s1", {
    frames: FRAMES,
    seconds: RUN_SECONDS,
    onFrame(k) {
      const conc = seed === null ? null : world.run([seed], false).c[k];
      brain.show(conc, { phase: k * DROPS_PER_STEP * (world.steps / FRAMES) });
      say(byId("s1read"), conc ? regionName(regions[seed], language()) : "");
      if (conc && (k === FRAMES - 1 || conc.every((c) => c > FULL))) done = true;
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
