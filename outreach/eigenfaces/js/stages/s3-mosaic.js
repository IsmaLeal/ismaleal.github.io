/* Stage 3 · the mosaic of everyone in the cloud of faces: one tile per person, as large as the
   person's number of photos, each tile showing the person's face rebuilt from their numbers
   (as faceFrom of ../faces.js does) at the size of the tile.

   The tiles are laid out as a treemap (see splitTreemap): the people from the most photos to
   the fewest, the most at the top left.

   A small tile needs only a coarse face: a face is rebuilt in blocks of 16, 8, 4, 2 or 1 dots
   a side, the coarsest that still gives the tile no more than one screen pixel per block. The
   oval of a face goes whole into its tile, in its middle; around the oval a face is flat grey,
   and that grey fills the rest of the tile. The tiles are painted into a canvas of
   their own, the largest first and as many per frame as PAINT_MILLISECONDS allow, so that no
   frame waits for all of them. */
import { clamp } from '../math.js';

const BLOCKS = [16, 8, 4, 2, 1];   // coarsest first; each divides the width and the height
const PAINT_MILLISECONDS = 6;      // time each frame may spend painting tiles
const GAP_FROM = 4;                // device px: a tile this wide and tall or more keeps a dark
                                   // line at its right and its bottom, between it and the next
const BACKGROUND = [0, 33, 71];    // the page's navy (COLOR.bg of ../draw.js) as red, green, blue

/* The rectangles of an ordered split treemap of these values (largest first) in this
   rectangle: [{ x, y, w, h }], one per value, in the same order, each as large as its value.
   The values are cut in two runs, and the rectangle in two in the same proportion, side by
   side or one above the other; then each half again. Of a few ways to cut (after one of the
   first few values, or where the two runs hold about the same sum; either way round), the one
   is taken whose halves come nearest to `shape` (width over height), so that the tiles come
   out about that shape. */
function splitTreemap(values, x, y, width, height, shape) {
  const sums = [0];   // sums[i]: the sum of the values before the i-th
  for (const value of values) sums.push(sums[sums.length - 1] + value);
  const rectangles = new Array(values.length);
  const FIRST_CUTS = 4;   // the cuts tried after each of this many first values

  // how far a rectangle is from the shape: 1 when it has it, more the farther it is
  const misfit = (w, h) => Math.max(w / (shape * h), shape * h / w);
  // the same for the two pieces of a rectangle cut at this share, the better way round
  const cutMisfit = (w, h, share) => Math.min(
    Math.max(misfit(w * share, h), misfit(w * (1 - share), h)),
    Math.max(misfit(w, h * share), misfit(w, h * (1 - share))),
  );
  /* How far the run from start to end, in a w × h rectangle, is from the shape: its
     rectangle's misfit and, if its first value holds more than half the run (it will be cut
     off alone next), the misfit of that next cut too. */
  function runMisfit(start, end, w, h) {
    const first = values[start] / (sums[end] - sums[start]);
    if (end - start === 1 || first <= 0.5) return misfit(w, h);
    return Math.max(misfit(w, h), cutMisfit(w, h, first));
  }

  function cut(start, end, left, top, w, h) {
    if (end - start === 1) {
      rectangles[start] = { x: left, y: top, w, h };
      return;
    }
    const half = (sums[start] + sums[end]) / 2;
    let middle = start + 1;
    while (middle < end - 1 && sums[middle] < half) middle++;
    const places = new Set([Math.max(start + 1, middle - 1), middle]);
    for (let at = start + 1; at <= Math.min(end - 1, start + FIRST_CUTS); at++) places.add(at);
    let best = null;
    for (const at of places) {
      const share = (sums[at] - sums[start]) / (sums[end] - sums[start]);
      for (const sideBySide of [true, false]) {
        const worse = sideBySide
          ? Math.max(runMisfit(start, at, w * share, h), runMisfit(at, end, w * (1 - share), h))
          : Math.max(runMisfit(start, at, w, h * share), runMisfit(at, end, w, h * (1 - share)));
        if (!best || worse < best.worse) best = { at, share, sideBySide, worse };
      }
    }
    const { at, share, sideBySide } = best;
    if (sideBySide) {
      cut(start, at, left, top, w * share, h);
      cut(at, end, left + w * share, top, w * (1 - share), h);
    } else {
      cut(start, at, left, top, w, h * share);
      cut(at, end, left, top + h * share, w, h * (1 - share));
    }
  }

  cut(0, values.length, x, y, width, height);
  return rectangles;
}

/* The smallest box around the oval of a face (faces.mask), in dots: { x, y, w, h }. */
function ovalBox({ mask, width, height }) {
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      if (!mask[j * width + i]) continue;
      left = Math.min(left, i);
      top = Math.min(top, j);
      right = Math.max(right, i + 1);
      bottom = Math.max(bottom, j + 1);
    }
  }
  return { x: left, y: top, w: right - left, h: bottom - top };
}

/* faces: what loadFaces of ../faces.js gives. Returns the mosaic:
     place(region, pixelRatio)  lays the tiles out in region ({ x, y, w, h }, CSS px of the
                                stage's canvas) for a screen of pixelRatio device px per CSS px;
                                does nothing if neither has changed
     paint()                    paints the next tiles; call once per frame
     draw(ctx)                  draws the mosaic, as painted so far, in its region
     tileAt(x, y)               the tile under that point, or null
     tileOf(person)             the tile of that person (an entry of faces.people), or null
     tiles()                    every tile: { person, x, y, w, h }, CSS px, most photos first */
