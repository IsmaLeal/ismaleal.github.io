/* The silhouettes that the pattern can grow on: the drawn ones, and any word.

   Zebra and emperor angelfish: PhyloPic (https://www.phylopic.org), public domain (CC0 1.0),
     images 81caf94e-5cbe-4e5e-8101-545abea2bfc0 (Equus quagga) and
     4bdff04b-64ca-4830-8265-d44c54d53f70 (Pomacanthus imperator).
   The fingertip, the cheetah and the giraffe are drawn for this page (PhyloPic's files could not be
   fetched from where the page was built): the two animals are joined tubes and ovals, so that the
   width of every part, the tail above all, is chosen and known.

   Each shape: its width and height, and its path: a Path2D in those units, y downwards.
   eye: { x, y, radius, iris } in the same units, iris being its colour, for the animals that show one; placed by hand. */

/* The paths of PhyloPic are in tenths, with y upwards. */
function phylopicPath(data, height) {
  const path = new Path2D();
  path.addPath(new Path2D(data), new DOMMatrix([0.1, 0, 0, -0.1, 0, height]));
  return path;
}

const ZEBRA = 'M2096 10719 c-55 -5 -102 -11 -105 -14 -2 -3 -7 -44 -9 -91 -3 -47 -8 -82 -12 -77 -4 4 -15 31 -25 60 -10 29 -28 65 -40 80 l-22 27 -74 -13 c-110 -20 -362 -85 -457 -119 l-82 -29 -92 18 c-50 11 -92 18 -93 17 -1 -2 -14 -43 -29 -93 -25 -85 -29 -93 -86 -143 -66 -59 -132 -147 -174 -229 -14 -29 -28 -53 -31 -53 -15 0 -192 61 -309 106 -76 30 -141 52 -144 49 -9 -8 18 -172 38 -239 33 -106 72 -146 248 -251 1 -1 -13 -67 -32 -146 -37 -151 -66 -305 -66 -346 l0 -24 103 7 c57 3 113 2 127 -4 22 -8 21 -10 -25 -21 -28 -7 -79 -28 -115 -46 l-65 -34 60 -1 c125 -1 192 -34 215 -106 11 -31 8 -36 -40 -96 -89 -110 -167 -233 -190 -303 -27 -81 -29 -182 -6 -276 l17 -66 -55 -169 c-30 -93 -102 -311 -160 -484 -117 -352 -177 -562 -208 -725 -11 -60 -43 -179 -70 -263 -68 -209 -77 -250 -85 -378 -5 -105 -4 -114 20 -168 41 -88 84 -142 182 -224 110 -92 191 -132 360 -176 72 -18 147 -41 169 -50 102 -43 177 -10 354 155 116 110 129 125 149 182 15 42 22 86 23 137 l0 76 68 60 c116 104 269 223 517 403 271 197 387 287 495 387 149 137 275 285 340 399 17 30 36 57 41 61 5 3 40 -5 77 -17 218 -73 366 -171 617 -409 213 -202 456 -393 871 -684 l182 -127 21 -117 c29 -156 81 -353 128 -487 l39 -110 114 -99 c143 -123 326 -260 435 -326 63 -38 86 -58 95 -83 18 -47 24 -339 11 -519 -14 -181 -44 -454 -106 -973 -26 -209 -49 -446 -52 -526 -6 -162 -2 -193 65 -426 l38 -132 120 -124 c161 -166 257 -288 491 -622 107 -154 228 -323 267 -375 86 -116 257 -287 393 -395 l100 -79 -77 -101 c-42 -55 -98 -131 -123 -170 -57 -86 -276 -469 -271 -474 8 -9 929 -29 939 -21 14 11 32 51 75 167 54 142 178 253 283 253 112 0 182 77 206 230 l10 63 -59 63 c-121 130 -216 346 -269 614 -85 430 -106 558 -151 903 l-31 237 54 53 c42 41 56 62 61 92 8 48 4 60 -66 240 -114 289 -115 294 -127 605 -20 518 -23 723 -12 882 6 87 14 259 17 383 4 124 9 225 11 225 1 0 31 -21 65 -46 135 -99 274 -155 598 -239 1092 -282 1685 -342 2325 -234 212 35 675 168 790 227 153 77 312 198 635 481 107 94 201 171 207 171 23 0 178 -164 232 -245 73 -110 194 -361 290 -602 162 -403 278 -635 622 -1238 165 -290 194 -361 208 -510 26 -289 -148 -1083 -372 -1700 -43 -118 -45 -121 -93 -150 -200 -120 -435 -300 -505 -386 -66 -82 -121 -171 -171 -278 -27 -58 -69 -147 -93 -198 l-44 -92 32 -5 c18 -3 240 -8 495 -12 525 -7 471 -15 517 80 32 66 41 159 22 217 -18 52 -32 197 -23 232 5 20 17 27 70 41 110 27 281 92 327 122 50 34 48 27 79 254 55 399 174 903 418 1765 162 573 233 829 235 854 0 9 -26 54 -60 101 -144 204 -258 420 -411 788 -49 116 -88 212 -86 212 7 0 489 -732 596 -905 58 -93 154 -255 213 -360 113 -198 332 -636 359 -716 20 -63 61 -318 85 -534 27 -242 41 -510 44 -865 l2 -295 -33 -108 c-51 -172 -114 -321 -263 -628 -77 -157 -139 -289 -139 -293 0 -4 143 -6 318 -3 247 3 332 8 386 21 109 26 180 62 236 121 l50 53 -14 39 c-8 21 -35 74 -60 118 -26 44 -51 96 -56 115 -13 46 -11 176 3 274 l12 78 49 19 c85 32 122 79 150 185 15 59 15 66 -14 230 -73 411 -134 857 -174 1269 -34 345 -38 431 -27 495 6 30 15 198 21 373 l11 318 -115 234 -114 234 -21 143 c-39 277 -47 495 -24 668 6 41 8 33 28 -85 36 -211 83 -359 203 -632 l67 -154 6 109 c8 130 15 164 85 440 35 137 57 245 61 302 5 81 3 98 -22 177 -17 51 -110 248 -220 468 -106 209 -203 413 -216 453 l-23 72 18 298 c22 367 23 619 2 723 -8 42 -33 125 -56 185 -36 96 -42 125 -51 239 -28 364 -108 650 -322 1159 l-71 170 -90 93 c-198 208 -451 372 -782 507 -241 98 -639 233 -734 250 -320 54 -655 67 -1035 42 -546 -37 -833 -79 -1900 -282 -1220 -232 -1159 -224 -1610 -205 -446 19 -725 44 -1395 123 -554 66 -695 69 -974 20 -99 -18 -181 -30 -183 -29 -1 2 3 53 11 113 7 60 11 114 7 121 -8 15 -109 96 -184 148 -37 25 -74 41 -101 45 -43 5 -45 7 -117 115 -86 128 -124 155 -257 181 l-79 16 -16 57 c-10 36 -27 66 -47 86 l-32 30 -24 -30 c-13 -16 -38 -66 -56 -109 -24 -57 -34 -73 -35 -56 -1 14 -5 78 -9 142 l-6 118 -66 19 c-107 31 -339 71 -413 71 -11 0 -39 -35 -75 -91 -66 -104 -66 -104 -79 35 -4 40 -10 79 -14 85 -13 21 -348 101 -423 101 -14 0 -24 -21 -45 -91 -30 -102 -35 -99 -48 30 -4 39 -12 74 -18 78 -6 3 -110 23 -231 44 l-221 37 -40 -22 c-22 -12 -50 -29 -62 -36 -20 -13 -25 -12 -50 12 -49 45 -63 48 -242 48 l-169 0 -6 -27 c-3 -16 -15 -86 -26 -158 -11 -71 -22 -130 -24 -132 -2 -2 -11 65 -21 149 -10 84 -23 156 -29 160 -14 10 -203 8 -330 -3z m4254 -7453 l120 -487 69 -132 c41 -79 73 -155 79 -187 98 -515 163 -872 160 -875 -1 -2 -65 22 -141 52 l-138 55 -78 87 c-170 190 -299 372 -390 551 -81 159 -98 213 -131 416 -16 104 -42 236 -56 293 l-26 104 51 105 c75 154 167 289 310 460 24 29 45 51 47 49 2 -2 58 -223 124 -491z';

