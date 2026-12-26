/* Stage 6 at real size: the board is as big as the canvas is on the screen (a CSS centimetre, which a browser
   only knows roughly), and the reader draws one thread on it. Three kinds of thing are on it, and the page says
   which is which:
     simulated   the picture in the magnifying glass: the simulation of the page (fdtd.js) on a straight piece
                 of the same thread, followed along with its pulse. At ZOOM times a bend made by hand is all
                 but straight: one of 3 mm of radius leaves the straight line by 0.1 µm over the 50 µm that the
                 glass shows at most, a thirtieth of the core.
     worked out  the light that is left in the thread, from its bends (bendloss.js).
     drawn       the thread, FAT times thicker than it would be, and the dot of light that goes along it,
                 slowed down beyond measure. */
import { along, calm } from "./bendloss.js";
import { lessMotion, numberText, percent, tr } from "./dom.js";
import { bigger, CURVE, gauge, INK, label, pencil } from "./draw.js";
import { lengths, at } from "./paths.js";
import { painter } from "./painter.js";
import { MICRON, thread } from "./scenes.js";
import { FieldView } from "./view.js";

export const PIXEL = 25400 / 96;          // micrometres in a CSS pixel (96 to the inch: roughly true on a screen)
const CM = 96 / 2.54;                     // CSS pixels in a centimetre
export const FAT = 250;                   // the thread is drawn this many times thicker than its 3 µm
export const ZOOM = 1000;                 // the magnifying glass
const CELL = (ZOOM / PIXEL) / MICRON;     // pixels per cell of the simulation in the glass
const LAP = 900;                          // cells of straight thread in the glass before its pulse starts again
const BEHIND = 170;                       // cells behind its pulse that the simulation in the glass keeps
const SPEED = 2.5;                        // steps of the simulation in the glass per sixtieth of a second
const SHORT = 60;                         // pixels: a stroke shorter than this is not a thread
export const FAR = 30000;                 // µm: a radius above this is not told apart from the hand's trembling

/* A length in µm for a reader: "0,4 mm", "7 mm", "1,5 cm"; the number and its unit stay on one line. */
export function lengthText(microns) {
  const mm = microns / 1000;
  if (mm < 1) return `${numberText(mm, 1)}\u00a0mm`;
  if (mm < 9.5) return `${Math.round(mm)}\u00a0mm`;
  return `${numberText(mm / 10, Math.round(mm) % 10 ? 1 : 0)}\u00a0cm`;
}

export class RealBoard {
  /* onStroke(short): the reader has drawn a line (short: too short to be a thread); onEnd(): a pulse has got
     to the end of the thread. */
  constructor(canvas, { onStroke = null, onEnd = null } = {}) {
    this.canvas = canvas;
    this.onStroke = onStroke;
    this.onEnd = onEnd;
    this.stroke = null;                   // the thread as it was drawn, calm, on a board of w × h pixels: { line, light, long, w, h }
    this.drawing = null;                  // the line under the finger, in pixels
    this.line = null;                     // the thread on the board as it is now, calm; its light: this.light (bendloss.js)
    this.before = 100;                    // µm: the width of the board of the other mode
    this.running = false;
    this.place = 0;                       // pixels that the dot of light has gone along the thread
    this.ended = false;
    this.wait = null;
    this.glass = null;                    // the simulation in the magnifying glass, made when first needed
    this.most = SPEED;                    // steps of it per sixtieth of a second that this machine can do
    this.bind();
  }

  bind() {
    const { canvas } = this;
    const where = (event) => {
      const box = canvas.getBoundingClientRect();
      return [Math.max(2, Math.min(box.width - 2, event.clientX - box.left)), Math.max(2, Math.min(box.height - 2, event.clientY - box.top))];
    };
    canvas.addEventListener("pointerdown", (event) => {
      canvas.setPointerCapture(event.pointerId);
      this.drawing = [where(event)];
    });
    canvas.addEventListener("pointermove", (event) => {
      if (!this.drawing) return;
      const [x, y] = where(event);
      const [a, b] = this.drawing.at(-1);
      if (Math.hypot(x - a, y - b) > 2) this.drawing.push([x, y]);
      if (!this.running) this.draw();
    });
    canvas.addEventListener("pointerup", () => {
      if (!this.drawing) return;
      const drawn = this.drawing;
      this.drawing = null;
      const short = lengths(drawn).at(-1) < SHORT;
      if (!short) this.setStroke(drawn);
      if (this.onStroke) this.onStroke(short);
      this.draw();
    });
    canvas.addEventListener("pointercancel", () => { this.drawing = null; });
  }

