/* Stage 2 · how the computer works light out, step by step: drops of light in an empty world (the grid at
   work); Yee's cells (yee.js).
   After the last step, for the reader who asks for them, the maths: a slope as a subtraction (deriv.js), the
   update equations of the report (2.11), and the limit of the time step, on a world where it can be broken. */
import { Difference } from "../deriv.js";
import { byId, createSteps, sayMaths, numberText, say, setMaths, showKeyIdea, tr } from "../dom.js";
import { pond } from "../scenes.js";
import { Sim } from "../sim.js";
import { YeeCells } from "../yee.js";

const LAST = 1;
const MATHS = 3;
const LIMIT = 1 / Math.SQRT2;     // c Δt / Δs, for square cells in two dimensions

export default function setup() {
  const caption = byId("s2cap");
  const key = byId("s2key");
  const done = new Set();
  let active = false;
  let drops = 0;

  const water = pond();
  let lastDrop = 0;
  // when nobody touches it for a while, a drop falls by itself somewhere in the middle
  const sim = new Sim(byId("c2pond"), water, {
    speed: 3,
    onFrame() {
      const now = performance.now();
      if (now - lastDrop < 3500) return;
      lastDrop = now;
      const { nx, ny } = water.grid;
      water.drop(nx * (0.3 + 0.4 * Math.random()), ny * (0.3 + 0.4 * Math.random()));
    },
  });
  const yee = new YeeCells(byId("c2yee"), () => ({ magnetic: tr("s2magnetic"), electric: tr("s2electric") }));
  const slope = new Difference(byId("c2diff"), () => write());

  // the world where the time step can be too long: it stops once its numbers are out of reach
  let wild = pond(160, 110, 0.33);
  let blown = false;
  const loose = new Sim(byId("c2blow"), wild, {
    speed: 3,
    onFrame(s) {
      let largest = 0;
      for (const v of wild.grid.Hz) largest = Math.max(largest, Math.abs(v));
      if (!(largest < 1e6)) { blown = true; s.pause(); write(); }
    },
  });

  function dropAt(view, scene, event, canvas) {
    const box = canvas.getBoundingClientRect();
    const cell = view.cellAt(event.clientX - box.left, event.clientY - box.top);
    if (!cell) return false;
    const { nx, ny } = scene.grid;
    scene.drop(Math.min(nx - 3, Math.max(2, cell.x)), Math.min(ny - 3, Math.max(2, cell.y)));
    return true;
  }
  byId("c2pond").addEventListener("click", (event) => {
    if (!dropAt(sim.view, water, event, byId("c2pond"))) return;
    lastDrop = performance.now();
    drops += 1;
    if (drops >= 2) { done.add(0); steps.ready(); }
    write();
  });
  const dropMiddle = () => {
    const { nx, ny } = wild.grid;
    wild.drop(nx / 2, ny / 2);
  };
  byId("c2blow").addEventListener("click", (event) => {
    if (blown) restartWild();
    dropAt(loose.view, wild, event, byId("c2blow"));
    if (active) loose.play();
  });
  byId("s2drop").addEventListener("click", () => {
    restartWild();
    dropMiddle();
    if (active) loose.play();
  });
  byId("s2dt").addEventListener("input", () => {
    restartWild();
    dropMiddle();
    if (active) loose.play();
  });

  function restartWild() {
    wild = pond(160, 110, Number(byId("s2dt").value));
    blown = false;
    loose.use(wild);
    write();
  }

  const steps = createSteps("s2", LAST, (step) => {
    if (step === 0 && active) sim.play(); else sim.pause();
    if ((step === 1 || step === 3) && active) yee.play(); else yee.pause();
    if (step === 1) { done.add(1); }
    if (step === 2) slope.draw();
    if (step === 4) { restartWild(); dropMiddle(); if (active) loose.play(); } else loose.pause();
    yee.draw();
    write();
  }, MATHS);

  function maths() {
    const comma = (x, d = 2) => numberText(x, d).replace(",", "{,}");
    setMaths(byId("s2f2"), "f'(x) \\approx \\frac{f(x+\\Delta x) - f(x-\\Delta x)}{2\\,\\Delta x}");
    setMaths(byId("s2f3a"), "H_z^{n+\\frac12} = H_z^{n-\\frac12} + \\frac{\\Delta t}{\\mu\\,\\Delta s}\\Big[E_x^n\\big|_{j+1} - E_x^n\\big|_{j} - E_y^n\\big|_{i+1} + E_y^n\\big|_{i}\\Big]");
    setMaths(byId("s2f3b"), "E_x^{n+1} = E_x^n + \\frac{\\Delta t}{\\epsilon\\,\\Delta s}\\Big[H_z^{n+\\frac12}\\big|_{j+\\frac12} - H_z^{n+\\frac12}\\big|_{j-\\frac12}\\Big]");
    setMaths(byId("s2f3c"), "E_y^{n+1} = E_y^n - \\frac{\\Delta t}{\\epsilon\\,\\Delta s}\\Big[H_z^{n+\\frac12}\\big|_{i+\\frac12} - H_z^{n+\\frac12}\\big|_{i-\\frac12}\\Big]");
    setMaths(byId("s2f4"), `c\\,\\Delta t \\le \\frac{\\Delta s}{\\sqrt{2}} \\approx ${comma(LIMIT)}\\,\\Delta s`);
  }

  function write() {
    const { step } = steps;
    say(byId("s2hint"), step === 0 ? tr("s2hint0") : "");
    say(byId("s2note"), step === 4 ? tr("m2note3") : step <= LAST ? tr("s2note") : "");
    say(byId("s2mhead"), step > LAST ? tr(`m2head${step - LAST}`) : "");
    const n = Number(byId("s2dt").value);
    say(byId("s2dtval"), numberText(n));
    if (step > LAST) {
      showKeyIdea(key, "");
      maths();
      let words = tr(`m2c${step - LAST}`);
      if (step === 4) words += ` ${tr(n <= LIMIT ? "m2stable" : "m2unstable", { n: numberText(n) })} ${tr("m2used")}`;
      sayMaths(caption, words);
      return;
    }
    say(caption, tr(`s2c${step}`));
    showKeyIdea(key, done.has(step) ? tr(`s2k${step}`) : "");
  }

  steps.goTo(0);
  return {
    enter() {
      active = true;
      if (steps.step === 0) sim.play();
      if (steps.step === 1 || steps.step === 3) yee.play();
      if (steps.step === 4) loose.play();
    },
    leave() {
      active = false;
      sim.pause();
      yee.pause();
      loose.pause();
    },
    translate() { write(); yee.draw(); },
    redraw() { sim.draw(); yee.draw(); slope.draw(); loose.draw(); },
  };
}
