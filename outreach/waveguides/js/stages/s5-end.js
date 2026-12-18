/* Stage 5 · the end: the fibre with the tightest bend of the report, 20 µm, where most of the light escapes. */
import { bend, MICRON } from "../scenes.js";
import { Sim } from "../sim.js";
import { byId } from "../dom.js";

export default function setup() {
  let wait = null;
  const sim = new Sim(byId("c5"), bend(20 * MICRON), {
    speed: 6,
    onDone: () => { wait = setTimeout(() => sim.restart(), 900); },
  });
  byId("c5").addEventListener("click", () => {
    clearTimeout(wait);
    sim.restart();
  });
  return {
    enter() { sim.play(); },
    leave() { clearTimeout(wait); sim.pause(); },
    translate() {},
    redraw() { sim.draw(); },
  };
}
