/* Stage 0 · one brain, turned by hand. A tap on a region lights its fibres. Its switch has a third side, which
   no other stage has: the same thing as mathematicians see it. The regions leave the brain and stand in a
   ring (ring.js), and with them comes the matrix of the weights twice: in colours (matrix.js) and with its
   numbers (numbers.js); a point of the graph and its row in the two matrices light together.
   The page opens little by little, at each touch of the reader (../opening.js); the switch comes when a point has been tapped.
   The reader is led to the two other sides of the switch, one at a time, and at the reader's own pace: no clock
   decides anything. Until then no other side answers, and in the graph, while the reader is led, neither do the two of the brain (lock). A small circle beats on the corner of a side not pressed yet (.unseen in alzheimers.css).
   Its words come when the reader has touched the brain, and stay until that side is pressed.
   On a computer they are under that side; on a phone they take the place of
   what to do, over the switch, so that nothing covers the brain.
   The first time, the graph and the matrices do not come all at once: the reader is led (`tour`), and nothing
   but the next thing to do answers. 1: the graph alone, and a point to tap: a circle beats on that of most
   fibres (HUB), and any other one will do (`picked`). 2: the regions go back into the brain, where that point
   is a region, with its fibres, and the reader can turn it. 3: the graph again and the whole matrix of numbers, with an arrow from that
   point to its row, and three cards (`cards`). With the first one the point takes a colour, which goes to its row and
   grows on its way until it covers it (paint), and the view goes along the row, number by number,
   each in a frame and its fibre lit in the colour of the frame (on the diagonal it stops, marks all of it, says why there is a 0, and
   waits for a touch), and back, and stays close, at its left end;
   with the second one only one number of the row is lit, and its fibre, and the arrow comes from the middle of
   that fibre, and the point at the other end of the fibre takes another colour, which runs to the top of its
   column and comes down over it; with the third one the whole matrix is seen again. 4: that matrix stays whole;
   another point to tap, that of fewest fibres (`few`), and this time no other one answers.
   5: with this point, what came with the first card of the first one, and no card (its words are in the caption): an
   arrow from the point to its row, the point takes its colour, which goes to its row, and the view goes along the row
   and back, each number in a frame and its fibre lit; it does not stop on the diagonal again. Then the matrix in colours comes, and the reader is led to
   go over it (`guide` 1): its rows light all the fibres of a point; and, as soon as the finger is up, over the numbers
   (2): each one lights one fibre. After that everything answers. The steps 2 and 5 go on with the button #s0go, and
   the step of the cards with #s0on, under the last of them.
   All of it is a row of parts (PARTS), and two small buttons go from any of them to the one before or after. */
import { hideCard, showCard } from "../card.js";
import { byId, createParts, fold, language, lessMotion, numberText, sayNote, setGuided, setHighlighted, tell, tr } from "../dom.js";
import { COLUMN, css, ROW } from "../colour.js";
import { edges } from "../edges.js";
import { newOrder, obeyed } from "../glint.js";
import { MatrixView } from "../matrix.js";
import { regionName } from "../names.js";
import { NumberMatrix, SWEPT } from "../numbers.js";
import { Opening } from "../opening.js";
import { Ring } from "../ring.js";

// the phone layouts of alzheimers.css
const phone = window.matchMedia("(max-width: 860px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape)");

// the parts of the stage, in order: the four steps of the opening, the brain with its connections in two ways, the first
// visit to the graph (its third step is three cards), the two matrices to go over, and everything at hand
const PARTS = ["open1", "open2", "open3", "open4", "all", "simple",
  "tour1", "tour2", "card1", "card2", "card3", "tour4", "tour5", "guide1", "guide2", "free"];

