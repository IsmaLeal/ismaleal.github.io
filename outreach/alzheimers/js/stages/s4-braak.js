/* Stage 4 · where it starts, and the order of the Braak stages: the brain and the chart, on one time line. */
import { BraakChart } from "../chart.js";
import { byId, lessMotion } from "../dom.js";
import { createTimeline } from "../timeline.js";
import { DROPS_PER_STEP, RUN_SECONDS, SEED_BRAAK_I } from "./shared.js";

export default function setup(world) {
  const run = world.run(SEED_BRAAK_I, true);
  const brain = world.brain("c4", {});
  const chart = new BraakChart(byId("c4chart"), run, world.regions, SEED_BRAAK_I);
  const timeline = createTimeline("s4", {
    frames: world.steps,
    seconds: RUN_SECONDS,
    onFrame(k) {
      if (k === world.steps - 1) byId("s4").classList.add("ended");      // its conclusion may be told (.later)
      brain.show(run.c[k], { phase: k * DROPS_PER_STEP });
      chart.draw(k);
    },
  });

  return {
    brain,
    enter() {
      // it plays by itself, unless the reader wants less motion: then the whole chart is there
      if (lessMotion()) timeline.goTo(world.steps - 1); else timeline.start(true);
    },
    leave: timeline.pause,
    translate: timeline.refresh,
    redraw: timeline.refresh,
  };
}
