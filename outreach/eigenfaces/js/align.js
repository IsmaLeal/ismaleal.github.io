/* Finding the eyes in a photo, and cutting the face out of it exactly as the faces of data/
   were cut out of their photos.

   A face is only comparable with the data's faces (faces.js: coordsOf, nearest, …) if it was
   cut out the same way: same eye positions, same size, same grey. tools/make_face_data.py
   does it in Python for the 13233 photos; this file does it in the browser, step for step:
     findEyes(image)                        the two eye centres, found by MediaPipe's face
                                            landmarker (the same model the build used)
     alignFace(image, eyes, width, height)  the face picture: a turned, scaled and shifted
                                            grey copy of the photo with the eyes on TEMPLATE
   The visitor's photo never leaves the browser. The landmarker runs here; only its code
   (jsdelivr) and its model (Google's storage) are downloaded, once, on the first findEyes.

   An image is anything a canvas can draw: an <img>, a <video> (its current frame), a <canvas>
   or an ImageBitmap. For a video, draw the frame on a canvas first and give that canvas to both
   functions, or they may see two different frames.
   Points are [x, y] in the image's own pixels (an <img>'s natural size, a <video>'s video
   size), x to the right and y down, pixel (i, j) covering x from i to i + 1 and y from j to
   j + 1: the centre of the top left pixel is [0.5, 0.5].
   Eyes are { left, right }, two points: left is the eye on the LEFT OF THE PICTURE (the
   person's right eye, unless the photo is mirrored). Eyes placed by hand work the same way. */

export const FACE_WIDTH = 64;    // the data's face pictures, in pixels
export const FACE_HEIGHT = 80;

/* Where the eye centres go in a FACE_WIDTH x FACE_HEIGHT picture (same coordinates as above).
   A picture of another size gets them at the same fractions of its width and height. */
export const TEMPLATE = { left: [20, 28], right: [44, 28] };

const GRAY = [0.299, 0.587, 0.114];   // brightness = (0.299 R + 0.587 G + 0.114 B) / 255

const VISION_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/'
  + 'face_landmarker/float16/1/face_landmarker.task';
const LEFT_EYE_CORNERS = [33, 133];    // landmarks at the corners of the eye on the left
const RIGHT_EYE_CORNERS = [362, 263];  // … and of the eye on the right

const MAX_SIDE = 4096;   // larger images are scaled down first: phones refuse larger canvases

/* ---------- the photo's pixels ---------- */

function sizeOf(image) {
  if (typeof HTMLVideoElement !== 'undefined' && image instanceof HTMLVideoElement) {
    return [image.videoWidth, image.videoHeight];
  }
  if (typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement) {
    return [image.naturalWidth, image.naturalHeight];
  }
  return [image.width, image.height];
}

/* The image drawn on a new canvas, at its own size unless that is larger than MAX_SIDE.
   Returns { canvas, context, scaleX, scaleY }: a point [x, y] of the image is the point
   [x · scaleX, y · scaleY] of the canvas. */
function drawOnCanvas(image) {
  const [width, height] = sizeOf(image);
  if (!width || !height) throw new Error('the image has no pixels (not loaded yet?)');
  const shrink = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * shrink));
  canvas.height = Math.max(1, Math.round(height * shrink));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { canvas, context, scaleX: canvas.width / width, scaleY: canvas.height / height };
}

/* ---------- the eyes ---------- */

let landmarker = null;   // a Promise of MediaPipe's FaceLandmarker, made by the first findEyes

function startLandmarker() {
  if (!landmarker) {
    landmarker = (async () => {
      const vision = await import(`${VISION_URL}/vision_bundle.mjs`);
      const files = await vision.FilesetResolver.forVisionTasks(`${VISION_URL}/wasm`);
      // on the processor, as in the Python build (the graphics card gives slightly other points)
      return vision.FaceLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
        runningMode: 'IMAGE',
        numFaces: 4,
      });
    })();
    landmarker.catch(() => { landmarker = null; });   // a later call tries again
  }
  return landmarker;
}

/* Starts downloading the landmarker without waiting for it, so that the first findEyes is
   quick. Returns the same Promise findEyes waits for (it rejects if the download fails). */
export function prepareEyes() {
  return startLandmarker();
}

/* The eye centres of the largest face in the image, as { left, right } (see the top of this
   file), or null when the landmarker finds no face. The centre of an eye is the midpoint of its
   two corners, exactly as in the build. (The build, on LFW photos, takes the face nearest the
   middle of the photo instead of the largest: LFW centres the person it names.) */
