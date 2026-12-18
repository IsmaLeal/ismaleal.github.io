/* The map under the slime mould in the last part of stage 6, faint: the land of a country a little
   lighter than the sea, the coasts, the main railway lines and the largest cities (data and sources:
   spain.js, netherlands.js). It has a canvas of its own, #map, under #world, and is drawn again only
   when something changes; the names of the cities go on the canvas over everything (drawNames).
   It also tells the mould where the land is: sea() closes every cell of its grid that is not land. */

const ROOM = 0.94;               // of the width and of the height of the figure, at most
const INK = '244, 239, 230';     // the ink of the page (../../../outreach.css)
const RAIL = '225, 175, 237';    // its violet
const FONT = '"Berenis ADF Pro", Georgia, serif';

function addTo(path, points) {
  path.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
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
      const zoom = ROOM * Math.min(width / data.width, height / data.height);
      return { left: left + (width - zoom * data.width) / 2, top: top + (height - zoom * data.height) / 2, zoom };
    },
    get place() { return place; },
    set place(where) {
      place = where;
      drawn = '';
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
      const now = `${width} ${height} ${place && [place.left, place.top, place.zoom].join(' ')}`;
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
      context.fillStyle = `rgba(${INK}, 0.75)`;
      for (const city of data.cities) {
        const { x, y } = map.at(city);
        context.beginPath();
        context.arc(x, y, 2.5, 0, 2 * Math.PI);
        context.fill();
      }
    },

    /* The names of the cities, on `marks` (the context of the canvas over everything, in CSS
       pixels): the mould would cover them on the map's own canvas. A rim of the sea's colour
       keeps them readable on the mould. */
    drawNames(marks) {
      if (!place) return;
      const language = document.documentElement.lang === 'en' ? 'en' : 'es';
      marks.save();
      marks.font = `${place.zoom < 0.5 ? 11 : 13}px ${FONT}`;
      marks.textBaseline = 'middle';
      marks.lineJoin = 'round';
      marks.lineWidth = 3;
      marks.strokeStyle = 'rgba(0, 33, 71, 0.75)';
      marks.fillStyle = `rgba(${INK}, 0.8)`;
      for (const city of data.cities) {
        let { x, y } = map.at(city);
        marks.textAlign = 'left';
        if (city.name === 'b') [marks.textAlign, y] = ['center', y + 14];
        else if (city.name === 'l') [marks.textAlign, x] = ['right', x - 10];
        else x += 10;
        marks.strokeText(city[language], x, y);
        marks.fillText(city[language], x, y);
      }
      marks.restore();
    },
  };
  return map;
}
