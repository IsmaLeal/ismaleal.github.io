/* The page's elements: finding them, showing and hiding them, which control leads,
   and the back / next controls of a stage that is told step by step. */
import { clamp } from './math.js';
import { setText, writeText } from './i18n.js';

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
   The text with this key fades in; an empty key hides the element.
   It also marks the stage as "told" (see createSteps). */
export function showKeyIdea(element, key) {
  const shownKey = element.dataset.i18n || '';
  if (shownKey === (key || '')) return;
  element.classList.remove('on');
  setText(element, key);
  if (key) {
    element.closest('.stage').classList.add('told');   // by now the first paragraph has been read
    // The class goes back on two frames later: the browser has to draw the element once
    // without it, or there is no change to animate and the text appears with no fade.
    requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add('on')));
  }
}

/* A stage told step by step. In index.html the stage has a caption (id + 'cap') and two buttons:
   ← back (id + 'prev') and next → (id + 'next').
   From the second step on, the stage has the class "told": its first paragraph, read already,
   steps back (../fourier.css). A tap on the title brings it back (deck.js) until the step changes.

   Returns an object with:
     step             the current step, from 0 to lastStep
     seconds          time since the step began; the stage adds to it in its draw()
     backButton, nextButton
     goTo(step)       changes step and calls onStep(step, previousStep)
     say(text)        writes the caption (see writeText in i18n.js)
     lead(control)    makes that control the lead of the stage; null for none (see createLead) */
export function createSteps(id, lastStep, onStep) {
  const stage = byId(id);
  const caption = byId(id + 'cap');
  let said = '';   // the text of the caption now
  const steps = {
    step: 0,
    seconds: 0,
    backButton: byId(id + 'prev'),
    nextButton: byId(id + 'next'),
    lead: createLead(id),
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

  steps.say = (text) => {
    if (said === text) return;
    said = text;
    writeText(caption, text);
  };

  steps.backButton.addEventListener('click', () => steps.goTo(steps.step - 1));
  steps.nextButton.addEventListener('click', () => steps.goTo(steps.step + 1));
  return steps;
}
