/* Stage 7 · the end: the thread with the tightest bend of the report, 20 µm, where most of the light escapes. */
import { byId } from "../dom.js";
import { bend, MICRON } from "../scenes.js";
import { Sim } from "../sim.js";

export default function setup() {
  let last = 0;
  const send = (scene) => {
    if (scene.grid.time - last < 70) return;
    last = scene.grid.time;
    scene.launch();
  };
  const sim = new Sim(byId("c7"), (aspect) => bend(20 * MICRON, aspect), {
    speed: 4,
    onStart: ({ scene }) => { last = -100; send(scene); },
    onFrame: ({ scene }) => { if (scene.grid.time - last > 700) send(scene); },
  });
  byId("c7").addEventListener("click", () => { if (sim.scene) send(sim.scene); });
  return {
    enter() { sim.play(); },
    leave() { sim.pause(); },
    translate() {},
    redraw() { sim.draw(); },
  };
}
