/* Stage 5 · face pictures on the canvas.
   A face picture of ../faces.js (width × height brightnesses, 0 black, 1 white) is drawn as an
   oval portrait: the face ellipse of the data, filled with the picture from near black to the
   cream of the page's ink, with a pen outline around it.
   A direction of the space of face pictures (an eigenface, or a mix of eigenfaces) is drawn
   the same way, as a picture of what it changes: mid grey where it changes nothing, lighter
   where it makes the face brighter, darker where it makes it darker. */
import { TAU } from '../math.js';
import { COLOR, stroke } from '../draw.js';

const BLACK = [8, 10, 18];       // brightness 0: near black, a little blue like the page
const CREAM = [244, 239, 230];   // brightness 1: the ink of the page (COLOR.ink)
const INSET = 0.97;   // the oval is cut this much inside the data's ellipse, so that the flat
                      // grey that the data puts outside the ellipse never shows at its edge

/* The face ellipse of the data, in pixels of a face picture: the box around the mask. */
function ovalOf({ width, height, mask }) {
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
    x: (left + right) / 2, y: (top + bottom) / 2, rx: (right - left) / 2, ry: (bottom - top) / 2,
  };
}

/* Returns the painter of these faces (what loadFaces of ../faces.js gives):
     aspect                     width over height of a drawn oval
     picture(pixels, canvas)    a face picture as a small canvas, one canvas pixel per pixel;
                                canvas: one made by an earlier call, to draw into again
     direction(change)          a change of every pixel (Float32Array) as such a canvas
     changeOf(coords)           the change of every pixel that these coordinates make:
                                Σ coords[k] · eigenface(k)
     draw(ctx, picture, x, y, height, options)
                                the picture as an oval of this height centred at (x, y);
                                options: { alpha = 1, outline = COLOR.ink }
     drawEmpty(ctx, x, y, height, alpha)
                                a dashed oval where a picture will go
     pointAt(x, y, height, [px, py])
                                where pixel (px, py) of a picture drawn so falls, as [x, y] */
export function createPainter(faces) {
  const { width, height, count } = faces;
  const oval = ovalOf(faces);

  function picture(pixels, canvas = null) {
    const target = canvas || Object.assign(document.createElement('canvas'), { width, height });
    const context = target.getContext('2d');
    const image = context.createImageData(width, height);
    for (let i = 0; i < width * height; i++) {
      const brightness = Math.min(1, Math.max(0, pixels[i]));
      for (let channel = 0; channel < 3; channel++) {
        const [dark, light] = [BLACK[channel], CREAM[channel]];
        image.data[4 * i + channel] = dark + (light - dark) * brightness;
      }
      image.data[4 * i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    return target;
  }

  function direction(change) {
    let largest = 1e-9;
    for (const value of change) largest = Math.max(largest, Math.abs(value));
    return picture(change.map((value) => 0.5 + 0.5 * value / largest));
  }

  function changeOf(coords) {
    const change = new Float32Array(width * height);
    for (let k = 0; k < Math.min(count, coords.length); k++) {
      if (coords[k] === 0) continue;
      const eigenface = faces.eigenface(k);
      for (let i = 0; i < change.length; i++) change[i] += coords[k] * eigenface[i];
    }
    return change;
  }

  const scaleFor = (ovalHeight) => ovalHeight / (2 * oval.ry);

  function traceOval(ctx, x, y, ovalHeight) {
    const scale = scaleFor(ovalHeight);
    ctx.ellipse(x, y, oval.rx * scale * INSET, oval.ry * scale * INSET, 0, 0, TAU);
  }

  function draw(ctx, source, x, y, ovalHeight, { alpha = 1, outline = COLOR.ink } = {}) {
    const scale = scaleFor(ovalHeight);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    traceOval(ctx, x, y, ovalHeight);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, x - oval.x * scale, y - oval.y * scale, width * scale, height * scale);
    ctx.restore();
    stroke(ctx, { color: outline, alpha: 0.85 * alpha, width: 1.6 }, () => {
      traceOval(ctx, x, y, ovalHeight);
    });
  }

  function drawEmpty(ctx, x, y, ovalHeight, alpha) {
    stroke(ctx, { color: COLOR.ink, alpha, width: 1.2, dash: [5, 5] }, () => {
      traceOval(ctx, x, y, ovalHeight);
    });
  }

  function pointAt(x, y, ovalHeight, [px, py]) {
    const scale = scaleFor(ovalHeight);
    return [x + (px - oval.x) * scale, y + (py - oval.y) * scale];
  }

  return {
    aspect: oval.rx / oval.ry, picture, direction, changeOf, draw, drawEmpty, pointAt,
  };
}
