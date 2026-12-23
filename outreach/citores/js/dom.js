/* The page's elements: finding them, showing and hiding them, which control leads,
   and the back / next controls of a stage that is told step by step. */
import { clamp } from './math.js';
import { setText, t } from './i18n.js';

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

/* The first paragraph of a stage steps back once it has been read (class "told"; citores.css). A tap
   on the title brings it back. Returns told(isRead). */
export function createFold(id) {
  const stage = byId(id);
  stage.querySelector('h2').addEventListener('click', () => stage.classList.toggle('reread'));
  return (isRead) => {
    if (stage.classList.contains('told') === isRead) return;
    stage.classList.toggle('told', isRead);
    stage.classList.remove('reread');
  };
}

/* A stage told step by step. In index.html the stage has a caption (id + 'cap') and two buttons:
   ← back (id + 'prev') and next → (id + 'next').
   From the second step on, the stage has the class "told": its first paragraph, read already,
   steps back (citores.css). A tap on the title brings it back until the step changes.

   Returns an object with:
     step             the current step, from 0 to lastStep
     backButton, nextButton
     goTo(step)       changes step and calls onStep(step, previousStep)
     say(text, isAsking)   writes the caption (see say)
     lead(control)    makes that control the lead of the stage (see createLead)
     fold(isRead)     the first paragraph steps back before the second step (see createFold) */
export function createSteps(id, lastStep, onStep) {
  const stage = byId(id);
  const caption = byId(id + 'cap');
  const told = createFold(id);
  const steps = {
    step: 0,
    backButton: byId(id + 'prev'),
    nextButton: byId(id + 'next'),
    lead: createLead(id),
    fold: told,
  };

  steps.goTo = (step) => {
    const previousStep = steps.step;
    steps.step = clamp(step, 0, lastStep);
    setVisible(steps.backButton, steps.step > 0);
    setVisible(steps.nextButton, steps.step < lastStep);
    told(steps.step > 0);
    stage.classList.remove('reread');
    onStep(steps.step, previousStep);
  };

  steps.say = (text, isAsking) => say(caption, text, isAsking);

  steps.backButton.addEventListener('click', () => steps.goTo(steps.step - 1));
  steps.nextButton.addEventListener('click', () => steps.goTo(steps.step + 1));
  return steps;
}
