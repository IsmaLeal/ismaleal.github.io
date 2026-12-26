/* Stage 6 · the reader lays the glass, at two sizes.
   Enlarged (the first): threads drawn with a finger, or one of three examples (scenes.js, lab), on a board a
   tenth of a millimetre wide, where the whole field is simulated. Light goes in at the start of the first
   thread, a pulse after another, and a number at the end of every thread says how much of the last pulse has
   come to it.
   At real size (real.js): the board is as big as it is on the screen, with one thread; the light lost in its
   bends is worked out (bendloss.js), and a magnifying glass shows the simulation inside the thread. */
import { askFor, byId, createBack, numberText, percent, say, setHighlighted, setPressed, showKeyIdea, small, tr } from "../dom.js";
import { radiusThatLoses } from "../bendloss.js";
import { CURVE, INK, label } from "../draw.js";
import { smooth, tightest } from "../paths.js";
import { FAR, FAT, lengthText, PIXEL, RealBoard, ZOOM } from "../real.js";
import { follow, lab, MICRON } from "../scenes.js";
import { Sim } from "../sim.js";

const SHORT = 60;                         // cells: a stroke shorter than this has no room for a pulse
const MOST = 6;                           // threads at a time
const SIGMA = 11;                         // the pulse here, shorter than elsewhere: it starts inside the picture
const BAR = 20;                           // µm: the length of the bar that says how big the board is
// a thread that the reader finds at real size before drawing one: a wave and a loop, as fractions of the board
const READY = Array.from({ length: 80 }, (_, n) => {
  const u = n / 79;
  return [0.08 + 0.84 * u - 0.1 * Math.sin(2 * Math.PI * u), 0.42 - 0.17 * Math.sin(2 * Math.PI * u) - 0.1 * Math.sin(4 * Math.PI * u)];
});

