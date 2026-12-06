/* Stage 7 · where the photos come from: the camera, a file the reader chooses, and examples.
   Every photo becomes a <canvas>, which ../align.js and the figure both read.
   Nothing here sends anything anywhere: the photo stays in the browser. */
import { TEMPLATE, FACE_WIDTH, FACE_HEIGHT } from '../align.js';
import { seededRandom } from '../math.js';
import { pictureCanvas } from './s7-pictures.js';

/* A photo is scaled down to this many pixels on its longer side: plenty for a face, and small
   enough that cutting the face out again while the reader drags the eyes stays quick. */
const PHOTO_MAX_SIDE = 960;
const EXAMPLE_SCALE = 4;   // a face picture used as a photo is enlarged this many times

/* The image (anything a canvas can draw, width x height pixels) on a new canvas, scaled down
   to PHOTO_MAX_SIDE. */
function canvasOf(image, width, height) {
  const shrink = Math.min(1, PHOTO_MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * shrink));
  canvas.height = Math.max(1, Math.round(height * shrink));
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/* The photo in a file the reader chose: a Promise of a canvas, which rejects if the file is
   not an image the browser can read. */
export async function photoFromFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return canvasOf(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ---------- the camera ---------- */

/* The camera, shown in a <video> that is never put on the page (the figure draws its frames).
     open(facing)  a Promise: asks for the camera ('user': the one that faces the reader, shown
                   as in a mirror; 'environment': the one at the back) and starts it; true
                   once it runs, false if close() came first; rejects if there is no camera or
                   no permission
     close()       stops it, and gives the camera back
     isOn()        it runs and has a picture
     isMirrored()  its pictures are shown turned left to right
     snapshot()    the picture on show now, as a canvas, NOT turned: as other people see the
                   reader, and as the celebrities were photographed. A face and its mirror
                   image are two different points of face space, with other look-alikes. */
export function createCamera() {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  let stream = null;
  let mirrored = false;
  let openings = 0;   // counts open() and close(): an answer to an older open() is dropped

  function close() {
    openings++;
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
    }
    video.srcObject = null;
  }

  async function open(facing) {
    close();
    const opening = openings;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('no camera in this browser');
    }
    const asked = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false,
    });
    if (opening !== openings) {   // closed while the browser was asking
      for (const track of asked.getTracks()) track.stop();
      return false;
    }
    stream = asked;
    mirrored = facing === 'user';
    video.srcObject = stream;
    await video.play();
    return true;
  }

  return {
    video,
    open,
    close,
    isOn: () => stream !== null && video.videoWidth > 0,
    isMirrored: () => mirrored,
    snapshot: () => canvasOf(video, video.videoWidth, video.videoHeight),
  };
}

/* ---------- cutting out without eyes ---------- */

/* The largest box with the shape of a face picture in the middle of a photo of this size:
   what is cut out of a photo of something that is not a face. { x, y, width, height } */
export function middleBox(photoWidth, photoHeight) {
  const scale = Math.min(photoWidth / FACE_WIDTH, photoHeight / FACE_HEIGHT);
  const width = FACE_WIDTH * scale;
  const height = FACE_HEIGHT * scale;
  return { x: (photoWidth - width) / 2, y: (photoHeight - height) / 2, width, height };
}

/* The two points of a box where alignFace would put the eyes: giving them as the eyes cuts out
   exactly that box. */
export function eyesForBox(box) {
  const spot = ([x, y]) => [
    box.x + x * box.width / FACE_WIDTH,
    box.y + y * box.height / FACE_HEIGHT,
  ];
  return { left: spot(TEMPLATE.left), right: spot(TEMPLATE.right) };
}

/* ---------- examples ---------- */

/* A face picture of the data's size (faces: see ../faces.js) as a photo: enlarged, smoothed,
   with its eyes where every face picture has them. Returns { photo, eyes }. */
export function pictureAsPhoto(pixels, faces) {
  const photo = document.createElement('canvas');
  photo.width = faces.width * EXAMPLE_SCALE;
  photo.height = faces.height * EXAMPLE_SCALE;
  const context = photo.getContext('2d');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(pictureCanvas(pixels, faces.width, faces.height), 0, 0, photo.width,
    photo.height);
  const spot = ([x, y]) => [x * EXAMPLE_SCALE, y * EXAMPLE_SCALE];
  return { photo, eyes: { left: spot(faces.template.left), right: spot(faces.template.right) } };
}

/* A face picture turned upside down (the same pixels, in the reverse order). */
export function upsideDown(pixels) {
  return Float32Array.from(pixels).reverse();
}

/* TV static: every pixel a random grey. The same every time. */
export function staticPicture(width, height) {
  const random = seededRandom(7);
  return Float32Array.from({ length: width * height }, () => random());
}

/* A photo of a mug, drawn: a light wall, a darker table, and on it a mug with its handle,
   lit from the left. */
export function mugPhoto() {
  const width = 320;
  const height = 400;
  const photo = document.createElement('canvas');
  photo.width = width;
  photo.height = height;
  const ctx = photo.getContext('2d');

  const wall = ctx.createLinearGradient(0, 0, width, 0);
  wall.addColorStop(0, '#d8d4cc');
  wall.addColorStop(1, '#a9a49b');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#6f6253';
  ctx.fillRect(0, height * 0.68, width, height * 0.32);

  const left = 70;
  const right = 230;
  const top = 120;
  const bottom = 300;
  // the shadow on the table
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(175, bottom + 4, 110, 16, 0, 0, 2 * Math.PI);
  ctx.fill();
  // the handle
  ctx.strokeStyle = '#3e5a7a';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.ellipse(right, 205, 42, 48, 0, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // the body, lit from the left, with white stripes
  const body = ctx.createLinearGradient(left, 0, right, 0);
  body.addColorStop(0, '#7fa6cf');
  body.addColorStop(0.35, '#5b84b0');
  body.addColorStop(1, '#2c4560');
  ctx.save();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left + 6, bottom - 14);
  ctx.quadraticCurveTo((left + right) / 2, bottom + 10, right - 6, bottom - 14);
  ctx.lineTo(right, top);
  ctx.closePath();
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (let stripe = 0; stripe < 4; stripe++) ctx.fillRect(left, top + 30 + 38 * stripe, 160, 14);
  ctx.restore();
  // the rim, and the coffee seen through it
  ctx.fillStyle = '#9dbbdb';
  ctx.beginPath();
  ctx.ellipse((left + right) / 2, top, (right - left) / 2, 16, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = '#3b2a1e';
  ctx.beginPath();
  ctx.ellipse((left + right) / 2, top + 2, (right - left) / 2 - 9, 10, 0, 0, 2 * Math.PI);
  ctx.fill();
  return photo;
}
