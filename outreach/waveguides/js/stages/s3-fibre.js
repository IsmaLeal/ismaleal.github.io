/* Stage 3 · a straight thread, step by step: a pulse in a core with one mode; cores with one, two and three,
   each mode drawn on the left.
   After the last step, for the reader who asks for them, the maths: a mode as a zigzag ray (zigzag.js); and the
   modes counted with a Fourier transform (spectrum.js), beside the results of the report (section 4.3). */
import { byId, createParts, createSteps, numberText, say, sayMaths, sayNote, setMaths, setPressed, showKeyIdea, tr } from "../dom.js";
import { A1, A2, A3, label, onComputer } from "../draw.js";
import { coreHeight, guidedModes, N_CORE } from "../fdtd.js";
import { LAMBDA, lamp, MICRON, modeShape, straight, W } from "../scenes.js";
import { Sim } from "../sim.js";
import { drawSpectrum, spectrum } from "../spectrum.js";
import { Zigzag } from "../zigzag.js";

const LAST = 1;
const MATHS = 2;
const FIELD = onComputer() ? 0.3 : 0.42;  // of the canvas of the last step: the thread; under it, the peaks
// The angles of the modes, and the effective indices of theory and simulation (sections 4.3.1 and 4.3.2).
const REPORT = [[71.26, 1.47, 1.46, 0.68], [78.48, 1.52, 1.52, 0.13], [67.44, 1.43, 1.36, 4.9]];
const COLOURS = [A1, A2, A3];

