/* The last places of a moving point, drawn as a line that fades towards its old end.
   The places are in the units of a scene: (0, 0) is the middle of its frame and 1 its radius. */

const PIECE = 3;      // segments drawn with one stroke
const FADE = 1.7;     // how fast the line fades towards its old end

export function createTrail(length) {
  const xs = new Float32Array(length);
  const ys = new Float32Array(length);
  let next = 0;
  let count = 0;

  return {
    add(x, y) {
      xs[next] = x;
      ys[next] = y;
      next = (next + 1) % length;
      count = Math.min(length, count + 1);
    },

    /* All that it is now, and being again what it was. */
    keep: () => ({ xs, ys, next, count }),
    recall(kept) {
      xs.set(kept.xs);
      ys.set(kept.ys);
      ({ next, count } = kept);
    },

    draw(ctx, frame, color, width) {
      if (count < 2) return;
      const oldest = (next - count + length) % length;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      for (let from = 0; from < count - 1; from += PIECE) {
        const to = Math.min(count - 1, from + PIECE);
        const age = (count - 1 - to) / (length - 1);
        ctx.globalAlpha = (1 - age) ** FADE;
        ctx.beginPath();
        for (let i = from; i <= to; i++) {
          const at = (oldest + i) % length;
          ctx.lineTo(frame.x + frame.radius * xs[at], frame.y + frame.radius * ys[at]);
        }
        ctx.stroke();
      }
      ctx.restore();
    },
  };
}
