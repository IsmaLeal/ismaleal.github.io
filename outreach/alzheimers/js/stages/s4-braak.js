/* Stage 4 · where it starts, and the order of the Braak stages: the brain and the chart, on one time line. */
import { BraakChart } from "../chart.js";
import { byId, setHighlighted } from "../dom.js";
import { createTimeline } from "../timeline.js";
import { DROPS_PER_STEP, RUN_SECONDS, SEED_BRAAK_I } from "./shared.js";

export default function setup(world) {
  const run = world.run(SEED_BRAAK_I, true);
  const brain = world.brain("c4", {});
  let active = false;
  let done = false;                // the time has been taken to its end
  const chart = new BraakChart(byId("c4chart"), run, world.regions, SEED_BRAAK_I);
  const timeline = createTimeline("s4", {
    frames: world.steps,
    seconds: RUN_SECONDS,
    onFrame(k) {
      if (k > 0) setHighlighted(byId("s4play"), false);
      if (k === world.steps - 1) {
        done = true;
        byId("s4").classList.add("ended");       // its conclusion may be told (.later)
      }
      if (active) setHighlighted(byId("next"), done);
      brain.show(run.c[k], { phase: k * DROPS_PER_STEP });
      chart.draw(k);
    },
  });

  return {
    brain,
    enter() {
      active = true;
      // it waits for the reader, who may still be reading: the play button beats until the time moves
      setHighlighted(byId("s4play"), timeline.frame === 0);
      timeline.refresh();
    },
    leave() { active = false; timeline.pause(); },
    translate: timeline.refresh,
    redraw: timeline.refresh,
  };
}
