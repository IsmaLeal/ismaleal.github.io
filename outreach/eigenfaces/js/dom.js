/* The page's elements: finding them, showing and hiding them,
   and the back / next controls of a stage that is told step by step. */
import { clamp } from './math.js';
import { setText } from './i18n.js';
import { createUndo } from '../../undo.js';

export function byId(id) {
  return document.getElementById(id);
}

export function setVisible(element, visible) {
  element.style.display = visible ? '' : 'none';
}

/* Marks a button as pressed or not: the look (see ../outreach.css) and what a screen reader says. */
export function setPressed(button, pressed) {
  button.setAttribute('aria-pressed', pressed ? 'true' : 'false');
}

/* Makes a control pulse, to say "touch this next" (class .hint in fourier.css). */
export function setHighlighted(element, highlighted) {
  element.classList.toggle('hint', Boolean(highlighted));
}

/* Position of a mouse or touch event inside a canvas, in CSS pixels from its top left corner. */
export function pointerPosition(canvasElement, event) {
  const box = canvasElement.getBoundingClientRect();
  return [event.clientX - box.left, event.clientY - box.top];
}

/* ---------- what the reader does can be undone (../../undo.js, and undoes of createSteps) ---------- */

/* ../../undo.js looks at the events of a touch, and moves of the pointer and turns of the wheel are none of them: what
   change() does is done inside an event that it does look at. starts: it is a new touch by itself, not a part of the
   one that is going on. */
export function asTouch(element, change, starts = false) {
  const event = starts ? new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    : new Event('input', { bubbles: true });
  const act = (arrived) => { if (arrived === event) change(); };
  element.addEventListener(event.type, act);
  element.dispatchEvent(event);
  element.removeEventListener(event.type, act);
}

/* Calls onMove(event) at every move of a pointer over a canvas; what a drag does can be undone. */
export function onPointerMoves(canvas, onMove) {
  canvas.addEventListener('pointermove', (event) => {
    if (event.buttons === 0) onMove(event);
    else asTouch(canvas, () => onMove(event));
  });
}

/* Something large (a photo, a face with its pictures) as ../../undo.js keeps it: itself, not a copy. heldIn gives it
   back. */
const holders = new WeakMap();
export function held(thing) {
  if (!thing) return null;
  if (!holders.has(thing)) holders.set(thing, () => thing);
  return holders.get(thing);
}
export function heldIn(holder) {
  return holder ? holder() : null;
}

/* Leaves in a Set only these values. */
export function refill(set, values) {
  set.clear();
  for (const value of values) set.add(value);
}

/* A slider that, let go near its middle, clicks into it: near is from near[0] to near[1], with the
   ends of the slider at 0 and 1. The arrow keys let go of it at every press: one that brings it
   near clicks too, and one that starts near does not, or the keys could not leave the middle.
   onLetGo(inMiddle) is called each time it is let go. */
export function clickIntoMiddle(slider, near, onLetGo) {
  const isNear = () => {
    const share = Number(slider.value) / Number(slider.max);
    return share >= near[0] && share <= near[1];
  };
  let keyFromNear = false;   // it is moved by a key, pressed when it was near already
  slider.addEventListener('keydown', () => { keyFromNear = isNear(); });
  slider.addEventListener('pointerdown', () => { keyFromNear = false; });
  slider.addEventListener('change', () => {
    const middle = Number(slider.max) / 2;
    if (isNear() && !keyFromNear) slider.value = middle;
    onLetGo(Number(slider.value) === middle);
  });
}

/* Writes the formula `latex` in an element, with KaTeX (loaded by index.html). */
export function renderMath(element, latex) {
  if (!element) return;
  if (window.katex) {
    window.katex.render(latex, element, { throwOnError: false, displayMode: false });
  } else {
    element.textContent = latex;
  }
}

/* The key idea of a moment, big in the text column (class .key in fourier.css).
   The text with this key fades in; an empty key hides the element. */
