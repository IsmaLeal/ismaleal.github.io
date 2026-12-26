/* Stage 1 · the border, step by step: a ray to tilt (Snell and Fresnel, rays.js); the same border and the same
   tilt with a wave, in the simulation (chapter 3 of the report); and the report's results (figure 3.4), with
   what the reader has just measured.
   After the last step, for the reader who asks for them, the maths: Snell's law and the critical angle. */
import { drawChart } from "../chart.js";
import { byId, createParts, createSteps, numberText, percent, say, sayMaths, sayNote, setMaths, setPressed, showKeyIdea, tr } from "../dom.js";
import { A1, A2, A3, CURVE, handle, label, pencil } from "../draw.js";
import { N_CLAD, N_CORE } from "../fdtd.js";
import { CRITICAL, crossing, Rays } from "../rays.js";
import { border } from "../scenes.js";
import { Sim } from "../sim.js";

const LAST = 2;
const MATHS = 2;
const MOST = 78;                  // the largest tilt of the wave: beyond it, its foot would start in the plastic
// The report's simulation (figure 3.4, red): the fraction of the energy that passes, read off the figure,
// except at 70° and 85°, which its text gives (5.30 % and 0.80 %, section 3.3).
const MEASURED = [[0, 0.95], [10, 0.96], [20, 0.97], [30, 1.0], [40, 0.96], [50, 0.89], [55, 0.8], [59, 0.31],
  [60, 0.18], [62, 0.11], [70, 0.053], [80, 0.025], [85, 0.008]];

