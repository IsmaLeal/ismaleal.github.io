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
     turnPage()  the line has been read */
const readKeys = new Set();

export function createFold(id) {
  const stage = byId(id);
  const line = stage.querySelector('.seeing');
  const isTold = () => stage.classList.contains('told');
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
      if (isTold() && line.dataset.i18n) readKeys.add(line.dataset.i18n);
      show();
    },
  };

  stage.querySelector('h2').addEventListener('click', () => {
    if (isTold()) stage.classList.toggle('reread');
  });
  /* Something done in the stage. On the figure it counts when the finger leaves it, and on a button
     or a slider when they have answered: nothing moves from under the finger. */
  let before;       // the line as it was before the stage answered: one that has just come is not read yet
  function onDone(event, places) {
    if (!event.target.closest(places)) return;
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

/* A stage told step by step. In index.html the stage has a caption (id + 'cap') and two buttons:
   ← back (id + 'prev') and next → (id + 'next').
   What has been read goes away as the reader moves on (see createFold).

   The two buttons reach any step without reloading the page, and without doing what the steps ask:
   back goes to the step before, put back as it was when the reader first reached it (restart(step)
   does that, for what onStep does not), and next goes to the next step as it is. Back is not there
   on the first step, nor next on the last.
   A stage must call lead on every change, with no control if none leads.

   Returns an object with:
     step             the current step, from 0 to lastStep
     guided           true until the last step is reached for the first time (see guided in deck.js)
     backButton, nextButton
     goTo(step)       changes step and calls onStep(step, previousStep)
     say(text, isAsking)   writes the caption (see say)
     lead(control)    makes that control the lead of the stage (see createLead)
     see(key)         the line that says what the figure shows (see createFold) */
export function createSteps(id, lastStep, onStep, restart = () => {}) {
  const caption = byId(id + 'cap');
  const fold = createFold(id);
  const steps = {
    step: 0,
    guided: true,
    backButton: byId(id + 'prev'),
    nextButton: byId(id + 'next'),
    see: fold.see,
  };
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
    setVisible(steps.backButton, steps.step > 0);
    setVisible(steps.nextButton, steps.step < lastStep);
    if (steps.step !== previousStep) {
      fold.turnPage();
      fold.tell();
    }
    onStep(steps.step, previousStep);
  };

  steps.say = (text, isAsking) => say(caption, text, isAsking);

  steps.backButton.addEventListener('click', () => {
    if (steps.step === 0) return;
    restart(steps.step - 1);
    steps.goTo(steps.step - 1);
  });
  steps.nextButton.addEventListener('click', () => steps.goTo(steps.step + 1));
  return steps;
}