export default function setup() {
  const key = byId("s3key");
  const tried = new Set([1]);
  let active = false;
  let count = 1;                          // modes of the core of step 1
  let wait = null;
  let asked = false;                      // the pulse on its way is one that the reader has asked for
  let pushed = false;                     // the reader has asked for one in this step

  const sim = new Sim(byId("c3sim"), (aspect) => straight(count, aspect), {
    speed: onComputer() ? 2.7 : 4,        // seen from closer (scenes.js, straight), it would go faster on the screen
    onStart: ({ scene }) => { clearTimeout(wait); scene.launch(); },
    onFrame(s) {
      // the pulse has left the picture: another one, after a rest
      if (s.finished || s.scene.grid.time < 250 || s.scene.grid.energy(s.scene.near) > 0.02 * s.scene.h) return;
      s.finished = true;
      if (steps.step === 0 && asked) { steps.ready(); write(); }
      asked = false;
      wait = setTimeout(() => sim.restart(), 700);
    },
    overlay(ctx, view, { scene }) {
      const { h, middle, crop } = scene;
      const [top, bottom] = [view.y(middle - h / 2), view.y(middle + h / 2)];
      const [first, gap, reach] = onComputer() ? [44, 80, 36] : [30, 46, 24];        // of the shapes, in step 1
      const beside = steps.step === 1 && onComputer();
      label(ctx, tr("s1bottom"), beside ? first + gap * (scene.modes.length - 1) + reach + 14 : 12, top - 24, { size: 15 });
      if (steps.step === 0) { label(ctx, tr("s1top"), 12, (top + bottom) / 2, { size: 15 }); return; }
      // the shape of each mode across the core, beside the way in
      ctx.save();
      scene.modes.forEach((mode, n) => {
        const x = first + gap * n;
        ctx.strokeStyle = "rgba(244, 239, 230, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, top - 14); ctx.lineTo(x, bottom + 14); ctx.stroke();
        ctx.strokeStyle = COLOURS[n];
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let q = -h * 1.1; q <= h * 1.1; q += 0.5) {
          const y = view.y(middle + q);
          if (y > view.y(crop.j0) && y < view.y(crop.j1)) ctx.lineTo(x + reach * modeShape(q, h, mode), y);
        }
        ctx.stroke();
      });
      ctx.restore();
    },
  });
  byId("s3again").addEventListener("click", () => { sim.restart(); asked = true; pushed = true; if (active) sim.play(); });
  const thick = byId("s3").querySelectorAll("[data-modes]");
  for (const b of thick) {
    b.addEventListener("click", () => {
      choose(Number(b.dataset.modes));
      tried.add(count);
      if (tried.size === 3) steps.ready(1);
      write();
    });
  }
  function choose(m) {
    if (count !== m) { count = m; sim.use(sim.make); }
    for (const b of thick) setPressed(b, Number(b.dataset.modes) === m);
  }

  const zigzag = new Zigzag(byId("c3zig"));
  const picks = byId("s3").querySelectorAll("[data-mode]");
  for (const b of picks) {
    b.addEventListener("click", () => {
      pick(Number(b.dataset.mode));
      name();
      zigzag.draw();
    });
  }
  const picked = () => [...picks].findIndex((b) => b.getAttribute("aria-pressed") === "true");
  function pick(mode) {
    for (const b of picks) setPressed(b, Number(b.dataset.mode) === mode);
    zigzag.angle = REPORT[mode][0];
  }
  function name() {
    const chosen = [...picks].find((b) => b.getAttribute("aria-pressed") === "true");
    zigzag.label = `${tr(`m3pick${Number(chosen.dataset.mode) + 1}`)}: θ = ${numberText(zigzag.angle)}°`;
  }

  let lit = 2;                            // modes of the thread of the last step
  let found = null;
  let frames = 0;
  const bright = new Sim(byId("c3lamp"), (aspect) => lamp(lit, aspect), {
    speed: 9,
    part: FIELD,
    onStart: () => { found = null; },
    onFrame({ scene }) {
      frames += 1;
      // once the light has gone twice the length of the picture, the thread holds only what it guides
      if (scene.grid.time > 2 * scene.grid.nx * N_CORE && frames % 6 === 0) found = spectrum(scene);
    },
    overlay(ctx, view, { scene }) {
      const canvas = byId("c3lamp");
      const theory = guidedModes(scene.h * 0.999, W).slice(0, lit).map((mode) => mode.k / W);
      drawSpectrum(ctx, canvas.clientWidth, view.h, canvas.clientHeight, found, theory,
        { number: (n) => numberText(n), wait: tr("m3wait"), axis: tr("m3axis") });
    },
  });
  const lamps = byId("s3").querySelectorAll("[data-lamp]");
  for (const b of lamps) {
    b.addEventListener("click", () => {
      light(Number(b.dataset.lamp));
    });
  }
  function light(modes) {
    lit = modes;
    for (const b of lamps) setPressed(b, Number(b.dataset.lamp) === lit);
    bright.use(bright.make);
  }

  function run(step) {
    if (step >= 0 && step <= LAST && active) sim.play(); else { sim.pause(); clearTimeout(wait); }
    if (step === 3 && active) bright.play(); else bright.pause();
  }

  const steps = createSteps("s3", LAST, (step) => {
    pushed = false;
    if (step === 0) choose(1);
    if (step <= LAST && sim.finished) sim.restart();
    run(step);
    if (step === 2) zigzag.draw();
    write();
  }, MATHS);

  function maths() {
    setMaths(byId("s3f2a"), "k_x = k_0\\,n_\\text{core}\\sin\\theta, \\qquad k_y = k_0\\,n_\\text{core}\\cos\\theta");
    setMaths(byId("s3f2b"), "2\\,h\\,k_y + 2\\,\\Phi = 2\\,m\\,\\pi");
    setMaths(byId("s3f2c"), "h = \\frac{\\lambda_0\\, m_\\text{max}}{2\\sqrt{n_\\text{core}^2 - n_\\text{clad}^2}}");
    setMaths(byId("s3f3"), "n_\\text{eff} = \\frac{k_x}{k_0} = n_\\text{core}\\sin\\theta");
  }

  function table() {
    byId("s3table").replaceChildren(...REPORT.map(([angle, theory, fdtd, error], n) => {
      const row = document.createElement("tr");
      const cells = [tr(`m3row${n + 1}`), `${numberText(angle)}°`, numberText(theory), numberText(fdtd), `${numberText(error)} %`];
      cells.forEach((words, i) => {
        const cell = document.createElement(i ? "td" : "th");
        cell.textContent = words;
        row.appendChild(cell);
      });
      return row;
    }));
  }

  function write() {
    const { step } = steps;
    const see = byId("s3see");
    const microns = (m) => tr("s3thick", { n: Math.round(coreHeight(LAMBDA, m) / MICRON) });
    for (const b of thick) say(b, microns(Number(b.dataset.modes)));
    for (const b of lamps) say(b, microns(Number(b.dataset.lamp)));
    sayNote("s3", step > LAST ? "" : "s3note", step);
    if (step > LAST) {
      const m = step - LAST;
      steps.ask(tr(`m3d${m}`), false);
      say(byId("s3mhead"), tr(`m3head${m}`));
      showKeyIdea(key, "");
      maths();
      table();
      name();
      sayMaths(see, tr(`m3c${m}`));
      return;
    }
    steps.ask(tr(`s3d${step}`), steps.done.has(step));
    say(see, tr(step === 0 ? "s3c0" : `s3c1${"abc"[count - 1]}`));
    showKeyIdea(key, steps.done.has(step) ? tr(`s3k${step}`) : "");
  }

  createParts(steps,
    () => ({ tried: [...tried], count, mode: picked(), lit }),
    (was) => {
      tried.clear();
      for (const m of was.tried) tried.add(m);
      choose(was.count);
      asked = false;
      sim.restart();
      pick(was.mode);
      light(was.lit);
    });

  steps.undoes({
    also: () => `${picked()} ${lit}`,
    get: () => ({ count, tried, pushed, mode: picked(), lit, quiet: { asked } }),
    set({ quiet, ...was }) {
      const { step } = steps;
      tried.clear();
      for (const m of was.tried) tried.add(m);
      ({ pushed } = was);
      if (step <= LAST) { choose(was.count); sim.restart(); }
      ({ asked } = quiet);
      pick(was.mode);
      if (step === 3) light(was.lit);
      write();
      if (step === 2) zigzag.draw();
    },
  });

  steps.goTo(0);
  return {
    enter() { active = true; steps.lead(); if (sim.finished) sim.restart(); run(steps.step); },
    leave() { active = false; run(-1); },
    translate() { write(); if (steps.step === 2) zigzag.draw(); sim.draw(); },
    redraw() { sim.draw(); zigzag.draw(); bright.draw(); },
  };
}
