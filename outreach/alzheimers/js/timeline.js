/* The time line of a simulation that is already computed: a slider, a play button and the model time.
   The elements are found by the id of the stage: id + "slide", "time" and "play" (any of them may be
   missing). `onFrame(k)` draws frame k. Nothing runs unless it is playing. */
import { byId, numberText, setPressed, tr } from "./dom.js";
import { DT } from "./model.js";

export function createTimeline(id, { frames, seconds, onFrame }) {
  const slider = byId(`${id}slide`);
  const time = byId(`${id}time`);
  const play = byId(`${id}play`);
  const last = frames - 1;
  const state = { k: 0, playing: false, at: 0 };
  if (slider) slider.max = String(last);

  function paint() {
    const k = Math.round(state.k);
    if (slider) {
      slider.value = String(k);
      slider.style.setProperty("--done", `${(100 * k) / last}%`);
    }
    if (time) time.textContent = numberText(k * DT, 1);
    if (play) {
      play.textContent = state.playing ? tr("pause") : tr("play");
      setPressed(play, state.playing);
    }
    onFrame(k);
  }

  function tick(now) {
    if (!state.playing) return;
    state.k += (Math.max(0, now - state.at) / 1000) * (last / seconds);
    state.at = now;
    if (state.k >= last) {
      state.k = last;
      state.playing = false;
    }
    paint();
    if (state.playing) requestAnimationFrame(tick);
  }

  // from the start when the run is over, or when asked to (a seed was just chosen)
  function start(fromStart) {
    if (fromStart || state.k >= last) state.k = 0;
    const running = state.playing;
    state.playing = true;
    state.at = performance.now();
    paint();
    if (!running) requestAnimationFrame(tick);
  }

  function pause() {
    state.playing = false;
    paint();
  }

  if (slider) slider.addEventListener("input", () => {
    state.playing = false;
    state.k = Number(slider.value);
    paint();
  });
  if (play) play.addEventListener("click", () => { if (state.playing) pause(); else start(false); });

  return {
    start,
    pause,
    refresh: paint,
    goTo(k) { state.playing = false; state.k = Math.max(0, Math.min(last, k)); paint(); },
    get frame() { return Math.round(state.k); },
    get playing() { return state.playing; },
  };
}