const FISH = 'M7770 11129 l-115 -48 -50 29 c-40 22 -67 29 -130 32 -75 5 -82 3 -130 -25 -27 -17 -83 -57 -123 -89 -59 -48 -77 -57 -97 -52 -34 8 -80 66 -102 126 -9 26 -22 48 -27 48 -6 0 -36 -12 -67 -28 -47 -22 -71 -44 -136 -127 -44 -55 -104 -121 -133 -147 -54 -46 -54 -46 -80 -28 -21 15 -27 32 -37 94 -14 87 -41 186 -51 186 -23 -1 -206 -153 -309 -257 -68 -68 -125 -123 -127 -123 -10 0 -66 174 -77 237 -6 37 -13 70 -15 72 -5 5 -85 -60 -158 -129 -32 -30 -104 -115 -160 -189 -117 -156 -121 -161 -129 -161 -11 0 -39 148 -44 238 -4 66 -10 95 -20 99 -7 3 -35 -1 -62 -8 -39 -11 -59 -27 -110 -84 -60 -67 -200 -248 -270 -350 l-34 -49 -29 34 c-16 19 -38 66 -50 103 -19 64 -69 146 -94 154 -6 2 -35 -16 -64 -40 -46 -38 -64 -65 -135 -205 -46 -88 -95 -198 -110 -244 -15 -46 -31 -87 -36 -93 -28 -30 -63 101 -79 299 -5 65 -11 120 -13 123 -11 10 -129 -114 -159 -165 -18 -32 -76 -158 -129 -282 -54 -126 -103 -226 -111 -228 -20 -4 -55 70 -72 152 -7 37 -17 70 -20 73 -11 11 -80 -34 -93 -59 -13 -27 -37 -168 -54 -326 -16 -150 -19 -153 -218 -249 -218 -105 -474 -253 -551 -319 -36 -31 -122 -103 -191 -160 -139 -114 -344 -322 -478 -483 -47 -58 -120 -146 -162 -195 -41 -50 -95 -120 -119 -156 -24 -36 -74 -100 -111 -142 -36 -43 -83 -104 -104 -135 -30 -47 -57 -71 -138 -125 -123 -82 -257 -230 -313 -347 -45 -95 -105 -188 -215 -331 -116 -152 -184 -217 -304 -291 -95 -58 -105 -62 -200 -75 -80 -11 -116 -21 -183 -54 -46 -23 -97 -54 -115 -69 -18 -15 -58 -47 -89 -70 -54 -41 -58 -46 -58 -85 0 -65 -10 -85 -49 -106 -20 -11 -42 -23 -48 -28 -7 -4 -29 -80 -49 -167 -32 -144 -34 -168 -28 -248 7 -88 8 -91 59 -163 29 -40 81 -117 115 -171 47 -73 78 -109 122 -143 37 -28 69 -64 88 -97 17 -29 64 -103 105 -163 47 -69 99 -164 141 -257 45 -102 76 -157 97 -176 56 -50 130 -94 222 -132 83 -35 98 -46 190 -139 55 -56 177 -193 271 -306 94 -113 206 -238 247 -277 169 -161 484 -390 822 -598 61 -37 204 -133 319 -213 243 -169 327 -219 433 -257 43 -15 119 -53 168 -85 50 -31 137 -82 195 -113 117 -62 149 -91 208 -189 32 -53 51 -106 92 -260 72 -268 93 -331 167 -503 114 -263 190 -406 365 -686 l110 -177 146 -125 c81 -69 194 -174 252 -233 156 -160 269 -240 410 -291 156 -56 312 -105 317 -99 3 2 -27 49 -66 103 -72 100 -163 264 -176 318 -4 17 -7 143 -6 280 1 226 4 267 31 425 16 96 36 229 46 295 9 66 27 149 41 184 33 91 39 208 16 338 -18 102 -18 103 -78 172 -59 68 -62 70 -230 144 -93 41 -247 101 -342 132 -95 31 -177 63 -184 71 -18 22 0 18 159 -35 81 -27 183 -55 227 -61 150 -22 520 -100 598 -126 74 -25 84 -25 215 -19 154 8 307 -8 496 -50 85 -20 137 -25 239 -25 72 0 159 -5 195 -11 50 -9 107 -8 270 6 191 15 216 19 322 55 195 66 332 83 472 56 123 -24 183 -45 231 -82 37 -29 47 -45 61 -95 16 -54 22 -63 67 -92 41 -27 57 -46 96 -122 41 -79 60 -102 152 -188 108 -100 149 -132 157 -125 2 3 8 65 14 139 6 74 14 152 18 174 l8 40 33 -64 c51 -100 67 -116 186 -193 60 -40 144 -104 185 -143 41 -40 107 -92 145 -117 39 -25 104 -75 145 -111 41 -36 78 -63 81 -61 19 11 31 176 22 290 -5 65 -9 120 -9 121 1 0 29 -32 64 -73 48 -58 76 -80 118 -99 31 -14 113 -56 182 -94 117 -63 137 -71 256 -95 71 -14 140 -26 153 -26 12 0 58 19 101 42 l79 42 74 -17 c90 -21 170 -21 309 -2 58 9 211 20 342 25 196 8 255 14 350 35 268 62 470 155 725 337 279 197 439 341 539 485 35 50 105 140 155 200 92 110 116 146 256 384 76 129 82 144 137 338 79 281 93 383 78 559 -7 75 -19 180 -27 232 -8 52 -15 125 -15 162 0 93 -34 261 -74 366 -18 48 -50 152 -70 231 -32 121 -50 170 -116 300 -77 152 -81 158 -159 223 -65 55 -97 74 -173 102 -54 20 -123 37 -163 41 -81 7 -129 20 -145 40 -15 18 77 47 263 81 135 25 140 25 211 10 125 -28 221 -81 580 -319 117 -78 258 -167 313 -199 54 -31 155 -97 223 -146 110 -78 142 -95 263 -141 135 -50 139 -51 250 -51 135 0 243 25 267 62 8 12 54 75 102 140 155 209 167 234 253 561 114 432 125 484 125 617 0 63 7 176 15 250 28 263 14 518 -37 646 -31 78 -32 80 -33 269 l-1 190 -41 90 c-23 50 -55 125 -71 167 -26 68 -46 96 -158 225 -71 82 -138 157 -149 168 -11 12 -63 33 -119 49 -98 28 -100 28 -215 16 -175 -18 -327 -71 -526 -181 -106 -58 -189 -113 -245 -160 -47 -40 -122 -96 -168 -126 -45 -29 -136 -94 -203 -143 -120 -90 -237 -164 -350 -221 -114 -57 -112 -64 -21 120 71 143 88 186 118 311 32 130 37 166 44 345 5 110 14 227 19 260 6 33 16 123 21 200 6 77 15 172 21 210 9 65 7 83 -30 262 -22 105 -55 227 -72 270 -17 43 -59 162 -94 264 -59 174 -69 196 -170 359 -129 209 -169 270 -250 375 -34 44 -100 136 -146 205 -53 79 -123 165 -190 235 l-107 110 -108 37 c-164 56 -252 78 -376 93 -62 7 -162 25 -223 39 -259 60 -423 77 -815 86 -445 10 -679 29 -794 66 -156 49 -202 56 -276 43 -64 -11 -73 -10 -216 26 l-148 37 -121 -17 c-66 -10 -123 -19 -126 -21 -4 -2 -34 8 -68 21 l-61 25 -72 -24 c-40 -14 -104 -28 -143 -31 -61 -6 -79 -4 -137 18 l-67 26 -118 -26 c-176 -37 -242 -40 -306 -13 -119 52 -100 52 -227 -1z';