export function createMosaic(faces) {
  const { width, height, count } = faces;
  const people = faces.people
    .filter((person) => person.usable)
    .sort((one, other) => other.images - one.images);
  const coarse = new Map();   // block → the mean face and the eigenfaces in blocks of that size
  const oval = ovalBox(faces);

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  let region = { x: 0, y: 0, w: 0, h: 0 };
  let pixelRatio = 1;
  let tiles = [];
  let image = null;   // the painting, as ImageData of canvas
  let painted = 0;    // tiles painted so far

  /* A face picture in blocks of block × block dots, each block their average. */
  function inBlocks(picture, block) {
    const columns = width / block;
    const result = new Float32Array(columns * (height / block));
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        result[Math.floor(j / block) * columns + Math.floor(i / block)] += picture[j * width + i];
      }
    }
    for (let i = 0; i < result.length; i++) result[i] /= block * block;
    return result;
  }

  /* The mean face and the eigenfaces in blocks of this size: { block, columns, rows, mean,
     basis }, basis holding eigenface k from k · columns · rows on. Made when first asked for. */
  function coarseFaces(block) {
    if (!coarse.has(block)) {
      const columns = width / block;
      const rows = height / block;
      const basis = new Float32Array(count * columns * rows);
      for (let k = 0; k < count; k++) {
        basis.set(inBlocks(faces.eigenface(k), block), k * columns * rows);
      }
      coarse.set(block, { block, columns, rows, mean: inBlocks(faces.mean, block), basis });
    }
    return coarse.get(block);
  }

  /* The face of a person in blocks (see coarseFaces), as greys from 0 to 255. */
  function greysOf(person, blocks) {
    const { mean, basis } = blocks;
    const size = mean.length;
    const sums = Float64Array.from(mean);
    for (let k = 0; k < count; k++) {
      const amount = person.coords[k];
      if (amount === 0) continue;
      for (let i = 0; i < size; i++) sums[i] += amount * basis[k * size + i];
    }
    return Uint8ClampedArray.from(sums, (value) => 255 * value);
  }

  /* The coarsest block that gives at most one device pixel per block, at this many device
     pixels per dot of the face. */
  function blockFor(pixelsPerDot) {
    return BLOCKS.find((block) => block * pixelsPerDot <= 1) || 1;
  }

  function paintTile(tile) {
    const left = Math.round((tile.x - region.x) * pixelRatio);
    const top = Math.round((tile.y - region.y) * pixelRatio);
    const tileWidth = Math.round((tile.x + tile.w - region.x) * pixelRatio) - left;
    const tileHeight = Math.round((tile.y + tile.h - region.y) * pixelRatio) - top;
    if (tileWidth <= 0 || tileHeight <= 0) return;
    const gap = Math.min(tileWidth, tileHeight) >= GAP_FROM ? 1 : 0;
    const pixelsPerDot = Math.min(tileWidth / oval.w, tileHeight / oval.h);
    const blocks = coarseFaces(blockFor(pixelsPerDot));
    const greys = greysOf(tile.person, blocks);
    const pixelsPerBlock = pixelsPerDot * blocks.block;
    // where the face starts in the tile, its oval in the middle; beyond its edges, its edge
    // goes on
    const offsetX = tileWidth / 2 - (oval.x + oval.w / 2) * pixelsPerDot;
    const offsetY = tileHeight / 2 - (oval.y + oval.h / 2) * pixelsPerDot;
    const { data } = image;
    const lastRow = blocks.rows - 1;
    for (let row = 0; row < tileHeight - gap; row++) {
      const blockRow = clamp(Math.floor((row + 0.5 - offsetY) / pixelsPerBlock), 0, lastRow);
      let at = ((top + row) * image.width + left) * 4;
      for (let column = 0; column < tileWidth - gap; column++, at += 4) {
        const blockColumn = clamp(Math.floor((column + 0.5 - offsetX) / pixelsPerBlock), 0,
          blocks.columns - 1);
        const grey = greys[blockRow * blocks.columns + blockColumn];
        data[at] = grey;
        data[at + 1] = grey;
        data[at + 2] = grey;
      }
    }
  }

  function place(newRegion, newPixelRatio) {
    const same = ['x', 'y', 'w', 'h'].every((key) => Math.abs(newRegion[key] - region[key]) < 0.5);
    if (same && newPixelRatio === pixelRatio && image) return;
    region = { ...newRegion };
    pixelRatio = newPixelRatio;
    const rectangles = splitTreemap(people.map((person) => person.images), region.x, region.y,
      region.w, region.h, oval.w / oval.h);
    tiles = rectangles.map((rectangle, index) => ({ person: people[index], ...rectangle }));
    canvas.width = Math.max(1, Math.round(region.w * pixelRatio));
    canvas.height = Math.max(1, Math.round(region.h * pixelRatio));
    image = context.createImageData(canvas.width, canvas.height);
    for (let at = 0; at < image.data.length; at += 4) {
      image.data.set(BACKGROUND, at);
      image.data[at + 3] = 255;
    }
    painted = 0;
  }

  function paint() {
    if (!image || painted >= tiles.length) return;
    const start = performance.now();
    while (painted < tiles.length && performance.now() - start < PAINT_MILLISECONDS) {
      paintTile(tiles[painted]);
      painted++;
    }
    context.putImageData(image, 0, 0);
  }

  function draw(ctx) {
    if (image) ctx.drawImage(canvas, region.x, region.y, region.w, region.h);
  }

  function tileAt(x, y) {
    return tiles.find((tile) => x >= tile.x && x < tile.x + tile.w
      && y >= tile.y && y < tile.y + tile.h) || null;
  }

  function tileOf(person) {
    return tiles.find((tile) => tile.person === person) || null;
  }

  return {
    place, paint, draw, tileAt, tileOf,
    tiles: () => tiles,
  };
}
