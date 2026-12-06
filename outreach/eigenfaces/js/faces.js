/* The faces: the mean face, the eigenfaces, and where every person of Labeled Faces in the
   Wild sits among them. Read from data/faces.json and data/faces.bin, which
   tools/make_face_data.py builds (its top comment says how, and why each choice).

   A face picture is a Float32Array of width · height brightnesses (64 x 80, row by row from
   the top, 0 = black, 1 = white), cut out of a photo by align.js: grey, eyes on fixed spots.
   Before any comparison a face is NORMALIZED: inside a face-shaped ellipse its brightness and
   contrast are evened out (mean → level, standard deviation → contrast), and everything outside
   the ellipse becomes the flat grey level. The background says nothing about the person, and
   the lighting of a photo should not either. The mean face and the eigenfaces live in this
   normalized world; faceFrom gives pictures of it, which look like faces as they are.

   The coordinates of a face are K numbers (K = count = 200): how much of each eigenface it
   takes, after subtracting the mean face. Nothing of the visitor's photo is sent anywhere;
   pictureUrl only asks Wikipedia for the photo of a celebrity.

   loadFaces() reads the data the first time it is called and returns a Promise of an object
   with (all arrays shared: read them, do not write into them):
     width, height, count            64, 80, K
     template                        { left: [x, y], right: [x, y] }: the eye spots (align.js)
     mask                            Uint8Array(width · height): 1 inside the face ellipse
     mean                            Float32Array: the mean face (normalized)
     eigenface(k)                    Float32Array: eigenface k (0 … K - 1), unit length
     spread                          Float32Array(K): standard deviation of each coordinate
                                     over the people
     people                          [{ index, name, wiki, images, usable, coords }]:
                                     name "George W Bush"; wiki its English Wikipedia title, or
                                     '' (none, or its picture does not show the person); images
                                     how many photos coords averages; usable false when none of
                                     the person's photos was good enough (bad
                                     crop, sunglasses, …: such people never come out of
                                     nearest, neighbours or chain); coords Float32Array(K)
     normalized(pixels)              the face picture normalized (Float32Array)
     coordsOf(pixels)                coordinates of a face picture (Float32Array(K))
     faceFrom(coords, used = K)      mean + Σ_{k < used} coords[k] · eigenface(k), held in 0..1
     distanceFromFaceSpace(pixels)   length of what the eigenfaces cannot explain of a face;
                                     about.residual says how large it is for real faces
     nearest(coords, n = 1, { wikiOnly = false } = {})
                                     the n usable people most like coords, nearest first, as
                                     [{ index, person, distance }]; with wikiOnly, only people
                                     with a Wikipedia page whose picture shows them
     neighbours(index)               the 10 people most like person index (indices, nearest
                                     first); [] for an unusable person
     chain(fromCoords, toIndex)      a shortest path of look-alikes from a face to a person:
                                     [index, …, toIndex], starting at one of the 5 people most
                                     like fromCoords, each step to a neighbour (either way
                                     round); null if there is none
     mystery                         [{ index, person, coords }]: one photo of each of 12 well
                                     known people, left out of that person's average and of
                                     the eigenfaces ("guess who")
     directions                      { smile, glasses, beard, mouthOpen }: Float32Array(K) each,
                                     a step in coordinates that adds the feature (the average
                                     of photos with it minus that of photos without it)
     pixelPairs                      { a, b, correlation, values, far: { a, b, correlation,
                                     values } }: two neighbouring pixels a and b ([x, y]) of a
                                     cheek, and in far a forehead pixel and a corner pixel, in
                                     2000 real face pictures (not normalized); values is
                                     [[brightness at a, brightness at b], …], 0..1
     samples                         [{ index, person, name, wiki, pixels }]: real face
                                     pictures (not normalized) of 16 well known people
     about                           numbers about the data as a whole (photos, people, shares,
                                     residual range, how often nearest is right), with sources
     pictureUrl(person)              Promise of the URL of the person's Wikipedia picture, or
                                     null (person: an entry of people, or its index)

   Comparing two faces (nearest, neighbours, chain): each coordinate is divided by how much it
   changes between photos of the same person (metricScale), and the distance is
   1 - cos(angle between the two results): 0 for the same direction, 1 for unrelated faces.
   The build measured this way as the one that recognises people best without favouring the
   people with many photos (see the build's output).

   The files. faces.json is a header: sizes, normalization, the people as
   [name, wiki, images, usable], and arrays: { name: { offset, type, shape } }, where each array
   lies in faces.bin (little-endian; offsets are multiples of 4). The arrays:
     mean float32 [width·height]; eigenfaces int8 [K, width·height] and eigenfaceScale
     float32 [K] (eigenface k = eigenfaces[k] · eigenfaceScale[k], then made unit length
     again); spread float32 [K]; coords int8 [people, K] and coordScale float32 [K] (person
     p = coords[p] · coordScale); metricScale float32 [K]; neighbours uint16 [people, 10]
     (65535 = none); mystery float32 [12, K]; directions float32 [4, K]; pixelPairs uint8
     [2, 2000, 2] (brightness · 255; pair 0 near, 1 far); samples uint8 [16, width·height]
     (brightness · 255). */

