/* The page's elements: finding them, showing and hiding them, which control leads,
   and the back / next controls of a stage that is told step by step. */
import { clamp } from './math.js';
import { setText, writeText } from './i18n.js';
import { keepReading, putReadingBack } from './reading.js';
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

/* The lead of a stage: the one control the reader should use next. It alone is filled and pulses
   (classes .primary and .hint; see "one lead" in fourier.css); every other control of the stage
   is plain, or quiet if index.html gives it the class "quiet".

   Returns a function to call with the control that leads now, or with null when no control
   leads: the thing to do is then a gesture on the figure, or the arrow to the next stage. */
export function createLead(stageId) {
  const controls = [...byId(stageId).querySelectorAll('.ctl > *, .modes')];
  let leading;   // undefined until the first call, so that the first call always sets the classes
  return (element) => {
    if (element === leading) return;
    leading = element;
    for (const control of controls) {
      const leads = control === element;
      control.classList.toggle('hint', leads);
      if (control.tagName === 'BUTTON') control.classList.toggle('primary', leads);
    }
  };
}

/* Makes a control quiet or not (class .quiet in fourier.css), for a control that is the point of
   one step and a side option in another. */
export function setQuiet(element, quiet) {
  element.classList.toggle('quiet', Boolean(quiet));
}

