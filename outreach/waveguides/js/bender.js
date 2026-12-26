/* A thread that the reader bends by dragging its beads, on the canvas of a simulation (stages 4 and 5). */
import { A1, handle, label } from "./draw.js";
import { rig } from "./scenes.js";
import { Sim } from "./sim.js";
import { tr } from "./dom.js";

export class Bender {
  /* beads: where they start, as fractions of the picture (scenes.js, rig). onBend(): after every pull;
     options: those of Sim, its overlay drawn under the beads. */
  constructor(canvas, beads, { onBend = null, overlay = null, ...options } = {}) {
    this.beads = beads;
    this.touched = false;
    this.held = null;
    this.moved = false;
    const { onFrame } = options;
    this.sim = new Sim(canvas, (aspect) => rig(aspect, beads), {
      ...options,
      onFrame: (sim) => { this.lay(); if (onFrame) onFrame(sim); },
      overlay: (ctx, view, sim) => { if (overlay) overlay(ctx, view, sim); this.drawBeads(ctx, view, sim.scene); },
    });
    const pull = (x, y) => {
      this.sim.scene.pull(this.held, x, y);
      this.touched = true;
      this.moved = true;
      if (onBend) onBend();
      if (!this.sim.running) { this.lay(); this.sim.draw(); }
    };
    canvas.addEventListener("pointerdown", (event) => {
      if (!this.sim.scene) return;
      const { x, y } = this.sim.view.place(event);
      // the nearest bead comes to the finger
      const far = beads.map((_, n) => { const [bx, by] = this.sim.scene.bead(n); return Math.hypot(bx - x, by - y); });
      this.held = far.indexOf(Math.min(...far));
      canvas.setPointerCapture(event.pointerId);
      pull(x, y);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (this.held === null) return;
      const { x, y } = this.sim.view.place(event);
      pull(x, y);
    });
    for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => { this.held = null; });
    // the keyboard: the arrows move the first bead, with the shift key the last one
    canvas.addEventListener("keydown", (event) => {
      const by = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[event.key];
      if (!by || !this.sim.scene) return;
      event.preventDefault();
      this.held = event.shiftKey ? beads.length - 1 : 0;
      const [x, y] = this.sim.scene.bead(this.held);
      pull(x + by[0], y + by[1]);
      this.held = null;
    });
  }

  /* How the thread is bent, as a value of its own; and the thread bent again as it was then. */
  bend() { return { beads: this.beads.map((bead) => [...bead]), touched: this.touched }; }

  bendAs({ beads, touched }) {
    beads.forEach((bead, n) => { this.beads[n] = [...bead]; });
    this.touched = touched;
    this.held = null;
    this.moved = true;
    if (this.sim.scene) this.lay();
  }

  /* Lays the glass again, once per frame at most, if a bead has moved. */
  lay() {
    if (!this.moved) return;
    this.moved = false;
    this.sim.scene.shape();
  }

  drawBeads(ctx, view, scene) {
    this.beads.forEach((_, n) => {
      const [x, y] = scene.bead(n);
      handle(ctx, view.x(x), view.y(y), A1, !this.touched);
    });
    if (this.touched) return;
    const [x, y] = scene.bead(0);
    label(ctx, tr("pullHere"), view.x(x), view.y(y) + 34, { size: 16, align: "center", colour: A1 });
  }
}
