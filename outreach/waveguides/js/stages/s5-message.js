/* Stage 5 · a word sent as light. Every letter is eight digits (its number in ISO 8859-1, written with ones and
   zeros); a 1 is a pulse, a 0 is a pulse that does not come. At the other end of the thread, which the reader
   can bend (bender.js), a detector adds up the energy that crosses it while each digit should arrive, and
   takes it for a 1 if it is at least BAR of the energy of a pulse. */
import { Bender } from "../bender.js";
import { askFor, byId, createBack, say, setHighlighted, showKeyIdea, small, tr } from "../dom.js";
import { A3, onComputer } from "../draw.js";
import { PULSE } from "../scenes.js";

const BAR = 0.4;
const START = 4 * PULSE;                  // where a pulse is put, along the thread (scenes.js, launch)

export default function setup() {
  const key = byId("s5key");
  const input = byId("s5word");
  let typed = false;                      // the reader has written a word: the page does not change it
  let text = "";                          // what is written there; the field itself changes before the page is told
  let resent = null;                      // a word that back sends again, whatever is written
  let active = false;
  let broken = false;
  let sent = false;                       // the reader has sent a word: what is left is to break it
  let word = "";
  let digits = [];                        // what is sent: true for a 1
  let sums = [];                          // the energy that has arrived for each digit
  let read = 0;                           // digits already read
  let slot = 0;                           // the time from a digit to the next
  let one = 1;                            // the energy of a pulse
  let sentUp = 0;                         // digits already on their way
  let over = false;                       // the whole word has arrived: it stays there until the reader does something
  let result = null;                      // what happened to the last word: told instead of the explanation

  const bender = new Bender(byId("c5"), [[0.5, onComputer() ? 0.44 : 0.36]], {
    speed: 12,
    onStart: begin,
    onFrame: frame,
    // a pull once the word has arrived sends it again, through the new bend
    onBend: () => { if (over) sim.restart(); },
    overlay(ctx, view, { scene }) {
      const e = scene.ends[0];
      const x = Math.min(view.w - 10, view.x(e.x));
      ctx.strokeStyle = A3;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, view.y(e.y - e.half)); ctx.lineTo(x, view.y(e.y + e.half)); ctx.stroke();
    },
  });
  const { sim } = bender;

  const letterOf = (bits) => {
    const code = bits.reduce((n, b) => 2 * n + (b ? 1 : 0), 0);
    // codes that are not a letter, a digit or a sign have no picture
    return code < 33 || (code > 126 && code < 161) || code === 173 ? "□" : String.fromCharCode(code);
  };

  function begin({ scene }) {
    over = false;
    scene.grid.clear();
    word = resent || clean(input.value) || tr("s5default");
    digits = [...word].flatMap((c) => c.charCodeAt(0).toString(2).padStart(8, "0").split("").map((d) => d === "1"));
    sums = digits.map(() => 0);
    read = 0;
    sentUp = 0;
    slot = 4.2 * PULSE * scene.slowness;
    // the energy of a pulse, weighed once in the empty world
    scene.launch();
    one = scene.grid.energy();
    scene.grid.clear();
    scene.source = () => {
      const due = Math.floor(scene.grid.time / slot);
      if (due < sentUp || sentUp >= digits.length) return;
      if (digits[sentUp]) scene.launch();
      sentUp += 1;
    };
    scene.measure = () => {
      const e = scene.ends[0];
      const late = (e.length - START) * scene.slowness;
      const n = Math.floor((scene.grid.time - late) / slot + 0.5);
      if (n >= 0 && n < sums.length) sums[n] += scene.grid.dt * scene.grid.flux(e.x, e.y, e.tx, e.ty, e.half);
      read = Math.max(read, Math.min(sums.length, n));
    };
    show();
  }

  let shown = "";
  function frame() {
    const now = `${sentUp} ${read}`;
    if (now === shown) return;
    shown = now;
    show();
    if (read >= digits.length) over = true;
  }

  const bits = () => sums.map((s) => s >= BAR * one);

  function show() {
    const got = bits();
    const boxes = (place, list, upTo, wrong) => {
      place.replaceChildren(...[...word].map((c, w) => {
        const letter = document.createElement("div");
        const eight = list.slice(8 * w, 8 * w + 8);
        const whole = upTo >= 8 * w + 8;
        const said = whole || !wrong ? letterOf(eight) : "·";
        letter.className = `letter${wrong && whole && said !== c ? " wrong" : ""}`;
        letter.append(said);
        const row = document.createElement("div");
        row.className = "bits";
        eight.forEach((b, i) => {
          const box = document.createElement("i");
          const n = 8 * w + i;
          box.className = n >= upTo ? "wait" : wrong && b !== digits[n] ? "lost" : b ? "one" : "";
          row.append(box);
        });
        letter.append(row);
        return letter;
      }));
    };
    boxes(byId("s5sent"), digits, sentUp, false);
    boxes(byId("s5got"), got, read, true);
    write();
  }

  /* The arrow to the next stage pulses once a word has arrived broken, while this stage is on screen. */
  function lead() {
    if (active) setHighlighted(byId("next"), broken);
  }

  function write() {
    const got = bits();
    let words = tr("s5c");
    if (digits.length && read >= digits.length) {
      const arrived = [...word].map((_, w) => letterOf(got.slice(8 * w, 8 * w + 8))).join("");
      if (arrived !== word && !broken) { broken = true; lead(); }
      result = arrived === word ? ["s5ok", { w: word }] : ["s5bad", { a: word, b: arrived }];
      words = `${tr(...result)} ${words}`;
    }
    // on a phone the explanation is not said again after the first word
    if (small.matches && result) words = tr(...result);
    say(byId("s5see"), words);
    if (result) byId("s5").classList.add("told");        // the first words are no longer the news (waveguides.css)
    say(byId("s5note"), tr("s5note"));
    askFor("s5", tr(broken ? "doneStage" : sent ? "s5dpull" : "s5d"), broken);
    showKeyIdea(key, broken ? tr("s5k") : "");
  }

  /* On a phone held upright the stage scrolls: up to the word, so that what arrives is on the screen too. */
  function showAll() {
    const stage = byId("s5");
    if (stage.scrollHeight <= stage.clientHeight) return;
    const above = byId("s5form").getBoundingClientRect().top - stage.getBoundingClientRect().top - stage.clientTop;
    stage.scrollBy({ top: above - 6, behavior: "smooth" });
  }
  byId("c5").addEventListener("pointerup", showAll);

  /* Only what the code has: no emoji, no spaces at the ends. */
  function clean(words) {
    return [...words.trim()].filter((c) => c.charCodeAt(0) > 32 && c.charCodeAt(0) < 256 && c.length === 1).slice(0, 7).join("");
  }

  input.addEventListener("input", () => { typed = true; text = input.value; });
  // on the click of the button, which the key of the keyboard makes too: what back takes back is what an event has
  // changed (../../../undo.js), and the form is sent after it
  byId("s5form").addEventListener("submit", (event) => event.preventDefault());
  byId("s5form").querySelector("button").addEventListener("click", (event) => {
    event.preventDefault();
    sent = true;
    input.blur();                         // on a phone the keyboard goes away, and the figure is seen
    sim.restart();
    showAll();
  });

  createBack("s5", {
    also: () => `${text} ${bender.touched}`,
    get: () => ({ text, typed, sent, over, bent: bender.bend(), held: bender.held !== null, quiet: { word, digits, sums, broken, result, told: byId("s5").classList.contains("told") } }),
    set({ quiet, ...was }) {
      ({ typed, sent } = was);
      text = typed ? was.text : tr("s5default");
      input.value = text;
      ({ broken, result } = quiet);
      byId("s5").classList.toggle("told", quiet.told);
      bender.bendAs(was.bent);
      resent = quiet.word;
      sim.restart();
      resent = null;
      if (was.over) {
        // the word had arrived: it is there again, and no light is on its way
        ({ digits, sums } = quiet);
        sentUp = digits.length;
        read = digits.length;
        over = true;
        show();
      }
      write();
      lead();
    },
  });

  return {
    enter() { active = true; lead(); sim.play(); write(); },
    leave() { active = false; sim.pause(); },
    translate() {
      if (!typed) { text = tr("s5default"); input.value = text; if (sim.scene) sim.restart(); }
      write();
      sim.draw();
    },
    redraw() { sim.draw(); },
  };
}
