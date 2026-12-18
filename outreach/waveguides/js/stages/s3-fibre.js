/* Stage 3 · a straight fibre, step by step: a pulse that stays in the core; a core with room for one mode
   or for two (equation 4.5 of the report: 3.00 µm and 5.97 µm).
   After the last step, for the reader who asks for them, the maths: a mode as a zigzag ray (section 4.1.1)
   and the effective indices that the report measured (sections 4.3.1 and 4.3.2). */
import { byId, createSteps, sayMaths, numberText, say, setMaths, setPressed, showKeyIdea, tr } from "../dom.js";
import { straight } from "../scenes.js";
import { Sim } from "../sim.js";
import { Zigzag } from "../zigzag.js";

const LAST = 1;
const MATHS = 2;
// The modes of the report: the angle θ (equation 4.6, solved with Brent's method), and the core height of
// its fibre (equations 4.14 and 4.17)
const MODES = [
  { angle: 71.26, height: 3.0, label: "m3pick1" },
  { angle: 78.48, height: 5.97, label: "m3pick2" },
  { angle: 67.44, height: 5.97, label: "m3pick3" },
];
// The effective indices: theory (4.16, 4.20) and simulation (section 4.3.1, 4.22), and the error between them
// that the report gives
const RESULTS = [
  { row: "m3row1", angle: 71.26, theory: 1.47, fdtd: 1.46, error: 0.68 },
  { row: "m3row2", angle: 78.48, theory: 1.52, fdtd: 1.52, error: 0.13 },
  { row: "m3row3", angle: 67.44, theory: 1.43, fdtd: 1.36, error: 4.9 },
];

export default function setup() {
  const caption = byId("s3cap");
  const key = byId("s3key");
  const done = new Set();
  let active = false;
  let modes = 1;
  let wait = null;
  let mode = 0;                   // the one drawn as a zigzag

  const sim = new Sim(byId("c3sim"), straight(1), {
    speed: 5,
    onDone: () => {
      done.add(steps.step);
      if (steps.step === 0 || (steps.step === 1 && modes === 2)) steps.ready();
      write();
      wait = setTimeout(() => sim.restart(), 1200);
    },
  });
  const zigzag = new Zigzag(byId("c3zig"));

  function use(m) {
    modes = m;
    clearTimeout(wait);
    sim.use(straight(m));
    setPressed(byId("s3one"), m === 1);
    setPressed(byId("s3two"), m === 2);
    if (active && steps.step <= LAST) sim.play();
    write();
  }
  byId("s3one").addEventListener("click", () => use(1));
  byId("s3two").addEventListener("click", () => use(2));
  byId("s3again").addEventListener("click", () => { clearTimeout(wait); sim.restart(); });
  for (const b of byId("s3").querySelectorAll("[data-mode]")) {
    b.addEventListener("click", () => { mode = Number(b.dataset.mode); pick(); write(); });
  }

  function pick() {
    for (const b of byId("s3").querySelectorAll("[data-mode]")) setPressed(b, Number(b.dataset.mode) === mode);
    zigzag.angle = MODES[mode].angle;
    zigzag.label = tr(MODES[mode].label);
    zigzag.draw();
  }

  const steps = createSteps("s3", LAST, (step) => {
    clearTimeout(wait);
    if (step <= LAST && active) sim.play(); else sim.pause();
    if (step === 0 && modes !== 1) use(1);
    if (step >= 2) pick();
    write();
  }, MATHS);

  function table() {
    const rows = byId("s3").querySelectorAll(".results tbody tr");
    RESULTS.forEach((r, n) => {
      const cells = rows[n].children;
      cells[0].textContent = tr(r.row);
      cells[1].textContent = `${numberText(r.angle)}°`;
      cells[2].textContent = numberText(r.theory);
      cells[3].textContent = numberText(r.fdtd);
      cells[4].textContent = `${numberText(r.error)} %`;
    });
  }

  function maths() {
    const comma = (x, d = 2) => numberText(x, d).replace(",", "{,}");
    setMaths(byId("s3f2a"), "k_x = k_0\\, n_\\text{core} \\sin\\theta, \\qquad k_y = k_0\\, n_\\text{core} \\cos\\theta");
    setMaths(byId("s3f2b"), "2h\\,k_y + 2\\Phi = 2m\\pi \\;\\;\\Rightarrow\\;\\; k_y \\approx \\frac{m\\pi}{h}");
    setMaths(byId("s3f2c"), `h = \\frac{\\lambda_0\\, m_\\text{max}}{2\\sqrt{n_\\text{core}^2 - n_\\text{clad}^2}} = ${comma(MODES[mode].height)}\\ \\mu\\text{m}`);
    setMaths(byId("s3f3"), "n_\\text{eff} = \\frac{k_x}{k_0} = n_\\text{core} \\sin\\theta");
  }

  function write() {
    const { step } = steps;
    say(byId("s3mhead"), step > LAST ? tr(`m3head${step - LAST}`) : "");
    if (step > LAST) {
      showKeyIdea(key, "");
      sayMaths(caption, tr(`m3c${step - LAST}`));
      maths();
      table();
      return;
    }
    say(caption, step === 0 ? tr("s3c0") : tr(modes === 1 ? "s3c1one" : "s3c1two"));
    showKeyIdea(key, done.has(step) ? tr(`s3k${step}`) : "");
  }

  steps.goTo(0);
  return {
    enter() {
      active = true;
      if (steps.step <= LAST) sim.play();
    },
    leave() {
      active = false;
      clearTimeout(wait);
      sim.pause();
    },
    translate() { write(); if (steps.step >= 2) pick(); },
    redraw() { sim.draw(); zigzag.draw(); },
  };
}
