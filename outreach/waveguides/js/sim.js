/* A simulation that runs while its stage is on screen: every frame it moves the grid on by as many steps
   as fit in a few milliseconds (fewer on a slow phone), lights its source, and draws the field. */
import { lessMotion } from "./dom.js";
import { FieldView } from "./view.js";

const BUDGET = 9;                 // milliseconds of computing per frame

export class Sim {
  /* scene: from scenes.js. speed: the steps per frame that the reader sees on a fast computer.
     onFrame(sim), after every frame; onDone(sim), once, when scene.done() becomes true. */
  constructor(canvas, scene, { speed = 6, onFrame = null, onDone = null, overlay = null } = {}) {
    this.speed = speed;
    this.onFrame = onFrame;
    this.onDone = onDone;
    this.extra = overlay;
    this.running = false;
    this.finished = false;
    this.view = new FieldView(canvas, scene.grid, { crop: scene.crop, overlay: (ctx, view) => this.drawOver(ctx, view) });
    this.use(scene);
  }

  use(scene) {
    this.scene = scene;
    this.view.setGrid(scene.grid, scene.crop);
    this.restart();
  }

  drawOver(ctx, view) {
    this.scene.outline(ctx, view);
    if (this.extra) this.extra(ctx, view, this);
  }

  /* Back to the start: the fields at zero, and the source ready to shine again. */
  restart() {
    this.scene.grid.clear();
    if (this.scene.start) this.scene.start();
    this.finished = false;
    this.view.draw();
  }

  advance(steps) {
    const { scene } = this;
    for (let n = 0; n < steps; n += 1) {
      scene.source();
      scene.grid.step();
      if (scene.measure) scene.measure();
    }
  }

  play() {
    if (this.running) return;
    this.running = true;
    let steps = this.speed;
    const tick = () => {
      if (!this.running) return;
      const begun = performance.now();
      // a reader who asks for less motion sees the run in bigger jumps, a few times a second
      this.advance(lessMotion() ? steps * 4 : steps);
      const spent = performance.now() - begun;
      // too slow for this machine: fewer steps per frame (the run looks slower, but it stays smooth)
      if (spent > BUDGET && steps > 1) steps -= 1;
      else if (spent < BUDGET / 2 && steps < this.speed) steps += 1;
      this.view.draw();
      if (this.onFrame) this.onFrame(this);
      if (!this.finished && this.scene.done && this.scene.done()) {
        this.finished = true;
        if (this.onDone) this.onDone(this);
      }
      if (this.running) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  pause() {
    this.running = false;
  }

  draw() {
    this.view.draw();
  }
}