/* Position of a mouse or touch event inside a canvas, in CSS pixels from its top left corner. */
export function pointerPosition(canvasElement, event) {
  const box = canvasElement.getBoundingClientRect();
  return [event.clientX - box.left, event.clientY - box.top];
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

/* ---------- back takes back what the reader has done ----------
   The back button of a stage first takes back what the reader has done in the step on the screen, one thing at a time
   (../../undo.js), and only then goes to the step before. A stage says what it remembers with two functions:
     get()       everything that a touch can change, as an object that is not changed afterwards (copies of lists).
                 Under the key `quiet`: what is put back too, but is not something the reader has done (how far a run
                 has got). Under the key `sounding`: whether something sounds.
     set(kept)   puts that back, and shows it. A sound is never started again. One that goes on through every
                 change goes on, unless it had not been started yet; any other is stopped.
   What is large (a recording, a drawing) goes in get() as boxOf(it), and comes back as fromBox(…): it is not copied. */
class Box {
  constructor(content, name) {
    this.content = content;
    this.name = name;
  }

  toJSON() { return this.name; }
}
const boxes = new WeakMap();
let boxCount = 0;

export function boxOf(content) {
  if (!content) return null;
  if (!boxes.has(content)) boxes.set(content, new Box(content, `box ${boxCount++}`));
  return boxes.get(content);
}

export function fromBox(box) {
  return box ? box.content : null;
}

/* The undo of one stage. buttons: the ones that go to another step, which are not something to take back.
   onChange(): there is something to take back now, or nothing any more. */
function createTakingBack(section, buttons, { get, set }, onChange) {
  const canvas = section.querySelector('canvas');
  let first = '';    // the step as it was when it began
  let held = null;   // while a pointer is down on the figure: everything as it was when it came down
  // What has been done here, and, after a jump (see createSteps), what had been done where the touch was: one undo for
  // each, of which only the last one looks at the reader. left: how each of the others was left.
  const undos = [];
  const left = [];
  let level = 0;

  const wordsNow = () => [...section.querySelectorAll('.caption, .key')].map((text) => text.textContent).join('|');
  const now = () => {
    const { quiet = null, ...own } = get();
    // …and what decides whether the arrow to the next stage is there, and leads (startAnimation in deck.js)
    const arrow = { guided: section.classList.contains('guided'), done: section.dataset.done || '' };
    return { ...own, quiet: { own: quiet, reading: keepReading(section), arrow } };
  };
  // what there is to see: what the stage remembers, and whether the first paragraph has gone
  const seen = () => JSON.stringify({ ...get(), quiet: null, told: section.classList.contains('told') });

  // A drag on the figure is one thing, which ends when the pointer goes up: until then, everything counts as it was
  // when it came down. These listeners come before those of undo.js, which looks at everything on the way down…
  section.addEventListener('pointerdown', (event) => {
    if (event.target === canvas && !held) held = { state: now(), words: wordsNow() };
  }, true);
  section.addEventListener('pointerup', () => { held = null; });   // …and once more after this one
  section.addEventListener('pointercancel', () => {   // a drag cut short is a drag all the same
    section.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
  });

  const putBack = ({ quiet, ...own }) => {
    set({ ...own, quiet: quiet.own });
    putReadingBack(section, quiet.reading);
    section.classList.toggle('guided', quiet.arrow.guided);
    section.dataset.done = quiet.arrow.done;
  };
  const addUndo = () => {
    const index = undos.length;
    const undo = createUndo(section, {
      words: () => (held ? held.words : wordsNow()),
      get() {
        if (index !== level) return left[index];
        return held ? held.state : now();
      },
      set: putBack,
      ignore: (event) => index !== level || buttons.some((button) => button.contains(event.target)),
      onChange() {
        // done and undone by hand: there is nothing to take back
        if (level === 0 && undo.any && !get().sounding && seen() === first) undo.clear();
        else onChange();
      },
    });
    undos.push(undo);
  };
  addUndo();

  return {
    get any() { return undos[level].any; },
    now,
    putBack,
    /* A step begins: what was done before is not taken back from here. */
    begin() {
      held = null;
      level = 0;
      first = seen();
      undos[0].clear();
    },
    /* A touch has led to another step: what was done before it waits. state: how that step was left. */
    leave(state) {
      held = null;
      left[level] = state;
      level++;
      if (level === undos.length) addUndo();
      undos[level].clear();
    },
    /* Back to the step where the touch was, as it was left. */
    comeBack() {
      level--;
      putBack(left[level]);
    },
    /* Takes the last thing back; whether there was one. What has gone by itself since (a sound that has ended) can
       leave nothing to see of a thing done: then the one before goes too. */
    back() {
      const before = seen();
      const undo = undos[level];
      let changed = false;
      while (undo.any && !changed) {
        undo.back();
        changed = seen() !== before;
      }
      return changed;
    },
    /* Something the reader does with a key that undo.js does not look at: it goes by as one that it does. */
    does(change) {
      section.addEventListener('keydown', change, { once: true });
      section.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    },
  };
}

/* The parts of a stage that has no back / next buttons of its own: what the reader goes through in
   it, one after another. Two small buttons (class .parts in ../outreach.css; their place is in
   ../fourier.css, under "the parts of a stage") go to the part before and to the part after,
   whatever the reader has done: on the first part the one back is disabled, on the last part the
   one on. The section gets the class "has-parts".
     count        how many parts the stage has
     current()    the part the stage is in now, from 0
     goTo(part)   puts the stage in that part, as it was when the reader first reached it
     remembers    { get, set }: what the reader can take back, with the button back, before it goes
                  to the part before (see createTakingBack)

   Returns an object with
     show()         call it whenever the part may have changed; it enables and disables the buttons
     begin()        call it once, when the stage has been set up
     does(change)   see createTakingBack */
export function createParts(id, count, current, goTo, remembers) {
  const section = byId(id);
  const holder = document.createElement('div');
  holder.className = 'parts';
  const makeButton = (className, sign, labelKey) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = sign;
    button.dataset.i18nLabel = labelKey;
    holder.append(button);
    return button;
  };
  const backButton = makeButton('part-back', '‹', 'partback');
  const onButton = makeButton('part-on', '›', 'parton');
  section.classList.add('has-parts');
  section.querySelector('h2').after(holder);

  const parts = {
    show() {
      const part = current();
      backButton.disabled = part <= 0 && !takingBack.any;
      onButton.disabled = part >= count - 1;
    },
    begin() { takingBack.begin(); },
    does(change) { takingBack.does(change); },
  };
  const takingBack = createTakingBack(section, [backButton, onButton], remembers, () => parts.show());
  const press = (part) => {
    goTo(part);
    takingBack.begin();
  };
  backButton.addEventListener('click', () => {
    if (!takingBack.back() && current() > 0) press(current() - 1);
    parts.show();
  });
  onButton.addEventListener('click', () => press(current() + 1));
  return parts;
}