export default function setup() {
  const key = byId("s1key");
  const yours = new Map();        // tilt → the fraction that passed, measured in the reader's browser
  let active = false;
  let angle = 35;                 // of the wave
  let aiming = false;
  let touched = false;
  let finished = false;
  let byHand = false;             // the wave on its way is one that the reader has sent
  let sent = false;               // one of those has ended
  let again = null;

  const rays = new Rays(byId("c1rays"), {
    labels: () => ({ top: tr("s1top"), bottom: tr("s1bottom"), passes: tr("s1passes"), bounces: tr("s1bounces"), pull: tr("pullHere") }),
    onChange(a) {
      if (a >= CRITICAL && steps.step === 0) steps.ready();
      write();
    },
  });

  const canvas = byId("c1sim");
  const sim = new Sim(canvas, border, {
    speed: 3,
    onStart: ({ scene }) => { clearTimeout(again); scene.aim(angle); },
    onDone: ({ scene }) => {
      finished = true;
      yours.set(angle, Math.max(0, Math.min(1, scene.passes)));
      const tilts = [...yours.keys()];
      if (byHand) sent = true;
      if (tilts.some((a) => a < 60) && tilts.some((a) => a > 60)) steps.ready(1);
      write();
      again = setTimeout(() => { if (active && !aiming) sim.restart(); }, 1600);     // the same wave, again
    },
    overlay(ctx, view, { scene }) {
      const [hx, hy] = [view.x(scene.x0), view.y(scene.y0)];
      const L = Math.min(view.w * 0.44, hy * 0.92);
      const a = (angle * Math.PI) / 180;
      const { out } = crossing(angle);
      ctx.save();
      pencil(ctx);
      ctx.strokeStyle = aiming ? CURVE : "rgba(244, 239, 230, 0.6)";
      ctx.lineWidth = aiming ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(hx - L * Math.sin(a), hy - L * Math.cos(a));
      ctx.lineTo(hx, hy);
      if (out === null) ctx.lineTo(hx + L * Math.sin(a), hy - L * Math.cos(a));
      else ctx.lineTo(hx + L * Math.sin((out * Math.PI) / 180), hy + L * Math.cos((out * Math.PI) / 180));
      ctx.stroke();
      ctx.restore();
      handle(ctx, hx - L * Math.sin(a), hy - L * Math.cos(a), CURVE, !touched);
      label(ctx, `${angle}°`, hx + 10, hy - 24, { size: 18 });
      label(ctx, tr("s1top"), 14, hy - 18, { size: 15 });
      label(ctx, tr("s1bottom"), 14, hy + 18, { size: 15 });
    },
  });
  // the reader aims with a finger, and the wave leaves when it is lifted
  const aim = (event) => {
    if (!sim.scene) return;
    const { x, y } = sim.view.place(event);
    const { x0, y0 } = sim.scene;
    touched = true;
    angle = Math.round(Math.max(0, Math.min(MOST, (Math.atan2(Math.abs(x0 - x), Math.max(1, y0 - y)) * 180) / Math.PI)));
    sim.draw();
  };
  canvas.addEventListener("pointerdown", (event) => {
    aiming = true;
    clearTimeout(again);
    canvas.setPointerCapture(event.pointerId);
    sim.pause();
    if (sim.scene) sim.scene.grid.clear();
    aim(event);
  });
  canvas.addEventListener("pointermove", (event) => { if (aiming) aim(event); });
  for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => { if (aiming) { aiming = false; run(angle); } });
  canvas.addEventListener("keydown", (event) => {
    const by = { ArrowLeft: 5, ArrowUp: 5, ArrowRight: -5, ArrowDown: -5 }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    run(Math.max(0, Math.min(MOST, angle + by)));
  });
  const choices = byId("s1").querySelectorAll("[data-angle]");
  for (const b of choices) b.addEventListener("click", () => run(Number(b.dataset.angle)));
  byId("s1again").addEventListener("click", () => run(angle));

  function run(a, reader = true) {
    angle = a;
    byHand = reader;
    finished = false;
    sim.restart();
    for (const b of choices) setPressed(b, Number(b.dataset.angle) === a);
    if (active) sim.play();
    write();
  }

  /* The ring of the handle of the ray beats until it is touched. */
  let beat = null;
  function pulse() {
    cancelAnimationFrame(beat);
    if (!active || rays.touched) return;
    if (steps.step === 0) rays.draw();
    beat = requestAnimationFrame(pulse);
  }

  const steps = createSteps("s1", LAST, (step) => {
    rays.maths = step > LAST;
    if (step > LAST && rays.angle >= CRITICAL) rays.angle = 35;       // the maths begin with light on both sides
    if (step === 1 && active) sim.play(); else sim.pause();
    if (step === 1 && !yours.size) run(angle, false);
    if (step === 0 || step > LAST) rays.draw();
    if (step === 2) { steps.ready(); chart(); }
    write();
  }, MATHS);

  function chart() {
    const theory = [];
    for (let a = 0; a <= 89.9; a += 0.25) theory.push([a, crossing(a).passes]);
    theory.push([CRITICAL, 0], [90, 0]);
    theory.sort((p, q) => p[0] - q[0]);
    drawChart(byId("c1chart"), {
      x: [0, 90], y: [0, 1.05], xTicks: [0, 20, 40, 60, 80], yTicks: [0, 0.25, 0.5, 0.75, 1],
      xName: tr("s1chartx"), yName: tr("s1charty"),
      yFormat: (v) => `${Math.round(v * 100)} %`, xFormat: (v) => `${v}°`,
      marks: [{ x: CRITICAL, words: "60°", colour: A3 }],
      series: [
        { points: theory, colour: CURVE, line: true },
        { points: MEASURED.map(([a, e]) => [a, e, a === 70 ? `70°: ${numberText(5.3)} %` : a === 85 ? `85°: ${numberText(0.8)} %` : "", a === 70 ? 3.4 : 1.7]), colour: A1, dots: true, line: true },
        { points: [...yours], colour: A2, dots: true, size: 7 },
      ],
      legend: [{ words: tr("s1theory"), colour: CURVE }, { words: tr("s1sim"), colour: A1, dots: true },
        ...(yours.size ? [{ words: tr("yours"), colour: A2, dots: true }] : [])],
    });
  }

  function maths() {
    const comma = (x, d = 2) => numberText(x, d).replace(",", "{,}");
    const a1 = Math.round(rays.angle);
    setMaths(byId("s1f3"), "n_1 \\sin\\theta_1 = n_2 \\sin\\theta_2");
    setMaths(byId("s1f4"), `n_1 \\sin\\theta_c = n_2 \\cdot 1 \\;\\Rightarrow\\; \\theta_c = \\arcsin\\frac{n_2}{n_1} = \\arcsin\\frac{${comma(N_CLAD)}}{${comma(N_CORE)}} \\approx ${Math.round(CRITICAL)}^\\circ`);
    setMaths(byId("s1f4n"), `\\theta_1 = ${a1}^\\circ ${rays.angle >= CRITICAL ? "\\ge" : "<"} \\theta_c`);
  }

  /* What to do with the waves: once the reader has sent one, only the side of 60° that is missing. */
  function waveTask() {
    const tilts = [...yours.keys()];
    if (!sent || tilts.every((a) => a === 60)) return "s1d1";
    return tilts.some((a) => a < 60) ? "s1d1above" : "s1d1below";
  }

  function write() {
    const { step } = steps;
    const see = byId("s1see");
    sayNote("s1", step === 2 ? "s1note2" : "s1note", step);
    if (step > LAST) {
      const n = step - LAST;
      steps.ask(tr(`m1d${n}`), false);
      say(byId("s1mhead"), tr(`m1head${n}`));
      sayMaths(see, tr(`m1c${n}`));
      showKeyIdea(key, "");
      maths();
      return;
    }
    steps.ask(step === 2 ? "" : tr(step === 1 ? waveTask() : "s1d0"), step < 2 && steps.done.has(step));
    if (step === 0) {
      const { passes } = crossing(rays.angle);
      say(see, tr(passes > 0 ? "s1c0pass" : "s1c0all", { a: Math.round(rays.angle), p: Math.round(100 * passes) }));
    } else if (step === 1) {
      const p = percent(yours.get(angle) || 0).replace(" %", "");
      say(see, finished ? tr(angle < 55 ? "s1c1low" : angle > 65 ? "s1c1high" : "s1c1mid", { a: angle, p }) : tr("s1c1run", { a: angle }));
    } else {
      say(see, `${tr("s1c2")}${yours.size ? ` ${tr("s1c2yours")}` : ""}`);
    }
    showKeyIdea(key, steps.done.has(step) ? tr(`s1k${step}`) : "");
  }

  createParts(steps,
    () => ({ ray: rays.angle, rayTouched: rays.touched, angle, touched, sent, yours: [...yours] }),
    (was) => {
      rays.angle = was.ray;
      rays.touched = was.rayTouched;
      ({ angle, touched, sent } = was);
      yours.clear();
      for (const [tilt, part] of was.yours) yours.set(tilt, part);
      for (const b of choices) setPressed(b, Number(b.dataset.angle) === angle);
      finished = false;
      sim.restart();
    });

  steps.undoes({
    get: () => ({
      ray: rays.angle, rayTouched: rays.touched, angle, touched, finished, byHand, held: rays.held || aiming, quiet: { sent, yours },
    }),
    set({ quiet, ...was }) {
      rays.angle = was.ray;
      rays.touched = was.rayTouched;
      ({ angle, touched, finished, byHand } = was);
      ({ sent } = quiet);
      yours.clear();
      for (const [tilt, part] of quiet.yours) yours.set(tilt, part);
      if (steps.step === 1) {
        for (const b of choices) setPressed(b, Number(b.dataset.angle) === angle);
        sim.restart();
        if (active) sim.play();
      } else {
        rays.draw();
        pulse();
      }
      write();
    },
  });

  setPressed(choices[0], true);
  steps.goTo(0);
  return {
    enter() {
      active = true;
      steps.lead();
      if (steps.step === 1) {
        if (sim.finished) sim.restart();       // the wave had ended when the reader left
        sim.play();
      }
      pulse();
    },
    leave() {
      active = false;
      cancelAnimationFrame(beat);
      sim.pause();
    },
    translate() { write(); rays.draw(); sim.draw(); if (steps.step === 2) chart(); },
    redraw() { rays.draw(); sim.draw(); if (steps.step === 2) chart(); },
  };
}
