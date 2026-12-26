/* The page's elements: finding them, showing and hiding them, which control leads,
   the back / next controls of a stage that is told step by step, and taking back what the reader has done. */
import { createUndo } from '../../undo.js';
import { clamp } from './math.js';
import { onLanguageChange, setText, t } from './i18n.js';

export function byId(id) {
  return document.getElementById(id);
}

export function setVisible(element, visible) {
  element.style.display = visible ? '' : 'none';
}

/* The lead of a stage: the control the reader should use next. It alone pulses, and a button is
   also filled (classes .hint and .primary; see "one lead" in citores.css).

   Returns a function to call with the control that leads now. With no argument no control leads:
   the thing to do is then a gesture on the figure, or the arrow to the next stage. With several,
   they are the answers to a question, and all of them lead. */
export function createLead(stageId) {
  const controls = [...byId(stageId).querySelectorAll('.ctl > *')];
  return (...leading) => {
    for (const control of controls) {
      const leads = leading.includes(control);
      control.classList.toggle('hint', leads);
      if (control.tagName === 'BUTTON') control.classList.toggle('primary', leads);
    }
  };
}

/* Position of a mouse or touch event inside a canvas, in CSS pixels from its top left corner. */
export function pointerPosition(canvasElement, event) {
  const box = canvasElement.getBoundingClientRect();
  return [event.clientX - box.left, event.clientY - box.top];
}

/* The key idea of a moment, big in the text column (class .key in citores.css).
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

/* The caption of a stage, that tells the reader what to do or what has happened. isAsking: it is the
   reader's turn; the caption then stands out, with "your turn" before it (.caption.ask in
   citores.css). */
export function say(element, text, isAsking = false) {
  if (element.textContent !== text) element.textContent = text;
  element.dataset.turn = t('yourTurn');
  element.classList.toggle('ask', isAsking);
}

/* What has been read goes away, so that on a phone the figure has the screen (citores.css; on a
   computer the paragraph only steps back, and the line stays).
     - The first paragraph of a stage goes with the first thing the reader does in the stage, and
       does not come back by itself (class "told" on the stage). A tap on the title brings it back
       until the next thing the reader does (class "reread").
     - The line that says what the figure shows (.seeing) comes when the paragraph has gone, stays
       until the next thing the reader does, and does not come back either (class "read" on the
       line). A text is read once in the whole page: stages 1 and 5 share one.

   createFold(id) gives an object with
     tell()      the paragraph has been read
     see(key)    the line that says what the figure shows
     turnPage()  the line has been read
     keep(), putBack(kept)   all this as it is now, and as it was (see createBack) */
const readKeys = new Set();
const BACK = '.parts, [id$="prev"]';      // the buttons that go back

export function createFold(id) {
  const stage = byId(id);
  const line = stage.querySelector('.seeing');
  const isTold = () => stage.classList.contains('told');
  const readHere = new Set();       // the lines read in this stage, and not in another one before
  const show = () => line.classList.toggle('read', readKeys.has(line.dataset.i18n));

  const fold = {
    tell() {
      stage.classList.add('told');
      stage.classList.remove('reread');
    },
    see(key) {
      if (line.dataset.i18n === key) return;
      fold.turnPage();
      setText(line, key);
      show();
    },
    turnPage() {
      if (isTold() && line.dataset.i18n && !readKeys.has(line.dataset.i18n)) {
        readKeys.add(line.dataset.i18n);
        readHere.add(line.dataset.i18n);
      }
      show();
    },
    keep: () => ({
      told: isTold(), reread: stage.classList.contains('reread'), line: line.dataset.i18n, read: [...readHere],
    }),
    putBack(kept) {
      for (const key of readHere) {
        if (kept.read.includes(key)) continue;
        readHere.delete(key);
        readKeys.delete(key);
      }
      if (line.dataset.i18n !== kept.line) setText(line, kept.line);
      stage.classList.toggle('told', kept.told);
      stage.classList.toggle('reread', kept.reread);
      show();
    },
  };

  stage.querySelector('h2').addEventListener('click', () => {
    if (isTold()) stage.classList.toggle('reread');
  });
  /* Something done in the stage. On the figure it counts when the finger leaves it, and on a button
     or a slider when they have answered: nothing moves from under the finger. The way back is not
     something done: it may bring the paragraph again. */
  let before;       // the line as it was before the stage answered: one that has just come is not read yet
  function onDone(event, places) {
    if (!event.target.closest(places) || event.target.closest(BACK)) return;
    if (line.dataset.i18n === before) fold.turnPage();
    fold.tell();
  }
  for (const type of ['pointerup', 'click', 'change']) {
    stage.addEventListener(type, () => {
      before = line.dataset.i18n;
    }, true);
  }
  stage.addEventListener('pointerup', (event) => onDone(event, 'canvas, .cv'));
  stage.addEventListener('click', (event) => onDone(event, '.ctl button'));
  stage.addEventListener('change', (event) => onDone(event, '.ctl input'));
  return fold;
}

