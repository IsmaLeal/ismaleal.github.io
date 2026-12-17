/* Stage 1 · the reader seeds a region, and the protein spreads along the connections (the full model). */
import { hideCard, showCard } from "../card.js";
import { byId, language, say, tr } from "../dom.js";
import { regionName } from "../names.js";
import { createTimeline } from "../timeline.js";
import { DROPS_PER_STEP, RUN_SECONDS, reachedText } from "./shared.js";

export default function setup(world) {
  const { regions } = world;
  let seed = null;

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
      say(byId("s1read"), conc ? reachedText(conc) : "");
    },
  });

  function translate() {
    byId("s1play").disabled = seed === null;
    byId("s1slide").disabled = seed === null;
    say(byId("s1name"), seed === null ? tr("s1none") : regionName(regions[seed], language()));
    say(byId("s1cap"), seed === null ? tr("s1cap0") : tr("s1cap1"));
    timeline.refresh();
  }

  return { brain, enter: timeline.refresh, leave: timeline.pause, translate };
}
