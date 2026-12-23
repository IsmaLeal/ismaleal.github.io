/* Stage 3, the optional maths · the growth term alpha c (1 - c) in seven steps. Four on one level
   (logistic.js): dc/dt as the slope of the level in time; with room and without it; the product, and where
   it is largest; the two levels of balance, and which one holds. Then, with the spreading of stage 2, the
   two halves on a line (wave.js): the Fisher-KPP equation and its front; the same front seen from one place
   (front.js), and what each half gives it; and the speed of the front,
   measured between two flags and compared with 2 sqrt(D alpha).
   s3-grow.js opens it after its last step and hands over the texts of the stage (ids s3cap, s3key...). */
import { byId, numberText, say, sayNote, setHighlighted, setPressed, showKeyIdea, signedText, tell, tr } from "../dom.js";
import { Front } from "../front.js";
import { Logistic } from "../logistic.js";
import { PARAMS } from "../model.js";
import { Wave } from "../wave.js";

const [SLOPE, COMPARE, PRODUCT, BALANCE, WAVE, PLACE, SPEED] = [0, 1, 2, 3, 4, 5, 6];
const SCENES = ["slope", "compare", "product", "balance"];
const SEEN_TIME = 1.5;             // "slope": the point has been moved over this much time
const NEAR_ZERO = 0.12;            // "balance": a ball let go below this began beside the 0
const { alpha } = PARAMS;

/* ready(): the reader has done what the step asks for. */
export default function setupGrowthMaths(ready) {
  const done = new Set();          // the steps whose idea the reader has seen happen
  const seen = new Set();          // what the reader has tried within the step
  let step = null;                 // the step shown, or null outside the maths
  let state = "idle";              // what the caption tells
  let active = false;
  let span = null;                 // "slope": the first and the last time where the point has been

  const level = new Logistic(byId("c3math"), (what) => {
    if (step === null) return;
    if (step === SLOPE) {
      const { t } = level.reading();
      span = span ? [Math.min(span[0], t), Math.max(span[1], t)] : [t, t];
      state = "held";
      if (span[1] - span[0] > SEEN_TIME) finish();
    } else if (step === COMPARE) {
      state = what === "rest" ? "rest" : (what === "held" ? "held" : "run");
      if (what === "rest") finish();
    } else if (step === PRODUCT) {
      state = "held";
      seen.add(level.level < 0.5 ? "low" : "high");
      if (seen.has("low") && seen.has("high") && what === "drop") finish();
    } else if (step === BALANCE) {
      balance(what);
    }
    write();
  });

  /* "balance": where the ball was let go decides what the caption says, and what is left to try. */
  function balance(what) {
    if (what === "held") { state = "held"; return; }
    const from = level.from;
    if (from === 0) { state = "zero"; return; }
    const side = from > 1 ? "above" : (from < NEAR_ZERO ? "low" : "mid");
    if (what !== "rest") { state = `${side}Run`; return; }
    seen.add(side);
    state = `${side}Rest`;
    if (seen.has("low") && seen.has("above")) finish();
  }

  const front = new Front(byId("c3front"), (what) => {
    if (step !== PLACE) return;
    state = what;
    if (state === "rest") finish();
    write();
  });

  const wave = new Wave(byId("c3wave"), (what) => {
    if (step === null) return;
    if (step === WAVE) {
      const kind = wave.on.spread ? (wave.on.grow ? "both" : "spread") : (wave.on.grow ? "grow" : "none");
      state = what === "rest" && kind === "both" && wave.state() === "full" ? "full" : kind;
      if (state === "full") finish();
    } else {
      state = wave.speed() === null ? (wave.passed[0] === null ? "run" : "first") : "measured";
      if (state === "measured") finish();
    }
    write();
  });

  function finish() {
    if (done.has(step)) return;
    done.add(step);
    ready();
  }

  function show(index) {
    step = index;
    state = "idle";
    span = null;
    seen.clear();
    level.pause();
    wave.pause();
    front.pause();
    if (step === PLACE) {
      front.clear();
      front.draw();
    } else if (step < WAVE) {
      level.use(SCENES[step]);
      level.draw();
    } else {
      wave.on.spread = true;
      wave.on.grow = true;
      wave.use(step === WAVE ? "free" : "race");
      if (active) wave.resume();
    }
    write();
  }

  function hide() {
    step = null;
    level.pause();
    wave.pause();
    front.pause();
  }

  function write() {
    if (step === null) return;
    say(byId("s3mhead"), tr(`m3t${step}`));
    const formula = 2 * Math.sqrt(wave.D * alpha);
    const measured = wave.speed();
    const { room, free } = level.pair();
    tell(byId("s3cap"), tr(`m3c${step}${state}`, {
      free: numberText(free[free.length - 1], free[free.length - 1] > 100 ? 0 : 1),
      room: numberText(room[room.length - 1]),
      less: measured === null ? "" : numberText(100 * (1 - measured / formula), 0),
    }) || tr(`m3c${step}idle`));
    showKeyIdea(byId("s3key"), done.has(step) ? tr(`m3k${step}`) : "");
    sayNote(byId("s3note"), tr(`m3note${step}`) || tr("m3note"));
    // the slope of the curve, and the equation at that level
    const reading = level.reading();
    say(byId("s3mslope"), numberText(reading.slope));
    say(byId("s3mrate"), numberText(reading.rate));
    // the push on the ball
    say(byId("s3mpush"), signedText(level.rate()));
    // the speed of the front
    say(byId("s3mDval"), numberText(wave.D, 1));
    say(byId("s3mformula"), numberText(formula));
    say(byId("s3mspeed"), measured === null ? "…" : numberText(measured));
    // what each half has given the marked place
    const { level: there, came, grown } = front.reading();
    say(byId("s3mlevel"), numberText(there));
    say(byId("s3mcame"), signedText(came));
    say(byId("s3mgrown"), signedText(grown));
    const play = byId("s3mplay");
    say(play, front.playing ? tr("pause") : tr("play"));
    setPressed(play, front.playing);
    setHighlighted(play, step === PLACE && state === "idle");
    for (const b of byId("s3meq").querySelectorAll("button")) {
      setPressed(b, wave.on[b.dataset.piece]);
      b.classList.toggle("off", !wave.on[b.dataset.piece]);
      setHighlighted(b, false);
    }
  }

  for (const b of byId("s3meq").querySelectorAll("button")) {
    b.addEventListener("click", () => {
      wave.on[b.dataset.piece] = !wave.on[b.dataset.piece];
      if (wave.state() !== "empty") wave.run();
      write();
    });
  }
  byId("s3mplay").addEventListener("click", () => {
    if (front.playing) front.pause(); else front.play();
    write();
  });
  byId("s3mclear").addEventListener("click", () => { wave.clear(); state = "idle"; write(); });
  byId("s3mD").addEventListener("input", (event) => {
    wave.D = Number(event.target.value);
    wave.clear();
    state = "idle";
    write();
  });

  return {
    show,
    hide,
    enter() {
      active = true;
      if (step === null) return;
      if (step < WAVE) level.resume(); else if (step === PLACE) front.draw(); else wave.resume();
    },
    leave() { active = false; level.pause(); wave.pause(); front.pause(); write(); },
    translate() { write(); level.draw(); wave.draw(); front.draw(); },
    redraw() { level.draw(); wave.draw(); front.draw(); },
  };
}