/* What the reader does in a stage can be taken back, one thing at a time, words and figure (../../undo.js).
   A drag is one thing, from the finger down to the finger up, however much it changes on its way; so are
   several drags of the figure in a row that leave the words as they were.

   createUndoing(id, fold, options); in the options,
     get()          all that the stage remembers, as plain data
     set(kept)      puts that back and shows it; what was running then goes on, and nothing else
     onChange()     there is something to take back now, or nothing any more
   gives an object with
     did()          to call when the reader has changed something
     act(change, isDrag)   does that change, which no touch or key of ../../undo.js has brought (a search, or
                    the wheel, which counts as a drag)
     any, back(), clear()   those of ../../undo.js */
function createUndoing(id, fold, { get, set, onChange }) {
  const stage = byId(id);
  const caption = byId(id + 'cap');
  const texts = [...stage.querySelectorAll('.key, .seeing')];
  let deeds = 0;            // how many things the reader has done: what moves by itself is not one
  let held = null;          // from a finger on the figure to what it does, up or in the click that follows: everything as it was before it
  const fingers = new Set();

  // undo.js takes for one thing those that begin with the same words: only drags do, all else has a number of its own
  const told = () => [caption.textContent, stage.querySelector('.key')?.textContent].join('|');
  let things = 0;
  let isDragging = false;
  const words = (isDrag) => {
    things += 1;
    return `${told()}|${isDrag ? 'drag' : things}`;
  };
  const state = () => structuredClone({
    deeds,
    quiet: { own: get(), fold: fold.keep(), fresh: texts.map((text) => text.classList.contains('fresh')) },
  });

  const undo = createUndo(stage, {
    words: () => (held ? held.words : words(isDragging)),
    get: () => (held ? held.state : state()),
    ignore: (event) => event.target.closest('[id$="prev"], [id$="next"]'),
    set({ deeds: before, quiet }) {
      deeds = before;
      held = null;
      set(quiet.own);
      fold.putBack(quiet.fold);
      // after fresh.js, that takes what has just come back for new
      queueMicrotask(() => texts.forEach((text, i) => text.classList.toggle('fresh', quiet.fresh[i])));
    },
    onChange,
  });

  function act(change, isDrag = false) {
    // undo.js looks before and after an event: a key that nobody listens to
    isDragging = isDrag;
    if (fingers.size === 0) held = null;
    stage.addEventListener('keydown', () => change(), { once: true });
    stage.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    isDragging = false;
  }

  // after undo.js has looked at the event, and before the figure hears it
  stage.addEventListener('pointerdown', (event) => {
    if (!event.target.matches('canvas')) return;
    if (event.isPrimary) fingers.clear();
    if (fingers.size === 0) {
      held = null;
      held = { told: told(), state: state() };
    }
    fingers.add(event.pointerId);
  }, true);
  // before anybody else: has the finger dragged the figure, and nothing more?
  for (const end of ['pointerup', 'pointercancel', 'click']) {
    window.addEventListener(end, () => {
      if (!held) return;
      const isDrag = deeds > held.state.deeds && told() === held.told;
      held.words = words(isDrag);
    }, true);
  }
  for (const type of ['pointerdown', 'keydown']) {
    window.addEventListener(type, () => {
      if (fingers.size === 0) held = null;
    }, true);
  }
  // after the figure has heard it, and before undo.js looks again
  document.addEventListener('pointerup', (event) => {
    if (fingers.delete(event.pointerId) && fingers.size === 0 && deeds > held?.state.deeds) held = null;
  });
  document.addEventListener('click', () => {
    if (fingers.size === 0) held = null;
  });
  document.addEventListener('pointercancel', (event) => {
    if (!fingers.delete(event.pointerId) || fingers.size > 0) return;
    fingers.add(event.pointerId);            // for act: what was there before the finger still counts
    act(() => {
      held = null;
    });
    fingers.clear();
  });

  return {
    get any() { return undo.any; },
    back: undo.back,
    clear: undo.clear,
    did() {
      deeds += 1;
    },
    act,
  };
}

