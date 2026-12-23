/* Stage 8 · drawing pictures: the grey face pictures of ../faces.js and ../align.js
   (Float32Array, brightness 0..1, row by row from the top), photos, and the Wikipedia photos of
   the celebrities. */
import {
  COLOR, outlineRect, label, labelWidth, textSize, isPhone,
} from '../draw.js';

/* ---------- grey pictures ---------- */

const canvases = new WeakMap();   // a picture's pixels → the canvas that shows them

/* A canvas of width x height pixels that shows the picture; made once per picture. */
export function pictureCanvas(pixels, width, height) {
  let canvas = canvases.get(pixels);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    const image = context.createImageData(width, height);
    for (let i = 0; i < width * height; i++) {
      const value = Math.round(255 * Math.min(1, Math.max(0, pixels[i])));
      image.data[4 * i] = value;
      image.data[4 * i + 1] = value;
      image.data[4 * i + 2] = value;
      image.data[4 * i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    canvases.set(pixels, canvas);
  }
  return canvas;
}

/* A grey picture in the box (x, y, width, height), smoothed, in a thin ink frame. */
export function drawPicture(ctx, pixels, faces, x, y, width, height, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(pictureCanvas(pixels, faces.width, faces.height), x, y, width, height);
  ctx.restore();
  outlineRect(ctx, x, y, width, height, { color: COLOR.ink, alpha: 0.5 * alpha, width: 1 });
}

/* ---------- boxes ---------- */

/* The largest box with the shape of a picture (width x height) that fits in the box
   (x, y, boxWidth, boxHeight), centred in it: { x, y, width, height, scale }. */
export function fitInside(width, height, x, y, boxWidth, boxHeight) {
  const scale = Math.min(boxWidth / width, boxHeight / height);
  return {
    x: x + (boxWidth - width * scale) / 2,
    y: y + (boxHeight - height * scale) / 2,
    width: width * scale,
    height: height * scale,
    scale,
  };
}

/* Draws an image so that it fills the box: what sticks out is cut off, as much from the left as
   from the right, and more from the bottom than from the top, where the head usually is. */
function drawFilling(ctx, image, imageWidth, imageHeight, x, y, width, height) {
  const scale = Math.max(width / imageWidth, height / imageHeight);
  const shownWidth = width / scale;
  const shownHeight = height / scale;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, (imageWidth - shownWidth) / 2, (imageHeight - shownHeight) * 0.2,
    shownWidth, shownHeight, x, y, width, height);
  ctx.restore();
  outlineRect(ctx, x, y, width, height, { color: COLOR.ink, alpha: 0.5, width: 1 });
}

/* ---------- names ---------- */

/* px: a name is shrunk down to this size to fit, and no further */
const smallestName = () => (isPhone() ? 13 : 11);

/* A name centred under a picture, on one line if it fits, else on two (the first word, then
   the rest), each line shrunk until it fits maxWidth. Returns the height it took. */
export function drawName(ctx, name, centreX, top, maxWidth, options = {}) {
  const { color = COLOR.ink, alpha = 0.9, exact = false } = options;
  const size = exact ? options.size : textSize(options.size || 12);
  const fitted = (text) => {
    let fit = size;
    while (fit > smallestName() && labelWidth(ctx, text, fit, true) > maxWidth) fit -= 0.5;
    return fit;
  };
  const style = { color, alpha, align: 'center', base: 'top', exact: true };
  if (labelWidth(ctx, name, size, true) <= maxWidth || !name.includes(' ')) {
    label(ctx, name, centreX, top, { ...style, size: fitted(name) });
    return size + 2;
  }
  const space = name.indexOf(' ');
  const lines = [name.slice(0, space), name.slice(space + 1)];
  // a surname of several words that does not fit even at the smallest size: its last word
  if (labelWidth(ctx, lines[1], smallestName(), true) > maxWidth) {
    lines[1] = lines[1].slice(lines[1].lastIndexOf(' ') + 1);
  }
  lines.forEach((line, index) => {
    label(ctx, line, centreX, top + index * (size + 1), { ...style, size: fitted(line) });
  });
  return 2 * (size + 1) + 1;
}

/* ---------- the Wikipedia photos ---------- */

const photos = new Map();   // person index → { image, ready }

/* The Wikipedia photo of a person (an entry of faces.people) once it has loaded; null until
   then, and for good if there is none or the network fails. Each photo is asked for once. */
export function wikiPhoto(faces, person) {
  let entry = photos.get(person.index);
  if (!entry) {
    entry = { image: null, ready: false };
    photos.set(person.index, entry);
    faces.pictureUrl(person).then((url) => {
      if (!url) return;
      const image = new Image();
      image.referrerPolicy = 'no-referrer';
      image.addEventListener('load', () => { entry.ready = true; });
      image.src = url;
      entry.image = image;
    });
  }
  return entry.ready ? entry.image : null;
}

const averageFaces = new Map();   // person index → the picture of the person's coordinates

/* The person's face as the data has it: the mean face plus their coordinates (the average of
   their photos). Made once per person. */
export function faceOfPerson(faces, person) {
  let pixels = averageFaces.get(person.index);
  if (!pixels) {
    pixels = faces.faceFrom(person.coords);
    averageFaces.set(person.index, pixels);
  }
  return pixels;
}

/* A celebrity in the box: their Wikipedia photo, or their face as the data has it until the
   photo arrives (or if there is none). */
export function drawPerson(ctx, faces, person, x, y, width, height) {
  const photo = wikiPhoto(faces, person);
  if (photo) drawFilling(ctx, photo, photo.naturalWidth, photo.naturalHeight, x, y, width, height);
  else drawPicture(ctx, faceOfPerson(faces, person), faces, x, y, width, height);
}
