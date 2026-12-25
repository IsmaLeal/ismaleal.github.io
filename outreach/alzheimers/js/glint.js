/* A yellow light round every red "what to do now" of the page: the second part of a caption (.do; tell() in dom.js
   writes them), which is an order, and the words under the switch of the first stage on a computer (.tip,
   stages/s0-brain.js), which are one too. Not round the red words that only describe (.tag, the cards beside an arrow).
   Each time those words change, or come back into sight, the light is born again: 5 s later a drop falls on the middle
   of their lower edge and splashes to both sides; the two halves go round the edge of the red box, one each way, and
   cross at the top and where the drop fell; and so on, until the words change again or go, or the reader has done what
   they ask and they stay as they are (obeyed). Only in the stage on the screen (.here, main.js).
   What it looks like and how it moves is in css/alzheimers.css (.glint). Here: the drawing, an SVG inside the red box;
   its two ways round the box, which follow the size of the box; and its coming back when new words are written there,
   which takes it away: put back, it is born again. */

const SVG = "http://www.w3.org/2000/svg";
const LAYERS = ["halo", "tail", "core"];       // of each half: its light, its tail and its head (alzheimers.css)
const WAY = 1000;                              // how long the way round every box is, in the units of its drawing: alzheimers.css counts in them
const lights = new WeakMap();                  // red box → its drawing
const sizes = new ResizeObserver((entries) => {
  for (const { target } of entries) shape(target, lights.get(target));
});

/* All the way round a box w by h with corners of radius r, from the middle of its lower edge and back to it: to the
   right first, or with `left` to the left (the same in a mirror). */
function round(w, h, r, left) {
  const x = (v) => (left ? w - v : v);
  const turn = `A ${r} ${r} 0 0 ${left ? 1 : 0}`;
  return `M ${w / 2} ${h} H ${x(w - r)} ${turn} ${x(w)} ${h - r} V ${r} ${turn} ${x(w - r)} 0 H ${x(r)} ${turn} ${x(0)} ${r} V ${h - r} ${turn} ${x(r)} ${h} Z`;
}

/* The drawing: the drop that falls where the light is born, and for each half the layers of its dash, all on the same
   way round. */
function make() {
  const svg = document.createElementNS(SVG, "svg");
  svg.classList.add("glint");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("preserveAspectRatio", "none");
  const drop = document.createElementNS(SVG, "circle");
  drop.classList.add("drop");
  svg.append(drop);
  for (const left of [false, true]) {
    for (const layer of LAYERS) {
      const path = document.createElementNS(SVG, "path");
      path.classList.add(layer);
      if (left) path.dataset.left = "";
      svg.append(path);
    }
  }
  return svg;
}

/* The drawing takes the shape of its red box, as the box is now, in units that make the way round it WAY long: --unit
   is how many of them a pixel is, for what alzheimers.css gives in pixels. */
function shape(box, svg) {
  const [wide, high] = [box.offsetWidth, box.offsetHeight];
  if (!wide || !high) return;                    // not on the page now
  const corner = Math.min(parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0, wide / 2, high / 2);
  const unit = WAY / (2 * (wide + high) + (2 * Math.PI - 8) * corner);
  const [w, h, r] = [wide, high, corner].map((px) => px * unit);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.style.setProperty("--unit", unit);
  for (const path of svg.querySelectorAll("path")) path.setAttribute("d", round(w, h, r, "left" in path.dataset));
  const drop = svg.querySelector(".drop");         // where it lands: the middle of the lower edge
  drop.setAttribute("cx", w / 2);
  drop.setAttribute("cy", h);
  drop.setAttribute("r", 3 * unit);
}

/* The light of this red box is born: its drawing, made the first time, is put in the box, again if it was there. */
function born(box) {
  if (!lights.has(box)) {
    lights.set(box, make());
    sizes.observe(box);
  }
  const light = lights.get(box);
  light.remove();
  light.classList.remove("done");
  box.append(light);
}

/* From now on, every red "what to do now" of a caption has its light. */
export function lightOrders() {
  const unseen = new WeakSet();                  // the red boxes whose caption the page keeps out of sight for a while
  const look = () => {
    for (const box of document.querySelectorAll(".caption .do")) {
      const light = lights.get(box);
      const seen = box.parentElement.style.visibility !== "hidden";
      // it has none yet, new words took it away, or its words are back in sight
      if (!light || light.parentNode !== box || (seen && unseen.has(box))) born(box);
      if (seen) unseen.delete(box); else unseen.add(box);
    }
  };
  const written = new MutationObserver(look);
  for (const caption of document.querySelectorAll(".caption")) {
    written.observe(caption, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
  }
  look();
}

/* Red words that say what to do and are not in a caption have just been written in this box, or have just come into
   sight: their light is born. */
export function newOrder(box) {
  born(box);
}

/* The reader has done what the red words of the caption of this stage ask (only the first stage says so, for a tap
   on a point of its brain). If they stay as they are, their light goes: it comes back with other words. */
export function obeyed(stage) {
  const box = stage.querySelector(".caption .do");
  const light = box && lights.get(box);
  if (!light) return;
  const words = box.textContent;
  requestAnimationFrame(() => {
    if (light.parentNode === box && box.textContent === words) light.classList.add("done");
  });
}
