/* A simulation that runs while its stage is on screen: every frame it moves the grid on by as many steps
   as fit in a few milliseconds (fewer on a slow phone), lights its source, and draws the field. */
import { lessMotion } from "./dom.js";
import { FieldView } from "./view.js";

const BUDGET = 10;                // milliseconds of computing per frame
// a phone held upright, where a figure gives some of its height to the text when the text grows (waveguides.css)
const upright = window.matchMedia("(max-width: 860px) and (min-height: 501px)");

export class Sim {
  /* make(aspect): builds the world (scenes.js) for a canvas of that shape; it is built when the canvas is
     first on screen, and again if its shape changes (a phone that is turned).
     speed: steps per sixtieth of a second, on a machine that can. onStart(sim), when the world is new or back
     at its start; onFrame(sim), after every frame; onDone(sim), once, when scene.done() becomes true;
     overlay(ctx, view, sim) draws over the field. part: see view.js. */
  constructor(canvas, make, { speed = 6, onStart = null, onFrame = null, onDone = null, overlay = null, part = 1 } = {}) {
    this.canvas = canvas;
    this.make = make;
    this.part = part;
    this.speed = speed;
    this.onStart = onStart;
    this.onFrame = onFrame;
    this.onDone = onDone;
    this.running = false;
    this.finished = false;
    this.scene = null;
    this.view = new FieldView(canvas, { part, overlay: overlay && ((ctx, view) => overlay(ctx, view, this)) });
  }

  /* The world, built if it has to be. False while the canvas has no size. */
  ready() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight * this.part;
    if (!w || h < 20) return false;
    const aspect = Math.max(0.5, Math.min(6, w / h));
    const change = this.scene ? Math.log(aspect / this.aspect) : 0;
    // a figure that changes its height while it runs, on a phone held upright, keeps its world, drawn a little
    // smaller: the text under it has changed, often because of what the reader has just done, and that is no
    // moment to start again. When it is set going (play: its stage or its step comes on screen), and for the
    // moment that the page takes to settle after that, the world is made to fit
    const kept = upright.matches && w === this.wide && performance.now() > (this.fitUntil || 0) && Math.abs(change) < 0.5;
    if (!this.scene || (Math.abs(change) > 0.15 && !kept)) {
      this.aspect = aspect;
      this.wide = w;
      this.scene = this.make(aspect);
      this.view.setScene(this.scene);
      this.begin();
    }
    return true;
  }

  begin() {
    this.finished = false;
    this.scene.grid.clear();
    if (this.onStart) this.onStart(this);
  }

  /* The world of now, kept: what comes back puts it again in the figure, whatever has taken its place, as it was made
     (a figure that has another height meanwhile, on a phone held upright, does not make another one). */
  hold() {
    const { scene, aspect, wide } = this;
    return () => {
      this.fitUntil = 0;
      if (!scene || scene === this.scene) return;
      Object.assign(this, { scene, aspect, wide });
      this.view.setScene(scene);
    };
  }

  /* Another world: make is the new recipe. */
  use(make) {
    this.make = make;
    this.scene = null;
    this.draw();
  }

  restart() {
    if (!this.scene) return;
    this.begin();
    this.draw();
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
    this.fitUntil = performance.now() + 500;
    if (this.running) return;
    this.running = true;
    let most = this.speed;         // steps per sixtieth of a second that this machine can do
    let last = performance.now();
    let owed = 0;
    const turn = (this.turn = (this.turn || 0) + 1);
    const tick = (now) => {
      if (!this.running || turn !== this.turn) return;
      requestAnimationFrame(tick);
      if (!this.ready()) return;
      // by the clock, not by the frame: a screen of 120 frames a second shows the light at the same speed
      const sixtieths = Math.min(2, Math.max(0, (now - last) / 16.7));
      last = now;
      owed = Math.min(owed + most * sixtieths, 2 * this.speed);
      const steps = Math.floor(owed);
      if (steps < 1) return;
      owed -= steps;
      const begun = performance.now();
      this.advance(steps);
      const each = (performance.now() - begun) / steps;
      if (each > 0) most += 0.2 * (Math.max(1, Math.min(this.speed, BUDGET / each)) - most);
      // a reader who asks for less motion sees the run in still pictures, a few a second
      if (lessMotion() && now - (this.shown || 0) < 500 && !this.finished) return;
      this.shown = now;
      if (this.onFrame) this.onFrame(this);
      this.view.draw();
      if (!this.finished && this.scene.done && this.scene.done()) {
        this.finished = true;
        if (this.onDone) this.onDone(this);
      }
    };
    requestAnimationFrame(tick);
  }

  pause() {
    this.running = false;
  }

  draw() {
    // a figure far from the screen is not built yet
    if (!this.scene) {
      const box = this.canvas.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
    }
    if (this.ready()) this.view.draw();
  }
}
