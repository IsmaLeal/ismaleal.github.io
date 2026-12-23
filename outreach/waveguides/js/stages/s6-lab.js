/* Stage 6 · the reader lays the glass: threads drawn with a finger, or one of three examples (scenes.js, lab).
   Light goes in at the start of the first thread, a pulse after another, and a number at the end of every
   thread says how much of the last pulse has come to it. */
import { askFor, byId, percent, say, setHighlighted, setPressed, showKeyIdea, tr } from "../dom.js";
import { CURVE, label } from "../draw.js";
import { smooth } from "../paths.js";
import { follow, lab } from "../scenes.js";
import { Sim } from "../sim.js";

const SHORT = 60;                         // cells: a stroke shorter than this has no room for a pulse
const MOST = 6;                           // threads at a time
const SIGMA = 11;                         // the pulse here, shorter than elsewhere: it starts inside the picture

export default function setup() {
  const examples = byId("s6").querySelectorAll("[data-example]");
  const canvas = byId("c6");
  let example = "pair";                   // the example on the board, or null
  let strokes = [];                       // the reader's threads, as fractions of the picture
  let drawing = null;                     // the stroke under the finger, in cells
  let short = false;
  let drawn = false;
  let light = null;
  let ended = false;
  let wait = null;

  const sim = new Sim(canvas, lab, {
    speed: 5,
    onStart({ scene }) { lay(scene); },
    onFrame({ scene }) {
      if (!light || ended || scene.grid.time < 260 || (light.inside() > 0.012 && scene.grid.time < 4000)) return;
      ended = true;
      wait = setTimeout(() => { shine(sim.scene); }, 1600);
    },
    overlay(ctx, view, { scene }) {
      if (light) {
        scene.ends.forEach((e, n) => {
          // inside the picture, a little after the end of the thread
          const x = Math.max(34, Math.min(view.w - 34, view.x(e.x + 14 * e.tx)));
          const y = Math.max(20, Math.min(view.h - 16, view.y(e.y + 14 * e.ty) - (Math.abs(e.tx) > 0.6 ? 30 : 0)));
          label(ctx, percent(light.end(n)), x, y, { size: 18, colour: CURVE, align: "center" });
        });
      }
      if (!drawing) return;
      ctx.strokeStyle = "rgba(244, 239, 230, 0.75)";
      ctx.lineWidth = scene.h * view.scale;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (const [x, y] of drawing) ctx.lineTo(view.x(x), view.y(y));
      ctx.stroke();
    },
  });

  /* The threads of the board in the world of the simulation, and light in them. */
  function lay(scene) {
    const { i0, j0 } = scene.crop;
    if (example) scene.example(example);
    else scene.setPaths(strokes.map((s) => s.map(([x, y]) => [i0 + x * scene.width, j0 + y * scene.height])));
    shine(scene);
  }

  function shine(scene) {
    clearTimeout(wait);
    ended = false;
    light = null;
    scene.measure = null;
    scene.grid.clear();
    if (!scene.paths.length) return;
    scene.launch({ d: example ? 24 + 3 * SIGMA : 2.6 * SIGMA, sigma: SIGMA });
    light = follow(scene);
    scene.measure = light.measure;
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!sim.scene) return;
    canvas.setPointerCapture(event.pointerId);
    const { x, y } = sim.view.place(event);
    drawing = [[x, y]];
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drawing) return;
    const { x, y } = sim.view.place(event);
    const [a, b] = drawing.at(-1);
    if (Math.hypot(x - a, y - b) > 3) drawing.push([x, y]);
  });
  canvas.addEventListener("pointerup", () => {
    if (!drawing) return;
    const line = drawing;
    drawing = null;
    let long = 0;
    for (let n = 1; n < line.length; n += 1) long += Math.hypot(line[n][0] - line[n - 1][0], line[n][1] - line[n - 1][1]);
    short = long < SHORT;
    if (!short) {
      // the first thread of the reader takes the place of the example
      if (example || strokes.length >= MOST) strokes = [];
      example = null;
      const { crop: { i0, j0 }, width, height } = sim.scene;
      const even = [line[0]];
      for (const p of line) if (Math.hypot(p[0] - even.at(-1)[0], p[1] - even.at(-1)[1]) >= 4) even.push(p);
      strokes.push(smooth(even, 30).map(([x, y]) => [(x - i0) / width, (y - j0) / height]));
      if (!drawn) { drawn = true; setHighlighted(byId("next"), true); }
      lay(sim.scene);
    }
    write();
  });
  canvas.addEventListener("pointercancel", () => { drawing = null; });

  for (const b of examples) {
    b.addEventListener("click", () => {
      example = b.dataset.example;
      strokes = [];
      short = false;
      if (sim.scene) lay(sim.scene);
      write();
    });
  }
  byId("s6clear").addEventListener("click", () => {
    example = null;
    strokes = [];
    short = false;
    if (sim.scene) { lay(sim.scene); sim.draw(); }
    write();
  });

  function write() {
    for (const b of examples) setPressed(b, b.dataset.example === example);
    askFor("s6", tr(short ? "s6short" : strokes.length ? "s6dmore" : "s6d"));
    say(byId("s6see"), tr(example ? `s6${example}` : strokes.length ? "s6c1" : "s6c0"));
    say(byId("s6note"), tr("s6note"));
    showKeyIdea(byId("s6key"), drawn ? tr("s6k") : "");
  }

  return {
    enter() { if (ended && sim.scene) shine(sim.scene); sim.play(); write(); },
    leave() { clearTimeout(wait); sim.pause(); },
    translate() { write(); sim.draw(); },
    redraw() { sim.draw(); },
  };
}
