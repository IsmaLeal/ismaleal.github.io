/* Stage 6 · the end. The two equations of the model (equation (10) of the report), alone and with no words. A touch breaks
   them into points of light that make the brain (shatter.js). Then every touch of the brain is a firework that comes out
   of a term of the equations, which are now small under the brain (fireworks.js). In the second step, over the same
   brain, the thanks and where all this comes from. */
import { byId, createSteps, lessMotion, showKeyIdea, tell, tr } from "../dom.js";
import { Fireworks } from "../fireworks.js";
import { createLoop } from "../loop.js";
import { SHATTER, Shatter } from "../shatter.js";
import { prepare } from "../vessel.js";

const TURN = 0.12;                 // radians in a second: the brain turns slowly
const COMING = 2.4;                // radians that it turns while the points make it

// the light of each term, and the terms as they are written, with the number of their light
const COLOURS = [[244, 239, 230], [255, 194, 60], [96, 232, 128], [255, 112, 98], [206, 128, 255], [84, 176, 255]];
const LINES = [
  [[1, "\\dfrac{dp_i}{dt}"], [0, "="], [2, "-\\dfrac{\\rho}{v_i}\\textstyle\\sum_{j} L_{ij}\\,p_j"], [0, "+"],
    [3, "(\\lambda_{\\text{crit}}-\\lambda_i)\\,p_i"], [0, "-"], [4, "\\alpha\\,p_i^2"]],
  [[5, "\\dfrac{d\\lambda_i}{dt}"], [0, "="], [5, "-\\beta\\,p_i\\,(\\lambda_i-\\lambda_{\\min})"]],
];