/* A tube along a smooth line through points [x, y, width]: the line passes through every point
   (a Catmull–Rom curve), the width changes evenly between them, and both ends are round. */
function tube(path, points) {
  const line = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let k = 0; k < 12; k++) {
      const u = k / 12;
      const at = (axis) => 0.5 * (2 * b[axis] + (c[axis] - a[axis]) * u
        + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * u * u
        + (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * u * u * u);
      line.push([at(0), at(1), b[2] + (c[2] - b[2]) * u]);
    }
  }
  line.push(points[points.length - 1]);
  const left = [];
  const right = [];
  line.forEach(([x, y, width], i) => {
    const [px, py] = line[Math.max(0, i - 1)];
    const [nx, ny] = line[Math.min(line.length - 1, i + 1)];
    const length = Math.hypot(nx - px, ny - py) || 1;
    const [ox, oy] = [(-(ny - py) / length) * width / 2, ((nx - px) / length) * width / 2];
    left.push([x + ox, y + oy]);
    right.push([x - ox, y - oy]);
  });
  const cap = (centre, from, turns) => {
    const [cx, cy] = centre;
    const start = Math.atan2(from[1] - cy, from[0] - cx);
    const radius = Math.hypot(from[0] - cx, from[1] - cy);
    return Array.from({ length: 9 }, (_, k) => [cx + radius * Math.cos(start + turns * Math.PI * (k + 1) / 10),
      cy + radius * Math.sin(start + turns * Math.PI * (k + 1) / 10)]);
  };
  const end = line[line.length - 1];
  let outline = [...left, ...cap(end, left[left.length - 1], -1), ...right.reverse(), ...cap(line[0], right[right.length - 1], -1)];
  // every piece turns the same way, so that where two overlap they add up (the rule "nonzero")
  let area = 0;
  outline.forEach(([x, y], i) => {
    const [x2, y2] = outline[(i + 1) % outline.length];
    area += x * y2 - x2 * y;
  });
  if (area < 0) outline = outline.reverse();
  outline.forEach(([x, y], i) => (i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
  path.closePath();
}

/* A silhouette made of tubes and ovals ([x, y, width, height, turn in degrees]). */
function joined(tubes, ovals) {
  const path = new Path2D();
  for (const points of tubes) tube(path, points);
  for (const [x, y, width, height, turn = 0] of ovals) {
    path.moveTo(x + (width / 2) * Math.cos(turn * Math.PI / 180), y + (width / 2) * Math.sin(turn * Math.PI / 180));
    path.ellipse(x, y, width / 2, height / 2, turn * Math.PI / 180, 0, 2 * Math.PI);
    path.closePath();
  }
  return path;
}

/* Facing left, as the others. The tail is TAIL_WIDTH wide all along: under half the width of one
   spot of the pattern grown on it (a spot is about 0.7 stripe distances wide, 48 units; see ANIMALS
   in stages/s3-animals.js), so that no spot fits on it beside its edge, and each one stretches
   across it. */
export const CHEETAH_TAIL = [[1060, 330], [1140, 380], [1195, 470], [1225, 570], [1250, 650], [1295, 715], [1360, 738], [1415, 712], [1440, 660]];
export const TAIL_WIDTH = 20;
/* The width of the tail at its point number i of CHEETAH_TAIL. */
export const tailWidthAt = () => TAIL_WIDTH;
const CHEETAH = () => joined([
  [[290, 365, 235], [450, 372, 250], [640, 352, 180], [840, 338, 182], [1010, 332, 196]],    // the body
  [[320, 335, 160], [205, 268, 112]],                                                       // the neck
  [[385, 400, 110], [398, 560, 62], [392, 700, 44], [384, 768, 40]],                         // the legs
  [[470, 410, 100], [474, 580, 56], [484, 700, 42], [494, 768, 38]],
  [[925, 350, 176], [958, 480, 112], [922, 605, 56], [958, 722, 42], [966, 768, 38]],
  [[1005, 352, 150], [1040, 500, 92], [1062, 625, 52], [1082, 768, 38]],
  CHEETAH_TAIL.map(([x, y], i) => [x, y, tailWidthAt(i)]),
], [
  [140, 250, 160, 124],      // the head
  [82, 272, 96, 72],         // the muzzle
  [168, 190, 44, 54, -15],   // the ear
  [370, 772, 62, 30], [480, 772, 62, 30], [950, 772, 62, 30], [1070, 772, 62, 30],   // the feet
]);

const GIRAFFE = () => joined([
  [[370, 720, 300], [560, 712, 290], [735, 690, 262]],                                       // the body
  [[400, 650, 210], [325, 470, 134], [262, 290, 100], [222, 165, 86]],                       // the neck
  [[225, 118, 80], [95, 162, 56]],                                                           // the head
  [[232, 88, 18], [238, 38, 16]], [[262, 92, 18], [274, 44, 16]],                            // the horns
  [[372, 820, 92], [366, 1000, 56], [370, 1200, 46], [372, 1268, 46]],                       // the legs
  [[452, 820, 86], [462, 1000, 52], [472, 1200, 44], [474, 1268, 46]],
  [[700, 760, 140], [720, 900, 82], [702, 1050, 52], [704, 1200, 44], [706, 1268, 46]],
  [[768, 760, 120], [796, 920, 72], [784, 1060, 48], [792, 1268, 46]],
  [[826, 640, 22], [856, 760, 16], [866, 900, 14]],                                         // the tail
], [
  [190, 120, 150, 92],       // the head
  [240, 36, 28, 22], [276, 42, 28, 22],   // the knobs of the horns
  [292, 112, 56, 26, -25],   // the ear
  [868, 935, 30, 76],        // the tuft of the tail
]);

const FINGER = 'M 90 1000 C 70 760 60 640 70 480 C 85 190 220 20 400 20 C 580 20 715 190 730 480 C 740 640 730 760 710 1000 C 600 1045 200 1045 90 1000 Z';

export const SHAPES = {
  zebra: { width: 1536, height: 1073, path: phylopicPath(ZEBRA, 1073), eye: { x: 122, y: 172, radius: 15, iris: '#5A4030' } },
  fish: { width: 1536, height: 1118, path: phylopicPath(FISH, 1118), eye: { x: 262, y: 420, radius: 30, iris: '#E8C86A' } },
  finger: { width: 800, height: 1050, path: new Path2D(FINGER) },
  cheetah: { width: 1500, height: 800, path: CHEETAH(), eye: { x: 118, y: 236, radius: 11, iris: '#C89A3C' } },
  giraffe: { width: 960, height: 1300, path: GIRAFFE(), eye: { x: 168, y: 110, radius: 12, iris: '#4A2E1A' } },
};

/* ---------- a word as a silhouette ---------- */

const LETTER = 200;            // units: the size of the font
const FATTER = 0.05;          // of LETTER: this much is added all around, or the thin strokes of the font would hold nothing
const APART = 0.09;            // of LETTER: added between one letter and the next, or they would melt together
const LINE = 0.95;             // of LETTER: from one line to the next
const FONT = `700 ${LETTER}px "Berenis ADF Pro", Georgia, serif`;

/* The word as a drawing for show() in skin.js, in one line, or in one line per word if it then gets
   larger in a box of this shape. */
export function wordShape(text, boxWidth, boxHeight) {
  const ruler = document.createElement('canvas').getContext('2d');
  ruler.font = FONT;
  /* Where a line starts and ends, how tall it is, and where each of its letters goes, from its start. */
  const measure = (line) => {
    const letters = [...line];
    const size = ruler.measureText(line);
    return {
      before: size.actualBoundingBoxLeft,
      after: size.actualBoundingBoxRight + APART * LETTER * (letters.length - 1),
      ascent: size.actualBoundingBoxAscent,
      descent: size.actualBoundingBoxDescent,
      letters: letters.map((letter, i) => [letter, ruler.measureText(letters.slice(0, i).join('')).width + APART * LETTER * i]),
    };
  };
  const lay = (lines) => {
    const sizes = lines.map(measure);
    const around = FATTER * LETTER + 6;
    const left = Math.max(...sizes.map((size) => size.before + size.after)) / 2;
    const above = sizes[0].ascent;
    const below = sizes[sizes.length - 1].descent;
    return {
      sizes, above: above + around,
      width: 2 * (left + around),
      height: above + below + LINE * LETTER * (lines.length - 1) + 2 * around,
    };
  };
  const zoom = ({ width, height }) => Math.min(boxWidth / width, boxHeight / height);
  const inOne = lay([text]);
  const inSeveral = lay(text.split(' ').filter(Boolean));
  const { sizes, above, width, height } = zoom(inSeveral) > zoom(inOne) ? inSeveral : inOne;
  return {
    width, height,
    thickness: 0.6 * LETTER,         // for its volume: that of a letter, not of the word
    /* The box of each letter: a few drops fall in each. */
    parts: sizes.flatMap(({ before, after, ascent, descent, letters }, i) => {
      const start = (width - before - after) / 2 + before;
      const foot = above + i * LINE * LETTER;
      return letters.filter(([letter]) => letter !== ' ').map(([letter, at]) => ({
        left: start + at, right: start + at + ruler.measureText(letter).width, top: foot - ascent, bottom: foot + descent,
      }));
    }),
    paint(ctx, wider) {
      ctx.font = FONT;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2 * FATTER * LETTER + wider;
      sizes.forEach(({ before, after, letters }, i) => {
        const x = (width - before - after) / 2 + before;
        const y = above + i * LINE * LETTER;
        for (const [letter, at] of letters) {
          ctx.fillText(letter, x + at, y);
          ctx.strokeText(letter, x + at, y);
        }
      });
    },
  };
}
