/* The page's elements: finding them, showing and hiding them,
   and the back / next controls of a stage that is told step by step. */
import { clamp } from './math.js';
import { setText, t } from './i18n.js';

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

/* Makes a control pulse, to say "touch this next" (class .hint in zebra.css). */
export function setHighlighted(element, highlighted) {
  element.classList.toggle('hint', Boolean(highlighted));
}

/* Where the figure of a stage is on the screen when the stage fills it: [left, top, width, height]
   of its .cv, in pixels. The figure is empty: the skin (skin.js) shows through it. */
export function figureBox(stageId) {
  const stage = byId(stageId).getBoundingClientRect();
  const figure = byId(stageId).querySelector('.cv').getBoundingClientRect();
  return [figure.left - stage.left, figure.top - stage.top, figure.width, figure.height];
}

/* The key idea of a moment, big in the text column (class .key in zebra.css).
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

/* Writes a line of the guide: the text with this key, or, for a text that is a function, [key, ...arguments].
   A new text flashes once (class "fresh" in ../zebra.css), so that the eyes go to it. */
function writeLine(element, key) {
  const before = element.textContent;
  if (Array.isArray(key)) {
    const [name, ...values] = key;
    const text = t(name)(...values);
    delete element.dataset.i18n;
    if (text !== before) element.textContent = text;
  } else {
    setText(element, key);
  }
  if (element.textContent === before) return;
  element.classList.remove('fresh');
  void element.offsetWidth;       // the browser draws it once without the class: the flash starts again
  element.classList.add('fresh');
}

/* The key ideas of each stage that the reader has left behind: { stageId: Set of keys }. A phone does not
   show them a second time (class "read", zebra.css), unless the reader goes back a step. */
const readIdeas = {};

/* What the reader has seen of the key ideas of a stage, to come back to it (undo.js). */
export function ideasOf(stageId) {
  const looks = byId(stageId + 'key')?.classList;
  return { left: new Set(readIdeas[stageId]), read: Boolean(looks?.contains('read')), old: Boolean(looks?.contains('old')) };
}

export function putIdeasBack(stageId, { left, read, old }) {
  readIdeas[stageId] = left;
  const looks = byId(stageId + 'key')?.classList;
  looks?.toggle('read', read);
  queueMicrotask(() => looks?.toggle('old', old));     // after read.js has looked at the words that are back
}

/* The two lines under the picture of a stage: what the reader is looking at (id + 'cap'), and what to do
   now (id + 'do'). An empty key empties its line. ideaKey: the key idea beside the picture.
   told: the first paragraph has been read, and steps back (class "told", zebra.css). */
export function showGuide(stageId, seeKey, doKey, ideaKey = '', told = Boolean(ideaKey)) {
  writeLine(byId(stageId + 'cap'), seeKey);
  writeLine(byId(stageId + 'do'), doKey);
  const idea = byId(stageId + 'key');
  const before = idea.dataset.i18n;
  if ((before ?? '') !== ideaKey) {
    readIdeas[stageId] ??= new Set();
    if (before) readIdeas[stageId].add(before);
    idea.classList.toggle('read', readIdeas[stageId].has(ideaKey));
  }
  showKeyIdea(idea, ideaKey);
  const { classList } = byId(stageId);
  if (told !== classList.contains('told')) {
    classList.toggle('told', told);
    classList.remove('reread');
  }
}

/* On a phone, what has been read goes away, so that the picture has the screen (class "begun", zebra.css):
   the first paragraph of a stage folds at the reader's first tap, stroke or press in it. A tap on the title
   brings it back, or folds it again. A swipe that scrolls the page is none of these: the browser cancels it. Nor is
   the back button, which may bring it back too (undo.js). */
export function letReread() {
  for (const stage of document.querySelectorAll('.stage')) {
    const title = stage.querySelector('h2');
    title?.addEventListener('click', () => stage.classList.toggle('reread'));
    const begin = (event) => {
      if (title?.contains(event.target) || event.target.closest('.parts, [id$="prev"]') || stage.classList.contains('begun')) return;
      stage.classList.add('begun');
      stage.classList.remove('reread');
    };
    for (const kind of ['pointerup', 'click', 'input']) stage.addEventListener(kind, begin);
  }
}

