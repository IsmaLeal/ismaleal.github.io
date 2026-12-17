/* Stage 2, the optional maths · why spreading is a second derivative, in six steps on one row of points
   (profile.js): the slope; how the slope changes; the same number as the distance to the mean of the two
   neighbours; the row left to run; the equation du/dt = D d²u/dx²; and the row as the glasses of the stage,
   which is where the sum over the neighbours of a network comes from.
   s2-spread.js opens it after its last step and hands over the texts of the stage (ids s2cap, s2key...). */
import { byId, numberText, say, setHighlighted, setPressed, showKeyIdea, signedText, tr } from "../dom.js";
import { Profile, SPEED } from "../profile.js";

const [SLOPE, BEND, MEAN, RUN, EQUATION, GLASSES] = [0, 1, 2, 3, 4, 5];
const VIEWS = ["slope", "bend", "mean", "run", "equation", "glasses"];
const SHAPES = ["bump", "step", "ramp"];     // what the button "another shape" goes through
const PIECES = ["change", "speed", "bend"];
const BENT = 0.05;                 // a change of slope that the eye sees
const FLAT = 0.005;                // and one that it does not

/* ready(): the reader has done what the step asks for. */
export default function setupSpreadMaths(ready) {
  const done = new Set();          // the steps whose idea the reader has seen happen
  const touched = new Set();       // the pieces of the equation already touched
  let step = null;                 // the step shown, or null outside the maths
  let state = "idle";              // what the caption tells: "idle", "held", "run", "even"
  let nextShape = 0;

  const profile = new Profile(byId("c2math"), (what) => {
    if (step === null) return;
    if (what === "even") { state = "even"; finish(); }
    else if (what === "tick") state = "run";
    else if (what === "held") state = "held";
    if (what === "drop") {
      if (step === SLOPE || step === MEAN || step === GLASSES) finish();
      if (step === BEND && Math.abs(profile.bend()) > BENT) finish();
    }
    write();
  });

  function finish() {
    if (done.has(step)) return;
    done.add(step);
    ready();
  }

  function show(index) {
    const first = step === null;
    step = index;
    state = "idle";
    // each step goes on with the shape that the reader left, unless it needs its own to make its point
    let shape = null;
    if (first || step === SLOPE || step === BEND) shape = "ramp";
    else if (profile.difference() < BENT) shape = "bump";
    profile.use(VIEWS[step], shape);
    if (step === SLOPE) profile.selected = 4;
    write();
    profile.draw();
  }

  function hide() {
    step = null;
    profile.pause();
  }

  function captionKey() {
    if (step === BEND && state !== "idle") return Math.abs(profile.bend()) < FLAT ? "m2c1flat" : "m2c1held";
    if (step === EQUATION) return `m2c4${profile.piece || "idle"}`;
    if (step === RUN || step === GLASSES) return `m2c${step}${state === "held" ? "idle" : state}`;
    return `m2c${step}${state === "idle" ? "idle" : "held"}`;
  }

  function write() {
    if (step === null) return;
    const u = profile.u;
    const i = profile.inner();
    say(byId("s2mhead"), tr(`m2t${step}`));
    say(byId("s2cap"), tr(captionKey()) || tr(`m2c${step}idle`));
    showKeyIdea(byId("s2key"), done.has(step) ? tr(`m2k${step}`) : "");
    say(byId("s2note"), tr(step === EQUATION ? "m2noteEq" : "m2note"));
    say(byId("s2mslope"), signedText(profile.slope()));
    say(byId("s2mright"), `(${signedText(profile.slope(i))})`);
    say(byId("s2mleft"), `(${signedText(profile.slope(i - 1))})`);
    say(byId("s2mbend"), signedText(profile.bend()));
    say(byId("s2mmean"), signedText(profile.bend()));
    say(byId("s2mhalf"), signedText(profile.bend() / 2));
    // the glasses: what comes in through each pipe of the chosen one
    const g = profile.selected;
    const sides = [g - 1, g + 1].filter((k) => k >= 0 && k < u.length);
    const sum = sides.map((k) => `(${numberText(u[k])} − ${numberText(u[g])})`).join(" + ");
    say(byId("s2mpipes"), `${sum} = ${signedText(sides.reduce((all, k) => all + u[k] - u[g], 0))}`);
    say(byId("s2mtotal"), tr("s2total", { n: numberText(profile.total()) }));
    say(byId("s2mDval"), numberText(profile.speed, 1));
    const play = byId("s2mplay");
    say(play, profile.playing ? tr("pause") : tr("play"));
    setPressed(play, profile.playing);
    setHighlighted(play, step === RUN && state === "idle" && !done.has(RUN));
    for (const b of byId("s2meq").querySelectorAll("button")) {
      setPressed(b, b.dataset.piece === profile.piece);
      setHighlighted(b, step === EQUATION && touched.size === 0 && b.dataset.piece === "change");
    }
  }

  byId("s2mplay").addEventListener("click", () => {
    if (profile.playing) { profile.pause(); state = "idle"; } else { state = "run"; profile.play(); }
    write();
  });
  byId("s2mshape").addEventListener("click", () => {
    profile.shape(SHAPES[nextShape % SHAPES.length]);
    nextShape += 1;
    profile.touched = true;
    state = "idle";
    write();
  });
  byId("s2mD").addEventListener("input", (event) => {
    profile.speed = Number(event.target.value);
    profile.piece = "speed";
    touched.add("speed");
    profile.draw();
    write();
  });
  for (const b of byId("s2meq").querySelectorAll("button")) {
    b.addEventListener("click", () => {
      profile.piece = profile.piece === b.dataset.piece ? null : b.dataset.piece;
      if (profile.piece) touched.add(profile.piece);
      if (touched.size === PIECES.length) finish();
      profile.draw();
      write();
    });
  }
  byId("s2mD").value = String(SPEED);

  return {
    show,
    hide,
    leave() { profile.pause(); if (step !== null && state === "run") state = "idle"; write(); },
    translate() { write(); profile.draw(); },
    redraw() { profile.draw(); },
  };
}
