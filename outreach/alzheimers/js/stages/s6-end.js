/* Stage 6 · the end. The two equations of the model (equation (10) of the report), alone and with no words. At a touch they
   go down, and the brain comes over them. Then every touch is a firework that comes out of a term of the equations and
   bursts in a random region (fireworks.js); the first one stops half way, for a label that says what comes. In the second step, over the
   same brain, the thanks and where all this comes from. */
import { byId, createSteps, lessMotion, showKeyIdea, tell, tr } from "../dom.js";
import { Fireworks } from "../fireworks.js";
import { createLoop } from "../loop.js";
import { prepare } from "../vessel.js";

const TURN = 0.12;                 // radians in a second: the brain turns slowly
const COMING = 1.7;                // seconds: the equations go down, and the brain comes
const ROUND = 1.6;                 // radians that the brain turns meanwhile
const MANY = 4;                    // fireworks, with the first one: from then on the reader is told to go on
const ease = (s) => s * s * (3 - 2 * s);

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
  const pause = byId("s6pause");
  let state = "equations";         // then "coming", and "brain"
  let since = 0;                   // seconds, while the brain comes
  let held = false;                // the first firework waits half way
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

  const brain = world.brain("c6", { onTap: () => { if (state === "brain") fire(); }, zoomable: false, curved: true, ringed: false });
  const works = new Fireworks(brain, world, lessMotion());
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
    holder.style.fontSize = `${(20 * Math.min((0.97 * w) / wide, ((small ? 0.92 : 0.6) * h) / high)).toFixed(2)}px`;
  }

  const inFrame = (x, y) => {
    const box = frame.getBoundingClientRect();
    return [x - box.left, y - box.top];
  };

  /* Where the next firework bursts, wherever the reader touches: any region of the side that is seen, but for the last ones. */
  const latest = [];
  function anywhere() {
    const seen = brain.screen.map(([, , z], i) => (z > 0 && !latest.includes(i) ? i : -1)).filter((i) => i >= 0);
    const region = seen[Math.floor(Math.random() * seen.length)];
    latest.push(region);
    if (latest.length > 10) latest.shift();
    return region;
  }

  function paint() {
    if (state !== "equations") {
      brain.glows = works.lights();
      brain.draw();
    }
    brain.canvas.style.opacity = state === "equations" ? 0 : state === "coming" ? ease(Math.min(1, since / (0.8 * COMING))).toFixed(3) : 1;
    const page = prepare(sky);
    if (!page || state === "equations") return;
    works.draw(page.ctx);
  }

  const loop = createLoop((seconds) => {
    if (state === "coming") {
      since += seconds;
      const left = (1 - Math.min(1, since / COMING)) ** 3;
      brain.yaw = first - ROUND * left;
      brain.zoom = 1 - 0.55 * left;
      if (left === 0) { state = "brain"; frame.dataset.show = state; write(); }
    } else if (!lessMotion() && !brain.drag && !held) brain.yaw += seconds * TURN;
    works.step(seconds);
    paint();
    return !lessMotion() || works.busy;
  });

  /* The equations, alone and large, or small under the brain. */
  function look() {
    frame.dataset.show = state;
    fit();
  }

  function comeOut() {
    const rows = [...holder.children];
    const before = rows.map((row) => row.getBoundingClientRect());
    since = 0;
    state = lessMotion() ? "brain" : "coming";
    look();
    write();
    // each line goes from where it was to its new place, getting smaller on the way
    if (state === "coming") rows.forEach((row, i) => {
      const now = row.getBoundingClientRect();
      const [dx, dy] = [before[i].left - now.left, before[i].top - now.top];
      row.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${before[i].width / now.width})` }, { transform: "none" }], { duration: 1000 * 0.75 * COMING, easing: "cubic-bezier(0.6, 0, 0.2, 1)" });
    });
    loop.start();
  }

  /* The label beside the firework that waits at [x, y]. */
  function hold([x, y]) {
    pause.hidden = false;
    const label = pause.firstElementChild;
    const [w, h] = [label.offsetWidth, label.offsetHeight];
    const beside = x + 18 + w <= frame.clientWidth;
    label.style.left = `${beside ? x + 18 + w / 2 : Math.max(w / 2, Math.min(frame.clientWidth - w / 2, x))}px`;
    // on a phone held upright it may go over the empty place above the drawing
    const above = Math.max(0, frame.getBoundingClientRect().top - caption.getBoundingClientRect().bottom);
    label.style.top = `${Math.max(h / 2 - above, beside ? y : y - 26 - h / 2 - label.lastElementChild.offsetHeight)}px`;
    write();
  }

  function goOn() {
    held = false;
    pause.hidden = true;
    works.release();
    write();
    loop.start();
  }
  pause.querySelector("button").addEventListener("click", goOn);

  function fire() {
    if (held) return;
    const { element, colour } = terms[fired % terms.length];
    const box = element.getBoundingClientRect();
    fired += 1;
    const stops = fired === 1 && steps.step === 0;
    held = stops;                  // until the label has been read, no other firework
    works.fire(anywhere(), colour, inFrame(box.left + box.width / 2, box.top + box.height / 2), stops ? hold : null);
    if (!lessMotion()) {
      for (const move of element.getAnimations()) move.cancel();
      element.animate([{ transform: "scale(1.3)", filter: "brightness(1.5) drop-shadow(0 0 0.5em currentColor)" }, { transform: "none", filter: "none" }], { duration: 900, easing: "ease-out" });
    }
    if (fired === MANY) steps.ready();
    write();
    loop.start();
  }

  frame.addEventListener("click", (event) => {
    if (pause.contains(event.target)) return;
    if (state === "equations") comeOut();
    else if (state === "brain" && event.target !== brain.canvas) fire();
  });
  // with the keyboard: Enter is a touch
  brain.canvas.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (state === "equations") comeOut(); else if (state === "brain") fire();
  });

  function write() {
    if (!steps) return;
    const last = steps.step === 1;
    const many = fired >= MANY;
    const told = state === "equations" ? 0 : last ? 2 : !fired ? 1 : many ? 3 : 2;
    tell(caption, last && fired ? "" : tr(`s6c${told}`));
    // while there is nothing to do up here, the words keep their place: the drawing does not change its size
    caption.style.visibility = state === "coming" || held ? "hidden" : "";
    showKeyIdea(key, last ? tr("s6k1") : tr("s6k0"));
    key.classList.toggle("waiting", !last && !many);
    key.classList.remove("seen");
  }

  steps = createSteps("s6", 1, (now) => {
    // the first step begins again with the equations
    if (now === 0) {
      loop.stop();
      works.clear();
      Object.assign(brain, { yaw: first, zoom: 1 });
      held = false;
      pause.hidden = true;
      fired = 0;
      state = "equations";
    } else if (held) goOn();
    look();
    paint();
    write();
  });

  const redraw = () => { fit(); paint(); };
  steps.undoes({
    ignore: () => held,            // the label that waits belongs to the firework that brought it
    get: () => ({ fired, equations: state === "equations" }),
    set(kept) {
      loop.stop();
      works.clear();
      held = false;
      pause.hidden = true;
      fired = kept.fired;
      state = kept.equations ? "equations" : "brain";
      if (kept.equations) Object.assign(brain, { yaw: first, zoom: 1 });
      look();
      paint();
      write();
      if (!kept.equations) loop.start();
    },
  });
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
