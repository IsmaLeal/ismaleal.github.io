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

/* Makes a control pulse, to say "touch this next" (class .hint in fourier.css). */
export function setHighlighted(element, highlighted) {
  element.classList.toggle('hint', Boolean(highlighted));
}

/* Position of a mouse or touch event inside a canvas, in CSS pixels from its top left corner. */
export function pointerPosition(canvasElement, event) {
  const box = canvasElement.getBoundingClientRect();
  return [event.clientX - box.left, event.clientY - box.top];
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
   first touch, and each key idea or note as "seen" at the first touch after it appeared. */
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

  stage.addEventListener('pointerdown', (event) => {
    if (title.contains(event.target)) return;   // the title brings the texts back
    stage.classList.add('begun');
    stage.classList.remove('reread');
    for (const card of cards) {
      if (card.text && performance.now() - card.since > READING_MS) card.element.classList.add('seen');
    }
  }, true);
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
     say(text)        writes the caption */
export function createSteps(id, lastStep, onStep) {
  const stage = byId(id);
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

  steps.nextButton.classList.add('next');
  steps.nextButton.after(progress);

  steps.goTo = (step, previousStep = steps.step) => {
    steps.step = clamp(step, 0, lastStep);
    steps.seconds = 0;
    setVisible(steps.backButton, steps.step > 0);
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
  steps.backButton.addEventListener('click', () => steps.goTo(steps.step - 1, steps.step - 2));
  steps.nextButton.addEventListener('click', () => {
    if (steps.step < lastStep) steps.goTo(steps.step + 1);
    else stage.dispatchEvent(new CustomEvent('nextstage', { bubbles: true }));   // see deck.js
  });
  const title = stage.querySelector('h2');
  title.addEventListener('click', () => stage.classList.toggle('reread'));
  saidOnce(stage, title);
  return steps;
}
