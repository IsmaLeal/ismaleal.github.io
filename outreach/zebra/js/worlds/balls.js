/* Little balls that wander and react: the two substances of the page, seen so close that they can be counted.

   A green ball is food; a golden one, the substance that eats it. Two things can happen, each with its switch:
     moves    every ball takes a step in any direction, at every moment: that is all diffusion is
     reacts   a green ball with two golden ones beside it turns golden: U + 2V → 3V, as in ../recipe.js
   This file knows nothing of the page: all lengths are in pixels, from the corner of the box. */
import { TAU } from '../math.js';

const STEP = 62;               // px: how far a ball gets, more or less, in one second
const NEAR = 13;               // px: this close, balls touch
const FLASH_SECONDS = 1.1;     // for which a ball that has just turned golden shows it
const TRAIL = 260;             // places remembered of the ball that leaves a trail
const MOST = 5000;

export function createBalls() {
  let width = 0;
  let height = 0;

  const balls = {
    list: [],                  // { x, y, gold, flash }; flash: seconds left
    trail: [],                 // the places of the followed ball
    followed: null,
    moves: true,
    reacts: false,

    /* An empty box, with this many green balls scattered in it. */
    start(newWidth, newHeight, greens) {
      width = newWidth;
      height = newHeight;
      balls.list = Array.from({ length: greens }, () => ({
        x: Math.random() * width, y: Math.random() * height, gold: false, flash: 0,
      }));
      balls.trail = [];
      balls.followed = null;
    },

    /* The balls as they are, and those balls again (../undo.js). */
    keep: () => ({
      width, height, list: balls.list.map((ball) => ({ ...ball })), trail: balls.trail.slice(), followed: balls.list.indexOf(balls.followed),
    }),
    putBack(kept) {
      ({ width, height } = kept);
      balls.list = kept.list;
      balls.trail = kept.trail;
      balls.followed = kept.list[kept.followed] ?? null;
    },

    /* A handful of golden balls around (x, y); one of them leaves a trail if none does yet. */
    pour(x, y, count, reach) {
      for (let n = 0; n < count && balls.list.length < MOST; n++) {
        const angle = Math.random() * TAU;
        const far = reach * Math.sqrt(Math.random());
        balls.list.push({
          x: Math.min(width, Math.max(0, x + far * Math.cos(angle))),
          y: Math.min(height, Math.max(0, y + far * Math.sin(angle))),
          gold: true, flash: 0,
        });
      }
      if (!balls.followed) balls.followed = balls.list[balls.list.length - 1];
    },

    get golds() {
      return balls.list.reduce((sum, ball) => sum + (ball.gold ? 1 : 0), 0);
    },

    step(dt) {
      if (balls.moves) {
        const size = STEP * Math.sqrt(dt);      // a walk at random gets as far as the root of the time
        for (const ball of balls.list) {
          const angle = Math.random() * TAU;
          ball.x += size * Math.cos(angle);
          ball.y += size * Math.sin(angle);
          // the walls send it back
          if (ball.x < 0 || ball.x > width) ball.x = Math.min(width, Math.max(0, ball.x < 0 ? -ball.x : 2 * width - ball.x));
          if (ball.y < 0 || ball.y > height) ball.y = Math.min(height, Math.max(0, ball.y < 0 ? -ball.y : 2 * height - ball.y));
        }
        if (balls.followed) {
          balls.trail.push([balls.followed.x, balls.followed.y]);
          if (balls.trail.length > TRAIL) balls.trail.shift();
        }
      }
      for (const ball of balls.list) ball.flash = Math.max(0, ball.flash - dt);
      if (balls.reacts) balls.react();
    },

    react() {
      // the golden balls, sorted into squares as wide as the distance at which they touch
      const across = Math.ceil(width / NEAR) + 1;
      const squares = new Map();
      for (const ball of balls.list) {
        if (!ball.gold) continue;
        const square = Math.floor(ball.y / NEAR) * across + Math.floor(ball.x / NEAR);
        if (squares.has(square)) squares.get(square).push(ball);
        else squares.set(square, [ball]);
      }
      const turned = [];
      for (const ball of balls.list) {
        if (ball.gold) continue;
        const column = Math.floor(ball.x / NEAR);
        const row = Math.floor(ball.y / NEAR);
        let touching = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (column + dx < 0 || column + dx >= across) continue;
            for (const other of squares.get((row + dy) * across + column + dx) ?? []) {
              if (Math.hypot(other.x - ball.x, other.y - ball.y) < NEAR) touching += 1;
            }
          }
        }
        if (touching >= 2) turned.push(ball);
      }
      for (const ball of turned) {
        ball.gold = true;
        ball.flash = FLASH_SECONDS;
      }
    },

    /* Draws them on a canvas, with the corner of the box at (left, top). */
    draw(ctx, left, top, radius) {
      ctx.save();
      ctx.translate(left, top);
      const discs = (which, size, colour) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        for (const ball of balls.list) {
          if (!which(ball)) continue;
          ctx.moveTo(ball.x + size, ball.y);
          ctx.arc(ball.x, ball.y, size, 0, TAU);
        }
        ctx.fill();
      };
      discs((ball) => !ball.gold, radius, '#7FC481');
      discs((ball) => ball.gold, radius * 1.15, '#E3D26A');
      discs((ball) => ball.flash > 0, radius * 1.7, 'rgba(254, 172, 158, 0.75)');
      if (balls.followed && balls.moves) {
        ctx.strokeStyle = '#FEAC9E';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        balls.trail.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
        ctx.fillStyle = '#FEAC9E';
        ctx.beginPath();
        ctx.arc(balls.followed.x, balls.followed.y, radius * 2, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    },
  };
  return balls;
}
