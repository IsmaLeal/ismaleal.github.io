/* Stage 0 · the title: a single-mode fibre that turns 90° with a radius of 50 µm, and a pulse of light that
   goes round it, again and again. A touch on the figure sends another one at once. */
import { bend, MICRON } from "../scenes.js";
import { Sim } from "../sim.js";
import { byId } from "../dom.js";

export default function setup() {
  let wait = null;
  const sim = new Sim(byId("c0"), bend(50 * MICRON), {
    speed: 6,
    onDone: () => { wait = setTimeout(() => sim.restart(), 900); },
  });
  byId("c0").addEventListener("click", () => {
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
