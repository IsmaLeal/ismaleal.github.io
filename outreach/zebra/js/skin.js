/* The skin: the one living picture behind the whole page.

   A canvas fixed to the screen shows the model (engine-gpu.js, or engine-cpu.js where the first
   cannot work). The stages scroll over it and tell it what to be: how fast the golden substance
   fades, how far apart the stripes are, its colours, a silhouette to grow on. Nothing grows
   under the words of the page: the picture flows around them.

   A second canvas, above everything, holds the marks that say what to touch.

   In the stages that have a picture of their own (worlds/), the skin rests: it fades out and stops. */
import { createGpuEngine } from './engine-gpu.js';
import { createCpuEngine } from './engine-cpu.js';
import { FEED, KILL, SPREAD_V } from './recipe.js';
import { SHAPES } from './shapes.js';
import { TAU, clamp, mix } from './math.js';
import { byId } from './dom.js';

const STEPS_PER_SECOND = 1800;
const MOST_STEPS_IN_A_FRAME = 60;
/* Cells from one stripe to the next when `scale` is 1, measured in a grown labyrinth. */
const STRIPE_CELLS = 6.3;
/* The radius of a drop, of a drawn line, of the brush and of the eraser, in stripe distances.
   A drop this large always takes; a line that thin stays one stripe; the brush covers several. */
const DROP_STRIPES = 0.7;
const LINE_STRIPES = 0.36;
const PAINT_STRIPES = 1.5;
const WIPE_STRIPES = 0.85;
const TOOL_STRIPES = { paint: PAINT_STRIPES, wipe: WIPE_STRIPES };
/* The picture keeps this far, in pixels, from every word. */
const MARGIN = 11;
/* After anything on the page changes, the words are measured again for this long:
   texts fade and fold over about a second. */
const MEASURE_SECONDS = 1.2;
/* The time the skin takes to fade out when it rests (#skin in zebra.css), and a little more. */
const FADE_SECONDS = 0.8;
/* Drops asked for with sow() are placed once the words have been still for this long. */
const SETTLED_SECONDS = 0.3;
/* On a silhouette the stripes can be thin: the cells shrink until a stripe has this many,
   down to one pixel each; with fewer, its curves turn into steps. */
const FINE_CELLS = 9;
/* The largest `scale` on a silhouette. A step takes scale * SPREAD_U times the laplacian of engine-gpu.js, which
   goes down to -1.6: the numbers stay finite while scale * 0.15 * 1.6 is under 2, a scale of 8.3. */
const MOST_SCALE = 6.5;
/* The model runs this many cells beyond the drawn edge of a silhouette, unless the stage asks
   for another width (see `edge` in show). */
const EDGE_CELLS = 1.5;
/* The lamp: where it rests, as fractions of the screen; its height, in lengths of the longer side;
   how far it goes towards the pointer (0 to 1); and how far it wanders by itself. */
const LAMP_REST = [0.16, -0.12];
const LAMP_HEIGHT = 0.55;
const LAMP_FOLLOWS = 0.6;
const LAMP_WANDERS = 0.16;
/* The volume of a silhouette is worked out on a grid this many cells wide or tall. */
const VOLUME_CELLS = 200;
/* What the picture flows around, in every stage: titles and paragraphs line by line, the rest, and
   whatever has the class "solid", as whole boxes. */
const WORDS = '.stage h1, .stage h2, .stage p, .stage .ctl > *, .stage .solid, .stage .more, .stage .mcard, .chrome, .next-stage, .counter, .dots button';
/* A picture that must stay alive (keepAlive in show) is looked at every so many seconds. */
const LOOK_SECONDS = 1.2;
/* A window of a computer, where the words of a stage may scroll inside their column (zebra.css, "a computer"). */
const computer = window.matchMedia('(orientation: landscape) and (min-width: 861px) and (min-height: 521px)');
const LINE_BY_LINE = new Set(['H1', 'H2', 'P']);

const TEXT_FONT = '"Berenis ADF Pro", Georgia, serif';
const CORAL = '#FEAC9E';
const NAVY = '#002147';

/* A colour of the page, '#rrggbb', as [r, g, b] from 0 to 1. */
function rgb(hex) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
}

/* The looks of the picture. ink: the grown substance · deep: the foot of its stripes · light: where the light hits it ·
   fresh: where it has just grown · water: the ground around it, where the other substance is short ·
   body: the ground of a silhouette · bodyAlpha, shapeAmount: 1 on a silhouette, 0 on the page ·
   relief: how far the substance stands up: like enamel on the page, like skin or fur on an animal. */
