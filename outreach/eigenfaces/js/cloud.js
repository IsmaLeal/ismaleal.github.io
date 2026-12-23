/* The cloud of faces, for real: every person of the data at their point of face space, drawn as
   a small oval portrait that always looks at the reader. Used by the title and by stages 5 and 9.

   A face has 200 numbers and a drawing has room for 3: the TRIO, the three coordinates (see
   faces.js) that give the place. At the start they are the first three, the longest sides of
   the cloud. Distances along the three are to one scale, so the cloud has its true shape.
   Stage 5 also places the faces by something else: the brightness of three dots (setSpots).

   Drawn with WebGL 2: one oval per person, all in one call. The portraits are painted here from
   the coordinates, a few milliseconds per frame, so that the page never stops: until its portrait
   is ready, a person is a dot, and the dots open into faces one after another.

     createCloud(canvas)     null if the browser has no WebGL 2; otherwise an object with
       useFaces(faces)       the data, once loaded
       camera                { turn, target, distance, lift }: turn is a quaternion
                             [x, y, z, w], target the point of the cloud in the middle of the
                             picture, or `lift` of the height above the middle
       draw(dt, look)        a frame; look: { size, light, dim, clear } = the height of a face in the
                             units of the cloud, how bright the cloud is, 0 to 1, and how bright
                             the people with no mark are; those nearer the camera than
                             `clear` are not drawn, so that they hide nobody with a mark
       progress()            how many of the portraits are painted, 0 to 1
       setTrio(trio, scale)  the cloud glides to the places that three other coordinates give,
                             enlarged `scale` times
       setSpots(spot)        the cloud glides to the places that spot(coords) → [x, y, z] gives
                             for the coordinates of each face
       setYou(face)          one more face (you.js), or null for none
       setMarks(marks)       Map: person index or YOU → a colour of MARKS: a ring round the face
       placeOf(who)          where a person index or YOU is now, [x, y, z]
       project(place)        where a place is on the canvas: { x, y, depth, unit }, unit being
                             the px of one unit of the cloud there; null behind the camera
       pick(x, y, size, clear)   who is at a point of the canvas: a person index, YOU or null */
import { clamp, seededRandom, smoothStep } from './math.js';

export const YOU = -1;
export const MARKS = { gold: 1, pink: 2, green: 3 };

const TILE_WIDTH = 32;       // a portrait: half the size of a face picture of the data
const TILE_HEIGHT = 40;
const TILES_ACROSS = 64;     // the portraits lie in one texture, this many in a row
const TILE_NUMBERS = 120;    // the first 120 numbers of a face are enough at this size
const PAINT_MS = 5;          // per frame, for painting portraits
const OPENING = 260;         // the last this many portraits painted are still opening
const OPEN_PER_SECOND = 2400;
const GLIDE_SECONDS = 2.2;   // from the places of one trio to those of the next
const FOCAL = 2.1;           // how long the lens is: the larger, the flatter the picture
const NEAREST = 0.35;        // a face nearer the camera than this is not drawn

/* ---------- the portraits, shared by every cloud of the page ---------- */

let portraits = null;

function portraitsOf(faces) {
  if (portraits) return portraits;
  const { width, height } = faces;
  const size = TILE_WIDTH * TILE_HEIGHT;
  const numbers = Math.min(TILE_NUMBERS, faces.count);

  /* a picture of the data at half its size: each pixel the average of four */
  const halved = (picture) => {
    const small = new Float32Array(size);
    for (let y = 0; y < TILE_HEIGHT; y++) {
      for (let x = 0; x < TILE_WIDTH; x++) {
        const at = 2 * y * width + 2 * x;
        small[y * TILE_WIDTH + x] = (picture[at] + picture[at + 1] + picture[at + width]
          + picture[at + width + 1]) / 4;
      }
    }
    return small;
  };
  if (width !== 2 * TILE_WIDTH || height !== 2 * TILE_HEIGHT) throw new Error('unexpected size');
  const mean = halved(faces.mean);
  const basis = Array.from({ length: numbers }, (_, k) => halved(faces.eigenface(k)));

  // shuffled, so that the faces open all over the cloud and not in the order of the alphabet
  const people = faces.people.filter((person) => person.usable);
  const random = seededRandom(7);
  for (let i = people.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [people[i], people[j]] = [people[j], people[i]];
  }
  const rankOf = new Map(people.map((person, rank) => [person.index, rank]));

  const rows = Math.ceil((people.length + 1) / TILES_ACROSS);   // + 1: the reader's
  const texels = new Uint8Array(rows * TILES_ACROSS * size);
  const sums = new Float32Array(size);
  let painted = 0;

  function write(rank, picture) {
    const left = (rank % TILES_ACROSS) * TILE_WIDTH;
    const top = Math.floor(rank / TILES_ACROSS) * TILE_HEIGHT;
    for (let y = 0; y < TILE_HEIGHT; y++) {
      const start = (top + y) * TILES_ACROSS * TILE_WIDTH + left;
      for (let x = 0; x < TILE_WIDTH; x++) {
        texels[start + x] = 255 * clamp(picture[y * TILE_WIDTH + x], 0, 1);
      }
    }
  }

  function paint() {
    const until = performance.now() + PAINT_MS;
    while (painted < people.length && performance.now() < until) {
      const { coords } = people[painted];
      sums.set(mean);
      for (let k = 0; k < numbers; k++) {
        const amount = coords[k];
        const row = basis[k];
        for (let i = 0; i < size; i++) sums[i] += amount * row[i];
      }
      write(painted, sums);
      painted++;
    }
  }

  portraits = {
    people, rankOf, rows, texels, paint, painted: () => painted,
    writeYou: (picture) => write(people.length, halved(picture)),
  };
  return portraits;
}