/* A stage told step by step. In index.html the stage has a caption (id + 'cap') and two buttons:
   ← back (id + 'prev') and next → (id + 'next').
   What has been read goes away by itself (reading.js).
   Until the reader first reaches the last step, the section has the class "guided": the deck then
   keeps the arrow to the next stage away on touch screens (see startAnimation in deck.js).

   The two buttons always work: back on every step but the first, next on every step but the last,
   whatever the reader has done in the step. Back takes back first what the reader has done in the
   step, once the stage has called steps.remembers; with that, it is there on the first step too.

   Returns an object with:
     step             the current step, from 0 to lastStep
     seconds          time since the step began; the stage adds to it in its draw()
     backButton, nextButton
     goTo(step)       changes step and calls onStep(step, previousStep)
     jump(step, state)   the same, for a touch that is not one of the two buttons: back then returns to
                      the step where the touch was, as it was; state: what now() gave before the touch
                      changed anything, if it has
     remembers({ get, set })   what the reader can take back (see createTakingBack); before the first goTo
     forget()         what has been done so far is not taken back any more
     say(text)        writes the caption (see writeText in i18n.js)
     lead(control)    makes that control the lead of the stage; null for none (see createLead)

   fresh(step), optional: called before one of the two buttons takes the reader to a step. It puts
   what the stage remembers of that step as it was when the reader first reached it, and makes
   whatever the step needs and the reader has not made (a recording, a drawing). */
export function createSteps(id, lastStep, onStep, fresh) {
  const section = byId(id);
  const caption = byId(id + 'cap');
  let said = '';   // the text of the caption now
  let takingBack = null;
  let cameFrom = [];   // after a jump, the step where the touch was; after two, both
  const steps = {
    step: 0,
    seconds: 0,
    backButton: byId(id + 'prev'),
    nextButton: byId(id + 'next'),
    lead: createLead(id),
  };

  section.classList.add('guided');

  const show = (step) => {
    const previousStep = steps.step;
    steps.step = clamp(step, 0, lastStep);
    steps.seconds = 0;
    if (steps.step === lastStep) section.classList.remove('guided');   // for good
    showBack();
    setVisible(steps.nextButton, steps.step < lastStep);
    steps.nextButton.disabled = false;
    onStep(steps.step, previousStep);
  };

  const showBack = () => (
    setVisible(steps.backButton, steps.step > 0 || cameFrom.length > 0 || Boolean(takingBack?.any))
  );

  steps.goTo = (step) => {
    cameFrom = [];
    show(step);
    takingBack?.begin();
  };

  steps.jump = (step, state = steps.now()) => {
    cameFrom.push(steps.step);
    takingBack.leave(state);
    show(step);
  };

  steps.now = () => takingBack.now();

  steps.remembers = (remembers) => {
    takingBack = createTakingBack(section, [steps.backButton, steps.nextButton], remembers, showBack);
  };
  steps.forget = () => {
    cameFrom = [];
    takingBack?.begin();
  };

  steps.say = (text) => {
    if (said === text) return;
    said = text;
    writeText(caption, text);
  };

  const press = (step) => {
    if (fresh) fresh(step);
    steps.goTo(step);
  };
  steps.backButton.addEventListener('click', () => {
    if (takingBack?.back()) return;
    if (cameFrom.length > 0) {
      show(cameFrom.pop());
      takingBack.comeBack();
      showBack();
    } else if (steps.step > 0) {
      press(steps.step - 1);
    }
  });
  steps.nextButton.addEventListener('click', () => press(steps.step + 1));
  return steps;
}
