/* Stage 1 · the border, step by step: a ray to tilt (Snell and Fresnel, rays.js); the same border in the
   simulation, the test of chapter 3 of the report; and the report's results (figure 3.4).
   After the last step, for the reader who asks for them, the maths: Snell's law and the critical angle. */
import { drawChart } from "../chart.js";
import { byId, createSteps, sayMaths, numberText, say, setMaths, setPressed, showKeyIdea, tr } from "../dom.js";
import { A1, A3, CURVE } from "../draw.js";
import { N_CLAD, N_CORE } from "../fdtd.js";
import { CRITICAL, crossing, Rays } from "../rays.js";
import { border } from "../scenes.js";
import { Sim } from "../sim.js";

const LAST = 2;
const MATHS = 2;
// The report's simulation (figure 3.4, red): the fraction of the energy that passes, read off the figure,
// except at 70° and 85°, which its text gives (5.30 % and 0.80 %, section 3.3).
const MEASURED = [[0, 0.95], [10, 0.96], [20, 0.97], [30, 1.0], [40, 0.96], [50, 0.89], [55, 0.8], [59, 0.31],
  [60, 0.18], [62, 0.11], [70, 0.053], [80, 0.025], [85, 0.008]];

export default function setup() {
  const caption = byId("s1cap");
  const key = byId("s1key");
  const done = new Set();
  let active = false;
  let angle = 35;                 // of the simulation
  let finished = false;

  const rays = new Rays(byId("c1rays"), {
    labels: () => ({ top: `${tr("s1top")} · n = ${numberText(N_CORE)}`, bottom: `${tr("s1bottom")} · n = ${numberText(N_CLAD)}`, passes: tr("s1passes"), bounces: tr("s1bounces") }),
    onChange(a) {
      if (a >= CRITICAL && steps.step === 0) { done.add(0); steps.ready(); }
      write();
    },
  });
  const sim = new Sim(byId("c1sim"), border(angle), {
    speed: 3,
    onDone: () => { finished = true; done.add(1); steps.ready(); write(); },
  });
  for (const b of byId("s1").querySelectorAll("[data-angle]")) {
    b.addEventListener("click", () => run(Number(b.dataset.angle)));
  }
  byId("s1again").addEventListener("click", () => run(angle));

  function run(a) {
    angle = a;
    finished = false;
    sim.use(border(a));
    for (const b of byId("s1").querySelectorAll("[data-angle]")) setPressed(b, Number(b.dataset.angle) === a);
    if (active) sim.play();
    write();
  }

  const steps = createSteps("s1", LAST, (step) => {
    rays.maths = step > LAST;
    if (step === 1 && active) sim.play(); else sim.pause();
    if (step === 0 || step > LAST) rays.draw();
    if (step === 2) { done.add(2); chart(); }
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
      marks: [{ x: CRITICAL, words: tr("s1critical"), colour: A3 }],
      series: [
        { points: theory, colour: CURVE, line: true },
        { points: MEASURED.map(([a, e]) => [a, e, a === 70 ? `${numberText(5.3)} %` : a === 85 ? `${numberText(0.8)} %` : ""]), colour: A1, dots: true, line: true },
      ],
      legend: [{ words: tr("s1theory"), colour: CURVE }, { words: tr("s1sim"), colour: A1, dots: true }],
    });
  }

  function maths() {
    const comma = (x, d = 2) => numberText(x, d).replace(",", "{,}");
    const a1 = Math.round(rays.angle);
    setMaths(byId("s1f3"), "n_1 \\sin\\theta_1 = n_2 \\sin\\theta_2");
    setMaths(byId("s1f4"), `n_1 \\sin\\theta_c = n_2 \\cdot 1 \\;\\Rightarrow\\; \\theta_c = \\arcsin\\frac{n_2}{n_1} = \\arcsin\\frac{${comma(N_CLAD)}}{${comma(N_CORE)}} \\approx ${Math.round(CRITICAL)}^\\circ`);
    setMaths(byId("s1f4n"), `\\theta_1 = ${a1}^\\circ ${a1 >= CRITICAL ? "\\ge" : "<"} \\theta_c`);
  }

  function write() {
    const { step } = steps;
    say(byId("s1hint"), step === 0 || step > LAST ? tr("s1hint0") : "");
    say(byId("s1note"), step === 2 ? tr("s1note2") : tr("s1note"));
    say(byId("s1mhead"), step === 3 ? tr("m1head1") : step === 4 ? tr("m1head2") : "");
    if (step > LAST) {
      sayMaths(caption, tr(step === 3 ? "m1c1" : "m1c2"));
      showKeyIdea(key, "");
      maths();
      return;
    }
    let words = "";
    if (step === 0) {
      const a = Math.round(rays.angle);
      const { passes } = crossing(rays.angle);
      words = passes > 0 ? tr("s1c0pass", { a, p: Math.round(100 * passes) }) : tr("s1c0all", { a });
    } else if (step === 1) {
      words = finished ? tr("s1c1done", { a: angle, what: tr(angle < CRITICAL ? "s1c1low" : "s1c1high") }) : tr("s1c1run", { a: angle });
    } else {
      words = tr("s1c2");
    }
    say(caption, words);
    showKeyIdea(key, done.has(step) ? tr(`s1k${step}`) : "");
  }

  setPressed(byId("s1").querySelector("[data-angle='35']"), true);
  steps.goTo(0);
  return {
    enter() {
      active = true;
      if (steps.step === 1) sim.play();
    },
    leave() {
      active = false;
      sim.pause();
    },
    translate() { write(); rays.draw(); if (steps.step === 2) chart(); },
    redraw() { rays.draw(); sim.draw(); if (steps.step === 2) chart(); },
  };
}