const PAGE = { water: rgb('#0B3D6E'), bodyAlpha: 0, shapeAmount: 0, relief: 1 };
const BODY = { water: rgb('#0B3D6E'), bodyAlpha: 1, shapeAmount: 1, relief: 0.4 };
export const LOOKS = {
  gold: { ...PAGE, ink: rgb('#CDC87A'), deep: rgb('#E0A866'), light: rgb('#F4EFE6'), fresh: rgb('#FEAC9E'), body: rgb('#002147') },
  fish: { ...BODY, ink: rgb('#E4D364'), deep: rgb('#E0A83E'), light: rgb('#FFF9DC'), fresh: rgb('#FEAC9E'), body: rgb('#1E55A3') },
  /* the colours of the page, for a word: gold on a blue lighter than the page */
  night: { ...BODY, ink: rgb('#CDC87A'), deep: rgb('#E0A866'), light: rgb('#F4EFE6'), fresh: rgb('#FEAC9E'), body: rgb('#14508C') },
  zebra: { ...BODY, ink: rgb('#14243D'), deep: rgb('#1B2B45'), relief: 0.12, light: rgb('#5B6E90'), fresh: rgb('#9A6F68'), body: rgb('#F4EFE6') },
  finger: { ...BODY, ink: rgb('#FFD0C5'), deep: rgb('#EDA595'), relief: 0.7, light: rgb('#FFF6F2'), fresh: rgb('#F4EFE6'), body: rgb('#C7695B') },
  cheetah: { ...BODY, ink: rgb('#2A1E16'), deep: rgb('#3B2A1E'), relief: 0.15, light: rgb('#8A7058'), fresh: rgb('#7A5A40'), body: rgb('#E2B66E') },
  /* the gold drawn chestnut, the patches; the ground cream, the thin lines between them */
  giraffe: { ...BODY, ink: rgb('#8E4E22'), deep: rgb('#7A3F18'), relief: 0.2, light: rgb('#B27240'), fresh: rgb('#C08050'), body: rgb('#F1E3C2') },
};

