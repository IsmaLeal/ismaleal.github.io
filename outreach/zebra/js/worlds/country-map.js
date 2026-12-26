/* The map under the slime mould in the last part of stage 6, faint: the land of a country a little
   lighter than the sea, the coasts, the main railway lines and the largest cities (data and sources:
   spain.js, netherlands.js). It has a canvas of its own, #map, under #world, and is drawn again only
   when something changes; the names of the cities go on the canvas over everything (drawNames).
   It also tells the mould where the land is: sea() closes every cell of its grid that is not land.
   In the steps with mountains it also shows the relief of the country (data and sources:
   spain-relief.js, netherlands-relief.js), flat, as bands of colour, and in faint green the mould's
   network of before, without mountains (ghost); heightAt() gives the mould the height of the ground. */

const ROOM = 0.94;               // of the width of the figure, at most
const KEY_ROOM = 26;             // px, kept free under the map for the key of the relief
const DOTS_ROOM = 20;            // px, at the right edge of the window: the dots of the stages
const INK = '244, 239, 230';     // the ink of the page (../../../outreach.css)
const RAIL = '225, 175, 237';    // its violet
const FONT = '"Berenis ADF Pro", Georgia, serif';
const GREEN = '155, 214, 156';   // its green
const BAND = 400;                // metres from one band of colour of the relief to the next
const BANDS = 5;                 // the highest band: from 2000 m up
const tint = (band) => 0.05 + 0.09 * band;   // how much each band of the relief shows
const SHARPER = 6;               // the picture of the relief has this many pixels per point of its grid, across and down

function addTo(path, points) {
  path.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
}

/* The relief as a picture, one pixel per 1/SHARPER of the distance between two points of its grid,
   the pixel of each point at its middle: the heights between the points are read straight between
   them (bilinear), and each height is coloured by its band, a little darker where the ground faces
   away from a light in the north-west. */
function pictureOf(relief) {
  const { columns, rows, heights } = relief;
  const width = (columns - 1) * SHARPER + 1;
  const height = (rows - 1) * SHARPER + 1;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height];
  const pen = canvas.getContext('2d');
  const image = pen.createImageData(width, height);
  const at = (px, py) => {
    const fx = Math.min(columns - 1.001, px / SHARPER);
    const fy = Math.min(rows - 1.001, py / SHARPER);
    const [column, row] = [Math.floor(fx), Math.floor(fy)];
    const [u, v] = [fx - column, fy - row];
    const i = row * columns + column;
    return (1 - v) * ((1 - u) * heights[i] + u * heights[i + 1]) + v * ((1 - u) * heights[i + columns] + u * heights[i + columns + 1]);
  };
  for (let py = 0, k = 0; py < height; py++) {
    for (let px = 0; px < width; px++, k += 4) {
      const metres = at(px, py);
      const band = Math.min(BANDS, Math.floor(metres / BAND));
      // the slope towards the north-west, in metres per point of the grid
      const facing = (at(Math.max(0, px - 1), Math.max(0, py - 1)) - at(px + 1, py + 1)) / (2 * Math.SQRT2 / SHARPER);
      const light = Math.max(-1, Math.min(1, facing / 400));
      const shade = 0.82 + 0.18 * light;
      image.data[k] = 244 * shade;
      image.data[k + 1] = 222 * shade;
      image.data[k + 2] = 190 * shade;
      image.data[k + 3] = metres < 1 ? 0 : 255 * tint(band);
    }
  }
  pen.putImageData(image, 0, 0);
  return canvas;
}

function pathOf(rings, closed) {
  const path = new Path2D();
  for (const ring of rings) {
    addTo(path, ring);
    if (closed) path.closePath();
  }
  return path;
}

