/* A drawing that moves: calls onFrame(seconds since the frame before) on every frame, until onFrame returns
   false or stop() is called. start() while it is running does nothing. */
const LONGEST_FRAME = 0.04;        // seconds: a late frame does not make the sum jump

export function createLoop(onFrame) {
  let running = false;
  let turn = 0;                    // which start() a frame belongs to: a stopped run leaves one frame behind
  return {
    get running() { return running; },
    stop() { running = false; },
    start() {
      if (running) return;
      running = true;
      turn += 1;
      const mine = turn;
      let before = performance.now();
      const frame = (now) => {
        if (!running || mine !== turn) return;
        const seconds = Math.min(LONGEST_FRAME, Math.max(0, (now - before) / 1000));
        before = now;
        if (onFrame(seconds) === false) running = false;
        if (running) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    },
  };
}