export default function setup(world) {
  const caption = byId("s6cap");
  const key = byId("s6key");
  const holder = byId("s6eqs");
  const frame = holder.parentElement;
  const sky = byId("c6sky");
  let state = "equations";         // then "coming", while the points fly, and "brain"
  let shatter = null;
  let fired = 0;                   // how many fireworks
  let steps = null;

  const terms = [];                // the pieces that a rocket can come out of: { element, colour }
  for (const line of LINES) {
    const row = document.createElement("p");
    for (const [colour, latex] of line) {
      const piece = document.createElement("span");
      piece.dataset.colour = colour;
      piece.style.color = `rgb(${COLOURS[colour].join()})`;
      if (window.katex) window.katex.render(latex, piece, { throwOnError: false }); else piece.textContent = latex;
      if (colour > 0) terms.push({ element: piece, colour: COLOURS[colour] });
      row.append(piece);
    }
    holder.append(row);
  }

  const brain = world.brain("c6", { onTap: (i, x, y) => { if (state === "brain") fire(i === null ? nearestTo(x, y) : i); }, zoomable: false, curved: true });
  const works = new Fireworks(brain, lessMotion());
  const first = brain.yaw;

  /* The equations as large as their place lets them be. */
  function fit() {
    const [w, h] = [holder.clientWidth, holder.clientHeight];
    if (!w || !h) return;
    holder.style.fontSize = "20px";
    const rows = [...holder.children];
    const wide = Math.max(...rows.map((row) => row.scrollWidth));
    const high = rows.reduce((sum, row) => sum + row.offsetHeight, 0);
    const small = state !== "equations";
    holder.style.fontSize = `${(20 * Math.min((0.97 * w) / wide, ((small ? 0.8 : 0.6) * h) / high)).toFixed(2)}px`;
  }

  const inFrame = (x, y) => {
    const box = frame.getBoundingClientRect();
    return [x - box.left, y - box.top];
  };
  const nearestTo = (x, y) => brain.nearest(...inFrame(x, y), Infinity);

  function paint() {
    if (state !== "equations") {
      brain.glows = works.lights();
      brain.draw();
    }
    brain.canvas.style.opacity = state === "equations" ? 0 : shatter ? shatter.brainShare.toFixed(3) : 1;
    const page = prepare(sky);
    if (!page || state === "equations") return;
    if (shatter) shatter.draw(page.ctx);
    works.draw(page.ctx);
  }

  const loop = createLoop((seconds) => {
    if (shatter) {
      shatter.step(seconds);
      const s = Math.min(1, shatter.t / SHATTER);
      const before = Math.min(1, (shatter.t - seconds) / SHATTER);
      brain.yaw += COMING * ((1 - before) ** 3 - (1 - s) ** 3);
      if (state === "coming" && shatter.brainShare > 0.75) { state = "brain"; look(); write(); }
      if (shatter.over) shatter = null;
    }
    if (!lessMotion() && !brain.drag) brain.yaw += seconds * TURN;
    works.step(seconds);
    paint();
    return !lessMotion() || Boolean(shatter) || works.busy;
  });

  /* How the equations look: alone and large, away while the points fly, or small under the brain. */
  function look() {
    frame.dataset.show = state;
    fit();
  }

  function shatterAt(x, y) {
    if (lessMotion()) state = "brain";
    else {
      brain.yaw = first - COMING;
      brain.pitch = 0.2;
      brain.resize();
      brain.project();
      shatter = new Shatter(holder, frame, COLOURS, brain, inFrame(x, y));
      state = "coming";
    }
    look();
    write();
    loop.start();
  }

  function fire(region) {
    const { element, colour } = terms[fired % terms.length];
    const box = element.getBoundingClientRect();
    fired += 1;
    works.fire(region, colour, inFrame(box.left + box.width / 2, box.top + box.height / 2));
    if (!lessMotion()) {
      for (const move of element.getAnimations()) move.cancel();
      element.animate([{ transform: "scale(1.3)", filter: "brightness(1.5) drop-shadow(0 0 0.5em currentColor)" }, { transform: "none", filter: "none" }], { duration: 900, easing: "ease-out" });
    }
    if (fired === 1) { steps.ready(); write(); }
    loop.start();
  }

  frame.addEventListener("click", (event) => {
    if (state === "equations") shatterAt(event.clientX, event.clientY);
    else if (state === "brain" && event.target !== brain.canvas) fire(Math.floor(Math.random() * brain.regions.length));
  });
  // with the keyboard: Enter is a touch, and the arrows go from one region to another
  brain.canvas.addEventListener("keydown", (event) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (way && state === "brain") brain.hover = brain.towards(brain.hover, way);
    else if (event.key === "Enter" || event.key === " ") {
      const box = holder.getBoundingClientRect();
      if (state === "equations") shatterAt(box.left + box.width / 2, box.top + box.height / 2);
      else if (state === "brain") fire(brain.hover === null ? Math.floor(Math.random() * brain.regions.length) : brain.hover);
    } else return;
    event.preventDefault();
    paint();
  });

  function write() {
    if (!steps) return;
    const last = steps.step === 1;
    // while the points fly there is nothing to do, but the words keep their place, and so does the key idea before its
    // time: the drawing does not change its size under the finger
    const told = state !== "brain" ? "s6c0" : !fired ? "s6c1" : last ? "" : "s6c2";
    tell(caption, told ? tr(told) : "");
    caption.style.visibility = state === "coming" ? "hidden" : "";
    showKeyIdea(key, last ? tr("s6k1") : tr("s6k0"));
    key.classList.toggle("waiting", !last && !fired);
    key.classList.remove("seen");
  }

  steps = createSteps("s6", 1, (now) => {
    // the first step begins again with the equations
    if (now === 0) {
      loop.stop();
      works.clear();
      Object.assign(brain, { yaw: first, hover: null });
      shatter = null;
      fired = 0;
      state = "equations";
    }
    look();
    paint();
    write();
  });

  const redraw = () => { fit(); paint(); };
  steps.goTo(0);
  document.fonts.addEventListener("loadingdone", fit);
  return {
    brain,
    enter() { steps.onScreen(true); redraw(); if (state !== "equations") loop.start(); },
    leave() { steps.onScreen(false); loop.stop(); },
    translate: write,
    redraw,
  };
}