const DATA = new URL('../data/', import.meta.url);
const SUMMARY_URL = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const CHAIN_STARTS = 5;   // chain may start at any of this many people most like the face

let loading = null;   // the Promise of the faces, from the first call

export function loadFaces() {
  if (!loading) {
    loading = readFaces();
    loading.catch(() => { loading = null; });   // a later call tries again
  }
  return loading;
}

async function fetchOk(name) {
  const response = await fetch(new URL(name, DATA));
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response;
}

const ARRAY_TYPES = {
  float32: Float32Array, int8: Int8Array, uint8: Uint8Array, uint16: Uint16Array,
};

async function readFaces() {
  const [header, buffer] = await Promise.all([
    fetchOk('faces.json').then((response) => response.json()),
    fetchOk('faces.bin').then((response) => response.arrayBuffer()),
  ]);
  const array = (name) => {
    const { offset, type, shape } = header.arrays[name];
    const length = shape.reduce((product, size) => product * size, 1);
    return new ARRAY_TYPES[type](buffer, offset, length);
  };

  const { width, height, count, level, contrast } = header;
  const size = width * height;

  // the face ellipse, as the build computes it
  const { cx, cy, rx, ry } = header.ellipse;
  const mask = new Uint8Array(size);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const dx = (i + 0.5 - cx) / rx;
      const dy = (j + 0.5 - cy) / ry;
      mask[j * width + i] = dx * dx + dy * dy <= 1 ? 1 : 0;
    }
  }

  // the eigenfaces, back from int8, one after the other in one array
  const mean = array('mean').slice();
  const basis = new Float32Array(count * size);
  const rows = array('eigenfaces');
  const rowScale = array('eigenfaceScale');
  for (let k = 0; k < count; k++) {
    let length = 0;
    for (let i = 0; i < size; i++) length += (rows[k * size + i] * rowScale[k]) ** 2;
    const factor = rowScale[k] / Math.sqrt(length);
    for (let i = 0; i < size; i++) basis[k * size + i] = rows[k * size + i] * factor;
  }
  const eigenface = (k) => basis.subarray(k * size, (k + 1) * size);

  // the people, and each person's coordinates scaled and made unit length for comparisons
  const metricScale = array('metricScale');
  const coordInts = array('coords');
  const coordScale = array('coordScale');
  const people = header.people.map(([name, wiki, images, usable], index) => {
    const coords = new Float32Array(count);
    for (let k = 0; k < count; k++) coords[k] = coordInts[index * count + k] * coordScale[k];
    return { index, name, wiki, images, usable: usable === 1, coords };
  });
  const directionsOfPeople = new Float32Array(people.length * count);
  people.forEach((person, index) => {
    directionsOfPeople.set(direction(person.coords), index * count);
  });

  /* coords scaled by metricScale and made unit length */
  function direction(coords) {
    const result = new Float32Array(count);
    let length = 0;
    for (let k = 0; k < count; k++) {
      result[k] = coords[k] * metricScale[k];
      length += result[k] * result[k];
    }
    length = Math.sqrt(length) || 1;
    for (let k = 0; k < count; k++) result[k] /= length;
    return result;
  }

  /* ---------- a face picture and its coordinates ---------- */

  function normalized(pixels) {
    let sum = 0;
    let inside = 0;
    for (let i = 0; i < size; i++) {
      if (mask[i]) {
        sum += pixels[i];
        inside++;
      }
    }
    const average = sum / inside;
    let squares = 0;
    for (let i = 0; i < size; i++) {
      if (mask[i]) squares += (pixels[i] - average) ** 2;
    }
    const deviation = Math.sqrt(squares / inside);
    const result = new Float32Array(size).fill(level);
    if (deviation > 0) {
      for (let i = 0; i < size; i++) {
        if (mask[i]) result[i] = level + contrast * (pixels[i] - average) / deviation;
      }
    }
    return result;
  }

  /* the normalized face minus the mean face (Float64Array) */
  function centred(pixels) {
    const face = normalized(pixels);
    const result = new Float64Array(size);
    for (let i = 0; i < size; i++) result[i] = face[i] - mean[i];
    return result;
  }

  function project(face) {
    const coords = new Float32Array(count);
    for (let k = 0; k < count; k++) {
      let sum = 0;
      const start = k * size;
      for (let i = 0; i < size; i++) sum += face[i] * basis[start + i];
      coords[k] = sum;
    }
    return coords;
  }

  function coordsOf(pixels) {
    return project(centred(pixels));
  }

  function faceFrom(coords, used = count) {
    const picture = new Float32Array(size);
    const sums = Float64Array.from(mean);
    for (let k = 0; k < Math.min(used, count); k++) {
      const amount = coords[k];
      if (amount === 0) continue;
      const start = k * size;
      for (let i = 0; i < size; i++) sums[i] += amount * basis[start + i];
    }
    for (let i = 0; i < size; i++) picture[i] = Math.min(1, Math.max(0, sums[i]));
    return picture;
  }

  function distanceFromFaceSpace(pixels) {
    const face = centred(pixels);
    const coords = project(face);
    for (let k = 0; k < count; k++) {
      const start = k * size;
      for (let i = 0; i < size; i++) face[i] -= coords[k] * basis[start + i];
    }
    let squares = 0;
    for (let i = 0; i < size; i++) squares += face[i] * face[i];
    return Math.sqrt(squares);
  }

  /* ---------- who looks like whom ---------- */

  function nearest(coords, n = 1, { wikiOnly = false } = {}) {
    const asked = direction(coords);
    const found = [];   // the best so far, nearest first
    for (const person of people) {
      if (!person.usable || (wikiOnly && !person.wiki)) continue;
      let similarity = 0;
      const start = person.index * count;
      for (let k = 0; k < count; k++) similarity += asked[k] * directionsOfPeople[start + k];
      const distance = 1 - similarity;
      if (found.length === n && distance >= found[n - 1].distance) continue;
      let place = found.length;
      while (place > 0 && found[place - 1].distance > distance) place--;
      found.splice(place, 0, { index: person.index, person, distance });
      if (found.length > n) found.pop();
    }
    return found;
  }

  const neighbourCount = header.neighbourCount;
  const neighbourTable = array('neighbours');
  function neighbours(index) {
    const result = [];
    for (let r = 0; r < neighbourCount; r++) {
      const other = neighbourTable[index * neighbourCount + r];
      if (other !== 65535) result.push(other);
    }
    return result;
  }

  let links = null;   // links[i]: the people linked to person i, either way round
  function linksOf(index) {
    if (!links) {
      const sets = people.map(() => new Set());
      people.forEach((person) => {
        for (const other of neighbours(person.index)) {
          sets[person.index].add(other);
          sets[other].add(person.index);
        }
      });
      links = sets.map((set) => [...set]);
    }
    return links[index];
  }

  function chain(fromCoords, toIndex) {
    if (!people[toIndex] || !people[toIndex].usable) return null;
    // breadth first from the people most like the face, the most alike first
    const cameFrom = new Map();
    const queue = [];
    for (const { index } of nearest(fromCoords, CHAIN_STARTS)) {
      cameFrom.set(index, -1);
      queue.push(index);
    }
    for (let head = 0; head < queue.length; head++) {
      const person = queue[head];
      if (person === toIndex) {
        const path = [];
        for (let step = person; step !== -1; step = cameFrom.get(step)) path.unshift(step);
        return path;
      }
      for (const other of linksOf(person)) {
        if (!cameFrom.has(other)) {
          cameFrom.set(other, person);
          queue.push(other);
        }
      }
    }
    return null;
  }

  /* ---------- the extras ---------- */

  const mysteryCoords = array('mystery');
  const mystery = header.mystery.map(({ person }, row) => ({
    index: person,
    person: people[person],
    coords: mysteryCoords.slice(row * count, (row + 1) * count),
  }));

  const directionRows = array('directions');
  const directions = {};
  header.directions.forEach((name, row) => {
    directions[name] = directionRows.slice(row * count, (row + 1) * count);
  });

  const pairBytes = array('pixelPairs');
  const pairCount = header.pixelPairs.count;
  const pairValues = (pair) => {
    const values = [];
    for (let face = 0; face < pairCount; face++) {
      const at = (pair * pairCount + face) * 2;
      values.push([pairBytes[at] / 255, pairBytes[at + 1] / 255]);
    }
    return values;
  };
  const { near, far } = header.pixelPairs;
  const pixelPairs = {
    a: near.a, b: near.b, correlation: near.correlation, values: pairValues(0),
    far: { a: far.a, b: far.b, correlation: far.correlation, values: pairValues(1) },
  };

  const sampleBytes = array('samples');
  const samples = header.samples.map(({ person }, row) => {
    const pixels = new Float32Array(size);
    for (let i = 0; i < size; i++) pixels[i] = sampleBytes[row * size + i] / 255;
    const { name, wiki } = people[person];
    return { index: person, person: people[person], name, wiki, pixels };
  });

  const pictures = new Map();   // Wikipedia title → Promise of its picture's URL
  function pictureUrl(person) {
    const entry = typeof person === 'number' ? people[person] : person;
    const title = entry && entry.wiki;
    if (!title) return Promise.resolve(null);
    if (!pictures.has(title)) {
      const asking = fetch(SUMMARY_URL + encodeURIComponent(title))
        .then((response) => (response.ok ? response.json() : null))
        .then((page) => (page && page.thumbnail ? page.thumbnail.source : null))
        .catch(() => {
          pictures.delete(title);   // no network now: ask again next time
          return null;
        });
      pictures.set(title, asking);
    }
    return pictures.get(title);
  }

  return {
    width, height, count,
    template: header.template,
    mask, mean, eigenface,
    spread: array('spread').slice(),
    people,
    normalized, coordsOf, faceFrom, distanceFromFaceSpace,
    nearest, neighbours, chain,
    mystery, directions, pixelPairs, samples,
    about: header.about,
    pictureUrl,
  };
}