export default function setup() {
  const examples = byId("s6").querySelectorAll("[data-example]");
  const canvas = byId("c6");
  const toggle = byId("s6scale");
  let real = false;                       // at real size, or enlarged
  let example = "pair";                   // the example on the board, or null
  let strokes = [];                       // the reader's threads, as fractions of the picture
  let drawing = null;                     // the stroke under the finger, in cells
  let short = false;
  let lines = 0;                          // threads that the reader has drawn, at any size
  let drawn = false;
  let paired = false;                     // the reader has had two threads at a time on the board
  let light = null;
  let ended = false;
  let wait = null;
  let active = false;
  let measured = false;                   // a pulse has got to the end of a thread of the reader's, enlarged
  let arrived = false;                    // a pulse has got to the end of the thread at real size
  let own = false;                        // the thread at real size is the reader's, not the one that was ready
  let seen = false;                       // a pulse has got to the end of a thread of the reader's at real size

  const sim = new Sim(canvas, lab, {
    speed: 5,
    onStart({ scene }) { lay(scene); },
    onFrame({ scene }) {
      if (!light || ended || scene.grid.time < 260 || (light.inside() > 0.012 && scene.grid.time < 4000)) return;
      ended = true;
      wait = setTimeout(() => { shine(sim.scene); }, 1600);
      if (strokes.length && !measured) { measured = true; write(); }
    },
    overlay(ctx, view, { scene }) {
      // how big this is
      const right = Math.min(view.w, view.x(scene.crop.i1)) - 14;
      const bottom = Math.min(view.h, view.y(scene.crop.j1)) - 16;
      const long = BAR * MICRON * view.scale;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(right - long, bottom); ctx.lineTo(right, bottom);
      ctx.moveTo(right - long, bottom - 5); ctx.lineTo(right - long, bottom + 5);
      ctx.moveTo(right, bottom - 5); ctx.lineTo(right, bottom + 5);
      ctx.stroke();
      label(ctx, `${BAR} µm`, right - long - 8, bottom, { size: 14, align: "right" });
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

  const board = new RealBoard(byId("c6real"), {
    onStroke(isShort) {
      short = isShort;
      if (!isShort) { own = true; arrived = false; lines += 1; }
      write();
    },
    onEnd() {
      if (arrived) return;
      arrived = true;
      if (own) { seen = true; setHighlighted(byId("next"), true); }
      write();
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
      lines += 1;
      if (strokes.length > 1) paired = true;
      if (!drawn) { drawn = true; setHighlighted(toggle, true); }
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
    short = false;
    if (real) {
      board.setStroke(null);
      own = false;
      arrived = false;
      board.draw();
    } else {
      example = null;
      strokes = [];
      if (sim.scene) { lay(sim.scene); sim.draw(); }
    }
    write();
  });

  /* From one size to the other. At real size the board starts with the thread that the reader had drawn (the
     one with the light), or with one that is ready. */
  toggle.addEventListener("click", () => {
    real = !real;
    short = false;
    setHighlighted(toggle, false);
    size();
    if (real) {
      if (sim.scene) board.before = sim.scene.width / MICRON;
      own = strokes.length > 0;
      arrived = false;
      // the same drawing, as many pixels wide as it was
      const w = board.canvas.clientWidth;
      const h = board.canvas.clientHeight;
      const { width, height } = sim.scene || { width: w, height: h };
      const k = Math.min(w / width, h / height);
      board.setStroke(own
        ? strokes[0].map(([x, y]) => [w / 2 + (x - 0.5) * width * k, h / 2 + (y - 0.5) * height * k])
        : READY.map(([x, y]) => [x * w, y * h]));
    }
    run();
    write();
  });

  function size() {
    byId("s6micro").hidden = real;
    byId("s6real").hidden = !real;
  }

  function run() {
    if (active && !real) sim.play(); else { clearTimeout(wait); sim.pause(); }
    if (active && real) board.play(); else board.pause();
    if (real) board.draw(); else sim.draw();
  }

  function writeReal() {
    const result = board.result();
    askFor("s6", tr(short ? "s6short" : seen ? "s6rdmore" : "s6rd"));
    const values = { px: Math.round(PIXEL / 3 / 10) * 10, fat: FAT, zoom: ZOOM, far: lengthText(FAR) };
    if (result && arrived) {
      const lost = 1 - result.part;
      values.r1 = numberText(radiusThatLoses(0.01) / 1000, 1);
      values.loss = lost < 1e-6 ? tr("s6rnone") : `${numberText(100 * lost, lost < 1e-3 ? 4 : 1)} %`;
      values.r = lengthText(result.radius);
      say(byId("s6see"), tr(result.radius === Infinity ? "s6rc1far" : "s6rc1", values));
    } else {
      say(byId("s6see"), tr("s6rc", values));
    }
    say(byId("s6note"), tr("s6rnote"));
    showKeyIdea(byId("s6key"), own && arrived ? tr("s6rk") : "");
  }

  function write() {
    for (const b of examples) { setPressed(b, b.dataset.example === example); b.hidden = real; }
    say(toggle, tr(real ? "s6bmicro" : "s6breal"));
    if (real || example !== "pair") byId("s6").classList.add("told");   // the first words are no longer the news (waveguides.css)
    if (real) { writeReal(); return; }
    const done = drawn && seen && !short;        // both sizes: nothing is left to ask for
    askFor("s6", tr(short ? "s6short" : done ? "doneStage" : !strokes.length ? "s6d" : paired ? "s6dreal" : "s6dmore"), done);
    let see = tr(example ? `s6${example}` : strokes.length ? "s6c1" : "s6c0");
    if (strokes.length && sim.scene) {
      const w = Math.round(sim.scene.width / MICRON);
      const r = tightest(sim.scene.paths[0]).r / MICRON;
      const size = tr(r < 300 ? "s6c1size" : "s6c1flat", { w, r: Math.round(r) });
      // on a phone, once a pulse has been seen through, how big this is takes the place of the explanation
      see = small.matches && measured ? size : `${see} ${size}`;
    }
    say(byId("s6see"), see);
    say(byId("s6note"), tr("s6note"));
    showKeyIdea(byId("s6key"), drawn ? tr("s6k") : "");
  }

  createBack("s6", {
    also: () => `${real} ${example} ${lines} ${board.stroke === null}`,
    get: () => ({
      real, example, strokes, short, lines, thread: board.stroke,
      quiet: { world: sim.hold(), drawn, paired, measured, arrived, own, seen, lit: toggle.classList.contains("hint"), told: byId("s6").classList.contains("told") },
    }),
    set({ quiet, thread, ...was }) {
      ({ real, example, strokes, short, lines } = was);
      ({ drawn, paired, measured, arrived, own, seen } = quiet);
      setHighlighted(toggle, quiet.lit);
      if (active) setHighlighted(byId("next"), seen);
      byId("s6").classList.toggle("told", quiet.told);
      size();
      board.putStroke(thread);
      run();
      quiet.world();
      if (sim.scene) lay(sim.scene);
      write();
      if (real) board.draw(); else sim.draw();
    },
  });

  return {
    enter() { active = true; setHighlighted(byId("next"), seen); if (ended && sim.scene) shine(sim.scene); run(); write(); },
    leave() { active = false; run(); },
    translate() { write(); if (real) board.draw(); else sim.draw(); },
    redraw() { if (real) board.draw(); else sim.draw(); },
  };
}
