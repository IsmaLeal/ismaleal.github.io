/* The stars: the 4965 that the naked eye can see and whose distance is known (../data/stars.json,
   built from the HYG catalogue, v4.0).

   loadStars() gives, once the file has arrived:
     count                  how many
     x, y, z                where each one is, in light years, with you at (0, 0, 0)
     distance               how far from you, in light years
     magnitude              how bright it looks: 6 is the faintest, below 1 the brightest
     tint                   its colour, an index of TINTS
     name(i)                its name, as the language of the page writes it; '' if it has none
     catalogueName(i)       the same as the catalogue writes it
     find(name)             the index of the star with that name in the catalogue
     angle(i, j)            how far apart two stars look from here, in degrees
     between(i, j)          how far apart they are, in light years
     neighbour(i)           the star nearest to that one, among these
     youAreCloser(i, j)     are you closer to one of them than they are to each other?
     pairCount(degree)      how many pairs look between `degree` and `degree` + 1 degrees apart
     shareYou(degree)       of all the pairs that look between `degree` and `degree` + 1 degrees
                            apart, the fraction in which you are closer to one of them
   The stars are sorted from the brightest to the faintest. */
import { clamp } from './math.js';
import { t } from './i18n.js';

/* From the hottest stars (blue) to the coolest (orange), softened towards the ink of the page. */
export const TINTS = ['#C9DBFF', '#E6ECFB', '#F4EFE6', '#FBE7B8', '#FFC79E'];
const TINT_LIMITS = [-0.1, 0.15, 0.6, 1.2];   // B-V colour index between one tint and the next

const DEGREE = Math.PI / 180;

function tintOf(colorIndex) {
  if (colorIndex === null) return 2;
  const tint = TINT_LIMITS.findIndex((limit) => colorIndex < limit);
  return tint < 0 ? TINT_LIMITS.length : tint;
}

function prepare(data) {
  const count = data.x.length;
  const x = Float64Array.from(data.x);
  const y = Float64Array.from(data.y);
  const z = Float64Array.from(data.z);
  const distance = x.map((value, i) => Math.hypot(value, y[i], z[i]));
  const indexByName = new Map(data.name.map((name, i) => [name, i]));
  const between = (i, j) => Math.hypot(x[i] - x[j], y[i] - y[j], z[i] - z[j]);
  return {
    count, x, y, z, distance, between,
    magnitude: data.mag,
    tint: data.color.map(tintOf),
    name: (i) => t('starNames')[data.name[i]] ?? data.name[i],
    catalogueName: (i) => data.name[i],
    find: (name) => indexByName.get(name),
    angle(i, j) {
      const cosine = (x[i] * x[j] + y[i] * y[j] + z[i] * z[j]) / (distance[i] * distance[j]);
      return Math.acos(clamp(cosine, -1, 1)) / DEGREE;
    },
    neighbour(i) {
      let nearest = -1;
      for (let j = 0; j < count; j++) {
        if (j !== i && (nearest < 0 || between(i, j) < between(i, nearest))) nearest = j;
      }
      return nearest;
    },
    youAreCloser: (i, j) => Math.min(distance[i], distance[j]) < between(i, j),
    pairCount: (degree) => data.pairs[degree],
    shareYou: (degree) => data.earthCloser[degree] / data.pairs[degree],
  };
}

let loading = null;
export function loadStars() {
  loading ??= fetch(new URL('../data/stars.json', import.meta.url))
    .then((response) => {
      if (!response.ok) throw new Error(`stars.json: ${response.status}`);
      return response.json();
    })
    .then(prepare);
  return loading;
}
