/* What the reader does can be undone, on every page: the back button of a stage first takes back what the reader has
   done in the step on the screen, one thing at a time, and only then goes to the step before.
   Nothing is said by the figures. Everything as it is just before an event of the reader is compared with everything as
   it is just after it: no time goes by in between, so that what is different is what the reader has done, and not what
   moves by itself. What was there before is then kept, to come back to it.
   Touches in a row that leave the words as they were are one thing: back goes to before the first of them. */

// what is never changed once made, or has nothing to do with the reader: it is kept as it is, without a copy
const SAME = new Set(["canvas", "loop", "onChange", "grid", "pictures", "drawn", "still", "layer", "layerBox", "trail", "L", "volumes", "pipes"]);
const EVENTS = ["pointerdown", "pointerup", "click", "input", "change", "keydown"];
const KEYS = ["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"];

const isPlain = (value) => Object.getPrototypeOf(value) === Object.prototype;

function copy(value) {
  if (typeof value !== "object" || value === null) return value;
  if (Array.isArray(value)) return value.map(copy);
  if (ArrayBuffer.isView(value)) return value.slice();
  if (value instanceof Set) return new Set(value);
  if (value instanceof Map) return new Map([...value].map(([key, one]) => [key, copy(one)]));
  if (!isPlain(value)) return value;               // a canvas, another object of the page: the same one
  return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, SAME.has(key) ? one : copy(one)]));
}

function equal(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) || ArrayBuffer.isView(a)) {
    return a.length === b.length && a.every((one, i) => equal(one, b[i]));
  }
  if (a instanceof Set) return b instanceof Set && a.size === b.size && [...a].every((one) => b.has(one));
  if (a instanceof Map) return b instanceof Map && a.size === b.size && [...a].every(([key, one]) => b.has(key) && equal(one, b.get(key)));
  if (!isPlain(a) || !isPlain(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => equal(a[key], b[key]));
}

/* What a figure (an object of a class) has of its own, without its functions. */
const own = (figure, leave) => Object.keys(figure).filter((key) => !SAME.has(key) && !leave.has(key) && typeof figure[key] !== "function");

/* stage: the section.
   figures(): the drawings that the reader plays with now; what they have is kept and put back by itself.
   get(): what the stage remembers, as an object; what is under its key `quiet` is put back too, but a change there alone
   is not something that the reader has done (how far a run has got).
   set(kept): puts that back, and shows it. The figures have been put back already: they are to be drawn, and to go on.
   words(): what is told now. ignore(event): true for an event that is not to be undone.
   leave: names of what a figure has that does not count. onChange(): there is something to undo now, or nothing any more. */
export function createUndo(stage, { figures = () => [], get = () => ({}), set = () => {}, words = null, ignore = () => false, leave = [], onChange = () => {} }) {
  const kept = [];
  const left = new Set(leave);
  let before = null;               // { event, now }: everything just before the event that is going by
  let counted = false;             // what this touch has done is kept already
  let pressed = false;             // the click that comes belongs to a touch
  const told = words || (() => [...stage.querySelectorAll(".txt, .lesson")].map((element) => element.textContent).join("|"));

  const take = () => ({
    words: told(),
    figures: figures().map((figure) => ({ figure, data: Object.fromEntries(own(figure, left).map((key) => [key, copy(figure[key])])) })),
    stage: copy(get()),
  });
  const same = (a, b) => equal({ ...a.stage, quiet: null }, { ...b.stage, quiet: null })
    && a.figures.length === b.figures.length && a.figures.every(({ figure, data }, i) => figure === b.figures[i].figure && equal(data, b.figures[i].data));

  const coming = (event) => {
    before = null;
    if (event.type === "keydown" && event.key === "Tab") counted = false;      // to another control: what comes is something else
    if (event.type === "keydown" && !KEYS.includes(event.key)) return;
    if (event.type === "pointerdown") { counted = false; pressed = true; }
    else if (event.type === "keydown") { if (!event.repeat) counted = false; pressed = false; }
    else if (event.type === "click" && !pressed && event.detail === 0 && !event.isTrusted) counted = false;
    if (counted || event.target.closest("a, .nav, .parts, .handle") || ignore(event)) return;
    before = { event, now: take() };
  };
  const gone = (event) => {
    if (!before || before.event !== event) return;
    const { now } = before;
    before = null;
    if (same(now, take())) return;
    counted = true;
    if (kept.length && kept[kept.length - 1].words === now.words) return;
    kept.push(now);
    onChange();
  };
  for (const type of EVENTS) {
    stage.addEventListener(type, coming, true);
    window.addEventListener(type, gone);
  }

  return {
    get any() { return kept.length > 0; },
    /* Another step: what was done in the one before is not undone from here. */
    clear() {
      kept.length = 0;
      before = null;
      counted = true;
      onChange();
    },
    /* Takes the last thing back. Whether there was one. */
    back() {
      const last = kept.pop();
      if (!last) return false;
      for (const { figure, data } of last.figures) {
        if (figure.pause) figure.pause();
        Object.assign(figure, data);
        if (figure.restored) figure.restored();
      }
      set(last.stage);
      onChange();
      return true;
    },
  };
}
