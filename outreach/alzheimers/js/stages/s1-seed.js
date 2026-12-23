/* Stage 1 · the reader seeds a region, and the protein spreads along the connections (the full model).
   First only words: what the brain is for and what to do with it. The button under them brings the brain
   (class "asking" of the section, until then). */
import { hideCard, showCard } from "../card.js";
import { byId, language, say, setHighlighted, tell, tr } from "../dom.js";
import { regionName } from "../names.js";
import { createTimeline } from "../timeline.js";
import { DROPS_PER_STEP, RUN_SECONDS, reachedText } from "./shared.js";

export default function setup(world) {
  const { regions } = world;
  let seed = null;
  let runs = 0;                    // how many regions have been seeded
  let over = false;                // the run has got to its end

  const brain = world.brain("c1", {
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTurn: hideCard,
    onTap(i, x, y, touch) {
      if (i === null) { hideCard(); return; }
      seed = i;
      over = false;
      runs += 1;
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
      say(byId("s1read"), conc ? reachedText(conc) : "");
    },
    onEnd() {
      over = true;
      translate();
      setHighlighted(byId("next"), true);
    },
  });

  function translate() {
    byId("s1play").disabled = seed === null;
    byId("s1slide").disabled = seed === null;
    say(byId("s1name"), seed === null ? tr("s1none") : regionName(regions[seed], language()));
    tell(byId("s1cap"), tr(seed === null ? "s1cap0" : (over ? "s1cap2" : "s1cap1")));
    // on a phone: the key idea comes with the first run and goes when it is over; from the second run
    // on, the caption only says what to do
    byId("s1key").classList.toggle("hold", runs !== 1 || over);
    byId("s1name").classList.toggle("hold", seed === null);
    byId("s1cap").classList.toggle("brief", runs > 1);
    timeline.refresh();
  }

  byId("s1go").addEventListener("click", () => {
    byId("s1").classList.remove("asking");
    brain.draw();
    brain.arrive();
  });

  return { brain, enter: timeline.refresh, leave: timeline.pause, translate };
}
