/* Stage 0 · the title, with a slow drift through face space under it.

   A row of oval portraits glides to the left, brightest in the middle and fading out at both
   ends. Each portrait is a real person of the data, and each is one of the people most like the
   portrait before it (neighbours in ../faces.js): along the row, one face turns into another,
   look-alike by look-alike.

   Behind everything, dim and turning slowly, the real cloud: every person of the data at their
   point (../cloud.js), the one the reader gets inside in stage 8.

   The frames are drawn from the first frame on; the faces fade in once the data has loaded.
   Without the data, the empty frames glide on. */
import { TAU, smoothStep } from '../math.js';
import { COLOR, openCanvas, clear, penStroke } from '../draw.js';
import { byId } from '../dom.js';
import { createCloud, turnAbout, combine } from '../cloud.js';
import { loadFaces } from '../faces.js';

const SPEED = 12;              // px per second that the row glides to the left
const FADE_SECONDS = 2;        // how long the faces take to fade in once the data has loaded
const FRAME_SHAPE = 0.8;       // width of a frame next to its height
const GAP = 0.3;               // space between two frames, next to the width of a frame
const MARGIN = 4;              // px left free above and below the frames, for the pen
const FACE_FILL = 0.94;        // the face's ellipse takes this much of the height of its frame
const EDGE = 0.12;             // a face fades out over this last part of its ellipse
const RECENT = 60;             // a person comes back only after this many others
const CLOUD_LIGHT = 0.42;      // how bright the cloud behind the words is
const CLOUD_TURN = 0.05;       // radians per second
const CLOUD_DISTANCE = 8.5;    // the camera is this far from its middle: the cloud overflows
const FRAME_POINTS = 72;       // points along a drawn frame

/* A colour of the palette as [red, green, blue], 0 to 255 each. */
function rgbOf(hex) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

const NAVY = rgbOf(COLOR.bg);
const CREAM = rgbOf(COLOR.ink);
const GOLD = rgbOf(COLOR.curve);

/* The colour `amount` of the way from the navy of the page to `color` ([r, g, b]), as CSS. */
function fromNavy(color, amount) {
  const [red, green, blue] = NAVY.map((from, channel) => from + (color[channel] - from) * amount);
  return `rgb(${red}, ${green}, ${blue})`;
}

/* The face's ellipse in a face picture: its centre and half-axes, in pixels of the picture,
   found from the mask (1 inside the ellipse). */
function ellipseOf(mask, width, height) {
  let left = width;
  let right = 0;
  let top = height;
  let bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!mask[y * width + x]) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  return {
    x: (left + right) / 2, y: (top + bottom) / 2, halfWidth: (right - left) / 2,
    halfHeight: (bottom - top) / 2,
  };
}