/* The stages told step by step: { stageId: its steps }. */
const stepsOf = {};

/* Is the reader being led through the steps of this stage? Only while its "next" button is there to go on
   with, and never again once the last step has been reached. */
export function isLed(stageId) {
  const steps = stepsOf[stageId];
  return Boolean(steps) && !steps.reachedLast && steps.nextButton.style.display !== 'none';
}

/* A stage told step by step. In index.html the stage has two buttons:
   ← back (id + 'prev') and next → (id + 'next').

   Returns an object with:
     step             the current step, from 0 to lastStep
     seconds          time since the step began; the stage adds to it in its draw()
     reachedLast      has the reader been at the last step? (see isLed)
     backButton, nextButton
     undo             what the reader has done in the step, to take it back (createUndo in undo.js); null without it
     showBack()       the back button is there from the second step on, and wherever there is something to undo
     goTo(step)       changes step and calls onStep(step, previousStep)
     putBack(step)    the step alone, without onStep
     move(step, back) what the two buttons do (back, once nothing is left to undo): goTo(step), unless the stage puts its own function here. back: the
                      reader goes back, and the stage puts the step as it was when it was first reached; otherwise
                      the reader goes on, and the stage sets whatever the step needs from the ones before it
     guide(see, do, idea)   showGuide() for this stage; past the first step the first paragraph has been read */
export function createSteps(id, lastStep, onStep) {
  const steps = {
    step: 0,
    seconds: 0,
    reachedLast: false,
    backButton: byId(id + 'prev'),
    nextButton: byId(id + 'next'),
    undo: null,
  };

  steps.showBack = () => setVisible(steps.backButton, steps.step > 0 || Boolean(steps.undo?.any));

  steps.goTo = (step) => {
    const previousStep = steps.step;
    steps.step = clamp(step, 0, lastStep);
    steps.seconds = 0;
    if (steps.step === lastStep) steps.reachedLast = true;
    steps.showBack();
    setVisible(steps.nextButton, steps.step < lastStep);
    steps.nextButton.disabled = false;
    onStep(steps.step, previousStep);
  };

  /* The step as it was, with nothing done again (undo.js). */
  steps.putBack = (step) => {
    steps.step = step;
    steps.showBack();
    setVisible(steps.nextButton, step < lastStep);
  };

  steps.guide = (seeKey, doKey, ideaKey = '') => showGuide(id, seeKey, doKey, ideaKey, steps.step > 0 || Boolean(ideaKey));

  steps.move = (step) => steps.goTo(step);

  steps.backButton.addEventListener('click', () => {
    if (steps.undo?.back()) return;
    readIdeas[id]?.clear();
    steps.undo?.clear();
    steps.move(steps.step - 1, true);
  });
  steps.nextButton.addEventListener('click', () => {
    steps.undo?.clear();
    steps.move(steps.step + 1, false);
  });
  stepsOf[id] = steps;
  return steps;
}

/* A stage that can fill the screen: only the picture, the two lines of the guide and the controls of the stage.
   The button toggles it (class "full" on the stage and on <body>, see ../zebra.css), and asks the
   browser for the whole screen where it can give it (not every phone can: there the class is enough).
   Escape, or the browser leaving its full screen, ends it. onChange(full), if given, is called at
   every change. Returns { full, leave() }: leave() ends it, for when the stage is no longer the one
   on screen. */
export function createFullView(stageId, button, onChange) {
  const stage = byId(stageId);
  let full = false;

  function show() {
    stage.classList.toggle('full', full);
    document.body.classList.toggle('full', full);
    setText(button, full ? 'fullOff' : 'fullOn');
    setPressed(button, full);
  }

  function set(now) {
    if (now === full) return;
    full = now;
    show();
    onChange?.(full);
    if (full) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }

  button.addEventListener('click', () => set(!full));
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) set(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') set(false);
  });
  show();
  return {
    get full() { return full; },
    leave: () => set(false),
  };
}
