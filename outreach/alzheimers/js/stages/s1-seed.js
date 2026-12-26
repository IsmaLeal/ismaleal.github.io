/* Stage 1 · the reader seeds a region, and the protein spreads along the connections: the model without
   clearance, which comes in the last stage, so that the colours get to the end of their scale.
   First only words: what to try. The button under them brings the brain (class "asking" of the
   section, until then), alone, with a line under it until the first seed, where the name of the region goes later.
   The dare comes when the first seed has filled the whole brain (class "dared" of the section), and then stays.
   A small button beside the time takes back what the reader has done, one thing at a time (../../../undo.js), and then
   brings those words back.
   Beside the dare, a small button shows its answer: the brainstem, which is joined to both sides alike. With a seed,
   another one under the brain empties it. */
import { createUndo } from "../../../undo.js";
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
  const STEM = regions.findIndex((r) => r.name === "Brain-Stem");
  let seed = null;
  let shown = false;               // the answer to the dare has been asked for, and the brain has not been turned since
  let active = false;
  let done = false;                // the reader has seen the whole brain fill up, or has tried a second region

  const brain = world.brain("c1", {
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTurn() { hideCard(); shown = false; },
    onTap(i, x, y, touch) {
      if (i === null) { hideCard(); return; }
      if (seed !== null) done = true;
      seed = i;
      brain.selected = i;
      brain.marked = [];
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
      if (conc && (k === FRAMES - 1 || conc.every((c) => c > FULL))) {
        done = true;
        byId("s1").classList.add("dared");        // the whole brain is full: the dare comes
      }
      if (active) setHighlighted(byId("next"), done);
    },
  });

  function translate() {
    byId("s1play").disabled = seed === null;
    byId("s1slide").disabled = seed === null;
    byId("s1cap").hidden = seed !== null;
    byId("s1empty").hidden = seed === null;
    byId("s1read").hidden = seed === null;
    timeline.refresh();
  }

  function empty() {
    seed = null;
    brain.selected = null;
    hideCard();
    timeline.pause();
    timeline.goTo(0);
    translate();
  }
  byId("s1empty").addEventListener("click", empty);
  const undo = createUndo(byId("s1"), {
    words: () => `${seed} ${shown}`,
    ignore: (event) => event.target.closest("#s1back, #s1go"),
    get: () => ({ seed, shown, quiet: { marked: brain.marked, dared: byId("s1").classList.contains("dared"), frame: timeline.frame, playing: timeline.playing } }),
    set({ quiet, ...kept }) {
      ({ seed, shown } = kept);
      brain.selected = seed;
      brain.marked = quiet.marked;
      byId("s1").classList.toggle("dared", quiet.dared);
      hideCard();
      timeline.goTo(quiet.frame);
      if (active && quiet.playing) timeline.start(false);
      translate();
    },
  });
  byId("s1back").addEventListener("click", () => {
    if (undo.back()) return;
    shown = false;
    brain.marked = [];
    empty();
    byId("s1").classList.add("asking");
    setGuided(!done);
  });
  /* The answer to the dare: a ring on the brainstem, and its name, once the brain is back in its first view. */
  byId("s1reveal").addEventListener("click", () => {
    hideCard();
    shown = true;
    brain.marked = [STEM];
    brain.resetZoom(() => {
      if (!active || !shown) return;
      brain.draw();
      const { left, top } = brain.canvas.getBoundingClientRect();
      const [x, y] = brain.screen[STEM];
      showCard(regions[STEM], left + x, top + y, { touch: true });
    });
  });

  byId("s1go").addEventListener("click", () => {
    byId("s1").classList.remove("asking");
    setGuided(false);
    brain.draw();
    brain.arrive();
  });

  return {
    brain,
    enter() { active = true; setGuided(byId("s1").classList.contains("asking") && !done); timeline.refresh(); },
    leave() { active = false; hideCard(); timeline.pause(); },
    translate,
  };
}