export default function setup(world) {
  const { regions, links, fibres, A, L } = world;
  const pair = byId("s0pair");
  const degree = regions.map((r, i) => links.filter(([a, b]) => a === i || b === i).length);
  let arrived = false;
  let graph = false;               // the third side of the switch is on
  const TIPS = ["simple", "graph"];      // the sides of the switch the reader is led to, in this order
  const pending = new Set(TIPS);         // those not pressed yet
  let telling = false;                   // the words of the next side are on the screen
  let turning = false;                   // the finger on the brain is turning it
  let explored = false;                  // the explanation of the graph is over, and a point or a matrix has been touched
  let moving = false;                    // goTo is pressing the sides of the switch itself: none is locked
  let tour = 0;                          // the step of the first visit to the graph (1 to 5), or 0: not in it
  let toured = false;                    // that visit is over
  let guide = 0;                         // after it: 1, a finger over the matrix in colours; 2, over the numbers; or 0
  const HUB = degree.indexOf(Math.max(...degree));
  let picked = HUB;                      // the point the reader tapped in the first step
  let few = HUB;                         // the point of fewest fibres, other than that one: the second to tap
  const tapped = () => (tour === 5 ? few : picked);      // the point the arrow comes from: the one the reader has just tapped
  let mark = null;                       // the point the circle beats on, or null
  let cards = 1;                         // in the step of the arrow: the cards that have come, 1 to 3
  let swept = 0;                         // in that step, and in that of the second point: the view along the row: 0 not begun, 1 on its way, 2 over
  const NEAR_MS = 1000;                  // the time to come near the row
  const ALONG_MS = 8000;                 // and that to go along it and back: about 50 ms for every number
  /* Where the arrow points in the row while its first card is there, and in the step of the second point: `at`, cells
     from its left end; `close`, from 0 (the place of the row that is best to reach) to 1 (that cell). */
  let tip = { close: 0, at: 0.5 };
  /* The colour of the point and its row, before the view goes along the row, and with the second card that of the point at
     the other end and its column, in ms: the point takes its colour (TINT), and that of the row
     goes from the point to the row (GROW), growing evenly on its way until it is as long as the row; that of the column runs
     to its top (RUN) and comes down over it (SPREAD, from when the head of the run gets there). */
  const [TINT, GROW, RUN, SPREAD] = [600, 1400, 700, 1000];
  const HEAD = 0.6;                      // the part of RUN in which the head gets there; then its tail does
  let painting = 0;                      // counts the times it has begun: one that is overtaken stops
  let held = null;                       // while the view waits on the diagonal: what makes it go on
  let flow = null;                       // the colour on its way: { way } to the row, { from, to } to the column, 0 to 1
  const leftmost = (i) => A[i].findIndex((w, j) => j !== i && w > 0);   // the first column of row i with a connection
  const side = (mode) => pair.querySelector(`.edges [data-edges="${mode}"]`);
  const all = () => numberText(links.length, 0).replace(/\D/g, "");

  const nextSide = () => (graph ? null : TIPS.find((mode) => pending.has(mode)) || null);

  /* The arrow to the next stage lights up only when the graph and its matrices have been explained to the end, and
     nothing leads the reader at this moment. Until then it is there, dark, for whoever wants to go on (on a phone it
     comes once the page has opened). */
  function lead() {
    const led = tour > 0 || guide > 0 || opening.step !== null || nextSide() !== null;
    setHighlighted(byId("next"), explored && !led);
    setGuided(opening.step !== null);
  }
  function explore() {
    if (tour || guide) return;     // first, what the reader is being led to: a touch of the matrix in between is not the end
    explored = true;
    lead();
  }

  /* The circle on the next side, and the words of each side in its button (the switch is made after this
     stage: js/main.js). */
  function writeTips() {
    for (const mode of TIPS) {
      const b = side(mode);
      if (!b) continue;
      let tip = b.querySelector(".tip");
      if (!tip) {
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.setAttribute("aria-hidden", "true");
        tip = document.createElement("span");
        tip.className = "tip";
        b.append(dot, tip);
        b.addEventListener("click", () => {
          pending.delete(mode);
          telling = false;
          fold(byId("s0"));        // the reader goes on: on a phone the brain takes the place of the first words
          stage.translate();
          lead();
        });
      }
      const words = tr(mode === "simple" ? "s0tipSimple" : "s0tipGraph", { all: all() });
      if (tip.textContent !== words) {       // written only when they change: the light round them is in there (glint.js)
        tip.textContent = words;
        newOrder(tip);
      }
    }
    if (edges.mode === "simple" && pending.delete("simple")) telling = false;      // pressed in another stage
    for (const mode of TIPS) {
      const b = side(mode);
      if (!b) continue;
      const tells = telling && mode === nextSide();
      b.classList.toggle("unseen", mode === nextSide());
      if (tells && !b.classList.contains("telling")) newOrder(b.querySelector(".tip"));      // its words come into sight: their light is born
      b.classList.toggle("telling", tells);
    }
    lock();
  }
  /* The sides of the switch that do not answer now, and are dark: all but the next one that the reader is led to; and in
     the graph, until all of it has been explained, the two of the brain, which a finger could press by mistake. */
  function lock() {
    const next = nextSide();
    const led = graph && (tour > 0 || guide > 0);
    const all = side("all");
    if (all) all.parentElement.classList.toggle("small", led);      // and it leaves more room to the graph
    for (const mode of ["all", ...TIPS]) {
      const b = side(mode);
      if (b) b.disabled = !moving && (graph ? led && mode !== "graph" : next !== null && mode !== next);
    }
  }
  /* The reader has touched the brain, anywhere, and the finger is up: the words of the next side come, and they stay
     until that side is pressed, whatever region is selected or not. */
  function look() {
    if (telling || opening.step !== null || !nextSide()) return;
    telling = true;
    byId("s0").dispatchEvent(new CustomEvent("told", { bubbles: true }));        // the texts, and the card after its region
  }

  const card = (i, x, y, touch) => showCard(i === null ? null : regions[i], x, y, {
    touch, line: i === null ? "" : tr("s0links", { n: degree[i] }),
  });
  const brain = world.brain("c0", {
    onHover(i, x, y) { if (!opening.early) card(i, x, y); },
    onTurn() { hideCard(); turning = true; fold(byId("s0"), true); },
    onTap(i, x, y, touch) {
      if (opening.early || (opening.step !== null && i === null)) return;
      if (graph) { card(i, x, y, touch); return; }         // in the first visit to the graph the point is chosen already
      opening.end();
      fold(byId("s0"), true);
      brain.focus = i;
      brain.selected = i;
      brain.partner = null;        // a region, with all its fibres
      brain.requestDraw();
      card(i, x, y, touch);
      // a point has been tapped. If that is what the red words ask, their light goes, unless look() brings others; on a
      // phone they may be the words of the next side of the switch instead, and those are not done with a point
      if (i !== null && !(telling && phone.matches && nextSide())) obeyed(byId("s0"));
      look();
    },
  });
  const opening = new Opening(byId("s0"), brain, () => { lead(); parts.show(); });
  for (const end of ["pointerup", "pointercancel"]) {
    brain.canvas.addEventListener(end, () => {
      if (!turning) return;
      turning = false;
      opening.turn();
      look();
    });
  }
  phone.addEventListener("change", () => stage.translate());
  // the zoom buttons too: any touch of the brain, and on a phone it takes the place of the first words
  for (const b of pair.querySelectorAll(".zoom button")) b.addEventListener("click", () => { fold(byId("s0"), true); look(); });

  const ring = new Ring(byId("c0ring"), brain, {
    onTap(i, x, y, touch) {
      if (tour) {
        if (i === null) return;    // a tap on no point
        if (tour === 1) picked = i;
        step(tour + 1);
        return;
      }
      card(i, x, y, touch);
      choose(matrix, i, null);     // a point: its whole row
      choose(numbers, i, null);
      if (i !== null) explore();
    },
    onArrive() {
      if (!graph || tour === 2) pair.classList.remove("loose");
      beacon();
      if ((tour === 3 || tour === 5) && graph && swept === 0) {    // the arrow is there, and with the first point its words: along the row and back
        swept = 1;
        const point = tapped();
        if (tour === 3) {
          tip = { close: 1, at: 0.5 };
          settleWords(() => numbers.along(point, 0));
        }
        tip = { close: 0, at: 0.5 };
        link(false);
        // on the diagonal the view waits only with the first point: with the second one its words have been read already
        const hold =tour === 3 ? (goOn) => { held = goOn; link(false); byId("s0link").classList.add("waiting"); numbers.markDiagonal(point); } : null;
        paint(0, () => numbers.sweep(point, NEAR_MS, ALONG_MS, (close, at) => { tip = { close, at }; link(false); }, hold, () => { swept = 2; stage.translate(); }));
      }
    },
  });
  /* The circle on the point to tap, once the points stand in the ring. */
  function beacon() {
    const node = tour && ring.s === 1 && mark !== null ? ring.nodes[mark] : null;
    byId("s0beacon").hidden = !node;
    link();
    if (!node) return;
    byId("s0beacon").style.left = `${ring.canvas.offsetLeft + node[0]}px`;
    byId("s0beacon").style.top = `${ring.canvas.offsetTop + node[1]}px`;
  }
  /* The arrow from the point the reader has just tapped to its row in the whole matrix of numbers; with the first
     point, its words too: those of the second one are in the caption. */
  function link(all = true) {      // with all false the words stay where they are: only the arrow follows the row
    const el = byId("s0link");
    el.hidden = !((tour === 3 || tour === 5) && ring.s === 1);
    if (el.hidden) return;
    const point = tapped();
    const words = el.querySelector(".say");
    words.hidden = tour !== 3;
    numbers.draw();
    const box = numbers.box();
    const P = pair.getBoundingClientRect();
    const R = ring.canvas.getBoundingClientRect();
    const N = numbers.canvas.getBoundingClientRect();
    const node = [R.left - P.left + ring.nodes[point][0], R.top - P.top + ring.nodes[point][1]];
    const rowY = N.top - P.top + box.y + (point + 0.5) * box.cell;
    // the part of the row that is on the canvas: from close, the matrix is wider than it
    const left = N.left - P.left + Math.max(0, box.x);
    const right = N.left - P.left + Math.min(N.width, box.x + box.side);
    const beside = N.left > R.right - 10;        // the matrix is beside the graph, not under it
    // from the point to its row; from the second card on, from the middle of the only fibre that is lit to its number
    const other = tour === 3 && cards > 1 ? [R.left - P.left + ring.nodes[numbers.column][0], R.top - P.top + ring.nodes[numbers.column][1]] : null;
    const source = other ? [(node[0] + other[0]) / 2, (node[1] + other[1]) / 2] : node;
    const number = other ? [N.left - P.left + box.x + (numbers.column + 0.5) * box.cell, rowY] : null;
    let aim = number || (beside ? [left - 8, rowY] : [Math.max(left + 12, Math.min(right - 12, node[0])), rowY - Math.max(5, box.cell / 2 + 3)]);
    if (!number && tip.close > 0) {          // to the frame of the number the view is on (numbers.js), not into it
      const cell = [N.left - P.left + box.x + tip.at * box.cell, rowY];
      const away = Math.hypot(cell[0] - node[0], cell[1] - node[1]) || 1;
      const edge = box.cell * 0.71 + 4;
      aim = [0, 1].map((k) => aim[k] + (cell[k] - ((cell[k] - node[k]) / away) * edge - aim[k]) * tip.close);
    }
    const far = Math.hypot(aim[0] - source[0], aim[1] - source[1]) || 1;
    const dir = [(aim[0] - source[0]) / far, (aim[1] - source[1]) / far];
    const ringed = Math.max(7, box.cell * 0.62) + 4;                       // the circle on the number (numbers.js)
    const end = number ? [aim[0] - dir[0] * ringed, aim[1] - dir[1] * ringed] : aim;
    const from = number ? source : [node[0] + dir[0] * 13, node[1] + dir[1] * 13];          // out of the circle on the point
    const neck = [end[0] - dir[0] * 11, end[1] - dir[1] * 11];
    const line = el.querySelector(".shaft");
    line.setAttribute("x1", from[0]); line.setAttribute("y1", from[1]);
    line.setAttribute("x2", neck[0]); line.setAttribute("y2", neck[1]);
    el.querySelector("polygon").setAttribute("points", [
      end, [neck[0] - dir[1] * 6, neck[1] + dir[0] * 6], [neck[0] + dir[1] * 6, neck[1] - dir[0] * 6],
    ].map((p) => p.join(",")).join(" "));
    // the fibre of the number in the frame, if it has one, in the colour of the frame
    const fibre = el.querySelector(".fibre");
    const partner = numbers.pointed;
    const has = partner !== null && partner !== point && A[point][partner] > 0;
    fibre.style.display = has ? "" : "none";
    if (has) {
      fibre.setAttribute("x1", node[0]); fibre.setAttribute("y1", node[1]);
      fibre.setAttribute("x2", R.left - P.left + ring.nodes[partner][0]);
      fibre.setAttribute("y2", R.top - P.top + ring.nodes[partner][1]);
    }
    const top = N.top - P.top + Math.max(0, box.y);
    const bottom = N.top - P.top + Math.min(N.height, box.y + box.side);
    const grown = el.querySelector(".grown");
    grown.style.display = flow && flow.way ? "" : "none";
    if (flow && flow.way) {        // from the point to all that the canvas shows of the row
      const { wide, strong } = numbers.band();
      const goal = [left, right, rowY - wide / 2, rowY + wide / 2];
      const [x0, x1, y0, y1] = [node[0] - 8, node[0] + 8, node[1] - 8, node[1] + 8].map((v, k) => v + (goal[k] - v) * flow.way);
      const shape = { x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: 8 * (1 - flow.way) };
      for (const [name, value] of Object.entries(shape)) grown.setAttribute(name, value);
      grown.style.fill = css(ROW, 0.95 + (strong - 0.95) * flow.way);
    }
    const run = el.querySelector(".flow");
    run.style.display = flow && flow.to ? "" : "none";
    if (flow && flow.to) {         // from the other point to the top of its column, on the canvas
      const goal = [number[0], top];
      const [a, b] = [flow.from, flow.to].map((f) => [0, 1].map((k) => other[k] + (goal[k] - other[k]) * f));
      run.setAttribute("x1", a[0]); run.setAttribute("y1", a[1]);
      run.setAttribute("x2", b[0]); run.setAttribute("y2", b[1]);
      run.style.stroke = css(COLUMN);
    }
    if (held) placeZero([N.left - P.left + box.x + (point + 0.5) * box.cell, rowY], [R.top - P.top, P.width, P.height]);
    if (!all || words.hidden) return;
    // beside the arrow, not over it: off its middle, across it, by as much as the box of the words needs,
    // to the side where the middle of the figure is
    const mid = [(from[0] + end[0]) / 2, (from[1] + end[1]) / 2];
    const inward = (P.width / 2 - mid[0]) * -dir[1] + (P.height / 2 - mid[1]) * dir[0] >= 0 ? 1 : -1;
    const across = [-dir[1] * inward, dir[0] * inward];
    const off = (Math.abs(across[0]) * words.offsetWidth + Math.abs(across[1]) * words.offsetHeight) / 2 + 8;
    const half = words.offsetWidth / 2 + 4;
    // inside the figure, with the button that hangs from the box; and off what the words are about
    const hang = cards < 3 ? 24 : 50;       // the button that goes on beats: its ring has room too
    const high = R.top - P.top + words.offsetHeight / 2;
    const low = P.height - hang - words.offsetHeight / 2;
    const near = [Math.max(half, Math.min(P.width - half, mid[0] + across[0] * off)), Math.max(high, Math.min(low, mid[1] + across[1] * off))];
    const at = clearing(words, near, number ? [node, other, number] : [node, end],
      number ? [[from, end], [node, other], [[left, rowY], [right, rowY]], [[number[0], top], [number[0], bottom]]]
        : [[from, end], [node, [(left + right) / 2, rowY]], [node, [right, rowY]], [[left, rowY], [right, rowY]]], [R.top - P.top, P.width, P.height, hang]);
    words.style.left = `${at[0]}px`;
    words.style.top = `${at[1]}px`;
  }
  /* The words go at once where they do not cover what the view will show when it ends at view(); the arrow
     follows the view on its way. */
  function settleWords(view) {
    numbers.draw();                // the side of the matrix, on the canvas as it is now
    const now = [numbers.zoom, numbers.panX, numbers.panY];
    const to = view();
    numbers.put(to.zoom, to.x, to.y);
    link();
    [numbers.zoom, numbers.panX, numbers.panY] = now;
    link(false);
  }
  /* The place for the middle of the box `words`, the nearest one to `at` that covers none of `points` and, if
     there is room, none of the lines; between `top` and the bottom of the figure, and between its sides. Under
     the box, `hang` pixels more are for its small button. */
  function clearing(words, at, points, lines, [top, width, height, hang]) {
    const [hw, hh] = [words.offsetWidth / 2 + 4, words.offsetHeight / 2 + 4];
    const covers = (x, y, [px, py], room) => Math.abs(px - x) < hw + room && py > y - hh - room && py < y + hh + hang + room;
    const along = lines.flatMap(([a, b]) => Array.from({ length: 21 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / 20, a[1] + ((b[1] - a[1]) * k) / 20]));
    let best = at;
    let least = Infinity;
    for (let x = hw; x <= Math.max(hw, width - hw); x += 8) {
      for (let y = top + hh; y <= Math.max(top + hh, height - hh - hang); y += 8) {
        const cost = Math.hypot(x - at[0], y - at[1])
          + 5000 * points.filter((p) => covers(x, y, p, 10)).length + 100 * along.filter((p) => covers(x, y, p, 2)).length;
        if (cost < least) { least = cost; best = [x, y]; }
      }
    }
    return best;
  }
  /* The colour of one end at the time t (ms) since it began: 0, the point and its row; 1, the point at the other end
     of the fibre and its column. */
  function paintAt(end, t) {
    const share = (from, ms) => Math.max(0, Math.min(1, (t - from) / ms));
    const smooth = (s) => s * s * (3 - 2 * s);
    ring.tints[end] = smooth(share(0, TINT));
    const way = share(TINT, end === 0 ? GROW : RUN);
    flow = null;
    if (end === 0) {
      if (way > 0 && way < 1) flow = { way: smooth(way) };
      numbers.bands[0] = way === 1 ? 1 : 0;
      return;
    }
    if (way > 0 && way < 1) flow = { from: smooth(Math.max(0, (way - 1 + HEAD) / HEAD)), to: smooth(Math.min(1, way / HEAD)) };
    numbers.bands[1] = smooth(share(TINT + HEAD * RUN, SPREAD));
  }
  /* That colour, from its beginning, and then(); at once if the reader wants no movement, or with `now`. */
  function paint(end, then = () => {}, now = false) {
    painting += 1;
    const turn = painting;
    const start = performance.now();
    const show = (t) => { paintAt(end, t); ring.draw(); link(false); };
    if (now || lessMotion()) { show(Infinity); then(); return; }
    const tick = (time) => {
      if (turn !== painting) return;
      show(Math.max(0, time - start));
      if (numbers.bands[end] < 1) requestAnimationFrame(tick); else then();
    };
    requestAnimationFrame(tick);
  }
  /* From the end of the first visit on: whatever is chosen, a point and its row have the first colour, and the point at the
     other end and its column, the second one. */
  function paintAll() {
    numbers.own = true;
    for (const end of [0, 1]) paintAt(end, Infinity);
  }
  /* No colours, neither on the points nor on the matrix nor in the brain, and nothing waits on the diagonal. */
  function unpaint() {
    painting += 1;
    for (const end of [0, 1]) paintAt(end, 0);
    numbers.own = false;
    brain.tinted = false;
    brain.partner = null;
    release();
  }
  /* The view waits on the diagonal of the row until the reader touches the stage: its words come, and go. */
  function release() {
    const goOn = held;
    held = null;
    byId("s0link").classList.remove("waiting");
    numbers.markDiagonal(null);
    return goOn;
  }
  byId("s0").addEventListener("click", (event) => {
    if (!held || event.target.closest("a, .parts, .edges, .handle")) return;
    release()();
  });
  /* Those words take the place of the first card, or the nearest one that leaves the zero in sight. */
  function placeZero(cell, [top, width, height]) {
    const el = byId("s0zero");
    const card = byId("s0link").querySelector(".say");
    const at = clearing(el, [card.offsetLeft, card.offsetTop], [cell], [], [top, width, height, 24]);
    el.style.left = `${at[0]}px`;
    el.style.top = `${at[1]}px`;
  }
  /* The first visit goes on to its step `to`; after the last one, everything is there and answers. */
  function step(to) {
    tour = to > 5 ? 0 : to;
    mark = null;
    unpaint();
    hideCard();
    if (tour === 2) {              // the regions go back into the brain: the point is one of them
      ring.only = -1;
      brain.focus = picked;
      brain.selected = picked;
      brain.draw();
      ring.go(false, true);
    } else if (tour === 3) {       // the graph again, and beside it all the numbers, with the row of that point lit
      brain.focus = null;
      brain.selected = null;
      pair.classList.replace("lone", "duo");
      byId("s0numbers").hidden = false;
      brain.draw();                // at its new size
      pair.classList.add("loose");
      few = degree.reduce((best, d, i) => (i !== picked && d > 0 && (best < 0 || d < degree[best]) ? i : best), -1);
      ring.only = -1;              // and no circle beats on the point: its own colour is to be seen
      numbers.own = true;
      cards = 1;
      swept = 0;
      tip = { close: 0, at: 0.5 };
      numbers.pointed = null;
      numbers.alone = false;
      numbers.stop();
      numbers.zoom = 1;
      numbers.panX = 0;
      numbers.panY = 0;
      numbers.row = picked;
      numbers.column = null;
      numbers.settle();
      ring.go(true, true);         // last: when the points are there already, the view sets off at once
    } else if (tour === 4) {       // the matrix stays whole, with that row lit again; and another point to tap
      numbers.column = null;
      numbers.alone = false;
      numbers.own = true;          // in its colour still
      paintAt(0, Infinity);
      ring.partner = null;
      ring.draw();
      ring.only = few;
      mark = few;
      numbers.whole();
    } else if (tour === 5) {       // the point of few fibres, as the first one: its colour to its row, and the view along it
      ring.only = -1;
      numbers.own = true;          // the colour of the first point and its row
      swept = 0;
      tip = { close: 0, at: 0.5 };
      numbers.pointed = null;
      numbers.row = few;
      numbers.column = null;
      numbers.whole();
      ring.go(true, true);         // last: the points are there already, and the view sets off at once
    } else {                       // over: the matrix in colours, and the numbers whole
      toured = true;
      numbers.pointed = null;      // the reader may go on while the view is still on its way along the row
      paintAll();
      ring.draw();
      ring.only = null;
      pair.classList.remove("duo", "tour");
      byId("s0matrix").hidden = false;
      choose(matrix, few, null);
      lookAcross(1);
      matrix.arrive();
      numbers.whole();
      lead();
    }
    beacon();
    stage.translate();
  }
  function nextCard() {
    cards = Math.min(3, cards + 1);
    if (cards === 2) {             // one number of the row, and its fibre, in the place of the whole row
      numbers.column = leftmost(picked);
      numbers.alone = true;
      ring.partner = numbers.column;
      ring.draw();
    }
    stage.translate();
    const follow = () => link(false);
    if (cards === 3) {             // away from the row: the whole matrix; the colours stay
      settleWords(() => ({ zoom: 1, x: 0, y: 0 }));
      numbers.whole(900, follow);
      return;
    }
    const box = numbers.box();
    if (box.x + (numbers.column + 1) * box.cell < numbers.width) { link(); paint(1); return; }
    // some rows have only zeros at their left end: along the row to the first number that is not
    settleWords(() => numbers.along(picked, numbers.column));
    numbers.lookAt(picked, numbers.column, 900, () => { if (cards === 2) paint(1); }, SWEPT, follow);
  }
  byId("s0more").addEventListener("click", nextCard);
  byId("s0go").addEventListener("click", () => { if (tour === 2 || tour === 5) step(tour + 1); });
  byId("s0on").addEventListener("click", () => { if (tour === 3 && cards === 3) step(tour + 1); });
  const matrix = new MatrixView(byId("c0mat"), A, L, links, () => {
    hideCard();
    ring.focus = matrix.row;
    ring.partner = null;           // a row of the picture: every fibre of its region
    ring.draw();
    choose(numbers, matrix.row, null);
  });
  const numbers = new NumberMatrix(byId("c0num"), A, () => {
    hideCard();
    ring.focus = numbers.row;
    ring.partner = numbers.column; // a number: the one fibre between its two regions
    ring.draw();
    choose(matrix, numbers.row, numbers.column);
  });
  function choose(view, row, column) {
    view.row = row;
    view.column = column;
    view.draw();
  }
  /* The reader is led to go over the matrix in colours (1), whose rows light every fibre of a point, and then over
     the numbers (2), each of which lights only one; 0: no more. The ring, "drag your finger", goes over that matrix
     until a finger is there. As soon as that finger is up, with no button in between, what is next comes: after the
     matrix in colours, what to do with the numbers and the ring over them; after the numbers, everything answers. */
  function lookAcross(to) {
    guide = to;
    numbers.still = to === 2;
    numbers.settle();
    pair.classList.toggle("rows", to === 1);
    const ringed = byId("s0drag");
    ringed.hidden = to === 0;
    ringed.classList.toggle("along", to === 2);
    byId(to === 2 ? "s0numbers" : "s0matrix").append(ringed);
  }
  ["c0mat", "c0num"].forEach((id, k) => {
    const canvas = byId(id);
    const over = (event) => {
      // of the keys, those that go over the rows (matrix.js): not the one that brings the keyboard to the canvas
      if (event.type === "keyup" && !["ArrowUp", "ArrowDown"].includes(event.key)) return;
      if (guide !== k + 1) { explore(); return; }
      if (guide === 1) lookAcross(2); else { lookAcross(0); explore(); }
      stage.translate();
    };
    canvas.addEventListener("pointerdown", () => { if (guide === k + 1) byId("s0drag").hidden = true; });
    for (const end of ["pointerup", "pointercancel", "keyup"]) canvas.addEventListener(end, over);
  });
  for (const b of byId("s0numbers").querySelectorAll("button")) {
    b.addEventListener("click", () => {
      if (b.dataset.nzoom === "whole") numbers.whole();
      else numbers.zoomBy(b.dataset.nzoom === "in" ? 1.6 : 1 / 1.6);
    });
  }

  /* To the graph and its two matrices (true), or back to the brain (false). Once the first visit is over, what is chosen
     in one goes to the other, in the same colours: a point of the graph is a region of the brain, with all its fibres,
     or with a partner, the one fibre between the two. Not when goTo sets a part: that is as it was at first. */
  function setGraph(on) {
    if (on === graph) return;
    const free = !moving && toured && tour === 0;
    const from = on ? brain : ring;
    const kept = free && from.focus !== null ? { row: from.focus, column: from.partner } : null;
    graph = on;
    hideCard();
    unpaint();
    fold(byId("s0"));
    const led = on && !toured;     // the first visit, or one that was left half way: from its first step
    tour = led ? 1 : 0;
    pair.classList.toggle("graph", on);
    pair.classList.toggle("solo", !on);
    pair.classList.toggle("tour", led);
    pair.classList.toggle("lone", led);
    pair.classList.remove("duo");
    byId("s0matrix").hidden = !on || led;
    byId("s0numbers").hidden = !on || led;
    brain.focus = !on && kept ? kept.row : null;
    brain.selected = brain.focus;
    brain.partner = !on && kept ? kept.column : null;
    brain.tinted = !on && free;    // from now on the brain has the colours of the graph too
    brain.draw();                  // at its new size: the ring begins where the brain has its regions
    pair.classList.add("loose");
    ring.only = null;              // in the first step every point answers
    mark = led ? HUB : null;
    ring.go(on, kept !== null);
    if (on ? !led : free) paintAll();      // on the way back to the brain too: the points keep their colours
    if (on && !led) { matrix.row = null; matrix.column = null; matrix.arrive(); numbers.open(); } else numbers.stop();
    if (kept) {
      ring.focus = kept.row;
      ring.partner = kept.column;
      ring.draw();
      if (on) for (const view of [matrix, numbers]) choose(view, kept.row, kept.column);
    }
    beacon();
    stage.translate();
    lead();
  }

  /* The part of the stage that is on the screen (PARTS). */
  function part() {
    if (opening.step !== null) return Math.max(0, opening.step - 1);
    if (!graph) return PARTS.indexOf(edges.mode);
    if (tour) return PARTS.indexOf(tour === 3 ? `card${cards}` : `tour${tour}`);
    return PARTS.indexOf(guide ? `guide${guide}` : "free");
  }
  /* To a part, as it was when the reader first got to it. What the reader has not chosen is chosen here: the point of
     most fibres. */
  function goTo(to) {
    moving = true;
    lock();
    move(to);
    moving = false;
    lock();
  }
  function move(to) {
    const [, kind, number] = PARTS[to].match(/^(\D+)(\d*)$/);
    const n = Number(number);
    const from = part();
    hideCard();
    unpaint();
    if (kind === "open" || kind === "all" || kind === "simple") {
      if (graph) { lookAcross(0); toured = false; }
      opening.end();
      side(kind === "simple" ? "simple" : "all").click();      // the switch, as if it were pressed
      brain.focus = null;
      brain.selected = null;
      for (const mode of TIPS) if (kind !== "simple" || mode === "graph") pending.add(mode);
      telling = false;
      if (kind === "open") opening.at(n);
      else if (kind === "all") {
        if (from < to) { brain.focus = HUB; brain.selected = HUB; }
        fold(byId("s0"), true);
        look();
      }
      brain.requestDraw();
    } else if (kind === "tour" && n === 1) {
      toured = false;
      picked = HUB;
      if (!graph) { side("graph").click(); return; }
      setTour(1);
      tour = 1;
      brain.focus = null;
      brain.selected = null;
      brain.draw();
      ring.only = null;
      mark = HUB;
      ring.go(true);
    } else if (kind === "tour" || PARTS[to] === "card1") {
      const k = kind === "tour" ? n : 3;
      setTour(k === 3 ? 2 : k);    // step(3) makes the change to the two drawings
      ring.focus = k === 5 ? few : picked;
      ring.partner = null;
      numbers.row = picked;
      step(k);
      ring.draw();
    } else if (kind === "card") {
      if (tour !== 3) setTour(3);
      tour = 3;
      ring.only = -1;
      ring.focus = picked;
      ring.partner = null;
      mark = null;
      numbers.own = true;
      paintAt(0, Infinity);
      cards = 1;
      swept = 2;                   // the view has been along the row
      tip = { close: 1, at: 0.5 };
      numbers.stop();
      numbers.pointed = null;
      numbers.row = picked;
      numbers.column = null;
      numbers.alone = false;
      numbers.draw();              // its side, on the canvas as it is now
      const near = numbers.along(picked, 0);
      numbers.put(near.zoom, near.x, near.y);
      numbers.settle();
      ring.draw();
      for (let k = 1; k < n; k += 1) nextCard();
      if (n === 3) paint(1, undefined, true);
      beacon();
    } else if (kind === "guide") {
      paintAll();
      if (n === 1) step(6);
      else { lookAcross(2); numbers.whole(); }
    } else {
      paintAll();
      lookAcross(0);
      explore();
    }
    stage.translate();
    lead();
  }
  /* The drawings that step k of the first visit has: the graph alone, or with the matrix of numbers. */
  function setTour(k) {
    lookAcross(0);
    toured = false;
    numbers.stop();
    numbers.pointed = null;
    numbers.alone = false;
    pair.classList.add("tour", "loose");
    pair.classList.toggle("lone", k < 3);
    pair.classList.toggle("duo", k >= 3);
    byId("s0matrix").hidden = true;
    byId("s0numbers").hidden = k < 3;
  }
  const parts = createParts("s0", PARTS.length, part, goTo);

  // the small print has been read too: the other one comes with the other set of connections
  byId("s0").addEventListener("told", () => stage.translate());

  const stage = {
    brain,
    get graph() { return graph; },
    setGraph,
    enter() {
      brain.draw();
      // the first time, once the surface is there, the brain turns into view
      if (!arrived && world.loaded) { arrived = true; brain.arrive(); opening.start(); }
      writeTips();
      lead();
    },
    leave() { opening.end(); },    // it was passed by: when the reader comes back everything is there
    redraw() { opening.place(); ring.draw(); matrix.draw(); numbers.draw(); beacon(); },
    translate() {
      parts.show();
      numbers.draw();
      writeTips();
      byId("s0go").hidden = !(graph && (tour === 2 || tour === 5));
      byId("s0on").hidden = cards < 3;
      byId("s0more").hidden = cards === 3 || swept !== 2;
      byId("s0row").hidden = cards > 1;
      byId("s0cell").hidden = cards < 2;
      byId("s0all").hidden = cards < 3;
      byId("s0cap").hidden = graph && tour === 3;          // the words of that step are beside its arrow
      if (graph) {
        // every word of the graph is to be read: with no key, a phone keeps the first part of the caption too
        delete byId("s0cap").dataset.i18n;
        const node = tour === 2 ? picked : few;
        tell(byId("s0cap"), tr(tour ? ["s0t1", "s0t2", "s0t2", "s0t3", "s0t4"][tour - 1] : ["s0t7", "s0t5", "s0t6"][guide], { name: regionName(regions[node], language()), n: degree[node] }));
      } else {
        byId("s0cap").dataset.i18n = "s0hint";
        const [see, todo] = tr("s0hint").split(" | ");
        const next = telling && phone.matches && nextSide();
        tell(byId("s0cap"), `${see} | ${next ? tr(next === "simple" ? "s0saySimple" : "s0sayGraph", { all: all() }) : todo}`);
      }
      // with all the connections, and with the graph, the note is empty: their words are elsewhere
      if (opening.step === 1) opening.split();
      opening.place();
      sayNote(byId("s0note"), !graph && edges.mode === "simple" ? tr("s0noteSimple", { some: fibres.mainCount }) : "");
    },
  };
  return stage;
}