/* The way back of a stage without steps: a small button in the corner of the figure (class .parts in
   ../../outreach.css), there while there is something to take back. See createUndoing. */
export function createBack(id, fold, options) {
  const holder = document.createElement('div');
  holder.className = 'parts';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'part-back';
  button.textContent = '‹';
  holder.append(button);
  byId(id).querySelector('.cv').append(holder);
  onLanguageChange(() => button.setAttribute('aria-label', t('prev')));

  const undo = createUndoing(id, fold, { ...options, onChange: () => setVisible(holder, undo.any) });
  setVisible(holder, false);
  button.addEventListener('click', () => undo.back());
  return undo;
}

/* A stage told step by step. In index.html the stage has a caption (id + 'cap') and two buttons:
   ← back (id + 'prev') and next → (id + 'next').
   What has been read goes away as the reader moves on (see createFold).

   The two buttons reach any step without reloading the page, and without doing what the steps ask:
   back goes to the step before, put back as it was when the reader first reached it (restart(step)
   does that, for what onStep does not), and next goes to the next step as it is. But once the stage
   has called undoes, back first takes back what the reader has done in this step, one thing at a time.
   Back is not there on the first step until something has been done in it, nor next on the last.
   A stage must call lead on every change, with no control if none leads.

   Returns an object with:
     step             the current step, from 0 to lastStep
     guided           true until the last step is reached for the first time (see guided in deck.js)
     backButton, nextButton
     goTo(step)       changes step and calls onStep(step, previousStep)
     say(text, isAsking)   writes the caption (see say)
     lead(control)    makes that control the lead of the stage (see createLead)
     see(key)         the line that says what the figure shows (see createFold)
     undoes(options)  what the reader does in a step can be taken back: get and set of createUndoing
     did()            to call when the reader has changed something */
export function createSteps(id, lastStep, onStep, restart = () => {}) {
  const caption = byId(id + 'cap');
  const fold = createFold(id);
  const steps = {
    step: 0,
    guided: true,
    backButton: byId(id + 'prev'),
    nextButton: byId(id + 'next'),
    see: fold.see,
    did() {},
  };
  let undo = null;
  const showBack = () => setVisible(steps.backButton, steps.step > 0 || Boolean(undo?.any));
  // until next is what the reader should do, it is only its arrow on a phone (class short in ../citores.css)
  const lead = createLead(id);
  steps.lead = (...leading) => {
    lead(...leading);
    steps.nextButton.classList.toggle('short', !leading.includes(steps.nextButton));
  };

  steps.goTo = (step) => {
    const previousStep = steps.step;
    steps.step = clamp(step, 0, lastStep);
    if (steps.step === lastStep) steps.guided = false;
    undo?.clear();
    showBack();
    setVisible(steps.nextButton, steps.step < lastStep);
    if (steps.step !== previousStep) {
      fold.turnPage();
      fold.tell();
    }
    onStep(steps.step, previousStep);
  };

  steps.say = (text, isAsking) => say(caption, text, isAsking);

  steps.undoes = (options) => {
    undo = createUndoing(id, fold, { ...options, onChange: showBack });
    steps.did = undo.did;
  };

  steps.backButton.addEventListener('click', () => {
    if (undo?.back()) return;
    if (steps.step === 0) return;
    restart(steps.step - 1);
    steps.goTo(steps.step - 1);
  });
  steps.nextButton.addEventListener('click', () => steps.goTo(steps.step + 1));
  return steps;
}