export function showKeyIdea(element, key) {
  const shownKey = element.dataset.i18n || '';
  if (shownKey === (key || '')) return;
  element.classList.remove('on');
  setText(element, key);
  if (key) {
    // The class goes back on two frames later: the browser has to draw the element once
    // without it, or there is no change to animate and the text appears with no fade.
    requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add('on')));
  }
}

/* The texts that a stage says once (see createSteps): marks the stage as "begun" at the reader's
   first touch, and each key idea or note as "seen" at the first touch after it appeared.
   Returns { get, set }: which of them the reader had read before the touch or the key that is going on, which may be
   what folds them, and going back to that (undoes of createSteps). */
const READING_MS = 700;   // a touch this soon after a text appears is not a touch after reading it
function saidOnce(stage, title) {
  const cards = [...stage.querySelectorAll('.said .key, .said .note')].map((element) => (
    { element, text: '', since: 0 }));
  // the cards of an upright phone need the height of the title (eigenfaces.css)
  new ResizeObserver(() => stage.style.setProperty('--title', `${title.offsetHeight}px`))
    .observe(title);
  const isOnShow = ({ element }) => element.textContent !== '' && element.style.display !== 'none';

  // a card with a new text, or one that the stage shows again, is to be read again
  const notice = () => {
    for (const card of cards) {
      const text = isOnShow(card) ? card.element.textContent : '';
      if (text === card.text) continue;
      card.text = text;
      card.since = performance.now();
      card.element.classList.remove('seen');
    }
  };
  new MutationObserver(notice).observe(stage.querySelector('.said'), {
    childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style'],
  });

  const marks = ['begun', 'reread'];
  const readNow = () => ({
    marks: marks.map((mark) => stage.classList.contains(mark)),
    cards: cards.map(({ element, text, since }) => (
      { text, since, seen: element.classList.contains('seen') })),
  });
  let readBefore = readNow();
  for (const type of ['pointerdown', 'keydown']) {
    stage.addEventListener(type, () => { readBefore = readNow(); }, true);
  }

  stage.addEventListener('pointerdown', (event) => {
    if (title.contains(event.target)) return;   // the title brings the texts back
    stage.classList.add('begun');
    stage.classList.remove('reread');
    for (const card of cards) {
      if (card.text && performance.now() - card.since > READING_MS) card.element.classList.add('seen');
    }
  }, true);

  return {
    get: () => readBefore,
    set(kept) {
      marks.forEach((mark, index) => stage.classList.toggle(mark, kept.marks[index]));
      cards.forEach((card, index) => {
        const { text, since, seen } = kept.cards[index];
        Object.assign(card, { text, since });
        card.element.classList.toggle('seen', seen);
      });
    },
  };
}

/* A caption put together from two (see createSteps): what the reader is looking at, from the first;
   what to do now, from the second. */
export function seeAndDo(seeing, doing) {
  return `${seeing.split('|')[0]}|${doing.split('|')[1]}`;
}

/* A stage told step by step. In index.html the stage has a caption (id + 'cap') and two buttons:
   ← back (id + 'prev') and next → (id + 'next').
   From the second step on, the stage has the class "told": its first paragraph, read already,
   steps back (eigenfaces.css). A tap on the title brings it back until the step changes.

   On a phone the screen belongs to the figure, and a text is said once (the box .said of the
   stage, see eigenfaces.css): the first paragraph is on show until the reader first touches the
   stage (class "begun"), and a key idea or a note, from the moment it appears until the next
   touch (class "seen" on it). A tap on the title brings them back until the touch after it.

   A caption has two parts, written in texts/ as one sentence with a "|" between them: what the
   reader is looking at | what to do now. The second part is shown on a line of its own, so
   that the reader always knows what to do. The next → button is only an outline until it is the thing to
   press (lead fills it), and on the last step it becomes the way to the next stage.

   Returns an object with:
     step             the current step, from 0 to lastStep
     seconds          time since the step began; the stage adds to it in its draw()
     backButton, nextButton
     goTo(step)       changes step and calls onStep(step, previousStep)
     goTo(step, from) the same, with `from` as the step the reader is said to come from
     isLast()         is this the last step?
     lead(now)        makes the next → button the thing to press: from the first time `now` is true
                      in a step, whenever the reader is on that step. Returns whether it is
     forget()         no step counts as done any more: the stage has something new to work on
     undoes(...)      what the reader does in a step can be undone; see below
     begins()         what has been done until now is not undone: the faces have just loaded
     say(text)        writes the caption */
