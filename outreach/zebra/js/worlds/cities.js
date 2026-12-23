/* Where the cities around Tokyo are, for the slime mould: [name, latitude, longitude, is its name shown?].
   Tokyo: a choice made for this page, not the list of places of the experiment (Tero et al., 2010). */
export const TOKYO = [
  ['Tokyo', 35.68, 139.77, true], ['Yokohama', 35.44, 139.64, true], ['Chiba', 35.61, 140.12, true],
  ['Saitama', 35.86, 139.65], ['Utsunomiya', 36.56, 139.88, true], ['Maebashi', 36.39, 139.06, true],
  ['Mito', 36.37, 140.47, true], ['Kofu', 35.66, 138.57, true], ['Odawara', 35.26, 139.15, true],
  ['Numazu', 35.10, 138.86], ['Choshi', 35.73, 140.83, true], ['Tsukuba', 36.08, 140.11],
  ['Hachioji', 35.66, 139.32], ['Kumagaya', 36.15, 139.39], ['Narita', 35.78, 140.32],
  ['Oyama', 36.31, 139.80], ['Kisarazu', 35.38, 139.92], ['Tateyama', 34.99, 139.87, true],
  ['Hitachi', 36.60, 140.65],
];

/* The cities as large as they fit in the box [left, top, width, height], each as { x, y, name }, in pixels;
   name is empty where it is not shown. */
export function placeCities(cities, [left, top, width, height]) {
  const middle = cities.reduce((sum, [, latitude]) => sum + latitude, 0) / cities.length;
  const squeeze = Math.cos((middle * Math.PI) / 180);     // a degree east is shorter than a degree north
  const points = cities.map(([name, latitude, longitude, shown]) => ({ x: longitude * squeeze, y: -latitude, name: shown ? name : '' }));
  const [west, north] = ['x', 'y'].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [east, south] = ['x', 'y'].map((axis) => Math.max(...points.map((point) => point[axis])));
  const zoom = Math.min(width / (east - west), height / (south - north));
  return points.map(({ x, y, name }) => ({
    x: left + width / 2 + zoom * (x - (west + east) / 2),
    y: top + height / 2 + zoom * (y - (north + south) / 2),
    name,
  }));
}