export function createSkin() {
  const canvas = byId('skin');
  const marksCanvas = byId('marks');
  const marks = marksCanvas.getContext('2d');
  const engine = createGpuEngine(canvas) || createCpuEngine(canvas);
  // a graphics card that comes back after the browser took it away has forgotten the picture
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => window.location.reload());

  let width = 0;            // of the screen, in CSS pixels
  let height = 0;
  let pixelRatio = 1;
  let cell = 2;             // CSS pixels per cell
  let columns = 0;
  let rows = 0;
  let holes = new Uint8Array(0);
  let measureFor = MEASURE_SECONDS;
  let measured = '';
  let stillFor = 0;         // seconds for which the words have not moved
  let toSow = 0;            // drops still to place
  let clock = 0;            // seconds
  let share = 1;            // the part of the cells with gold, when last read (goldShare)
  let shareReadAt = -1;     // seconds
  let resting = false;
  let restedFor = 0;        // seconds
  let boxes = [];           // of the words, as last measured
  let wordsVersion = 0;     // goes up every time the words are found somewhere else
  let pointer = null;       // { x, y }: the last place of the mouse or of a finger
  const lamp = LAMP_REST.slice();    // fractions of the screen
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* What the active stage has asked for. */
  let kill = KILL;
  let feed = FEED;
  let spreadV = SPREAD_V;
  let keepAlive = false;
  let sinceLook = 0;        // seconds
  let sealed = false;       // nothing flows across the edges of the silhouette and of the words
  let extend = false;       // with sealed: the cells just outside the silhouette copy those inside (see engine-gpu.js)
  let edge = null;          // how far the model runs beyond the drawn edge of the silhouette, in stripe distances (null: EDGE_CELLS)
  let stripe = 30;          // CSS pixels from one stripe to the next
  let look = { ...LOOKS.gold };
  let wantedLook = LOOKS.gold;
  let shape = null;         // { path, left, top, zoom }: the silhouette, placed on the screen
  let speed = 1;            // how fast the model runs: 1 is its usual pace
  let toolMark = null;      // { x, y, tool }: where the brush or the eraser is
  let held = false;         // a picture has just been put back: it waits, still, until the words are in their places again

  let stepsOwed = 0;
  let pace = 1 / 60;        // seconds per frame, smoothed
  let effort = 1;           // the share of the steps the machine manages

  const wideStripe = () => clamp(width / 38, 24, 34);

  /* The grid of Ismael's script is scale 1; a larger scale is the same model on a finer grid. */
  const scale = () => Math.max(1, (stripe / (cell * STRIPE_CELLS)) ** 2);

  /* ---------- the size of everything ---------- */

  function fit() {
    width = window.innerWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    for (const element of [canvas, marksCanvas]) {
      element.width = Math.round(width * pixelRatio);
      element.height = Math.round(height * pixelRatio);
    }
    marks.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    layGrid(1);
  }

  /* The size of a cell that suits the screen and the silhouette. */
  function bestCell() {
    const usual = clamp(width / 640, 1.6, 2) * engine.coarse;
    // on a large screen the stripes of an animal are wide: cells of the usual size would pass MOST_SCALE
    if (shape && engine.coarse === 1) {
      return Math.max(clamp(stripe / FINE_CELLS, 1, usual), stripe / (STRIPE_CELLS * Math.sqrt(MOST_SCALE)));
    }
    // stripes wider than those that fill the screen: wider cells, or the spread of one step
    // would be more than the grid can take (it is already near that limit)
    return usual * Math.max(1, stripe / wideStripe());
  }

  /* Lays the grid over the screen. ratio: the size of the new cells, in old cells. */
  function layGrid(ratio) {
    cell = bestCell();
    columns = Math.round(width / cell);
    rows = Math.round(height / cell);
    engine.resize(columns, rows, ratio);
    holes = new Uint8Array(columns * rows);
    measured = '';
    measureFor = MEASURE_SECONDS;
  }

  /* ---------- the picture flows around the words ---------- */

  /* The boxes of the words on screen, each as [left, top, right, bottom]. */
  function wordBoxes() {
    const boxes = [];
    const range = document.createRange();
    for (const element of document.querySelectorAll(WORDS)) {
      const whole = element.getBoundingClientRect();
      if (whole.width < 1 || whole.height < 1 || whole.bottom < 0 || whole.top > height) continue;
      if (Number(getComputedStyle(element).opacity) < 0.05) continue;
      let lines = [whole];
      if (LINE_BY_LINE.has(element.tagName) && !element.classList.contains('solid')) {
        range.selectNodeContents(element);
        lines = [...range.getClientRects()];
      }
      // of words that scroll in their column, only those in sight
      const column = computer.matches && element.closest('.txt')?.getBoundingClientRect();
      for (const line of lines) {
        // a paragraph that is folding away still reports the lines it hides
        const box = [
          Math.max(line.left, whole.left), Math.max(line.top, whole.top),
          Math.min(line.right, whole.right), Math.min(line.bottom, whole.bottom),
        ];
        if (column) {
          box[1] = Math.max(box[1], column.top);
          box[3] = Math.min(box[3], column.bottom);
        }
        if (box[2] - box[0] > 1 && box[3] - box[1] > 1) boxes.push(box.map(Math.round));
      }
    }
    return boxes;
  }

  /* The silhouette as a canvas of this size, opaque inside it; `grow` widens it, in pixels. */
  function drawShape(canvasWidth, canvasHeight, pixelsPerUnit, grow) {
    const drawing = document.createElement('canvas');
    drawing.width = canvasWidth;
    drawing.height = canvasHeight;
    const ctx = drawing.getContext('2d');
    ctx.setTransform(
      shape.zoom * pixelsPerUnit, 0, 0, shape.zoom * pixelsPerUnit,
      shape.left * pixelsPerUnit, shape.top * pixelsPerUnit,
    );
    const wider = 2 * grow / (shape.zoom * pixelsPerUnit);
    if (shape.paint) shape.paint(ctx, wider);
    else {
      ctx.fill(shape.path);
      if (grow > 0) {
        ctx.lineWidth = wider;
        ctx.stroke(shape.path);
      }
    }
    return drawing;
  }

  /* Marks with 255 the cells under the words, in a grid of cells this wide, in pixels. */
  function stampWords(bytes, across, down, side) {
    const round = 1.4 * MARGIN;    // the corners of a box are rounded
    for (const [left, top, right, bottom] of boxes) {
      const firstColumn = Math.max(0, Math.floor((left - MARGIN) / side));
      const lastColumn = Math.min(across - 1, Math.ceil((right + MARGIN) / side));
      const firstRow = Math.max(0, Math.floor((top - MARGIN) / side));
      const lastRow = Math.min(down - 1, Math.ceil((bottom + MARGIN) / side));
      for (let row = firstRow; row <= lastRow; row++) {
        const y = (row + 0.5) * side;
        const beyondY = Math.max(top - MARGIN + round - y, y - (bottom + MARGIN - round), 0);
        for (let column = firstColumn; column <= lastColumn; column++) {
          const x = (column + 0.5) * side;
          const beyondX = Math.max(left - MARGIN + round - x, x - (right + MARGIN - round), 0);
          if (beyondX * beyondX + beyondY * beyondY <= round * round) bytes[row * across + column] = 255;
        }
      }
    }
  }

  /* How far the body stands out at each cell of a coarse grid over the screen: the silhouette,
     blurred a little and blurred a lot, so that its edge falls away and its middle swells. */
  function findVolume() {
    const perPixel = VOLUME_CELLS / Math.max(width, height);
    const across = Math.max(2, Math.round(width * perPixel));
    const down = Math.max(2, Math.round(height * perPixel));
    const inside = drawShape(across, down, perPixel, 0).getContext('2d').getImageData(0, 0, across, down).data;
    const sharp = Float32Array.from({ length: across * down }, (_, i) => inside[4 * i + 3] / 255);
    /* The mean over 2 × reach + 1 cells along one direction. */
    const smear = (from, reach, stride, length, lines, lineStride) => {
      const to = new Float32Array(from.length);
      for (let line = 0; line < lines; line++) {
        for (let k = 0; k < length; k++) {
          let sum = 0;
          for (let j = Math.max(0, k - reach); j <= Math.min(length - 1, k + reach); j++) sum += from[line * lineStride + j * stride];
          to[line * lineStride + k * stride] = sum / (2 * reach + 1);
        }
      }
      return to;
    };
    const blur = (reach) => {
      let heights = sharp;
      for (let pass = 0; pass < 3; pass++) {
        heights = smear(smear(heights, reach, 1, across, down, across), reach, across, down, across, 1);
      }
      return heights;
    };
    const shown = shape.zoom * (shape.thickness ?? Math.min(shape.width, shape.height)) * perPixel;    // the size of the body, in cells
    const near = blur(Math.max(1, Math.round(shown * 0.012)));
    const far = blur(Math.max(2, Math.round(shown * 0.06)));
    return { columns: across, rows: down, heights: near.map((value, i) => 0.35 * value + 0.65 * far[i]) };
  }

  /* Marks the cells where nothing may grow: under the words, outside the silhouette, around its eye.
     Returns whether they have changed since the last time. */
  function findHoles() {
    boxes = wordBoxes();
    const signature = JSON.stringify([boxes, shape && [shape.left, shape.top, shape.zoom, edge, stripe]]);
    if (signature === measured) return false;
    measured = signature;
    wordsVersion += 1;

    holes.fill(0);
    if (shape) {
      const inside = drawShape(columns, rows, 1 / cell, edge === null ? EDGE_CELLS : edge * stripe / cell)
        .getContext('2d').getImageData(0, 0, columns, rows).data;
      for (let i = 0; i < holes.length; i++) holes[i] = inside[4 * i + 3] < 128 ? 255 : 0;
      if (shape.eye) {
        const [eyeX, eyeY] = skin.onShape(shape.eye.x, shape.eye.y);
        const reach = 1.5 * shape.eye.radius * shape.zoom;
        for (let row = 0; row < rows; row++) {
          for (let column = 0; column < columns; column++) {
            if (Math.hypot((column + 0.5) * cell - eyeX, (row + 0.5) * cell - eyeY) < reach) holes[row * columns + column] = 255;
          }
        }
      }
    }
    stampWords(holes, columns, rows, cell);
    engine.setHoles(holes);
    return true;
  }

  /* Is the picture free to grow all around (x, y), `reach` pixels each way? */
  function isFree(x, y, reach) {
    for (const [dx, dy] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const column = Math.floor((x + dx * reach) / cell);
      const row = Math.floor((y + dy * reach) / cell);
      if (column < 0 || row < 0 || column >= columns || row >= rows) return false;
      if (holes[row * columns + column]) return false;
    }
    return true;
  }

  /* ---------- the finger ---------- */

  function strokeCells(ax, ay, bx, by, radius, wipe) {
    engine.stroke({ ax: ax / cell, ay: ay / cell, bx: bx / cell, by: by / cell, radius: radius / cell, wipe });
  }

  /* Drops in every part of a silhouette that has several, as the letters of a word: nothing would cross
     from one to another. The last drop of each part falls near its top: the dot of an i is on its own. */
  function sowParts() {
    for (const part of shape.parts) {
      for (const share of [1, 1, 0.28]) {
        for (let tries = 0; tries < 80; tries++) {
          const [x, y] = skin.onShape(mix(part.left, part.right, Math.random()), mix(part.top, part.bottom, share * Math.random()));
          if (!isFree(x, y, tries < 40 ? 0.45 * stripe : 0)) continue;
          skin.drop(x, y);
          break;
        }
      }
    }
  }

  function drawPicture() {
    engine.draw(look,
      [lamp[0] * canvas.width, lamp[1] * canvas.height, LAMP_HEIGHT * Math.max(canvas.width, canvas.height)],
      STRIPE_CELLS * Math.sqrt(scale()));
  }

  const skin = {
    kind: engine.kind,

    get width() { return width; },
    get height() { return height; },
    /* The context of the canvas of marks, in CSS pixels; wiped at the start of every frame. */
    marks,

    /* What the picture is from now on. Any of:
         kill     how fast the golden substance fades
         feed, spreadV   the other numbers of the model (FEED and SPREAD_V of recipe.js); stage 2
                  changes them on the whole screen, and puts them back; stage 3 changes the feed
                  for the cheetah and the giraffe
         sealed   true: nothing flows across the edge of the silhouette, as across the skin of an
                  animal; false (as at first): the edge takes the golden substance away
         extend   true, with sealed: the cells just outside the silhouette copy those inside it, so
                  that the drawing reaches its edge; it changes nothing else; false (as at first)
         edge     how far beyond the drawn edge of the silhouette the model runs, in stripe
                  distances; null (as at first) for EDGE_CELLS
         stripe   pixels from one stripe to the next
         look     one of LOOKS
         keepAlive  true: when nothing golden is left, a few drops fall by themselves
         shape    { name, box: [left, top, width, height] }: a silhouette of shapes.js, as large
                  as fits in the box; or, in place of name, drawing: { width, height, thickness, parts,
                  paint(ctx, wider) }, one that draws itself (wordShape in shapes.js), parts being the
                  boxes of its separate pieces; null for none */
    show(scene) {
      if (scene.kill !== undefined) kill = scene.kill;
      if (scene.feed !== undefined) feed = scene.feed;
      if (scene.spreadV !== undefined) spreadV = scene.spreadV;
      if (scene.keepAlive !== undefined) keepAlive = scene.keepAlive;
      if (scene.sealed !== undefined) sealed = scene.sealed;
      if (scene.extend !== undefined) extend = scene.extend;
      if (scene.edge !== undefined && scene.edge !== edge) {
        edge = scene.edge;
        measureFor = MEASURE_SECONDS;
      }
      if (scene.stripe !== undefined) {
        stripe = scene.stripe;
        if (!shape && scene.shape === undefined) {
          const ratio = bestCell() / cell;
          if (Math.abs(ratio - 1) > 1e-6) layGrid(ratio);
        }
      }
      if (scene.look !== undefined) wantedLook = scene.look;
      if (scene.shape !== undefined) {
        shape = null;
        if (scene.shape) {
          const drawing = scene.shape.drawing || SHAPES[scene.shape.name];
          const { width: shapeWidth, height: shapeHeight } = drawing;
          const [left, top, boxWidth, boxHeight] = scene.shape.box;
          const zoom = Math.min(boxWidth / shapeWidth, boxHeight / shapeHeight);
          shape = {
            ...drawing, zoom,
            left: left + (boxWidth - zoom * shapeWidth) / 2,
            top: top + (boxHeight - zoom * shapeHeight) / 2,
          };
          engine.setShape(drawShape(canvas.width, canvas.height, pixelRatio, 0), findVolume());
        }
        const ratio = bestCell() / cell;
        if (ratio !== 1) layGrid(ratio);
        measureFor = MEASURE_SECONDS;
      }
    },

    /* Everything about the picture as it is, to put it back later (undo.js). empty: there is nothing on it worth
       keeping, only the ground. forget() frees the room it takes. */
    keep({ empty = false } = {}) {
      return {
        screen: `${width} ${height}`, cell, columns, rows, empty,
        picture: empty ? null : engine.keep(),
        scene: { kill, feed, spreadV, keepAlive, sealed, extend, edge, speed, toSow, wantedLook },
        stripe, shape, look: { ...look },
      };
    },
    forget(kept) {
      if (kept.picture) engine.forget(kept.picture);
      kept.picture = null;
    },
    /* Puts it back. false if that cannot be done to the letter: the screen has another size now, or the picture has
       been forgotten; the stage then has to place its silhouette, or its numbers, again. */
    putBack(kept) {
      const { picture } = kept;
      const sameScreen = kept.screen === `${width} ${height}`;
      ({ kill, feed, spreadV, keepAlive, sealed, extend, edge, speed, toSow, wantedLook } = kept.scene);
      toolMark = null;
      shareReadAt = -1;
      skin.hold();
      if (!sameScreen) {
        if (picture && !kept.shape && !shape) engine.putBack(picture, columns, rows, cell / kept.cell);
        return false;
      }
      stripe = kept.stripe;
      look = { ...kept.look };
      if (shape !== kept.shape) {
        shape = kept.shape;
        if (shape) engine.setShape(drawShape(canvas.width, canvas.height, pixelRatio, 0), findVolume());
      }
      ({ cell, columns, rows } = kept);
      if (picture) engine.putBack(picture, columns, rows, 1);
      else engine.resize(columns, rows);
      holes = new Uint8Array(columns * rows);
      measured = '';
      if (kept.empty) skin.wipe();
      return Boolean(picture) || kept.empty;
    },

    /* What has just been put back, here or in the pictures of worlds/, stays still until the words of the page are:
       they would eat what they pass over on the way to their places. */
    hold() {
      held = true;
      stillFor = 0;
      measureFor = MEASURE_SECONDS;
    },
    get held() { return held; },

    /* Can the picture grow at (x, y)? On a silhouette: is that inside it? */
    canGrow: (x, y) => isFree(x, y, 0),

    /* The box of the silhouette with some room around it, inside the screen: [left, top, width, height]. */
    shapeBox(room) {
      const left = Math.max(0, shape.left - room);
      const top = Math.max(0, shape.top - room);
      return [
        left, top,
        Math.min(width, shape.left + shape.zoom * shape.width + room) - left,
        Math.min(height, shape.top + shape.zoom * shape.height + room) - top,
      ];
    },

    /* The picture inside this box, on the blue of the page, as a canvas. */
    photograph([left, top, boxWidth, boxHeight]) {
      drawPicture();       // the browser forgets the picture of a graphics card after every frame
      const photo = document.createElement('canvas');
      photo.width = Math.round(boxWidth * pixelRatio);
      photo.height = Math.round(boxHeight * pixelRatio);
      const ctx = photo.getContext('2d');
      ctx.fillStyle = NAVY;
      ctx.fillRect(0, 0, photo.width, photo.height);
      ctx.drawImage(canvas, -left * pixelRatio, -top * pixelRatio);
      return photo;
    },

    /* The picture stretched by `factor` around (x, y), in pixels: what has grown keeps its place on
       a body that grows (the angelfish of stage 3). The silhouette is moved with show(). */
    stretch(factor, x, y) {
      const ratio = 1 / factor;
      engine.resize(columns, rows, ratio, [(x / cell) * (1 - ratio), (y / cell) * (1 - ratio)]);
      measured = '';
      measureFor = MEASURE_SECONDS;
    },

    /* The stripe distance that suits this screen when the picture fills it. */
    get wideStripe() {
      return wideStripe();
    },

    /* Where the silhouette is on the screen: a point given in its own units, in pixels. */
    onShape(x, y) {
      return [shape.left + shape.zoom * x, shape.top + shape.zoom * y];
    },

    /* A drop of the golden substance at (ax, ay), in pixels; or a line of it from there to (bx, by). */
    drop(ax, ay, bx = ax, by = ay) {
      const isLine = ax !== bx || ay !== by;
      strokeCells(ax, ay, bx, by, (isLine ? LINE_STRIPES : DROP_STRIPES) * stripe, false);
    },

    /* A small drop at (x, y), in pixels: as wide as a drawn line, a third of a stripe distance. */
    seed(x, y) {
      strokeCells(x, y, x, y, LINE_STRIPES * stripe, false);
    },

    /* A patch of the golden substance as wide as several stripes, along the segment. */
    paint(ax, ay, bx = ax, by = ay) {
      strokeCells(ax, ay, bx, by, PAINT_STRIPES * stripe, false);
    },

    /* Nothing left along the segment; or, with no segment, nothing left anywhere. */
    wipe(ax, ay, bx = ax, by = ay) {
      if (ax === undefined) strokeCells(0, 0, width, height, width + height, true);
      else strokeCells(ax, ay, bx, by, WIPE_STRIPES * stripe, true);
    },

    /* The first of these places, given as fractions of the screen, where the picture is free to
       grow, with `room` stripe distances around; if none is, any other free place. */
    freeSpot(places, room = 2) {
      findHoles();
      for (const [x, y] of places) {
        if (isFree(x * width, y * height, room * stripe)) return [x * width, y * height];
      }
      for (let tries = 0; tries < 600; tries++) {       // then anywhere, with less and less room
        const [x, y] = [Math.random() * width, Math.random() * height];
        if (isFree(x, y, room * stripe * (1 - tries / 700))) return [x, y];
      }
      return [width / 2, height / 2];
    },

    /* Where a ring with its word fits, clear of every word of the page: the first of these places, given as
       fractions of the screen; if none will do, any other; null if there is no room at all. */
    ringSpot(places) {
      findHoles();
      const fits = (x, y, room) => skin.isClear(x, y + 14, room);
      for (const [x, y] of places) if (fits(x * width, y * height, 52)) return [x * width, y * height];
      for (let tries = 0; tries < 900; tries++) {
        const [x, y] = [Math.random() * width, Math.random() * height];
        if (fits(x, y, 52 - tries / 50)) return [x, y];
      }
      return null;
    },

    /* A few drops at random free places, as soon as the words of the page are still:
       a stage asks for them while it is still scrolling in. */
    sow(count) {
      toSow = count;
      stillFor = 0;
      measureFor = MEASURE_SECONDS;
    },

    /* The part of the cells where the golden substance is, from 0 to 1. Read back from the engine
       at most twice a second: reading stalls the graphics card for a moment. */
    goldShare() {
      if (clock - shareReadAt < 0.5) return share;
      shareReadAt = clock;
      const numbers = engine.read();
      let gold = 0;
      for (let i = 1; i < numbers.length; i += 4) if (numbers[i] > 0.1) gold += 1;
      share = gold / (numbers.length / 4);
      return share;
    },

    /* The radius of the brush ('paint') or of the eraser ('wipe'), in pixels. */
    toolRadius(tool) {
      return TOOL_STRIPES[tool] * stripe;
    },

    /* How fast the model runs from now on: 1 is its usual pace, less is slow motion. */
    setSpeed(value) {
      speed = value;
    },

    /* Lets the reader touch the picture through `element` (the .play of a stage).
       tool(): what the finger is now: 'drop', 'paint', 'wipe' or null.
       onUse(tool, distance, from, to): called at every touch and drag, with the pixels dragged and
       the segment, { x, y } to { x, y }, in pixels.
       before(tool, from, to): called just before the touch or the drag does anything. */
    listen(element, tool, onUse, before) {
      const fingers = new Map();    // the last place of each finger that is down
      const act = (now, from, to) => {
        before?.(now, from, to);
        if (now === 'drop') skin.drop(from.x, from.y, to.x, to.y);
        if (now === 'paint') skin.paint(from.x, from.y, to.x, to.y);
        if (now === 'wipe') skin.wipe(from.x, from.y, to.x, to.y);
        if (TOOL_STRIPES[now]) toolMark = { ...to, tool: now };
        onUse?.(now, Math.hypot(to.x - from.x, to.y - from.y), from, to);
      };
      element.addEventListener('pointerdown', (event) => {
        const now = tool();
        if (event.button > 0 || !now) return;
        const place = { x: event.clientX, y: event.clientY };
        fingers.set(event.pointerId, place);
        element.setPointerCapture(event.pointerId);
        act(now, place, place);
      });
      element.addEventListener('pointermove', (event) => {
        const now = tool();
        const place = { x: event.clientX, y: event.clientY };
        const from = fingers.get(event.pointerId);
        if (from && now) {
          fingers.set(event.pointerId, place);
          act(now, from, place);
        } else if (TOOL_STRIPES[now] && event.pointerType === 'mouse') {
          toolMark = { ...place, tool: now };     // the brush or the eraser follows the mouse before it presses
        }
      });
      const lift = (event) => {
        fingers.delete(event.pointerId);
        if (event.pointerType !== 'mouse') toolMark = null;
      };
      element.addEventListener('pointerup', lift);
      element.addEventListener('pointercancel', lift);
      element.addEventListener('pointerleave', () => { if (fingers.size === 0) toolMark = null; });
    },

    /* ---------- for the pictures of worlds/ ---------- */

    /* The skin fades out and stops, or comes back. */
    rest(now) {
      resting = now;
      restedFor = 0;
      canvas.classList.toggle('resting', now);
      measureFor = MEASURE_SECONDS;
    },
    /* Goes up every time the words are found somewhere else on the screen. */
    get wordsVersion() { return wordsVersion; },
    /* 255 in the cells under the words, for a grid over the screen with cells this wide, in pixels. */
    wordHoles(across, down, side) {
      const bytes = new Uint8Array(across * down);
      stampWords(bytes, across, down, side);
      return bytes;
    },
    /* Is (x, y) clear of the words, with this much room around it, in pixels? */
    isClear(x, y, room) {
      return x > room && y > room && x < width - room && y < height - room
        && boxes.every(([left, top, right, bottom]) => x < left - room || x > right + room || y < top - room || y > bottom + room);
    },
    /* The lamp that lights every picture, in pixels: [x, y, height]. */
    get lamp() {
      return [lamp[0] * width, lamp[1] * height, LAMP_HEIGHT * Math.max(width, height)];
    },

    /* ---------- marks: what to touch ---------- */

    /* A pulsing ring at (x, y) with a word beside it: "touch here". */
    callOut(x, y, word, seconds) {
      const pulse = 0.5 + 0.5 * Math.sin(seconds * 4);
      marks.save();
      marks.strokeStyle = CORAL;
      marks.lineWidth = 2;
      marks.globalAlpha = 0.45 + 0.5 * pulse;
      marks.beginPath();
      marks.arc(x, y, 13 + 5 * pulse, 0, TAU);
      marks.stroke();
      marks.globalAlpha = 0.25 * (1 - pulse);
      marks.beginPath();
      marks.arc(x, y, 22 + 12 * pulse, 0, TAU);
      marks.stroke();
      marks.restore();
      if (word) skin.word(word, x, y + 42);
    },

    /* A dashed line through these points: where the finger should pass. */
    dashes(points) {
      marks.save();
      marks.strokeStyle = CORAL;
      marks.globalAlpha = 0.75;
      marks.lineWidth = 2;
      marks.setLineDash([5, 6]);
      marks.beginPath();
      points.forEach(([x, y], i) => (i === 0 ? marks.moveTo(x, y) : marks.lineTo(x, y)));
      marks.stroke();
      marks.restore();
    },

    /* A word on the picture, centred at (x, y), readable on any ground. */
    word(text, x, y) {
      marks.save();
      marks.font = `${Math.min(width, height) < 860 ? 22 : 20}px ${TEXT_FONT}`;
      marks.textAlign = 'center';
      marks.textBaseline = 'middle';
      const half = marks.measureText(text).width / 2 + 6;
      x = clamp(x, half, width - half);
      marks.lineJoin = 'round';
      marks.lineWidth = 7;
      marks.strokeStyle = NAVY;
      marks.strokeText(text, x, y);
      marks.fillStyle = CORAL;
      marks.fillText(text, x, y);
      marks.restore();
    },

    /* The eye of the silhouette: a dark pupil in its iris, with a glint on the side of the lamp. */
    drawEye() {
      const [x, y] = skin.onShape(shape.eye.x, shape.eye.y);
      const radius = shape.eye.radius * shape.zoom;
      const disc = (dx, dy, size, colour) => {
        marks.fillStyle = colour;
        marks.beginPath();
        marks.arc(x + dx * radius, y + dy * radius, size * radius, 0, TAU);
        marks.fill();
      };
      const turn = Math.atan2(lamp[1] * height - y, lamp[0] * width - x);
      marks.save();
      marks.globalAlpha = clamp(look.shapeAmount, 0, 1);
      disc(0, 0, 1.12, '#0A1628');
      disc(0, 0, 0.92, shape.eye.iris);
      disc(0, 0, 0.66, '#0A1628');
      disc(0.34 * Math.cos(turn), 0.34 * Math.sin(turn), 0.2, '#FFFFFF');
      marks.restore();
    },

    /* The lamp drifts by itself, and leans towards the mouse or the last touch. */
    moveLamp(dt) {
      clock += dt;
      const wanted = LAMP_REST.slice();
      if (!calm.matches) {
        wanted[0] += LAMP_WANDERS * Math.sin(clock * 0.31);
        wanted[1] += LAMP_WANDERS * 0.6 * Math.sin(clock * 0.23 + 1);
        if (pointer) {
          wanted[0] = mix(wanted[0], pointer.x / width, LAMP_FOLLOWS);
          wanted[1] = mix(wanted[1], pointer.y / height, LAMP_FOLLOWS);
        }
      }
      const glide = 1 - Math.exp(-dt * 2.2);
      for (const axis of [0, 1]) lamp[axis] = mix(lamp[axis], wanted[axis], glide);
    },

    /* ---------- every frame ---------- */

    frame(dt) {
      // the words are measured again while the page is changing
      if (measureFor > 0) {
        measureFor -= dt;
        stillFor = findHoles() ? 0 : stillFor + dt;
      }
      if (stillFor > SETTLED_SECONDS) held = false;
      skin.moveLamp(dt);
      if (resting) {
        restedFor += dt;
        marks.clearRect(0, 0, width, height);
        if (restedFor > FADE_SECONDS) return;
      }
      if (stillFor > SETTLED_SECONDS && toSow > 0 && shape?.parts) {
        sowParts();
        toSow = 0;
      }
      for (let tries = 0; stillFor > SETTLED_SECONDS && toSow > 0 && tries < 200; tries++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        if (!isFree(x, y, stripe)) continue;
        skin.drop(x, y);
        toSow -= 1;
      }
      if (stillFor > SETTLED_SECONDS) toSow = 0;

      // as many steps as the time asks for, fewer if the machine cannot keep up
      pace = mix(pace, dt, 0.1);
      if (pace > 0.036) effort = Math.max(0.15, effort * 0.97);
      else if (pace < 0.022) effort = Math.min(1, effort * 1.01);
      stepsOwed += held ? 0 : STEPS_PER_SECOND * speed * dt * effort / engine.coarse;
      const steps = Math.min(MOST_STEPS_IN_A_FRAME, Math.floor(stepsOwed));
      stepsOwed -= Math.floor(stepsOwed);
      engine.step(steps, { kill, feed, spreadV, sealed, extend, scale: scale() });

      sinceLook += dt;
      if (keepAlive && sinceLook > LOOK_SECONDS && toSow === 0) {
        sinceLook = 0;
        if (skin.goldShare() < 0.0005) skin.sow(5);
      }

      // the colours glide from one look to the next
      const glide = 1 - Math.exp(-dt * 6);
      for (const [name, wanted] of Object.entries(wantedLook)) {
        look[name] = typeof wanted === 'number' ? mix(look[name], wanted, glide)
          : wanted.map((value, channel) => mix(look[name][channel], value, glide));
      }
      drawPicture();

      marks.clearRect(0, 0, width, height);
      if (shape?.eye) skin.drawEye();
      if (toolMark) {
        marks.save();
        marks.strokeStyle = CORAL;
        marks.lineWidth = 1.5;
        marks.setLineDash([5, 4]);
        marks.beginPath();
        marks.arc(toolMark.x, toolMark.y, TOOL_STRIPES[toolMark.tool] * stripe, 0, TAU);
        marks.stroke();
        marks.restore();
      }
    },
  };

  /* Anything that can move the words: the reader scrolls, the window changes, a text changes. */
  const measureAgain = () => { measureFor = MEASURE_SECONDS; };
  byId('deck').addEventListener('scroll', measureAgain, { passive: true });
  for (const column of document.querySelectorAll('.stage .txt')) {
    column.addEventListener('scroll', () => { if (computer.matches) measureAgain(); }, { passive: true });
  }
  new MutationObserver(measureAgain).observe(document.body, {
    subtree: true, childList: true, characterData: true, attributes: true,
  });
  document.fonts?.ready.then(measureAgain);
  for (const type of ['pointermove', 'pointerdown']) {
    window.addEventListener(type, (event) => { pointer = { x: event.clientX, y: event.clientY }; }, { passive: true });
  }
  window.addEventListener('resize', fit);
  fit();
  return skin;
}
