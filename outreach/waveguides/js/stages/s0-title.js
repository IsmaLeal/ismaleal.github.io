/* Stage 0 · the title: light along a thread that bends. A pulse goes in by itself when the thread is empty;
   a tap sends another one, behind the ones that are there. */
import { askFor, byId, createBack, setHighlighted, tr } from "../dom.js";
import { label } from "../draw.js";
import { winding } from "../scenes.js";
import { Sim } from "../sim.js";

const APART = 70;                         // the shortest time between two pulses, so that they do not mix

export default function setup() {
  let last = -Infinity;
  let touched = false;
  let taps = 0;                           // pulses that the reader has sent
  const send = (scene) => {
    if (scene.grid.time - last < APART) return false;
    last = scene.grid.time;
    scene.launch();
    return true;
  };
  const sim = new Sim(byId("c0"), winding, {
    speed: 7,
    onStart: ({ scene }) => { last = -Infinity; send(scene); },
    onFrame: ({ scene }) => { if (scene.grid.time - last > 620) send(scene); },
    overlay(ctx, view, { scene }) {
      const [first, end] = [scene.paths[0][0], scene.paths[0].at(-1)];
      label(ctx, `${tr("lightIn")} →`, 10, Math.max(12, view.y(first[1]) - 26), { size: 15 });
      label(ctx, `${tr("lightOut")} →`, view.w - 10, view.y(end[1]) - 26, { size: 15, align: "right" });
    },
  });
  byId("c0").addEventListener("click", () => {
    if (!sim.scene) return;
    if (send(sim.scene)) taps += 1;
    if (!touched) { touched = true; setHighlighted(byId("next"), true); }
    write();
  });
  function write() { askFor("s0", tr(touched ? "doneStage" : "s0d"), touched); }

  createBack("s0", {
    get: () => ({ touched, taps }),
    set(kept) {
      ({ touched, taps } = kept);
      setHighlighted(byId("next"), touched);
      sim.restart();
      write();
    },
  });

  return {
    enter() { setHighlighted(byId("next"), touched); sim.play(); },
    leave() { sim.pause(); },
    translate() { write(); sim.draw(); },
    redraw() { sim.draw(); },
  };
}
