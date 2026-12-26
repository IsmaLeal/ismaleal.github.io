/* Stage 4 · the bend, step by step: a single-mode thread that turns 90° with a radius of 20, 50 or 100 µm
   (figure 4.10 of the report shows the first two); a thread that the reader bends (bender.js); the report's
   results for five radii (figure 4.9), with what the reader has just measured.
   After the last step, for the reader who asks for it, the maths: how the energy that passes is measured. */
import { Bender } from "../bender.js";
import { drawChart } from "../chart.js";
import {
  byId, createParts, createSteps, numberText, percent, say, sayMaths, sayNote, setMaths, setPressed, showKeyIdea, small, tr,
} from "../dom.js";
import { A1, A2, A3, gauge, label, onComputer, pencil } from "../draw.js";
import { bend, follow, MICRON, PULSE } from "../scenes.js";
import { Sim } from "../sim.js";

const LAST = 2;
const MATHS = 1;
// The fraction of the energy that gets through the bend, for each radius (µm). 50 and 500 µm: the text of
// the report (50.85 % and 69.40 %, section 4.4); the others are read off its figure 4.9.
const MEASURED = [[20, 0.085], [50, 0.5085], [100, 0.555], [200, 0.632], [500, 0.694]];

/* What both simulations share: one pulse at a time, its light followed (scenes.js, follow), and the bar that
   says how much of it is left. onEnd(part): the pulse has gone, and this part of it arrived. */
function onePulse(onEnd) {
  let light = null;
  let wait = null;
  let ended = false;
  const start = (sim) => {
    clearTimeout(wait);
    ended = false;
    sim.scene.grid.clear();
    sim.scene.launch();
    light = follow(sim.scene);
    sim.scene.measure = light.measure;
  };
  return {
    start,
    stop() { clearTimeout(wait); },
    frame(sim) {
      const { time } = sim.scene.grid;
      if (ended || time < 14 * PULSE || (light.inside() > 0.015 && time < 6000)) return;
      ended = true;
      onEnd(light.end());
      wait = setTimeout(() => { start(sim); sim.draw(); }, 1500);
    },
    over: () => ended,
    draw(ctx, view) {
      if (!light) return;
      const part = ended ? light.end() : light.left();
      gauge(ctx, 14, view.h - 14, Math.min(190, view.w * 0.42), part, tr("gauge"), percent(part));
    },
  };
}

