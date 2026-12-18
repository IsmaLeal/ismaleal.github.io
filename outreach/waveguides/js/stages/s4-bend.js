/* Stage 4 · the bend, step by step: a single-mode fibre that turns 90° with a radius of 20, 50 or 100 µm
   (figure 4.10 of the report shows the first two); the report's results for five radii (figure 4.9). */
import { drawChart } from "../chart.js";
import { byId, createSteps, numberText, say, setHighlighted, setPressed, showKeyIdea, tr } from "../dom.js";
import { A1 } from "../draw.js";
import { bend, MICRON } from "../scenes.js";
import { Sim } from "../sim.js";

const LAST = 1;
// The fraction of the energy that gets through the bend, for each radius (µm). 50 and 500 µm: the text of
// the report (50.85 % and 69.40 %, section 4.4); the others are read off its figure 4.9.
const MEASURED = [[20, 0.085], [50, 0.5085], [100, 0.555], [200, 0.632], [500, 0.694]];

export default function setup() {
  const caption = byId("s4cap");
  const key = byId("s4key");
  const done = new Set();
  const tried = new Set();
  let active = false;
  let radius = 50;
  let wait = null;

  const sim = new Sim(byId("c4sim"), bend(radius * MICRON), {
    speed: 6,
    onDone: () => {
      tried.add(radius);
      if (tried.size >= 2) { done.add(0); steps.ready(); }
      write();
      wait = setTimeout(() => sim.restart(), 1200);
    },
  });
  for (const b of byId("s4").querySelectorAll("[data-radius]")) {
    b.addEventListener("click", () => use(Number(b.dataset.radius)));
  }
  byId("s4again").addEventListener("click", () => { clearTimeout(wait); sim.restart(); });

  function use(r) {
    radius = r;
    clearTimeout(wait);
    sim.use(bend(r * MICRON));
    for (const b of byId("s4").querySelectorAll("[data-radius]")) {
      setPressed(b, Number(b.dataset.radius) === r);
      setHighlighted(b, false);
    }
    if (active && steps.step === 0) sim.play();
    write();
  }

  const steps = createSteps("s4", LAST, (step) => {
    clearTimeout(wait);
    if (step === 0 && active) sim.play(); else sim.pause();
    if (step === 1) { done.add(1); chart(); }
    write();
  });

  function chart() {
    drawChart(byId("c4chart"), {
      x: [0, 520], y: [0, 0.8], xTicks: [0, 100, 200, 300, 400, 500], yTicks: [0, 0.2, 0.4, 0.6, 0.8],
      xName: tr("s4chartx"), yName: tr("s4charty"),
      yFormat: (v) => `${Math.round(v * 100)} %`,
      series: [{
        points: MEASURED.map(([r, e]) => [r, e, r === 50 ? `${numberText(50.85)} %` : r === 500 ? `${numberText(69.4)} %` : ""]),
        colour: A1, dots: true, line: true,
      }],
    });
  }

  function write() {
    const { step } = steps;
    say(byId("s4hint"), step === 0 && tried.size < 2 ? tr("s4hint0") : "");
    say(caption, step === 0 ? tr("s4c0", { r: radius }) : tr("s4c1"));
    showKeyIdea(key, done.has(step) ? tr(`s4k${step}`) : "");
  }

  setPressed(byId("s4").querySelector("[data-radius='50']"), true);
  steps.goTo(0);
  return {
    enter() {
      active = true;
      if (steps.step === 0) sim.play();
    },
    leave() {
      active = false;
      clearTimeout(wait);
      sim.pause();
    },
    translate() { write(); if (steps.step === 1) chart(); },
    redraw() { sim.draw(); if (steps.step === 1) chart(); },
  };
}