  /* A new thread: a list of points in pixels of the board as it is now; null: none. */
  setStroke(points) {
    this.stroke = null;
    if (points && this.canvas.clientWidth) {
      const line = calm(points);
      const long = lengths(line);
      this.stroke = { line, light: along(line, PIXEL), long, w: this.canvas.clientWidth, h: this.canvas.clientHeight };
    }
    this.putStroke(this.stroke);
  }

  /* The thread is this one, as setStroke made it, or null; light goes in at its start. */
  putStroke(stroke) {
    this.stroke = stroke;
    this.size = null;
    if (stroke) {
      this.pace = Math.max(110, Math.min(360, stroke.long.at(-1) / 4.5));        // pixels per second
      this.again();
    }
    this.lay();
  }

  /* The thread on a board of the size that the canvas has now. At real size a drawing does not grow or shrink
     with its board: when the size of the canvas changes it only moves, to stay in the middle and in sight. */
  lay() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return false;
    if (this.size && this.size[0] === w && this.size[1] === h) return true;
    this.size = [w, h];
    this.line = null;
    this.light = null;
    if (!this.stroke) return true;
    const { line, light, long } = this.stroke;
    const shift = [0, 1].map((axis) => {
      const room = axis ? h : w;
      const low = Math.min(...line.map((p) => p[axis]));
      const high = Math.max(...line.map((p) => p[axis]));
      const by = (room - (axis ? this.stroke.h : this.stroke.w)) / 2;
      return Math.max(Math.min(by, room - 4 - high), 4 - low);
    });
    const moved = ([x, y]) => [x + shift[0], y + shift[1]];
    this.line = line.map(moved);
    this.light = { ...light, centre: light.centre && moved(light.centre) };
    this.long = long;
    this.lens = this.corner(w, h);
    return true;
  }

  again() {
    clearTimeout(this.wait);
    this.place = 0;
    this.ended = false;
  }

  /* What the thread does to the light: { part, radius } with the part that gets to its end and the radius of
     its tightest bend in µm (Infinity above FAR); null without a thread. */
  result() {
    if (!this.light) return null;
    const radius = this.light.radius * PIXEL;
    return { part: this.light.kept.at(-1), radius: radius > FAR ? Infinity : radius };
  }

  /* Where the magnifying glass goes: the corner of the board that is farthest from the thread. */
  corner(w, h) {
    const r = Math.max(50, Math.min(96, 0.19 * Math.min(w, h)));
    const low = 58;                                               // the bar and the scale are at the bottom
    const places = [[r + 8, r + 8], [w - r - 8, r + 8], [r + 8, h - r - low], [w - r - 8, h - r - low]];
    let best = null;
    for (const [x, y] of places) {
      let near = Infinity;
      for (const [px, py] of this.line) near = Math.min(near, Math.hypot(px - x, py - y));
      if (!best || near > best.near) best = { x, y, r, near };
    }
    return best;
  }

  /* The straight thread of the magnifying glass, with a pulse in it. */
  makeGlass() {
    // no taller than the light is: 55 cells to each side of the core, where the tail of the mode is a hundred
    // thousand times fainter than at its wall. The glass shows more than that, and all of it is cladding
    const scene = thread({ width: LAP, height: 110 });
    const middle = scene.grid.ny / 2;
    scene.setPaths([[[0, middle], [scene.grid.nx, middle]]]);
    const picture = document.createElement("canvas");
    // view.js asks a canvas for its size on the page; this one is not on the page
    // the pulse goes from start to end and starts again: the glass, 242 cells wide at most, never sees an edge
    const glass = { scene, middle, picture, side: 0, centre: 0, start: 150, end: scene.grid.nx - 150 };
    const stand = {
      get clientWidth() { return glass.side; }, get clientHeight() { return glass.side; },
      get width() { return picture.width; }, set width(v) { picture.width = v; },
      get height() { return picture.height; }, set height(v) { picture.height = v; },
      getContext: (kind) => picture.getContext(kind),
    };
    glass.view = new FieldView(stand);
    glass.view.setScene(scene);
    glass.launch = () => {
      scene.grid.clear();
      scene.launch({ d: glass.start });
      glass.centre = glass.start;
    };
    glass.launch();
    return glass;
  }

  /* Moves the simulation of the glass on, and finds the middle of its pulse. */
  stepGlass(steps) {
    const { glass } = this;
    const { grid } = glass.scene;
    const begun = performance.now();
    for (let n = 0; n < steps; n += 1) grid.step();
    // fewer steps a frame on a machine that takes long over them, as in sim.js
    const each = (performance.now() - begun) / steps;
    if (each > 0) this.most += 0.2 * (Math.max(1, Math.min(SPEED, 4 / each)) - this.most);
    glass.centre += (steps * grid.dt) / glass.scene.slowness;
    const { box, Hz, nx } = grid;
    if (box) {
      let [sum, weight] = [0, 0];
      for (let j = box.j0; j < box.j1; j += 2) {
        for (let i = box.i0; i < box.i1; i += 1) { const e = Hz[j * nx + i] ** 2; sum += e * (i + 0.5); weight += e; }
      }
      if (weight > 0) glass.centre += 0.1 * (sum / weight - glass.centre);
      // the window moves with the pulse: the little light left far behind it, out of the glass, is dropped, and
      // the sums go only where the glass looks
      const behind = Math.floor(glass.centre) - BEHIND;
      if (box.i0 < behind) {
        for (let j = box.j0; j < box.j1; j += 1) {
          for (const field of [Hz, grid.Ex, grid.Ey]) field.fill(0, j * nx + box.i0, j * nx + behind);
        }
        box.i0 = behind;
      }
    }
    if (glass.centre > glass.end) glass.launch();
  }

  play() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    let owed = 0;
    const turn = (this.turn = (this.turn || 0) + 1);
    const tick = (now) => {
      if (!this.running || turn !== this.turn) return;
      requestAnimationFrame(tick);
      const passed = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (!this.lay() || !this.line) { this.draw(); return; }
      if (!this.ended) {
        this.place += this.pace * passed;
        if (this.place >= this.long.at(-1)) {
          this.place = this.long.at(-1);
          this.ended = true;
          if (this.onEnd) this.onEnd();
          this.wait = setTimeout(() => this.again(), 2200);
        }
      }
      if (!this.glass) this.glass = this.makeGlass();
      owed = Math.min(owed + this.most * passed * 60, 2 * SPEED);
      const steps = Math.floor(owed);
      owed -= steps;
      if (steps) this.stepGlass(steps);
      // a reader who asks for less motion sees it in still pictures, a few a second
      if (lessMotion() && now - (this.shown || 0) < 500 && !this.ended) return;
      this.shown = now;
      this.draw();
    };
    requestAnimationFrame(tick);
  }

  pause() {
    this.running = false;
    clearTimeout(this.wait);
    if (this.ended) this.again();
  }

  draw() {
    const { canvas } = this;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || !this.lay()) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // the board
    ctx.fillStyle = "rgba(17, 60, 112, 0.22)";
    ctx.strokeStyle = "rgba(244, 239, 230, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(0.5, 0.5, w - 1, h - 1, 8); ctx.fill(); ctx.stroke();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (this.line) this.drawThread(ctx, w, h);
    if (this.drawing) {
      ctx.strokeStyle = "rgba(244, 239, 230, 0.75)";
      ctx.lineWidth = (FAT * 3) / PIXEL;
      ctx.beginPath();
      for (const [x, y] of this.drawing) ctx.lineTo(x, y);
      ctx.stroke();
    }
    this.drawScale(ctx, w, h);
  }

  /* The place nearest to (x, y) for the words of the radius (centred on it) where neither the glass and its name
     nor the words of the corner (drawScale) are over them; (x, y) itself if the board has no such place. */
  free(w, h, x, y) {
    const { lens } = this;
    const [half, high] = [62 * bigger(), 11 * bigger()];
    const left = !(lens.y < h / 2 && lens.x < w / 2);
    const name = lens.y + (lens.y < h / 2 ? 1 : -1) * (lens.r + 13);
    const taken = (px, py) => {
      const dx = Math.max(0, Math.abs(px - lens.x) - half);
      return Math.hypot(dx, Math.max(0, Math.abs(py - lens.y) - high)) < lens.r + 4
        || (dx < 40 && Math.abs(py - name) < 2 * high)
        || (py < 56 * bigger() && (left ? px - half < 160 * bigger() : px + half > w - 160 * bigger()));
    };
    let best = null;
    for (let py = 16; py <= h - 62; py += 6) {
      for (let px = half + 4; px <= w - half - 4; px += 10) {
        const far = Math.hypot(px - x, py - y);
        if ((!best || far < best.far) && !taken(px, py)) best = { far, at: [px, py] };
      }
    }
    return taken(x, y) && best ? best.at : [x, y];
  }

  drawThread(ctx, w, h) {
    const { line, light, long } = this;
    // its tightest bend, as in stage 4: the circle that fits it
    const radius = light.radius * PIXEL;
    if (radius <= FAR && !this.drawing) {
      ctx.save();
      pencil(ctx);
      ctx.strokeStyle = "rgba(244, 239, 230, 0.5)";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(light.centre[0], light.centre[1], light.radius, 0, 2 * Math.PI); ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(160, 196, 240, 0.95)";
    ctx.lineWidth = (FAT * 3) / PIXEL;
    ctx.beginPath();
    for (const [x, y] of line) ctx.lineTo(x, y);
    ctx.stroke();
    if (this.drawing) return;
    if (radius <= FAR) {
      const [x, y] = light.centre;
      const below = y + 12 < h - 70;
      const [cx, cy] = this.free(w, h, Math.max(70, Math.min(w - 70, x)), Math.max(16, Math.min(h - 70, below ? y + 12 : y - 12)));
      label(ctx, tr("s6rradius", { r: lengthText(radius) }), cx, cy, { size: 15, align: "center" });
    }
    // the dot of light, and how much of it is left
    const p = at(line, this.place);
    const n = Math.min(light.kept.length - 1, Math.round((this.place / long.at(-1)) * (light.kept.length - 1)));
    const part = light.kept[n];
    if (!this.ended) {
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 13);
      glow.addColorStop(0, `rgba(222, 214, 120, ${0.95 * Math.sqrt(part)})`);
      glow.addColorStop(1, "rgba(222, 214, 120, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, 2 * Math.PI); ctx.fill();
    }
    if (this.glass) this.drawGlass(ctx, p);
    gauge(ctx, 12, h - 12, Math.min(150, w * 0.36), part, tr("s6rgauge"), percent(part));
  }

  /* The magnifying glass: the simulation, turned to the direction of the thread where the dot is. */
  drawGlass(ctx, p) {
    const { glass, lens } = this;
    const side = 2 * lens.r + 36;                                 // wider than the glass: view.js fades its edges
    glass.side = side;
    const half = side / CELL / 2;
    const smooth = painter() && painter().ok();
    const centre = smooth ? glass.centre : Math.round(glass.centre);
    const crop = glass.scene.crop;
    // without a graphics card view.js paints whole cells, and only those that the grid has
    [crop.i0, crop.i1, crop.j0, crop.j1] = smooth
      ? [centre - half, centre + half, glass.middle - half, glass.middle + half]
      : [centre - Math.round(half), centre + Math.round(half), 0, glass.scene.grid.ny];
    glass.view.draw();
    // from the dot to the glass
    const d = Math.hypot(lens.x - p.x, lens.y - p.y);
    ctx.strokeStyle = "rgba(244, 239, 230, 0.6)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 2 * Math.PI); ctx.stroke();
    if (d > lens.r + 6) {
      ctx.beginPath();
      ctx.moveTo(p.x + (5 * (lens.x - p.x)) / d, p.y + (5 * (lens.y - p.y)) / d);
      ctx.lineTo(lens.x - (lens.r * (lens.x - p.x)) / d, lens.y - (lens.r * (lens.y - p.y)) / d);
      ctx.stroke();
    }
    ctx.save();
    ctx.beginPath(); ctx.arc(lens.x, lens.y, lens.r, 0, 2 * Math.PI);
    ctx.fillStyle = "#002147";
    ctx.fill();
    ctx.clip();
    ctx.translate(lens.x, lens.y);
    ctx.rotate(Math.atan2(p.ty, p.tx));
    ctx.drawImage(glass.picture, -side / 2, -side / 2, side, side);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(lens.x, lens.y, lens.r, 0, 2 * Math.PI); ctx.stroke();
    const under = lens.y < ctx.canvas.clientHeight / 2;
    label(ctx, tr("s6rglass", { z: ZOOM }), lens.x, lens.y + (under ? 1 : -1) * (lens.r + 13), { size: 14, align: "center", colour: CURVE });
  }

  /* How big things are: a centimetre, at the bottom; and in the top corner that the glass leaves free, how
     much thicker than it is the thread is drawn, and the whole board of the other mode, which is a dot here. */
  drawScale(ctx, w, h) {
    const right = w - 12;
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(right - CM, h - 14); ctx.lineTo(right, h - 14);
    ctx.moveTo(right - CM, h - 19); ctx.lineTo(right - CM, h - 9);
    ctx.moveTo(right, h - 19); ctx.lineTo(right, h - 9);
    ctx.stroke();
    label(ctx, tr("s6rcm"), right - CM - 8, h - 14, { size: 14, align: "right" });
    if (this.drawing) return;
    const side = this.lens && this.line && this.lens.y < h / 2 && this.lens.x < w / 2 ? -1 : 1;    // 1: on the left
    const edge = side > 0 ? 12 : w - 12;
    const align = side > 0 ? "left" : "right";
    const line = 18 * bigger();
    const dot = Math.max(1, this.before / PIXEL);
    ctx.fillRect(edge + side * 7 - dot / 2, 16 - dot / 2, dot, dot);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(244, 239, 230, 0.55)";
    ctx.beginPath(); ctx.arc(edge + side * 7, 16, 6, 0, 2 * Math.PI); ctx.stroke();
    label(ctx, tr("s6rdot"), edge + side * 20, 16, { size: 14, align });
    if (this.line) label(ctx, tr("s6rfat", { fat: FAT }), edge, 16 + line, { size: 14, align });
  }
}
