/* Where things are in the sky of a place on the Earth at a moment, well enough to look up and find
   them. Directions are [x, y, z] of length 1 in the axes of the stars (equatorial, J2000).
   The planets: "Approximate Positions of the Planets", E. M. Standish, JPL, table 1 (1800 to 2050).
   The Moon: the short formula of the Astronomical Almanac, within half a degree or so.
   Refraction and the shift of the axes since 2000 (a third of a degree) are left out.

     wanderersAt(date)     the Moon and the planets that the naked eye sees best: [{ id, direction }]
     sunAt(date)           the direction of the Sun
     horizonAt(date, latitude, longitude)   { east, north, zenith }, three directions; the place in degrees
     nightAt(date, latitude, longitude)     { from, to }: the night in course or, by day, the next one
   Dates are numbers, in ms, as Date.now() gives them. */
import { add, dot, normalize, scale } from './space.js';

const DEGREE = Math.PI / 180;
const DAY = 86400000;                          // ms
const J2000 = Date.UTC(2000, 0, 1, 12);
const TILT = 23.43928 * DEGREE;                // of the axis of the Earth
const DARK = Math.sin(-8 * DEGREE);            // with the Sun lower than this the bright stars are out
const STEP = 600000;                           // ms: the night is measured in steps of ten minutes

/* a (in distances from the Earth to the Sun), e, inclination, mean longitude, longitude of the
   perihelion and of the node, in degrees; and how much each changes in a century */
const ORBITS = {
  earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255],
    [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418]],
  mars: [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
};

const centuriesAt = (date) => (date - J2000) / DAY / 36525;

/* From the axes of the orbit of the Earth to those of the stars. */
const toEquator = ([x, y, z]) => [
  x, y * Math.cos(TILT) - z * Math.sin(TILT), y * Math.sin(TILT) + z * Math.cos(TILT)];

function fromSun(id, centuries) {
  const [start, change] = ORBITS[id];
  const [a, e, inclination, longitude, perihelion, node] = start.map((value, i) => value + change[i] * centuries);
  const mean = ((longitude - perihelion) % 360) * DEGREE;
  let eccentric = mean;
  for (let i = 0; i < 8; i++) {
    eccentric -= (eccentric - e * Math.sin(eccentric) - mean) / (1 - e * Math.cos(eccentric));
  }
  const x = a * (Math.cos(eccentric) - e);
  const y = a * Math.sqrt(1 - e * e) * Math.sin(eccentric);
  const [w, o, i] = [(perihelion - node) * DEGREE, node * DEGREE, inclination * DEGREE];
  const along = x * Math.cos(w) - y * Math.sin(w);
  const aside = x * Math.sin(w) + y * Math.cos(w);
  return [
    along * Math.cos(o) - aside * Math.sin(o) * Math.cos(i),
    along * Math.sin(o) + aside * Math.cos(o) * Math.cos(i),
    aside * Math.sin(i),
  ];
}

export function sunAt(date) {
  return normalize(toEquator(scale(fromSun('earth', centuriesAt(date)), -1)));
}

function moonAt(date) {
  const T = centuriesAt(date);
  const wave = (size, at, speed) => size * Math.sin((at + speed * T) * DEGREE);
  const longitude = 218.32 + 481267.881 * T + wave(6.29, 135, 477198.87) - wave(1.27, 259.3, -413335.36)
    + wave(0.66, 235.7, 890534.22) + wave(0.21, 269.9, 954397.74) - wave(0.19, 357.5, 35999.05)
    - wave(0.11, 186.5, 966404.03) - 1.397 * T;      // the last one, from the axes of the date to those of J2000
  const latitude = wave(5.13, 93.3, 483202.02) + wave(0.28, 228.2, 960400.89) - wave(0.28, 318.3, 6003.15)
    - wave(0.17, 217.6, -407332.21);
  const [l, b] = [longitude * DEGREE, latitude * DEGREE];
  return toEquator([Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)]);
}

export function wanderersAt(date) {
  const T = centuriesAt(date);
  const earth = fromSun('earth', T);
  const planets = ['venus', 'mars', 'jupiter', 'saturn'].map((id) => (
    { id, direction: normalize(toEquator(add(fromSun(id, T), scale(earth, -1)))) }));
  return [{ id: 'moon', direction: moonAt(date) }, ...planets];
}

export function horizonAt(date, latitude, longitude) {
  const turned = (280.46061837 + 360.98564736629 * (date - J2000) / DAY + longitude) * DEGREE;   // sidereal time
  const [c, s] = [Math.cos(latitude * DEGREE), Math.sin(latitude * DEGREE)];
  return {
    east: [-Math.sin(turned), Math.cos(turned), 0],
    north: [-s * Math.cos(turned), -s * Math.sin(turned), c],
    zenith: [c * Math.cos(turned), c * Math.sin(turned), s],
  };
}

export function nightAt(date, latitude, longitude) {
  const heightAt = (time) => dot(sunAt(time), horizonAt(time, latitude, longitude).zenith);
  const isDark = (time) => heightAt(time) < DARK;
  const lowestIn = (start) => {
    let lowest = start;
    for (let time = start; time < start + DAY; time += STEP) if (heightAt(time) < heightAt(lowest)) lowest = time;
    return lowest;
  };
  const now = Math.round(date / STEP) * STEP;
  let middle = lowestIn(now - DAY / 2);
  if (middle < now && !isDark(now)) middle = lowestIn(now);      // that night is over
  if (!isDark(middle)) {
    // the summer night never gets dark there: the hours around the lowest Sun
    return { from: middle - 9 * STEP, to: middle + 9 * STEP };
  }
  let [from, to] = [middle, middle];
  while (isDark(from - STEP) && middle - from < DAY / 2) from -= STEP;
  while (isDark(to + STEP) && to - middle < DAY / 2) to += STEP;
  return { from: Math.min(from, middle - STEP), to: Math.max(to, middle + STEP) };
}
