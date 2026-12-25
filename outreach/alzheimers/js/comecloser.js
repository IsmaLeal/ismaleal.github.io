/* Stage 2 · how the dish of many.js becomes the room of cloud.js, in one movement of the eye: it comes closer and closer
   to a small piece of the dish, until the colour turns out to be proteins, and the piece turns out to be the room. If the
   glasses have not turned into the dish yet, they do it first (fromabove.js). */
import { WHOLE as TURN } from "./fromabove.js";

const CLOSER = 4;                  // seconds that the eye takes to get to the room
const HURRY = 2;                   // the glasses turn into the dish this many times faster than in their own step
const TIMES = 40;                  // the room is seen this many times larger at the end than in the dish
// between which sizes of the room each part lasts; 1: as it is at the end
const GRAINS = [1 / 14, 1 / 4];    // the colour of the dish gives way to the proteins
const WALLS = [0.55, 1];           // the walls and the rings come, and what is out of the room goes

const smooth = (s) => { const v = Math.max(0, Math.min(1, s)); return v * v * (3 - 2 * v); };
const between = (a, b, s) => a + (b - a) * s;
const part = ([from, to], size) => smooth(Math.log(size / from) / Math.log(to / from));

/* dish: what many.js leaves (its leave()). */
export class Closer {
  constructor(dish) {
    this.dish = dish;
    this.turning = dish.turned;    // seconds of the turn of the glasses that have gone by: TURN, there is the dish
    this.time = 0;                 // seconds since the eye began to come closer
  }

  get over() { return this.time >= CLOSER; }

  move(seconds) {
    if (this.turning < TURN) { this.turning = Math.min(TURN, this.turning + HURRY * seconds); return; }
    this.time += seconds;
    if (this.view().grains < 1) this.dish.move(seconds);       // the drop goes on spreading while it is seen
  }

  /* close: from 0, all of the dish, to 1, the room; size: that of the room, 1 at the end; and how much there is of the
     proteins (grains) and of the walls. */
  view() {
    const close = smooth(this.time / CLOSER);
    const size = TIMES ** (close - 1);
    return { close, size, grains: part(GRAINS, size), walls: part(WALLS, size) };
  }

  /* One moment of it, on a canvas with this corner (cornerOf), where the room has its middle at (cx, cy) at the end.
     drawRoom(x, y, view, clip) draws the proteins and the room around (x, y); clip() leaves only what is in the dish. */
  draw(ctx, corner, cx, cy, drawRoom) {
    const { dish } = this;
    const [left, top] = [dish.corner[0] - corner[0], dish.corner[1] - corner[1]];
    const place = { x: dish.place.x + left, y: dish.place.y + top, r: dish.place.r };
    if (this.turning < TURN) {
      dish.drawTurn(ctx, this.turning, place, dish.stood[0] - corner[0], dish.stood[1] - corner[1]);
      return;
    }
    this.goal = this.goal || dish.calmest();                   // of the dish, in radii from its centre: where the room is
    const view = this.view();
    const times = TIMES ** view.close;
    const [fx, fy] = this.goal.map((side) => side * place.r);
    const [x, y] = [between(place.x + fx, cx, view.close), between(place.y + fy, cy, view.close)];
    const now = { x: x - fx * times, y: y - fy * times, r: place.r * times };
    if (view.grains < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - view.grains;
      dish.draw(ctx, now);
      ctx.restore();
    }
    if (view.grains > 0) {
      drawRoom(x, y, view, () => {
        ctx.beginPath();
        ctx.arc(now.x, now.y, now.r, 0, Math.PI * 2);
        ctx.clip();
      });
    }
  }
}
