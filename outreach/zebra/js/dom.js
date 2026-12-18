/* The page's elements: finding them, showing and hiding them,
   and the back / next controls of a stage that is told step by step. */
import { clamp } from './math.js';
import { setText } from './i18n.js';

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

/* A stage told step by step. In index.html the stage has a caption (id + 'cap') and two buttons:
   ← back (id + 'prev') and next → (id + 'next').
   From the second step on, the stage has the class "told": its first paragraph, read already,
   steps back (zebra.css). A tap on the title brings it back until the step changes.

   Returns an object with:
     step             the current step, from 0 to lastStep
     seconds          time since the step began; the stage adds to it in its draw()
     backButton, nextButton
     goTo(step)       changes step and calls onStep(step, previousStep)
     say(text)        writes the caption */
export function createSteps(id, lastStep, onStep) {
  const stage = byId(id);
  const caption = byId(id + 'cap');
  const steps = {
    step: 0,
    seconds: 0,
    backButton: byId(id + 'prev'),
    nextButton: byId(id + 'next'),
  };

  steps.goTo = (step) => {
    const previousStep = steps.step;
    steps.step = clamp(step, 0, lastStep);
    steps.seconds = 0;
    setVisible(steps.backButton, steps.step > 0);
    setVisible(steps.nextButton, steps.step < lastStep);
    steps.nextButton.disabled = false;
    stage.classList.toggle('told', steps.step > 0);
    stage.classList.remove('reread');
    onStep(steps.step, previousStep);
  };

  /* A new caption flashes once (class "fresh" in ../zebra.css), so that the eyes go to it. */
  steps.say = (text) => {
    if (caption.textContent === text) return;
    caption.textContent = text;
    caption.classList.remove('fresh');
    void caption.offsetWidth;       // the browser draws it once without the class: the flash starts again
    caption.classList.add('fresh');
  };

  steps.backButton.addEventListener('click', () => steps.goTo(steps.step - 1));
  steps.nextButton.addEventListener('click', () => steps.goTo(steps.step + 1));
  stage.querySelector('h2').addEventListener('click', () => stage.classList.toggle('reread'));
  return steps;
}

/* A stage that can fill the screen: no text, only the picture and the controls of the stage.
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
