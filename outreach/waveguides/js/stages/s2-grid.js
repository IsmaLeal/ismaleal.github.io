/* Stage 2 · how the computer works light out, step by step: drops of light in an empty world (the grid at
   work); a few of its cells from close (yee.js).
   After the last step, for the reader who asks for them, the maths: a slope as a subtraction (deriv.js), the
   update equations of the report (2.11), and the limit of the time step, on a world where it can be broken. */
import { Difference } from "../deriv.js";
import { byId, createParts, createSteps, numberText, say, sayMaths, sayNote, setMaths, showKeyIdea, tr } from "../dom.js";
import { pond } from "../scenes.js";
import { Sim } from "../sim.js";
import { YeeCells } from "../yee.js";

const LAST = 1;
const MATHS = 3;
const LIMIT = 1 / Math.SQRT2;     // c Δt / Δs, for square cells in two dimensions

export default function setup() {
  const key = byId("s2key");
  const slider = byId("s2dt");
  let active = false;
  let drops = 0;                  // that the reader has let fall
  let taps = 0;                   // cells that the reader has put field in
  let poked = 0;                  // drops of the reader in the world of the last step, since it was new
  let dt = slider.value;          // where the slider is; the slider itself moves before the page is told
  let last = 0;

  const water = new Sim(byId("c2pond"), (aspect) => pond(aspect), {
    speed: 2,
    onStart: () => { last = performance.now() - 2600; },
    // when nobody touches it for a while, a drop falls by itself somewhere in the middle
    onFrame({ scene }) {
      const now = performance.now();
      if (now - last < 3600) return;
      last = now;
      const { nx, ny } = scene.grid;
      scene.drop(nx * (0.3 + 0.4 * Math.random()), ny * (0.3 + 0.4 * Math.random()));
    },
  });
  byId("c2pond").addEventListener("click", (event) => {
    if (!water.scene) return;
    const { x, y } = water.view.place(event);
    water.scene.drop(x, y);
    last = performance.now();
    drops += 1;
    if (drops >= 2) steps.ready(0);
    write();
  });

  const cells = new YeeCells(byId("c2yee"), () => ({ magnetic: tr("s2magnetic"), electric: tr("s2electric") }));
  byId("c2yee").addEventListener("click", (event) => {
    if (!cells.tap(event)) return;
    taps += 1;
    steps.ready(1);
    write();
  });
  const slope = new Difference(byId("c2diff"), () => write());

  // the world where the time step can be too long: it stops once its numbers are out of reach
  let blown = false;
  const loose = new Sim(byId("c2blow"), (aspect) => pond(aspect, { cells: 15000, dt: Number(slider.value), n: 1 }), {
    speed: 3,
    onStart: ({ scene }) => { blown = false; scene.drop(scene.grid.nx / 2, scene.grid.ny / 2); },
    onFrame({ scene }) {
      let largest = 0;
      for (const v of scene.grid.Hz) largest = Math.max(largest, Math.abs(v));
      if (!(largest < 1e9)) { blown = true; loose.pause(); }
    },
  });
  const wild = () => {
    dt = slider.value;
    poked = 0;
    loose.use(loose.make);                      // a new world, with the step of the slider
    if (active) loose.play();
    write();
  };
  byId("c2blow").addEventListener("click", (event) => {
    if (blown || !loose.scene) { wild(); return; }
    const { x, y } = loose.view.place(event);
    loose.scene.drop(x, y);
    poked += 1;
    if (active) loose.play();
  });
  byId("s2drop").addEventListener("click", wild);
  slider.addEventListener("input", wild);

  function run(step) {
    if (step === 0 && active) water.play(); else water.pause();
    if ((step === 1 || step === 3) && active) cells.play(); else cells.pause();
    if (step === 4 && active) loose.play(); else loose.pause();
  }

  const steps = createSteps("s2", LAST, (step) => {
    run(step);
    if (step === 2) slope.draw();
    if (step === 1 || step === 3) cells.draw();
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
    const see = byId("s2see");
    sayNote("s2", step === 4 ? "m2note3" : step <= LAST ? "s2note" : "", step);
    const n = Number(slider.value);
    say(byId("s2dtval"), numberText(n));
    if (step > LAST) {
      const m = step - LAST;
      steps.ask(tr(`m2d${m}`), false);
      say(byId("s2mhead"), tr(`m2head${m}`));
      showKeyIdea(key, "");
      maths();
      let words = tr(`m2c${m}`);
      if (m === 1) {
        const { exact, guess } = slope.values();
        words += ` ${tr("m2now", { a: numberText(exact), b: numberText(guess) })}`.replace(/-/g, "−");
      }
      if (m === 3) words = `${tr(n <= LIMIT ? "m2stable" : "m2unstable", { n: numberText(n) })} ${words} ${tr("m2used")}`;
      sayMaths(see, words);
      return;
    }
    steps.ask(tr(`s2d${step}`), steps.done.has(step));
    say(see, tr(`s2c${step}`));
    showKeyIdea(key, steps.done.has(step) ? tr(`s2k${step}`) : "");
  }

  /* The cells, from their start. */
  function freshCells() {
    if (cells.grid) cells.grid.clear();
    cells.chosen = null;
    cells.phase = 1;
    cells.quiet = 99;
  }

  createParts(steps,
    () => ({ drops, dx: slope.dx, slopeTouched: slope.touched, dt }),
    (was) => {
      ({ drops } = was);
      slope.dx = was.dx;
      slope.touched = was.slopeTouched;
      ({ dt } = was);
      slider.value = dt;
      poked = 0;
      // the three worlds: from their start
      water.restart();
      freshCells();
      loose.use(loose.make);
    });

  steps.undoes({
    also: () => poked > 0,
    get: () => ({ drops, taps, dx: slope.dx, slopeTouched: slope.touched, dt, poked, held: slope.held }),
    set(was) {
      ({ drops, taps, dt, poked } = was);
      slope.dx = was.dx;
      slope.touched = was.slopeTouched;
      slider.value = dt;
      // the world of this step: from its start
      const { step } = steps;
      if (step === 0) water.restart();
      if (step === 1 || step === 3) { freshCells(); cells.draw(); }
      if (step === 2) slope.draw();
      if (step === 4) loose.use(loose.make);
      run(active ? step : -1);
      write();
    },
  });

  steps.goTo(0);
  return {
    enter() { active = true; steps.lead(); run(steps.step); },
    leave() { active = false; run(-1); },
    translate() { write(); cells.draw(); },
    redraw() { water.draw(); cells.draw(); slope.draw(); loose.draw(); },
  };
}
