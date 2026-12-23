/* Stage 5 · the clearance, and the end: the same run with and without it, and two bars: how much protein
   there is, and how much of the clearance is left. */
import { hideCard, showCard } from "../card.js";
import { byId, numberText, say, setPressed, tr } from "../dom.js";
import { PARAMS } from "../model.js";
import { createTimeline } from "../timeline.js";
import { DROPS_PER_STEP, mean, RUN_SECONDS, SEED_BRAAK_I } from "./shared.js";

export default function setup(world) {
  const { regions } = world;
  let clearance = true;
  let fading = false;

  const brain = world.brain("c5", {
    onHover: (i, x, y) => showCard(i === null ? null : regions[i], x, y),
    onTap: (i, x, y, touch) => showCard(i === null ? null : regions[i], x, y, { touch }),
    onTurn: hideCard,
  });

  function bar(id, share, words) {
    byId(`${id}bar`).style.setProperty("--full", share);
    say(byId(`${id}val`), words);
  }

  const timeline = createTimeline("s5", {
    frames: world.steps,
    seconds: RUN_SECONDS,
    onFrame(k) {
      if (k === world.steps - 1) byId("s5").classList.add("ended");      // its conclusion may be told (.later)
      const { c, l } = world.run(SEED_BRAAK_I, clearance);
      brain.show(c[k], { phase: k * DROPS_PER_STEP, smooth: fading });
      bar("s5p", mean(c[k]), numberText(mean(c[k])));
      const left = clearance ? mean(l[k]) / PARAMS.l0 : 0;
      bar("s5c", left, clearance ? `${numberText(100 * left, 0)} %` : tr("s5noclean"));
    },
  });

  function choose(withClearance) {
    clearance = withClearance;
    setPressed(byId("s5on"), clearance);
    setPressed(byId("s5off"), !clearance);
    fading = true;
    timeline.refresh();
    fading = false;
  }
  byId("s5on").addEventListener("click", () => choose(true));
  byId("s5off").addEventListener("click", () => choose(false));

  return { brain, enter: timeline.refresh, leave: timeline.pause, translate: timeline.refresh };
}