export function createCountryMap(canvas) {
  const context = canvas.getContext('2d');
  let data = null;
  let paths = null;
  let place = null;              // { left, top, zoom }: where the map's (0, 0) is, in pixels, and pixels per unit of the map
  let drawn = '';
  let relief = null;             // of spain-relief.js or netherlands-relief.js, while it is shown
  let picture = null;            // of the relief (pictureOf)
  let ghost = null;              // { image, left, top, width, height }, in units of the map
  let changes = 0;               // of the relief and the ghost, to know when to draw again

  const map = {
    get data() { return data; },
    get cities() { return data.cities; },
    get placed() { return place !== null; },

    /* The country to show: one of the maps of spain.js or netherlands.js. */
    use(country) {
      if (country === data) return;
      data = country;
      paths = {
        land: pathOf([data.land, ...data.lakes], true),      // the lakes are holes: filled 'evenodd'
        islands: pathOf(data.islands, true),
        around: pathOf(data.around, true),
        rails: pathOf(data.rails, false),
      };
      place = null;
      drawn = '';
    },

    /* The place that fills the figure [left, top, width, height] at most this much. */
    placeFor([left, top, width, height]) {
      const room = height - KEY_ROOM;
      const zoom = Math.min(ROOM * width / data.width, room / data.height);
      return { left: left + (width - zoom * data.width) / 2, top: top + (room - zoom * data.height) / 2, zoom };
    },
    /* Where the map that is there ends, with the key of its heights under it. */
    get bottom() { return place.top + place.zoom * data.height + KEY_ROOM; },
    get place() { return place; },
    set place(where) {
      place = where;
      drawn = '';
    },

    /* The relief to show and to give the mould (one of spain-relief.js or netherlands-relief.js),
       or null for none. */
    get relief() { return relief; },
    set relief(grid) {
      if (grid === relief) return;
      relief = grid;
      picture = grid && pictureOf(grid);
      changes++;
    },

    /* The height of the ground at a point of the map, in metres, between the four points of the
       relief around it (bilinear); 0 without a relief. */
    heightAt(x, y) {
      if (!relief) return 0;
      const { columns, rows, heights } = relief;
      const fx = Math.min(columns - 1.001, Math.max(0, (x - relief.left) / relief.across));
      const fy = Math.min(rows - 1.001, Math.max(0, (y - relief.top) / relief.down));
      const [column, row] = [Math.floor(fx), Math.floor(fy)];
      const [u, v] = [fx - column, fy - row];
      const i = row * columns + column;
      return (1 - v) * ((1 - u) * heights[i] + u * heights[i + 1]) + v * ((1 - u) * heights[i + columns] + u * heights[i + columns + 1]);
    },

    /* The network of before, or null: a picture, transparent where there is none, and where it
       goes on the map, in units of the map. */
    get ghost() { return ghost; },
    set ghost(network) {
      if (network === ghost) return;
      ghost = network;
      changes++;
    },

    /* A ghost of the mould as it is now: `trail` of each cell of its grid (columns × rows cells,
       `side` pixels wide), green where the mould shows (as in looks.js, from 0.14 to 0.5). */
    ghostOf(trail, columns, rows, side) {
      const image = document.createElement('canvas');
      [image.width, image.height] = [columns, rows];
      const pen = image.getContext('2d');
      const pixels = pen.createImageData(columns, rows);
      const [red, green, blue] = GREEN.split(',').map(Number);
      for (let i = 0; i < columns * rows; i++) {
        const there = Math.min(1, Math.max(0, (trail[i] - 0.14) / 0.36));
        pixels.data.set([red, green, blue, 255 * 0.6 * there * there * (3 - 2 * there)], 4 * i);
      }
      pen.putImageData(pixels, 0, 0);
      const { left, top, zoom } = place;
      return { image, left: -left / zoom, top: -top / zoom, width: (columns * side) / zoom, height: (rows * side) / zoom };
    },

    /* The middle of the map, in pixels, if it were at this place. */
    middleOf(where) {
      return { x: where.left + where.zoom * data.width / 2, y: where.top + where.zoom * data.height / 2 };
    },

    /* A city on the screen, in pixels. */
    at(city) {
      return { x: place.left + place.zoom * city.x, y: place.top + place.zoom * city.y };
    },

    /* 255 in the cells of a grid over the screen (cells `side` pixels wide) that are not on the
       mainland of the country; 0 in the others. Without a place, every cell is closed. */
    sea(columns, rows, side) {
      const bytes = new Uint8Array(columns * rows).fill(255);
      if (!place) return bytes;
      const stencil = document.createElement('canvas');
      stencil.width = columns;
      stencil.height = rows;
      const pen = stencil.getContext('2d');
      pen.setTransform(place.zoom / side, 0, 0, place.zoom / side, place.left / side, place.top / side);
      pen.fill(paths.land, 'evenodd');
      const alpha = pen.getImageData(0, 0, columns, rows).data;
      for (let i = 0; i < bytes.length; i++) if (alpha[4 * i + 3] >= 128) bytes[i] = 0;
      return bytes;
    },

    show(shown) {
      canvas.classList.toggle('shown', shown);
    },

    /* Draws the map if the screen, the country or its place has changed since the last time. */
    draw() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(window.innerWidth * ratio);
      const height = Math.round(window.innerHeight * ratio);
      const now = `${width} ${height} ${place && [place.left, place.top, place.zoom].join(' ')} ${changes}`;
      if (now === drawn) return;
      drawn = now;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, width, height);
      if (!place) return;
      const { left, top, zoom } = place;
      const pixel = 1 / zoom;                     // one CSS pixel, in units of the map
      context.setTransform(ratio * zoom, 0, 0, ratio * zoom, ratio * left, ratio * top);
      context.lineJoin = 'round';
      context.fillStyle = `rgba(${INK}, 0.06)`;
      context.fill(paths.land, 'evenodd');
      context.fill(paths.islands);
      if (relief) {
        // the relief, on the land only
        context.save();
        context.clip(paths.land, 'evenodd');
        context.imageSmoothingEnabled = true;
        const [across, down] = [relief.across / SHARPER, relief.down / SHARPER];
        context.drawImage(picture, relief.left - across / 2, relief.top - down / 2, picture.width * across, picture.height * down);
        context.restore();
      }
      if (ghost) {
        context.imageSmoothingEnabled = true;
        context.drawImage(ghost.image, ghost.left, ghost.top, ghost.width, ghost.height);
      }
      context.strokeStyle = `rgba(${INK}, 0.4)`;
      context.lineWidth = pixel;
      context.stroke(paths.land);
      context.stroke(paths.islands);
      context.strokeStyle = `rgba(${INK}, 0.16)`;
      context.stroke(paths.around);
      context.strokeStyle = `rgba(${RAIL}, 0.55)`;
      context.lineWidth = 1.3 * pixel;
      context.stroke(paths.rails);

      // the cities, in pixels
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (relief) map.drawKey(context);
      context.fillStyle = `rgba(${INK}, 0.75)`;
      for (const city of data.cities) {
        const { x, y } = map.at(city);
        context.beginPath();
        context.arc(x, y, 2.5, 0, 2 * Math.PI);
        context.fill();
      }
    },

    /* What each band of the relief means: a row of small squares under
       the map, in pixels, from 0 m up. */
    drawKey(pen) {
      pen.save();
      pen.font = `16px ${FONT}`;
      pen.textBaseline = 'middle';
      const names = Array.from({ length: BANDS + 1 }, (_, band) => `${band * BAND}${band === BANDS ? ' m' : ''}`);
      const wide = names.map((name) => pen.measureText(name).width);
      const room = window.innerWidth - 6 - DOTS_ROOM;
      // equal steps where they fit; on a narrow screen smaller squares, each as near the next as the room asks
      const fits = BANDS * 52 + 16 + wide[BANDS] <= room;
      const size = fits ? 13 : 10;
      const needs = names.reduce((sum, name, band) => sum + size + 3 + wide[band], 0);
      const gap = Math.min(18, (room - needs) / BANDS);
      const lefts = [0];
      for (let band = 0; band < BANDS; band++) lefts.push(lefts[band] + (fits ? 52 : size + 3 + wide[band] + gap));
      const long = lefts[BANDS] + size + 3 + wide[BANDS];
      const x = Math.max(6, Math.min(6 + room - long, place.left + (place.zoom * data.width - long) / 2));
      const y = place.top + place.zoom * data.height + 6;
      for (let band = 0; band <= BANDS; band++) {
        const left = x + lefts[band];
        pen.fillStyle = `rgba(244, 222, 190, ${tint(band)})`;
        pen.fillRect(left, y, size, size);
        pen.strokeStyle = `rgba(${INK}, 0.3)`;
        pen.lineWidth = 1;
        pen.strokeRect(left + 0.5, y + 0.5, size - 1, size - 1);
        pen.fillStyle = `rgba(${INK}, 0.75)`;
        pen.fillText(names[band], left + size + 3, y + size / 2);
      }
      pen.restore();
    },

    /* The names of the cities, as many as fit, on `marks` (the context of the canvas over everything, in CSS
       pixels): the mould would cover them on the map's own canvas. A rim of the sea's colour
       keeps them readable on the mould. */
    drawNames(marks) {
      if (!place) return;
      const language = document.documentElement.lang === 'en' ? 'en' : 'es';
      marks.save();
      const size = place.zoom < 0.5 ? 16 : 18;
      marks.font = `${size}px ${FONT}`;
      marks.textBaseline = 'middle';
      marks.lineJoin = 'round';
      marks.lineWidth = 4;
      marks.strokeStyle = 'rgba(0, 33, 71, 0.75)';
      marks.fillStyle = `rgba(${INK}, 0.8)`;
      const written = [];        // the boxes of the names so far; one that would cover another is left out
      for (const city of data.cities) {
        let { x, y } = map.at(city);
        marks.textAlign = 'left';
        if (city.name === 'b') [marks.textAlign, y] = ['center', y + 14];
        else if (city.name === 'l') [marks.textAlign, x] = ['right', x - 10];
        else x += 10;
        const wide = marks.measureText(city[language]).width;
        const left = marks.textAlign === 'center' ? x - wide / 2 : marks.textAlign === 'right' ? x - wide : x;
        const box = [left, y - size / 2, left + wide, y + size / 2];
        if (written.some((other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1])) continue;
        written.push(box);
        marks.strokeText(city[language], x, y);
        marks.fillText(city[language], x, y);
      }
      marks.restore();
    },
  };
  return map;
}
