/* Stage 6: face pictures as a canvas draws them.
   A face picture of ../faces.js is a Float32Array of width · height brightnesses; here it becomes
   a small canvas of width × height pixels, grey, and see-through outside the face ellipse (the
   mask of the faces), so that every face is drawn as an oval on the page's navy. */
import { TAU } from '../math.js';
import { stroke } from '../draw.js';

/* A canvas of the picture. brightnessOf turns a value of the array into 0..1. */
function makePicture(values, faces, brightnessOf) {
  const { width, height, mask } = faces;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  for (let i = 0; i < values.length; i++) {
    const grey = Math.round(255 * Math.min(1, Math.max(0, brightnessOf(values[i]))));
    image.data[4 * i] = grey;
    image.data[4 * i + 1] = grey;
    image.data[4 * i + 2] = grey;
    image.data[4 * i + 3] = mask[i] ? 255 : 0;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/* A face: brightness from 0 (black) to 1 (white). */
export function facePicture(pixels, faces) {
  return makePicture(pixels, faces, (value) => value);
}

/* An eigenface, whose values go below and above 0: mid grey is 0, the largest value in size is
   white or black. */
export function eigenfacePicture(values, faces) {
  let largest = 1e-9;
  for (const value of values) largest = Math.max(largest, Math.abs(value));
  return makePicture(values, faces, (value) => 0.5 + 0.5 * value / largest);
}

/* The face ellipse as fractions of the picture: { x, y, rx, ry }, from the mask. */
export function ellipseOf(faces) {
  const { width, height, mask } = faces;
  let left = width;
  let right = 0;
  let top = height;
  let bottom = 0;
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      if (!mask[j * width + i]) continue;
      left = Math.min(left, i);
      right = Math.max(right, i + 1);
      top = Math.min(top, j);
      bottom = Math.max(bottom, j + 1);
    }
  }
  return {
    x: (left + right) / 2 / width,
    y: (top + bottom) / 2 / height,
    rx: (right - left) / 2 / width,
    ry: (bottom - top) / 2 / height,
  };
}

/* Draws a picture of facePicture or eigenfacePicture in the box { x, y, width, height }, inside
   the face ellipse (ellipseOf) drawn as a smooth oval, and around the oval a thin line in
   `color` (none if color is null). */
export function drawPicture(ctx, picture, box, ellipse, color) {
  // the oval lies half a pixel of the picture inside the mask's edge, which is a staircase
  const inset = 0.5 * box.width / picture.width;
  const traceOval = () => {
    ctx.ellipse(box.x + box.width * ellipse.x, box.y + box.height * ellipse.y,
      box.width * ellipse.rx - inset, box.height * ellipse.ry - inset, 0, 0, TAU);
  };
  ctx.save();
  ctx.beginPath();
  traceOval();
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, box.x, box.y, box.width, box.height);
  ctx.restore();
  if (color) stroke(ctx, { color, alpha: 0.8, width: 1.4 }, traceOval);
}

/* Draws a photo (an Image) as large as fits in the box, centred, with a thin frame. */
export function drawPhoto(ctx, image, box, color) {
  const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  const x = box.x + (box.width - width) / 2;
  const y = box.y + (box.height - height) / 2;
  ctx.drawImage(image, x, y, width, height);
  stroke(ctx, { color, alpha: 0.8, width: 1.2 }, () => {
    ctx.rect(x, y, width, height);
  });
}
