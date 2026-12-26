/* A crowd of directions seen from you that push one another away until any two are 60 degrees apart,
   if they fit. Stage 6 uses it, on a sheet of paper (a circle of directions) and in the whole sky
   (a sphere of them).

   createCrowd(isFlat) gives an object with
     places        the directions, [x, y, z] of length 1; on paper z is always 0
     add(place)    one more, there
     step(dt)      they move
     nearest(i)    the angle from that one to the one nearest to it, in degrees; 360 if it is alone
     narrowest()   the smallest of those angles
     clear()
     keep(), putBack(kept)   as it is now, and as it was */
import { clamp, mix, smoothStep } from './math.js';
import { add, cross, dot, normalize, scale } from './space.js';

const DEGREE = Math.PI / 180;
/* How quickly the push grows as two of them come nearer. Just after one more has come in the push
   reaches far, and they all make room together; then it grows steeper, and only the nearest ones
   push: that opens the narrowest gap as far as it goes. */
const STEEP = [8, 30];
const STEEPER_SECONDS = [0.6, 1.5];     // after the last one came in
const PACE = 5;            // how far a push moves them
const LONGEST_MOVE = 0.012;             // per substep, in radians
const SUBSTEP = 1 / 480;   // s

export function createCrowd(isFlat) {
  const places = [];
  const angle = (a, b) => Math.acos(clamp(dot(a, b), -1, 1)) / DEGREE;

  let settling = 0;        // seconds since the last one came in

  function substep() {
    const [begins, ends] = STEEPER_SECONDS;
    const steep = mix(...STEEP, smoothStep((settling - begins) / (ends - begins)));
    settling += SUBSTEP;
    const pushes = places.map(() => [0, 0, 0]);
    let strongest = 4;
    for (let i = 0; i < places.length; i++) {
      for (let j = 0; j < i; j++) {
        const apart = add(places[i], scale(places[j], -1));
        const gap = Math.max(0.02, Math.hypot(...apart));      // 1 at 60 degrees
        const strength = gap ** -steep;
        const push = scale(apart, strength / gap);
        strongest = Math.max(strongest, strength);
        pushes[i] = add(pushes[i], push);
        pushes[j] = add(pushes[j], scale(push, -1));
      }
    }
    // the steeper and the stronger the pushes, the smaller the steps, or they would shake
    const stride = 4 * PACE * STEEP[0] / steep / strongest * SUBSTEP;
    places.forEach((place, i) => {
      // only along the sphere: no push takes it nearer to you or farther
      let move = scale(add(pushes[i], scale(place, -dot(pushes[i], place))), stride);
      const size = Math.hypot(...move);
      if (size > LONGEST_MOVE) move = scale(move, LONGEST_MOVE / size);
      places[i] = normalize(add(place, move));
    });
  }

  const crowd = {
    places,
    add(place) {
      let start = normalize(isFlat ? [place[0], place[1], 0] : place);
      // two on the very same place would not know which way to go
      const aside = isFlat ? [-start[1], start[0], 0] : normalize(cross(start, Math.abs(start[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
      while (places.some((other) => angle(other, start) < 1)) start = normalize(add(start, scale(aside, 0.03)));
      places.push(start);
      settling = 0;
    },
    step(dt) {
      for (let left = dt; left > 1e-6; left -= SUBSTEP) substep();
    },
    nearest: (i) => places.reduce((least, other, j) => (i === j ? least : Math.min(least, angle(other, places[i]))), 360),
    narrowest: () => Math.min(360, ...places.map((_, i) => crowd.nearest(i))),
    clear() {
      places.length = 0;
    },
    keep: () => ({ places, settling }),
    putBack(kept) {
      places.splice(0, places.length, ...kept.places);
      settling = kept.settling;
    },
  };
  return crowd;
}