/* ---------- turns, as quaternions [x, y, z, w] ---------- */

export function turnAbout([x, y, z], angle) {
  const s = Math.sin(angle / 2);
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
}

/* the turn b, then the turn a */
export function combine([ax, ay, az, aw], [bx, by, bz, bw]) {
  const q = [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
  const length = Math.hypot(...q);
  return q.map((value) => value / length);
}

/* `share` of the way from the turn a to the turn b, the short way round */
export function between(a, b, share) {
  const sign = a.reduce((sum, value, i) => sum + value * b[i], 0) < 0 ? -1 : 1;
  const q = a.map((value, i) => value * (1 - share) + sign * b[i] * share);
  const length = Math.hypot(...q);
  return q.map((value) => value / length);
}

function matrixOf([x, y, z, w]) {
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y),
  ];
}

/* ---------- the shaders ---------- */

const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 corner;     // of the portrait, -1 to 1
layout(location = 1) in vec3 from;       // the place before the glide …
layout(location = 2) in vec3 to;         // … and after it
layout(location = 3) in float mark;
uniform mat3 turn;
uniform vec3 target;
uniform float distance, glide, size, painted, opening, you, lift, clear;
uniform vec2 lens;                       // the focal length, over the shape of the canvas
uniform vec2 atlas;                      // portraits across and down
out vec2 at;
out vec2 tile;
flat out float ring;
flat out float open;
out float depth;
void main() {
  float rank = float(gl_InstanceID);
  bool isYou = rank == you;
  open = isYou ? 1.0 : clamp((painted - rank) / opening, 0.0, 1.0);
  vec3 eye = turn * (mix(from, to, glide) - target);
  eye.z -= distance;
  depth = -eye.z;
  float half_ = size * 0.5 * mix(0.13, 1.0, open) * (mark > 0.0 ? 1.35 : 1.0);
  eye.xy += corner * half_ * vec2(${(TILE_WIDTH / TILE_HEIGHT).toFixed(3)}, 1.0);
  at = corner;
  tile = (vec2(mod(rank, atlas.x), floor(rank / atlas.x))
    + 0.5 + corner * vec2(0.5, -0.5) * 0.83) / atlas;    // 0.83: the face's oval in its picture
  ring = mark;
  float near = ${NEAREST.toFixed(2)}, far = 80.0;
  gl_Position = depth < max(near, mark > 0.0 ? 0.0 : clear) ? vec4(2.0, 2.0, 2.0, 1.0)
    : vec4(eye.x * lens.x, eye.y * lens.y + lift * depth,
      (far + near) / (far - near) * depth - 2.0 * far * near / (far - near), depth);
  // the people with a mark, in front of everybody else
  if (mark > 0.0) gl_Position.z = 0.05 * gl_Position.z - 0.95 * gl_Position.w;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at;
in vec2 tile;
flat in float ring;
flat in float open;
in float depth;
uniform sampler2D portraits;
uniform float light, dim, distance, reach;
uniform vec3 night, dark, cream, rings[4];
out vec4 colour;
void main() {
  float radius = length(at);
  float soft = fwidth(radius);
  float inside = 1.0 - smoothstep(1.0 - 1.5 * soft, 1.0, radius);
  if (inside < 0.05) discard;
  vec3 face = mix(dark, cream, clamp((texture(portraits, tile).r - 0.12) * 1.25, 0.0, 1.0));
  vec3 shown = mix(cream, face, smoothstep(0.0, 0.35, open));
  float haze = clamp((depth - distance + reach) / (2.0 * reach), 0.0, 1.0);
  float seen = light * mix(1.0, 0.16, haze) * (ring > 0.0 ? 1.0 : dim);
  if (ring > 0.0) {
    seen = 1.0;
    shown = mix(shown, rings[int(ring)], smoothstep(0.86 - soft, 0.86, radius));
  }
  colour = vec4(mix(night, shown, seen), inside);
}`;

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

/* ---------- a cloud ---------- */

export function createCloud(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;

  const camera = { turn: [0, 0, 0, 1], target: [0, 0, 0], distance: 13, lift: 0 };
  let shared = null;        // the portraits (portraitsOf)
  let count = 0;            // the people; the reader's face is one more, the last
  let faces = null;
  let from = null;          // Float32Array: the places before the glide, 3 per person
  let to = null;            // … and after it
  let marks = null;         // Float32Array: the ring of each
  let glide = 1;            // how far the glide has got, 0 to 1
  let spot = (coords) => [coords[0], coords[1], coords[2]];   // the place of a face, from its coordinates
  let youFace = null;
  let gpu = null;           // what lives on the graphics card
  let rowsSent = 0;         // rows of portraits that the graphics card has
  let sentWhole = false;
  let opened = 0;           // the portraits up to here are open, or opening
  let stale = { places: true, marks: true, you: false };
  let width = 1;
  let height = 1;

  /* ---------- the graphics card ---------- */

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  function prepare() {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    gl.useProgram(program);
    const places = new Map();
    const uniform = (name) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
      return places.get(name);
    };

    const attribute = (location, parts, perPerson) => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, parts, gl.FLOAT, false, 0, 0);
      if (perPerson) gl.vertexAttribDivisor(location, 1);
      return buffer;
    };
    gl.bindVertexArray(gl.createVertexArray());
    attribute(0, 2, false);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const buffers = {
      from: attribute(1, 3, true), to: attribute(2, 3, true), marks: attribute(3, 1, true),
    };

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, TILES_ACROSS * TILE_WIDTH, shared.rows * TILE_HEIGHT, 0,
      gl.RED, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

    gl.enable(gl.DEPTH_TEST);
    // the soft edge of an oval, with no need to draw the far ones first
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.uniform3fv(uniform('night'), rgb('#002147'));
    gl.uniform3fv(uniform('dark'), rgb('#080A12'));
    gl.uniform3fv(uniform('cream'), rgb('#F4EFE6'));
    gl.uniform3fv(uniform('rings'),
      ['#F4EFE6', '#CDC87A', '#FEAC9E', '#9BD69C'].flatMap(rgb));
    gpu = { uniform, buffers };
    rowsSent = 0;
    sentWhole = false;
    stale = { places: true, marks: true, you: youFace !== null };
  }

  function sendRows(first, last) {
    const rowTexels = TILES_ACROSS * TILE_WIDTH * TILE_HEIGHT;
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, first * TILE_HEIGHT, TILES_ACROSS * TILE_WIDTH,
      (last - first) * TILE_HEIGHT, gl.RED, gl.UNSIGNED_BYTE,
      shared.texels.subarray(first * rowTexels, last * rowTexels));
  }

  function sendPortraits() {
    const whole = shared.painted() === count;
    const rows = whole ? shared.rows : Math.floor(shared.painted() / TILES_ACROSS);
    if (rows > rowsSent) {
      sendRows(rowsSent, rows);
      rowsSent = rows;
    }
    let smooth = false;
    if (stale.you) {
      sendRows(shared.rows - 1, shared.rows);   // the reader's portrait is the last one
      stale.you = false;
      smooth = sentWhole;
    }
    if (whole && !sentWhole) {
      // smaller copies of the portraits, so that the far ones do not flicker
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3);
      sentWhole = true;
      smooth = true;
    }
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
  }

  function sendPlaces() {
    if (stale.places) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gpu.buffers.from);
      gl.bufferData(gl.ARRAY_BUFFER, from, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, gpu.buffers.to);
      gl.bufferData(gl.ARRAY_BUFFER, to, gl.DYNAMIC_DRAW);
      stale.places = false;
    }
    if (stale.marks) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gpu.buffers.marks);
      gl.bufferData(gl.ARRAY_BUFFER, marks, gl.DYNAMIC_DRAW);
      stale.marks = false;
    }
  }

  // a phone may take the graphics card back while the page is hidden
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    gpu = null;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (faces) prepare();
  });

  /* ---------- places ---------- */

  const rankOf = (who) => (who === YOU ? count : shared.rankOf.get(who));

  function writePlace(rank, coords) {
    spot(coords).forEach((value, axis) => { to[3 * rank + axis] = value; });
  }

  function placeAt(rank) {
    const share = smoothStep(glide);
    return [0, 1, 2].map((axis) => {
      const start = from[3 * rank + axis];
      return start + (to[3 * rank + axis] - start) * share;
    });
  }

  function useFaces(loaded) {
    faces = loaded;
    shared = portraitsOf(faces);
    count = shared.people.length;
    to = new Float32Array(3 * (count + 1));
    marks = new Float32Array(count + 1);
    shared.people.forEach((person, rank) => writePlace(rank, person.coords));
    from = to.slice();
    prepare();
  }

  function setSpots(newSpot) {
    for (let rank = 0; rank <= count; rank++) {
      placeAt(rank).forEach((value, axis) => { from[3 * rank + axis] = value; });
    }
    spot = newSpot;
    shared.people.forEach((person, rank) => writePlace(rank, person.coords));
    if (youFace) writePlace(count, youFace.coords);
    glide = 0;
    stale.places = true;
  }

  function setTrio(trio, scale = 1) {
    setSpots((coords) => trio.map((k) => coords[k] * scale));
  }

  function setYou(face) {
    youFace = face;
    if (!face) return;
    writePlace(count, face.coords);
    for (let axis = 0; axis < 3; axis++) from[3 * count + axis] = to[3 * count + axis];
    shared.writeYou(face.normalized);
    stale.places = true;
    stale.you = true;
  }

  function setMarks(wanted) {
    marks.fill(0);
    for (const [who, mark] of wanted) marks[rankOf(who)] = mark;
    stale.marks = true;
  }

  /* ---------- the picture ---------- */

  /* px of one unit of the cloud at a distance of 1: the shorter side of the canvas counts, so
     that the whole cloud fits an upright phone too */
  function lensPixels() {
    return FOCAL * Math.min(width, height * 1.25) / 2;
  }

  function project([x, y, z]) {
    const m = matrixOf(camera.turn);
    const [px, py, pz] = [x - camera.target[0], y - camera.target[1], z - camera.target[2]];
    const depth = camera.distance - (m[6] * px + m[7] * py + m[8] * pz);
    if (depth < NEAREST) return null;
    const unit = lensPixels() / depth;
    return {
      x: width / 2 + (m[0] * px + m[1] * py + m[2] * pz) * unit,
      y: height * (1 - camera.lift) / 2 - (m[3] * px + m[4] * py + m[5] * pz) * unit,
      depth,
      unit,
    };
  }

  function pick(x, y, size, clear = 0) {
    let found = null;
    let nearest = Infinity;
    for (let rank = 0; rank < count + (youFace ? 1 : 0); rank++) {
      const spot = project(placeAt(rank));
      if (!spot || (spot.depth < clear && !marks[rank])) continue;
      const half = Math.max(size * spot.unit / 2 * (marks[rank] ? 1.35 : 1), 5);
      const inOval = ((x - spot.x) / (0.8 * half)) ** 2 + ((y - spot.y) / half) ** 2 <= 1;
      const order = spot.depth - (marks[rank] ? 1000 : 0);   // marked people are in front
      if (inOval && order < nearest) {
        nearest = order;
        found = rank === count ? YOU : shared.people[rank].index;
      }
    }
    return found;
  }

  function fit() {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  new ResizeObserver(fit).observe(canvas);
  fit();

  function draw(dt, { size = 0.34, light = 1, dim = 1, clear = 0 } = {}) {
    if (!faces) return;
    glide = Math.min(1, glide + dt / GLIDE_SECONDS);
    shared.paint();
    if (!gpu) return;
    sendPortraits();
    sendPlaces();
    const ready = sentWhole ? count + OPENING : rowsSent * TILES_ACROSS;
    opened = Math.min(ready, opened + OPEN_PER_SECOND * dt);
    const { uniform } = gpu;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(uniform('turn'), true, matrixOf(camera.turn));
    gl.uniform3fv(uniform('target'), camera.target);
    gl.uniform1f(uniform('distance'), camera.distance);
    gl.uniform1f(uniform('reach'), Math.min(6, 1.5 + camera.distance * 0.4));
    gl.uniform1f(uniform('glide'), smoothStep(glide));
    gl.uniform1f(uniform('size'), size);
    gl.uniform1f(uniform('light'), light);
    gl.uniform1f(uniform('dim'), dim);
    gl.uniform1f(uniform('clear'), clear);
    gl.uniform1f(uniform('lift'), camera.lift);
    gl.uniform1f(uniform('painted'), opened);
    gl.uniform1f(uniform('opening'), OPENING);
    gl.uniform1f(uniform('you'), count);
    gl.uniform2f(uniform('lens'), 2 * lensPixels() / width, 2 * lensPixels() / height);
    gl.uniform2f(uniform('atlas'), TILES_ACROSS, shared.rows);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count + (youFace ? 1 : 0));
  }

  return {
    camera, useFaces, draw, setTrio, setSpots, setYou, setMarks, project, pick,
    placeOf: (who) => placeAt(rankOf(who)),
    progress: () => (shared ? shared.painted() / count : 0),
    people: () => shared.people,
  };
}