export default function setup() {
  const view = openCanvas('c0');
  const { ctx } = view;
  const cloud = createCloud(byId('c0cloud'));
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let faces = null;         // the data, once loaded
  let ellipse = null;       // the face's ellipse in a face picture (ellipseOf)
  let opacity = null;       // how opaque each pixel of a face is drawn, 0 to 1
  let wellKnown = [];       // indices of the usable people with a Wikipedia page
  const recent = [];        // the people shown lately, oldest first
  let row = [];             // the portraits from left to right: { person, image }
  let glided = 0;           // px the row has glided since its first portrait became the first
  let time = 0;             // seconds the title has been on screen
  let fadeStart = -1;       // when the faces started to fade in; -1 = not yet

  /* ---------- the people of the row ---------- */

  /* Counts `person` among the people shown lately, and gives it back. */
  function remember(person) {
    recent.push(person);
    if (recent.length > RECENT) recent.shift();
    return person;
  }

  /* Any well-known person not shown lately. */
  function anyone() {
    const fresh = wellKnown.filter((person) => !recent.includes(person));
    const choices = fresh.length > 0 ? fresh : wellKnown;
    return remember(choices[Math.floor(Math.random() * choices.length)]);
  }

  /* The person after `previous`: one of the people most like them, not shown lately;
     if all of those were shown lately, anyone. */
  function personAfter(previous) {
    const fresh = faces.neighbours(previous).filter((person) => !recent.includes(person));
    if (fresh.length === 0) return anyone();
    return remember(fresh[Math.floor(Math.random() * fresh.length)]);
  }

  /* A person's face as a small image: dark is the navy of the page, light the cream of its
     ink, and the face melts into the page at the edge of its ellipse. */
  function imageOf(person) {
    const { width, height } = faces;
    const pixels = faces.faceFrom(faces.people[person].coords);
    const image = new ImageData(width, height);
    for (let i = 0; i < pixels.length; i++) {
      for (let channel = 0; channel < 3; channel++) {
        image.data[4 * i + channel] = NAVY[channel] + (CREAM[channel] - NAVY[channel]) * pixels[i];
      }
      image.data[4 * i + 3] = 255 * opacity[i];
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').putImageData(image, 0, 0);
    return canvas;
  }

  /* A new portrait for the right end of the row: before the data, an empty frame. */
  function newPortrait() {
    if (!faces) return { person: -1, image: null };
    const last = row[row.length - 1];
    const person = last && last.person >= 0 ? personAfter(last.person) : anyone();
    return { person, image: imageOf(person) };
  }

  /* The data has loaded: every frame of the row gets its face, from left to right. */
  function showFaces(loaded) {
    faces = loaded;
    if (cloud) {
      cloud.useFaces(faces);
      cloud.camera.distance = CLOUD_DISTANCE;
      cloud.camera.turn = turnAbout([1, 0, 0], 0.25);
    }
    const { width, height, mask } = faces;
    ellipse = ellipseOf(mask, width, height);
    opacity = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const across = (x + 0.5 - ellipse.x) / ellipse.halfWidth;
        const down = (y + 0.5 - ellipse.y) / ellipse.halfHeight;
        opacity[y * width + x] = smoothStep((1 - Math.hypot(across, down)) / EDGE);
      }
    }
    wellKnown = faces.people.filter((person) => person.usable && person.wiki)
      .map((person) => person.index);
    const frames = row.length;
    row = [];
    for (let index = 0; index < frames; index++) row.push(newPortrait());
    fadeStart = time;
  }

  /* ---------- drawing ---------- */

  /* An oval frame in gold pen around (x, y); light from 0 (unseen) to 1. */
  function drawFrame(x, y, halfWidth, halfHeight, light) {
    const xs = [];
    const ys = [];
    for (let point = 0; point <= FRAME_POINTS; point++) {
      const angle = TAU * point / FRAME_POINTS;
      xs.push(x + halfWidth * Math.cos(angle));
      ys.push(y + halfHeight * Math.sin(angle));
    }
    penStroke(ctx, xs, ys, fromNavy(GOLD, light), 2.6);
  }

  /* The face of a portrait in its frame, its ellipse filling FACE_FILL of the frame's height. */
  function drawFace(image, x, y, frameHeight, alpha) {
    const scale = FACE_FILL * frameHeight / (2 * ellipse.halfHeight);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, x - scale * ellipse.x, y - scale * ellipse.y,
      scale * image.width, scale * image.height);
    ctx.restore();
  }

  function draw(dt) {
    const { width, height } = view;
    time += dt;
    const frameHeight = height - 2 * MARGIN;
    const frameWidth = FRAME_SHAPE * frameHeight;
    const spacing = frameWidth * (1 + GAP);
    // portrait number `half` starts in the middle; the row reaches beyond both ends
    const half = Math.ceil(width / 2 / spacing) + 1;
    while (row.length < 2 * half + 1) row.push(newPortrait());
    if (!still) glided += SPEED * dt;
    while (glided >= spacing) {
      glided -= spacing;
      row.shift();
      row.push(newPortrait());
    }

    if (cloud && faces) {
      const { camera } = cloud;
      if (!still) camera.turn = combine(turnAbout([0, 1, 0], CLOUD_TURN * dt), camera.turn);
      cloud.draw(dt, { size: 0.36, light: CLOUD_LIGHT * smoothStep((time - fadeStart) / 3) });
    }

    clear(view);
    const facesAlpha = fadeStart < 0 ? 0 : smoothStep((time - fadeStart) / FADE_SECONDS);
    row.forEach((portrait, index) => {
      const x = width / 2 + (index - half) * spacing - glided;
      // brightest in the middle; unseen once the frame touches an end of the canvas
      const along = (x - frameWidth / 2) / (width - frameWidth);
      if (along <= 0 || along >= 1) return;
      const light = Math.sin(Math.PI * along);
      if (portrait.image) drawFace(portrait.image, x, height / 2, frameHeight, light * facesAlpha);
      drawFrame(x, height / 2, frameWidth / 2, frameHeight / 2, light);
    });
  }

  loadFaces().then(showFaces, () => {
    // no data (no network, or not built yet): the empty frames glide on
  });

  return { view, draw };
}
