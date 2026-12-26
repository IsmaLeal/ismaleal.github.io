/* Stage 2, the optional maths, as on ../../alzheimers/ (its stages/s2-maths.js): only on the whole screen,
   a dashed button of the panel opens them, and a card takes the place of the panel. The card goes
   through the two equations of the model one piece at a time, on one row of cells seen from the side
   (../row.js):
     ∑ 1  the two equations, whole: what u, v and ∂/∂t are
     ∑ 2  spreading, D ∇²: towards the mean of the neighbours          slider D_v
     ∑ 3  gold makes more gold, u v²: what one gains the other loses   slider: how tall the drop is
     ∑ 4  the other comes back, F (1 − u)                              slider F
     ∑ 5  the gold fades, (F + k) v                                    slider k
     ∑ 6  all at once: a drop splits                                   the panel's own F, k and D_u / D_v
   In ∑ 2 to ∑ 5 the row runs only the piece shown, slowly, and its slider moves only the row. In ∑ 6 the
   row runs everything with the numbers of the picture behind, and its sliders are those of the panel:
   moving them moves the picture too, and they stay as left when the card closes.
   "back" takes back first what the reader has done in the step (../undo.js). */
import { byId, setHighlighted } from '../dom.js';
import { t, setText } from '../i18n.js';
import { SPREAD_U } from '../recipe.js';
import { CELLS, createRow } from '../row.js';
import { createUndo } from '../undo.js';

const MIDDLE = CELLS / 2;
const ALL = ['spread', 'react', 'feed', 'fade'];

/* Every step: the pieces it lights in the equations, the pieces the row runs, the curves those move,
   the piece whose arrows are drawn and their gain, the value at the top of the drawing, the steps
   of the sums per second, how the row starts, what a tap on it does, and when its idea has been seen. */
const STEPS = [
  {
    lit: ALL, runs: [], moves: { u: true, v: true }, arrows: null, top: 1.1, pace: 0,
    start: (row) => row.drop(MIDDLE),
    tap: (row, at) => row.drop(at),
    done: () => false,
  },
  {
    lit: ['spread'], runs: ['spread'], moves: { u: true, v: true }, arrows: 'spread', gain: 450, top: 1.1, pace: 110,
    start: (row) => { row.bump('u', MIDDLE, 34, -0.7); row.bump('v', MIDDLE, 34, 0.5); },
    tap: (row, at) => { row.bump('u', at, 24, -0.5); row.bump('v', at, 24, 0.4); },
    done: (row) => row.change() < 3e-4,
  },
  {
    // the gold is put where the same amount of the other is taken away: u + v = 1 everywhere, and the
    // gold can grow up to 1 (with more, one step of the sums would overshoot)
    lit: ['react'], runs: ['react'], moves: { u: true, v: true }, arrows: 'react', gain: 2.2, top: 1.1, pace: 8,
    start: (row, height) => { row.bump('v', MIDDLE, 40, height); row.bump('u', MIDDLE, 40, -height); },
    tap: (row, at, height) => { row.bump('v', at, 24, height); row.bump('u', at, 24, -height); },
    done: (row) => Math.min(...row.u) < 0.05 && row.change() < 2e-3,
  },
  {
    lit: ['feed'], runs: ['feed'], moves: { u: true, v: false }, arrows: 'feed', gain: 7, top: 1.1, pace: 16,
    start: (row) => row.bump('u', MIDDLE, 50, -1),
    tap: (row, at) => row.bump('u', at, 30, -1),
    done: (row) => Math.min(...row.u) > 0.97,
  },
  {
    lit: ['fade'], runs: ['fade'], moves: { u: false, v: true }, arrows: 'fade', gain: 5, top: 1.1, pace: 4,
    start: (row) => row.bump('v', MIDDLE, 40, 0.7),
    tap: (row, at) => row.bump('v', at, 24, 0.5),
    done: (row) => Math.max(...row.v) < 0.03,
  },
  {
    lit: ALL, runs: ALL, moves: { u: true, v: true }, arrows: null, top: 1.1, pace: 220,
    start: (row) => row.drop(MIDDLE),
    tap: (row, at) => row.drop(at),
    done: () => false,
  },
];
const LAST = STEPS.length - 1;

/* panel: the inputs of the panel that the last step shares { feed, kill, ratio }.
   onToggle(open): the card has opened or closed.
   picture: { keep(), putBack(kept), drop(kept) }: the picture behind, with its numbers. */