export async function findEyes(image) {
  const { canvas, scaleX, scaleY } = drawOnCanvas(image);   // now, before the video moves on
  const model = await startLandmarker();
  const found = model.detect(canvas);
  let best = null;
  let bestGap = 0;
  for (const marks of found.faceLandmarks) {
    const centre = ([a, b]) => [
      (marks[a].x + marks[b].x) / 2 * canvas.width / scaleX,
      (marks[a].y + marks[b].y) / 2 * canvas.height / scaleY,
    ];
    const left = centre(LEFT_EYE_CORNERS);
    const right = centre(RIGHT_EYE_CORNERS);
    const gap = Math.hypot(right[0] - left[0], right[1] - left[1]);
    if (gap > bestGap) {
      best = { left, right };
      bestGap = gap;
    }
  }
  return best;
}

/* ---------- cutting the face out ---------- */

/* The face picture: Float32Array(width · height), row by row from the top, brightness 0..1.
   It is the image turned, scaled and shifted (a similarity transform) so that the eyes land on
   TEMPLATE, in grey. Each pixel of the picture averages n x n points spread evenly over it, n
   being the scale of the transform rounded up (so that every photo pixel under it counts); each
   point is a bilinear mix of the 4 photo pixels around it, the edge pixels of the photo
   repeated beyond its border. */
export function alignFace(image, eyes, width = FACE_WIDTH, height = FACE_HEIGHT) {
  const { canvas, context, scaleX, scaleY } = drawOnCanvas(image);
  const columns = canvas.width;
  const rows = canvas.height;
  const rgba = context.getImageData(0, 0, columns, rows).data;
  const photo = new Float64Array(columns * rows);
  for (let i = 0, p = 0; i < photo.length; i++, p += 4) {
    photo[i] = (GRAY[0] * rgba[p] + GRAY[1] * rgba[p + 1] + GRAY[2] * rgba[p + 2]) / 255;
  }

  const leftX = eyes.left[0] * scaleX;
  const leftY = eyes.left[1] * scaleY;
  const homeLeftX = TEMPLATE.left[0] * width / FACE_WIDTH;
  const homeLeftY = TEMPLATE.left[1] * height / FACE_HEIGHT;
  const homeRightX = TEMPLATE.right[0] * width / FACE_WIDTH;
  const homeRightY = TEMPLATE.right[1] * height / FACE_HEIGHT;
  // the transform, as a complex number z: photo point = left eye + z · (picture point - home)
  const [zoomReal, zoomImag] = divideComplex(
    eyes.right[0] * scaleX - leftX, eyes.right[1] * scaleY - leftY,
    homeRightX - homeLeftX, homeRightY - homeLeftY);
  const n = Math.max(1, Math.ceil(Math.hypot(zoomReal, zoomImag)));

  const sample = (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const tx = x - x0;
    const ty = y - y0;
    const xa = Math.min(Math.max(x0, 0), columns - 1);
    const xb = Math.min(Math.max(x0 + 1, 0), columns - 1);
    const ya = Math.min(Math.max(y0, 0), rows - 1) * columns;
    const yb = Math.min(Math.max(y0 + 1, 0), rows - 1) * columns;
    return (photo[ya + xa] * (1 - tx) + photo[ya + xb] * tx) * (1 - ty)
      + (photo[yb + xa] * (1 - tx) + photo[yb + xb] * tx) * ty;
  };

  const picture = new Float32Array(width * height);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      let sum = 0;
      for (let b = 0; b < n; b++) {
        const v = (j + (b + 0.5) / n) - homeLeftY;
        for (let a = 0; a < n; a++) {
          const u = (i + (a + 0.5) / n) - homeLeftX;
          // the - 0.5 turns a position into an index: the centre of pixel i is at i + 0.5
          sum += sample(leftX + zoomReal * u - zoomImag * v - 0.5,
            leftY + zoomImag * u + zoomReal * v - 0.5);
        }
      }
      picture[j * width + i] = sum / (n * n);
    }
  }
  return picture;
}

/* (a + b i) / (c + d i), computed as Python computes it, so that both give the same digits. */
function divideComplex(a, b, c, d) {
  if (Math.abs(c) >= Math.abs(d)) {
    const ratio = d / c;
    const denominator = c + d * ratio;
    return [(a + b * ratio) / denominator, (b - a * ratio) / denominator];
  }
  const ratio = c / d;
  const denominator = c * ratio + d;
  return [(a * ratio + b) / denominator, (b * ratio - a) / denominator];
}
