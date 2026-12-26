/* The page's elements: finding them, showing and hiding them, and which control leads. */
import { t } from './i18n.js';
import { createUndo } from './undo.js';

export function byId(id) {
  return document.getElementById(id);
}

export function setVisible(element, visible) {
  element.style.display = visible ? '' : 'none';
}

/* The lead of a stage: the button the reader should press next. It alone pulses and is filled
   (classes .hint and .primary; see "one lead" in derivatives.css).

   Returns a function to call with the button that leads now. With no argument no button leads:
   the thing to do is then a gesture on the figure, or the arrow to the next stage. */
export function createLead(stageId) {
  const buttons = [...byId(stageId).querySelectorAll('.ctl button')];
  return (leading) => {
    for (const button of buttons) {
      button.classList.toggle('hint', button === leading);
      button.classList.toggle('primary', button === leading);
    }
  };
}

/* Position of a mouse or touch event inside a canvas, in CSS pixels from its top left corner. */
export function pointerPosition(canvasElement, event) {
  const box = canvasElement.getBoundingClientRect();
  return [event.clientX - box.left, event.clientY - box.top];
}

/* Writes in an element the text with this key, or what its function gives for the arguments. */
export function say(element, key, ...args) {
  const text = t(key);
  element.textContent = typeof text === 'function' ? text(...args) : text;
}

/* The words of a moment, in the .caption of a stage: the text with this key, or what its function
   gives for the arguments. A text has up to three parts, separated by " | ":
     what you see | what to do now
     what you see | the idea | what to do now
   Each part has its own look (.see, .key and .do in ../derivatives.css), and a part with no words
   is not there. A part that is there already stays the same element, with its new words: the
   finger that taps on what to do now goes on, and the light round it is born again only when its
   words change (glint.js sees them written). What you see and the idea flash once when the moment
   is another (.fresh), so that the eyes go to them; not when only a number of theirs changes. */
export function tell(element, key, ...args) {
  const text = t(key);
  const another = element.dataset.moment !== key;
  element.dataset.moment = key;
  tellWords(element, typeof text === 'function' ? text(...args) : text, another);
}

/* The same, for words that a stage has put together itself. */
export function tellWords(element, words, flash = true) {
  if (element.dataset.told === words) return;
  element.dataset.told = words;
  const pieces = words.split(/\s*\|\s*/);
  const kinds = pieces.length === 3 ? ['see', 'key', 'do'] : ['see', 'do'];
  const parts = [];
  pieces.forEach((piece, index) => {
    if (piece === '') return;
    const kind = kinds[index];
    const part = [...element.children].find((child) => child.classList.contains(kind)) ?? document.createElement('span');
    if (part.textContent !== piece) {
      part.textContent = piece;
      part.className = kind;
      if (kind !== 'do' && flash) {
        void part.offsetWidth;        // the flash of a part that was there already starts again
        part.classList.add('fresh');
      }
    }
    parts.push(part);
  });
  if (parts.length !== element.children.length || parts.some((part, index) => part !== element.children[index])) element.replaceChildren(...parts);
}

/* The two small buttons of a stage that go back one part and on one part (.parts in
   ../../outreach.css), at the right of the stage's title. `moves` says what they do and when
   they can: { back(), on(), canBack(), canOn() }. Returns a function to call whenever the part
   may have changed: it turns off the button that has nowhere to go.
   ‹ first takes back what the reader has done, one thing at a time: moves.undo says what that is
   ({ sign(), keep(), restore(kept) }, in undo.js). After › nothing done before it is taken back, nor
   after a call of clear(), a property of the function returned. */
export function createParts(stageId, moves) {
  const holder = document.createElement('div');
  holder.className = 'parts';
  const backButton = document.createElement('button'), onButton = document.createElement('button');
  backButton.type = onButton.type = 'button';
  backButton.className = 'part-back';
  onButton.className = 'part-on';
  backButton.textContent = '‹';
  onButton.textContent = '›';
  holder.append(backButton, onButton);
  byId(stageId).querySelector('h2').append(holder);
  const caption = byId(stageId).querySelector('.caption');
  const refresh = () => {
    backButton.disabled = !undo.any() && !moves.canBack();
    onButton.disabled = !moves.canOn();
    backButton.setAttribute('aria-label', t('partBack'));
    onButton.setAttribute('aria-label', t('partOn'));
  };
  const undo = createUndo(byId(stageId), moves.undo, { words: () => caption.textContent, onChange: refresh });
  refresh.clear = undo.clear;
  backButton.addEventListener('click', () => {
    if (undo.any()) undo.back();
    else if (moves.canBack()) moves.back();
    refresh();
  });
  onButton.addEventListener('click', () => {
    undo.clear();
    if (moves.canOn()) moves.on();
    refresh();
  });
  return refresh;
}