export default function setupMaths(panel, onToggle, picture) {
  const card = byId('s2math');
  const canvas = byId('s2row');
  const row = createRow(canvas);
  const caption = byId('s2mcap');
  const note = byId('s2mnote');
  const back = byId('s2mprev');
  const next = byId('s2mnext');
  const sliders = {
    spreadV: byId('s2mDv'),
    height: byId('s2mH'),
    feed: byId('s2mF'),
    kill: byId('s2mK'),
  };
  // the sliders of the last step, and the slider of the panel that each one moves
  const shared = [
    [byId('s2mFeed'), panel.feed],
    [byId('s2mKill'), panel.kill],
    [byId('s2mRatio'), panel.ratio],
  ];
  let open = false;
  let step = 0;
  let owed = 0;            // steps of the sums not made yet
  let seen = false;        // the idea of the step has been seen happen
  let state = 'start';     // of the last step: start, split, wide, full, dead, still;
                           // of the spreading step: start, u (the hollow of u flattens faster), same
  let sizes = null;        // spreading step: the depth of the hollow of u and the height of v when they were put there

  // where the sliders are: they move by themselves, before the card is told
  const places = () => Object.values(sliders).map((slider) => slider.value);
  let placed = places();
  const showBack = () => { back.disabled = step === 0 && !undo.any; };
  const undo = createUndo('s2', {
    words: () => caption.textContent,
    onChange: () => showBack(),
    take: () => ({ row: row.keep(), owed, seen, state, sizes, placed, picture: step === LAST ? picture.keep() : null }),
    put(kept) {
      if (kept.picture) picture.putBack(kept.picture);
      ({ owed, seen, state, sizes, placed } = kept);
      Object.values(sliders).forEach((slider, i) => { slider.value = placed[i]; });
      if (step === LAST) for (const [mine, theirs] of shared) mine.value = theirs.value;
      setNumbers();
      row.putBack(kept.row);
      write();
      row.draw();
    },
    drop(kept) {
      if (kept.picture) picture.drop(kept.picture);
    },
  });

  /* The numbers the row runs with, from the sliders of the step. */
  function setNumbers() {
    if (step === LAST) {
      row.feed = Number(panel.feed.value);
      row.kill = Number(panel.kill.value);
      row.spreadV = SPREAD_U / Number(panel.ratio.value);
      return;
    }
    row.spreadV = Number(sliders.spreadV.value);
    row.feed = Number(sliders.feed.value);
    // the fade has F in it too: the one of the step before, as in the equations
    row.kill = Number(sliders.kill.value);
  }

  function restart() {
    const s = STEPS[step];
    row.clear();
    s.start(row, Number(sliders.height.value));
    owed = 0;
    seen = false;
    state = 'start';
    sizes = shapeSizes();
    write();
    row.draw();
  }

  /* Spreading step: how deep the hollow of the other is, and how tall the bump of the gold. */
  function shapeSizes() {
    return { u: 1 - Math.min(...row.u), v: Math.max(...row.v) };
  }

  /* Spreading step: what the row shows now, measured, so that the caption says only what is seen.
     Each shape is compared with its own size when it was put there. */
  function spreadState() {
    const now = shapeSizes();
    const leftU = now.u / sizes.u;
    const leftV = now.v / sizes.v;
    if (leftU < leftV - 0.08) return 'u';
    // "almost equally fast" only once both have clearly flattened and still keep step
    return leftU < 0.6 && leftV < 0.6 ? 'same' : 'start';
  }

  function show(index) {
    undo.clear();
    step = Math.max(0, Math.min(LAST, index));
    const s = STEPS[step];
    for (const name of ALL) row.pieces[name] = s.runs.includes(name);
    row.moves = s.moves;
    row.arrows = s.arrows;
    row.gain = s.gain ?? 1;
    row.top = s.top;
    if (step === LAST) for (const [mine, theirs] of shared) mine.value = theirs.value;
    setNumbers();
    for (const element of card.querySelectorAll('[data-mstep]')) {
      element.hidden = !element.dataset.mstep.split(' ').includes(String(step));
    }
    for (const element of card.querySelectorAll('.eq [data-piece]')) {
      element.classList.toggle('off', !s.lit.includes(element.dataset.piece));
    }
    card.classList.toggle('whole', s.lit.length === ALL.length);
    card.dataset.step = String(step);
    showBack();
    next.hidden = step === LAST;
    byId('s2mcount').textContent = `∑ ${step + 1}/${STEPS.length}`;
    restart();
  }

  /* What the last step shows now: the gold gone, nearly everywhere, split into patches, one patch that
     widens, or none of these after a long while. */
  function lastState() {
    const { count, share, most } = row.patches();
    if (most < 0.02) return 'dead';
    if (share > 0.85) return 'full';
    if (count >= 2) return 'split';
    if (share > 0.3) return 'wide';
    return row.steps > 6000 ? 'still' : 'start';
  }

  function captionKey() {
    if (step === 0) return 's2mc0';
    if (step === LAST) return `s2mc5${state}`;
    if (step === 1 && !seen) return `s2mc1${state}`;
    return seen ? `s2mc${step}done` : `s2mc${step}`;
  }

  /* Numbers in a formula, with the reader's decimal mark. */
  const number = (x) => String(x).replace('.', t('s2mcomma'));
  const example = (name, before, after, value, result) =>
    `<i>${name}</i> = ${number(value)} → ${before}<i>${name}</i>${after} = ${number(result)}`;

  function write() {
    if (!open) return;
    byId('s2mhead').textContent = `${t('s2mhead')} · ${t(`s2mt${step}`)}`;
    const text = t(captionKey());
    // the numbers of the spreading step: the D of the other, fixed, and the D of the gold, from its slider
    const spreads = [number(SPREAD_U), number(Number(Number(sliders.spreadV.value).toFixed(3)))];
    caption.textContent = typeof text === 'function' ? text(...spreads) : text;
    note.textContent = t([0, 4, LAST].includes(step) ? `s2mnote${step}` : 's2mnoteSlow');
    byId('s2mex2a').innerHTML = example('v', '', '²', 0.5, 0.25);
    byId('s2mex2b').innerHTML = example('v', '', '²', 0.1, 0.01);
    byId('s2mex3a').innerHTML = example('u', '1 − ', '', 0.2, 0.8);
    byId('s2mex3b').innerHTML = example('u', '1 − ', '', 0.9, 0.1);
    canvas.setAttribute('aria-label', t('s2mrow'));
    byId('s2mclose').setAttribute('aria-label', t('mClose'));
    card.setAttribute('aria-label', t('s2mhead'));
    setHighlighted(next, seen || step === 0);
    setHighlighted(byId('s2magain'), seen && step !== LAST);
  }

  function setOpen(now) {
    if (now === open) return;
    open = now;
    card.hidden = !open;
    if (!open) undo.clear();
    onToggle(open);
    if (open) {
      // the sliders of the row start at the numbers of the picture
      sliders.spreadV.value = String(SPREAD_U / Number(panel.ratio.value));
      sliders.feed.value = panel.feed.value;
      sliders.kill.value = panel.kill.value;
      placed = places();
      show(0);
      next.focus();
    }
  }

  for (const [name, slider] of Object.entries(sliders)) {
    slider.addEventListener('input', () => {
      undo.mark();
      placed = places();
      setNumbers();
      // the height is where the row starts; after the idea is seen, the others show it again
      if (name === 'height' || seen) restart();
      else write();      // a caption may show the number
    });
  }
  for (const [mine, theirs] of shared) {
    mine.addEventListener('input', () => {
      undo.mark();
      theirs.value = mine.value;
      theirs.dispatchEvent(new Event('input'));
      setNumbers();
    });
  }
  byId('s2magain').addEventListener('click', () => {
    undo.mark();
    restart();
  });
  back.addEventListener('click', () => { if (!undo.back()) show(step - 1); });
  next.addEventListener('click', () => show(step + 1));
  byId('s2mclose').addEventListener('click', () => {
    setOpen(false);
    byId('s2maths').focus();
  });
  canvas.addEventListener('pointerdown', (event) => {
    undo.mark();
    const rect = canvas.getBoundingClientRect();
    STEPS[step].tap(row, row.cellAt(event.clientX - rect.left), Number(sliders.height.value));
    seen = false;
    sizes = shapeSizes();
    write();
    row.draw();
  });
  canvas.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    undo.mark();
    STEPS[step].tap(row, MIDDLE + (Math.random() - 0.5) * CELLS * 0.6, Number(sliders.height.value));
    seen = false;
    sizes = shapeSizes();
    write();
    row.draw();
  });

  return {
    get isOpen() { return open; },
    open: () => setOpen(true),
    close: () => setOpen(false),
    draw(dt) {
      if (!open) return;
      const s = STEPS[step];
      // after a slow frame, at most a tenth of a second of steps is made up
      owed = Math.min(owed + s.pace * dt, 0.1 * s.pace + 1);
      const count = Math.floor(owed);
      if (count > 0) {
        row.step(count);
        owed -= count;
      }
      if (step === LAST || (step === 1 && !seen)) {
        const now = step === LAST ? lastState() : spreadState();
        if (now !== state) { state = now; write(); }
      }
      if (step !== LAST && !seen && s.done(row)) {
        seen = true;
        write();
      }
      row.draw();
    },
    translate() { write(); row.draw(); },
  };
}