export function createSteps(id, lastStep, onStep) {
  const stage = byId(id);
  const title = stage.querySelector('h2');
  const caption = byId(id + 'cap');
  const seeing = document.createElement('span');
  seeing.className = 'see';
  const doing = document.createElement('span');
  doing.className = 'do';
  caption.replaceChildren(seeing, doing);
  let said = null;
  const done = new Set();   // the steps in which the next → button has led
  const progress = document.createElement('span');   // "2 / 5"
  progress.className = 'progress';
  const steps = {
    step: 0,
    seconds: 0,
    backButton: byId(id + 'prev'),
    nextButton: byId(id + 'next'),
  };

  /* ← back takes back first what the reader has done in the step on show, one thing at a time (../../undo.js), and only
     then goes to the step before; on the first step it is there while there is something to take back.
       get(), set(kept)   those of ../../undo.js: what the stage remembers, and putting it back
       draw(0)            shows it, words and figure
       scene()            optional, a text: what is on show. Touches in a row that change neither the words nor the
                          scene are taken back together */
  let undoable = null;             // what the stage has given to undoes
  const read = saidOnce(stage, title);   // before createUndo: what was read before a touch is noted first
  const showBack = () => setVisible(steps.backButton, steps.step > 0 || undo.any);
  const undo = createUndo(stage, {
    ignore: ({ target }) => !undoable || title.contains(target)
      || steps.backButton.contains(target) || steps.nextButton.contains(target),
    words: () => [said, stage.querySelector('.said').textContent, undoable.scene?.()].join('|'),
    get() {
      const { quiet = null, ...own } = undoable.get();
      return { ...own, quiet: { own: quiet, done, read: read.get() } };
    },
    set({ quiet, ...own }) {
      refill(done, quiet.done);
      undoable.set({ ...own, quiet: quiet.own });
      undoable.draw(0);
      read.set(quiet.read);
    },
    onChange: () => showBack(),
  });
  steps.undoes = (given) => { undoable = given; };
  steps.begins = () => undo.clear();

  steps.nextButton.classList.add('next');
  steps.nextButton.after(progress);

  steps.goTo = (step, previousStep = steps.step) => {
    steps.step = clamp(step, 0, lastStep);
    steps.seconds = 0;
    undo.clear();
    showBack();
    setText(steps.nextButton, steps.step < lastStep ? 'next' : 'nextStageButton');
    setVisible(steps.nextButton, true);
    progress.textContent = `${steps.step + 1} / ${lastStep + 1}`;
    steps.nextButton.disabled = false;
    stage.classList.toggle('told', steps.step > 0);
    if (steps.step > 0) stage.classList.add('begun');
    stage.classList.remove('reread');
    onStep(steps.step, previousStep);
  };

  steps.isLast = () => steps.step === lastStep;

  steps.lead = (now) => {
    if (now) done.add(steps.step);
    const leads = done.has(steps.step);
    setHighlighted(steps.nextButton, leads);
    return leads;
  };

  steps.forget = () => done.clear();

  steps.say = (text) => {
    if (said === text) return;
    said = text;
    const [what, todo = ''] = text.split('|');
    seeing.textContent = what.trim();
    doing.textContent = todo.trim();
  };

  // ← back opens the step as it is when the reader comes to it from the step before it
  steps.backButton.addEventListener('click', () => {
    if (!undo.back()) steps.goTo(steps.step - 1, steps.step - 2);
  });
  steps.nextButton.addEventListener('click', () => {
    if (steps.step < lastStep) steps.goTo(steps.step + 1);
    else stage.dispatchEvent(new CustomEvent('nextstage', { bubbles: true }));   // see deck.js
  });
  title.addEventListener('click', () => stage.classList.toggle('reread'));
  return steps;
}
