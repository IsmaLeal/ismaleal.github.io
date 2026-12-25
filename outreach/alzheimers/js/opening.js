/* Stage 0 · how the page opens. The brain comes alone; while the title comes, large and in the middle, its regions and its
   connections come out; then the question under the title. After that nothing comes until the reader touches:
   1 → 2: the title and the question go to their place, and the rest of the words come; 2 → 3: it can be turned; 3 → 4
   (a turn is a touch too): a point can be tapped. The tap on a point ends it, and the switch of the connections comes.
   The step is in data-open of the stage, and css/alzheimers.css hides what has not come yet. Every piece has its place
   on the page from the start, so that nothing jumps: the words of the title and of the question, one by one, and the
   brain are only moved away from their places (transform). A finger that taps stands where the next thing will come. */
import { byId } from "./dom.js";

const LAST = 4;
const REVEAL_MS = 2600;            // the regions and the connections
const FLIGHT_MS = 1100;            // the title on its way: as in alzheimers.css
const LARGER = { h1: 1.75, p: 1.2 };       // the title and the question in the middle, compared with their place
// ms until the finger comes, at each step: after what comes with that step
const FINGER = { 1: 2800, 2: 1700, 3: 700 };

export class Opening {
  /* onChange(): at every step, and when it is over. */
  constructor(stage, brain, onChange) {
    this.stage = stage;
    this.brain = brain;
    this.onChange = onChange;
    this.step = 0;                 // 0: nothing yet; 1 to LAST; null: over
    this.box = brain.canvas.parentElement;
    this.lines = [stage.querySelector("h1"), stage.querySelector("h1 + p")];
    this.finger = byId("s0tap");
    this.turned = false;           // the click that comes after a turn with the mouse is not another touch
    brain.reveal = 0;
    stage.addEventListener("click", (event) => {
      if (this.turned || !this.step || this.step === LAST || event.target.closest("a, .zoom, .parts")) return;
      this.go(this.step + 1);
    });
  }

  /* Whether a tap on a point does nothing yet. */
  get early() { return this.step !== null && this.step < LAST; }

  start() {
    if (this.step !== 0) return;
    this.split();
    this.brain.show(null);
    this.brain.comeOut(REVEAL_MS);
    this.go(1);
  }

  /* Again at one of its steps, from another one or once it is over: the first one plays from the beginning. */
  at(step) {
    this.stage.classList.remove("told", "reread");
    if (step > 1) { this.go(step); return; }
    this.step = 0;
    this.stage.dataset.open = 0;
    this.stage.classList.remove("flying");
    this.brain.reveal = 0;
    this.brain.arrive();
    void this.stage.offsetWidth;   // the words are gone before they begin to come
    this.start();
  }

  /* The reader has turned the brain. */
  turn() {
    if (!this.step || this.step === LAST) return;
    this.turned = true;
    setTimeout(() => { this.turned = false; }, 50);
    this.go(this.step + 1);
  }

  go(step) {
    this.step = step;
    this.stage.dataset.open = step;
    if (step === 2) {
      this.stage.classList.add("flying");
      setTimeout(() => this.stage.classList.remove("flying"), FLIGHT_MS + 100);
      for (const el of [this.box, ...this.words()]) el.style.transform = "";
    }
    this.finger.hidden = step === LAST;
    this.place();
    if (step < LAST) this.finger.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: FINGER[step], fill: "backwards" });
    this.onChange();
  }

  end() {
    if (this.step === null) return;
    this.step = null;
    delete this.stage.dataset.open;
    this.stage.classList.remove("flying");
    for (const el of [this.box, ...this.words()]) el.style.transform = "";
    if (!this.brain.growth) this.brain.reveal = 1;
    this.finger.hidden = true;
    this.onChange();
  }

  words() { return this.lines.flatMap((line) => [...line.children]); }

  /* Each word of the two lines, an element of its own. */
  split() {
    for (const line of this.lines) {
      const words = line.textContent.split(" ").map((word) => {
        const span = document.createElement("span");
        span.className = "w";
        span.textContent = word;
        return span;
      });
      line.replaceChildren(...words.flatMap((span, k) => (k ? [" ", span] : [span])));
    }
  }

  /* The place of an element in the stage, whatever its transform: [x, y]. */
  placeOf(el) {
    const from = (e) => (e ? from(e.offsetParent).map((v, k) => v + [e.offsetLeft, e.offsetTop][k]) : [0, 0]);
    const [own, stage] = [from(el), from(this.stage)];
    return [own[0] - stage[0], own[1] - stage[1]];
  }

  /* After a change of size or of language too. */
  place() {
    if (!this.step || !this.stage.clientWidth) return;
    const [wide, high] = [this.stage.clientWidth, this.stage.clientHeight];
    if (this.step > 1) {
      const cap = byId("s0cap");
      const [x, y] = this.placeOf(cap.querySelector(this.step === 2 ? ".see" : ".do"));
      this.putFinger(x, y + (this.step === 2 ? 0 : 6));
      return;
    }
    // the words in rows, each row in the middle
    const rows = [];
    let y = 0;
    for (const line of this.lines) {
      const larger = LARGER[line.localName];
      const space = 0.27 * parseFloat(getComputedStyle(line).fontSize) * larger;
      let row = null;
      for (const el of line.children) {
        const w = el.offsetWidth * larger;
        if (!row || row.w + space + w > 0.88 * wide) {
          row = { y, w: -space, words: [], larger };
          rows.push(row);
          y += el.offsetHeight * larger;
        }
        row.words.push([el, row.w + space]);
        row.w += space + w;
      }
      y += 0.5 * space;
    }
    const { canvas } = this.brain;
    const brainHigh = (this.brain.scale / this.brain.zoom) * 60;        // of the drawing: its height in units of the data
    const finger = 64;
    const top = Math.max(34, (high - brainHigh - y - finger) / 2);
    const words = Math.min(top + brainHigh + 8, high - y - finger - 10);  // where there is no room, over the foot of the brain
    for (const row of rows) {
      for (const [el, x] of row.words) {
        const [ox, oy] = this.placeOf(el);
        el.style.transform = `translate(${(wide - row.w) / 2 + x - ox}px, ${words + row.y - oy}px) scale(${row.larger})`;
      }
    }
    const [bx, by] = this.placeOf(canvas);
    this.box.style.transform = `translate(${wide / 2 - bx - canvas.clientWidth / 2}px, ${top + brainHigh / 2 - by - canvas.clientHeight / 2}px)`;
    this.putFinger(wide / 2 - this.finger.offsetWidth / 2, words + y + 8);
  }

  putFinger(x, y) {
    this.finger.style.left = `${x}px`;
    this.finger.style.top = `${y}px`;
  }
}
