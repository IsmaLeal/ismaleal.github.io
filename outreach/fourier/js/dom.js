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

/* The parts of a stage that has no back / next buttons of its own: what the reader goes through in
   it, one after another. Two small buttons (class .parts in ../outreach.css; their place is in
   ../fourier.css, under "the parts of a stage") go to the part before and to the part after,
   whatever the reader has done: on the first part the one back is disabled, on the last part the
   one on. The section gets the class "has-parts".
     count        how many parts the stage has
     current()    the part the stage is in now, from 0
     goTo(part)   puts the stage in that part, as it was when the reader first reached it

   Returns an object with show(): call it whenever the part may have changed; it enables and
   disables the buttons. */
export function createParts(id, count, current, goTo) {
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
      backButton.disabled = part <= 0;
      onButton.disabled = part >= count - 1;
    },
  };
  backButton.addEventListener('click', () => {
    goTo(current() - 1);
    parts.show();
  });
  onButton.addEventListener('click', () => {
    goTo(current() + 1);
    parts.show();
  });
  return parts;
}

/* A stage told step by step. In index.html the stage has a caption (id + 'cap') and two buttons:
   ← back (id + 'prev') and next → (id + 'next').
   What has been read goes away by itself (reading.js).
   Until the reader first reaches the last step, the section has the class "guided": the deck then
   keeps the arrow to the next stage away on touch screens (see startAnimation in deck.js).

   The two buttons always work: back on every step but the first, next on every step but the last,
   whatever the reader has done in the step.

   Returns an object with:
     step             the current step, from 0 to lastStep
     seconds          time since the step began; the stage adds to it in its draw()
     backButton, nextButton
     goTo(step)       changes step and calls onStep(step, previousStep)
     say(text)        writes the caption (see writeText in i18n.js)
     lead(control)    makes that control the lead of the stage; null for none (see createLead)

   fresh(step), optional: called before one of the two buttons takes the reader to a step. It puts
   what the stage remembers of that step as it was when the reader first reached it, and makes
   whatever the step needs and the reader has not made (a recording, a drawing). */
export function createSteps(id, lastStep, onStep, fresh) {
  const section = byId(id);
  const caption = byId(id + 'cap');
  let said = '';   // the text of the caption now
  const steps = {
    step: 0,
    seconds: 0,
    backButton: byId(id + 'prev'),
    nextButton: byId(id + 'next'),
    lead: createLead(id),
  };

  section.classList.add('guided');

  steps.goTo = (step) => {
    const previousStep = steps.step;
    steps.step = clamp(step, 0, lastStep);
    steps.seconds = 0;
    if (steps.step === lastStep) section.classList.remove('guided');   // for good
    setVisible(steps.backButton, steps.step > 0);
    setVisible(steps.nextButton, steps.step < lastStep);
    steps.nextButton.disabled = false;
    onStep(steps.step, previousStep);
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
  steps.backButton.addEventListener('click', () => press(steps.step - 1));
  steps.nextButton.addEventListener('click', () => press(steps.step + 1));
  return steps;
}