export default function setup() {
  const key = byId("s4key");
  const yours = new Map();                // radius → the part that arrived, measured in the reader's browser
  let active = false;
  let radius = 50;
  let chosen = false;                     // the reader has chosen a bend: from then on, once one is measured, another is asked for
  let least = 1;                          // the smallest part that has arrived through the reader's own bend
  let lastPart = null;
  let told = false;                       // in the first step the words say what has come of the last pulse

  const turn = onePulse((part) => {
    yours.set(radius, part);
    told = true;
    if (yours.size >= 2) steps.ready(0);
    write();
  });
  const sim = new Sim(byId("c4sim"), (aspect) => bend(radius * MICRON, aspect), {
    speed: 7,
    onStart: turn.start,
    onFrame: turn.frame,
    overlay(ctx, view, { scene }) {
      turn.draw(ctx, view);
      // how big this is: the radius, as a line of its length
      const cx = scene.ends[0].x + scene.h / 2 - scene.radius;
      const cy = scene.paths[0][0][1] - scene.h / 2 + scene.radius;
      ctx.save();
      pencil(ctx);
      ctx.strokeStyle = "rgba(244, 239, 230, 0.6)";
      ctx.lineWidth = 1.2;
      const reach = scene.radius / Math.SQRT2;
      ctx.beginPath(); ctx.moveTo(view.x(cx), view.y(cy)); ctx.lineTo(view.x(cx + reach), view.y(cy - reach)); ctx.stroke();
      ctx.restore();
      label(ctx, `${radius} µm`, view.x(cx + reach * 0.62) + 10, view.y(cy - reach * 0.62) + 12, { size: 16 });
      if (steps.step === 3) detectors(ctx, view, scene);
    },
  });
  /* The two detectors of figure 4.4, where the maths talk about them. */
  function detectors(ctx, view, scene) {
    const e = scene.ends[0];
    const start = { x: scene.crop.i0 + 2.2 * PULSE, y: scene.paths[0][0][1], tx: 1, ty: 0 };
    [start, e].forEach((d, n) => {
      ctx.strokeStyle = A3;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(view.x(d.x - d.ty * e.half), view.y(d.y + d.tx * e.half));
      ctx.lineTo(view.x(d.x + d.ty * e.half), view.y(d.y - d.tx * e.half));
      ctx.stroke();
      label(ctx, String(n + 1), view.x(d.x + d.ty * (e.half + 7)), view.y(d.y + d.tx * (e.half + 7)) + (n ? 0 : 8), { size: 18, colour: A3, align: "center" });
    });
  }
  const choices = byId("s4").querySelectorAll("[data-radius]");
  for (const b of choices) {
    b.addEventListener("click", () => {
      radius = Number(b.dataset.radius);
      chosen = true;
      told = false;
      sim.use(sim.make);
      if (active) sim.play();
      write();
    });
  }
  byId("s4again").addEventListener("click", () => { told = false; sim.restart(); write(); });

  const own = onePulse((part) => {
    lastPart = part;
    least = Math.min(least, part);
    if (bender.touched && least < 0.2) steps.ready(1);
    write();
  });
  const high = onComputer() ? 0.41 : 0.33;                      // a little under the thread's own height (scenes.js, rig)
  const bender = new Bender(byId("c4rig"), [[0.34, high], [0.66, high]], {
    speed: 6,
    onStart: (s) => { own.start(s); write(); },
    onFrame: own.frame,
    onBend: () => write(),
    overlay(ctx, view, { scene }) {
      own.draw(ctx, view);
      const { bent } = scene;
      if (bent.r > 4000) return;
      ctx.save();
      pencil(ctx);
      ctx.strokeStyle = "rgba(244, 239, 230, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(view.x(bent.x), view.y(bent.y), view.scale * bent.r, 0, 2 * Math.PI); ctx.stroke();
      ctx.restore();
      label(ctx, tr("s4radius", { r: Math.round(bent.r / MICRON) }), view.w - 12, 20, { size: 16, align: "right" });
    },
  });

  function run(step) {
    if ((step === 0 || step === 3) && active) sim.play(); else { sim.pause(); turn.stop(); }
    if (step === 1 && active) bender.sim.play(); else { bender.sim.pause(); own.stop(); }
  }

  const steps = createSteps("s4", LAST, (step) => {
    // a pulse that had ended while the figure was away: from the start
    if ((step === 0 || step === 3) && turn.over()) sim.restart();
    told = turn.over();
    if (step === 1 && own.over()) bender.sim.restart();
    run(step);
    if (step === 2) { steps.ready(); chart(); }
    write();
  }, MATHS);

  function chart() {
    drawChart(byId("c4chart"), {
      x: [0, 520], y: [0, 1.02], xTicks: [0, 100, 200, 300, 400, 500], yTicks: [0, 0.25, 0.5, 0.75, 1],
      xName: tr("s4chartx"), yName: tr("s4charty"),
      yFormat: (v) => `${Math.round(v * 100)} %`,
      series: [
        {
          points: MEASURED.map(([r, e]) => [r, e, r === 50 ? `${numberText(50.85)} %` : r === 500 ? `${numberText(69.4)} %` : "", r === 50 ? -1.2 : 1]),
          colour: A1, dots: true, line: true,
        },
        { points: [...yours], colour: A2, dots: true, size: 7 },
      ],
      legend: [{ words: tr("s1sim"), colour: A1, dots: true }, ...(yours.size ? [{ words: tr("yours"), colour: A2, dots: true }] : [])],
    });
  }

  function write() {
    const { step } = steps;
    const see = byId("s4see");
    for (const b of choices) setPressed(b, Number(b.dataset.radius) === radius);
    sayNote("s4", step === 2 ? "s4note2" : "s4note", step);
    if (step > LAST) {
      steps.ask(tr("m4d1"), false);
      say(byId("s4mhead"), tr("m4head1"));
      setMaths(byId("s4f1"), "\\vec S = \\vec E \\times \\vec H");
      setMaths(byId("s4f2"), "\\frac{W_2}{W_1} \\approx \\frac{\\sum_n \\sum_i \\big(-E_x^n H_z^n\\big)\\big|_{2}}{\\sum_n \\sum_j \\big(E_y^n H_z^n\\big)\\big|_{1}}");
      sayMaths(see, tr("m4c1"));
      showKeyIdea(key, "");
      return;
    }
    steps.ask(step === 2 ? "" : tr(step === 0 && chosen && yours.size ? "s4d0more" : `s4d${step}`), step < 2 && steps.done.has(step));
    if (step === 0) {
      const p = percent(yours.get(radius) || 0).replace(" %", "");
      say(see, tr(told && yours.has(radius) ? "s4c0done" : "s4c0run", { r: radius, p }));
    } else if (step === 1) {
      const { scene } = bender.sim;
      const r = scene ? Math.round(scene.bent.r / MICRON) : "…";
      const last = lastPart === null ? "" : tr("s4c1last", { p: percent(lastPart).replace(" %", "") });
      // on a phone the result takes the place of the explanation (the radius is on the figure)
      say(see, small.matches && last ? last : `${tr("s4c1", { r })} ${last}`.trim());
    } else {
      say(see, `${tr("s4c2")}${yours.size ? ` ${tr("s4c2yours")}` : ""}`);
    }
    showKeyIdea(key, steps.done.has(step) ? tr(`s4k${step}`) : "");
  }

  createParts(steps,
    () => ({ yours: [...yours], radius, chosen, least, lastPart, bent: bender.bend() }),
    (was) => {
      yours.clear();
      for (const [r, part] of was.yours) yours.set(r, part);
      ({ radius, chosen, least, lastPart } = was);
      sim.use(sim.make);
      bender.bendAs(was.bent);
      bender.sim.restart();
    });

  steps.undoes({
    also: () => radius,
    get: () => ({ radius, chosen, told: steps.step === 0 && told, bent: bender.bend(), held: bender.held !== null, quiet: { yours, least, lastPart } }),
    set({ quiet, ...was }) {
      yours.clear();
      for (const [r, part] of quiet.yours) yours.set(r, part);
      ({ least, lastPart } = quiet);
      ({ radius, chosen, told } = was);
      if (steps.step === 1) {
        bender.bendAs(was.bent);
        bender.sim.restart();
      } else {
        sim.use(sim.make);
      }
      write();
    },
  });

  steps.goTo(0);
  return {
    enter() {
      active = true;
      steps.lead();
      if (turn.over()) sim.restart();
      told = turn.over();
      if (own.over()) bender.sim.restart();
      run(steps.step);
      write();
    },
    leave() { active = false; run(-1); },
    translate() { write(); sim.draw(); bender.sim.draw(); if (steps.step === 2) chart(); },
    redraw() { sim.draw(); bender.sim.draw(); if (steps.step === 2) chart(); },
  };
}
