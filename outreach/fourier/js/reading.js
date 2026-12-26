/* What has been read goes away.
   Every stage shows, besides its caption, texts that are there to be read once: the first
   paragraph, the key idea of a moment, a note and the line under the controls. Such a text counts as
   read once the reader has done something after it appeared (a tap, a drag, a key) and the
   caption has gone on to something else; and, where the caption stays, after a few things done
   (MANY_ACTIONS) and some time (LONG_ENOUGH). A text that comes a second time is read already.
   A read text gets the class "read", and the stage the class
   "told" when it is the first paragraph; ../fourier.css takes a read text off the screen on a
   phone. On a computer it makes it grey, together with the other texts that came with the first
   paragraph; there a text is grey only when the caption has gone on, and a text that comes again
   is a text of now. A text that changes is new again.

   Nothing moves under a finger: while a pointer is down no text goes, and the caption does not
   get shorter. */

import { onComputer } from './draw.js';

const READ_ONCE = '.txt > p:not(.caption), .status';
const MANY_ACTIONS = 2;
const LONG_ENOUGH = 5000;   // ms

let actionCount = 0;       // what the reader has done so far: presses of a pointer or a key
let isPressed = false;     // is a pointer down now?
const stages = new Map();  // by section: { caption, items }

/* The texts of a stage, each with what was on screen when it appeared:
   text, captionThen, how many things the reader had done by then (actionsThen) and the time;
   and the texts that this element has shown and that have been read. */
function stageTexts(section) {
  if (!stages.has(section)) {
    stages.set(section, {
      caption: section.querySelector('.caption'),
      items: [...section.querySelectorAll(READ_ONCE)].map((element) => ({
        element, text: '', captionThen: '', actionsThen: 0, timeThen: 0, alreadyRead: new Set(),
      })),
      rereadCaption: '',
    });
  }
  return stages.get(section);
}

function isFirstParagraph(element) {
  return element.matches('.txt > p:not(.key):not(.note)');
}

/* The text on the screen now: none in a note that its stage hides (setVisible in dom.js). */
function textOf(element) {
  return element.matches('.note') && element.style.display === 'none' ? '' : element.textContent;
}

function isRead(item, captionNow) {
  const actions = actionCount - item.actionsThen;
  if (actions > 0 && captionNow !== item.captionThen) return true;
  return !onComputer() && !isFirstParagraph(item.element) && actions >= MANY_ACTIONS
    && performance.now() - item.timeThen > LONG_ENOUGH;
}

/* Called every frame for the stage that fills the screen, after the stage has written its texts. */
export function foldRead(section) {
  const { caption, items } = stageTexts(section);
  if (!caption) return;
  const captionNow = caption.textContent;
  for (const item of items) {
    const text = textOf(item.element);
    if (text !== item.text) {
      if (actionCount > item.actionsThen) item.alreadyRead.add(item.text);
      Object.assign(item, {
        text, captionThen: captionNow, actionsThen: actionCount, timeThen: performance.now(),
      });
      item.element.classList.toggle('read', !onComputer() && item.alreadyRead.has(text));
    } else if (!isPressed && text && isRead(item, captionNow)) {
      item.element.classList.add('read');
      item.alreadyRead.add(text);
      if (isFirstParagraph(item.element)) section.classList.add('told');
    }
  }
  if (section.classList.contains('reread') && !isPressed
    && captionNow !== stageTexts(section).rereadCaption) section.classList.remove('reread');
}

/* A tap on the title brings the first paragraph back, or sends it away again. */
export function toggleReread(section) {
  const texts = stageTexts(section);
  texts.rereadCaption = texts.caption?.textContent || '';
  section.classList.toggle('reread');
}

/* Which texts of a section have been read, as it is during a touch and before what the touch does, to put it back with
   putReadingBack: how much the reader had done since each text appeared, without counting that touch. */
export function keepReading(section) {
  return {
    told: section.classList.contains('told'),
    items: stageTexts(section).items.map(({ element, text, captionThen, actionsThen, timeThen, alreadyRead }) => ({
      text,
      captionThen,
      actions: Math.max(0, actionCount - actionsThen - 1),
      age: performance.now() - timeThen,
      alreadyRead: new Set(alreadyRead),
      read: element.classList.contains('read'),
    })),
  };
}

export function putReadingBack(section, { told, items }) {
  section.classList.toggle('told', told);
  stageTexts(section).items.forEach((item, index) => {
    const { text, captionThen, actions, age, alreadyRead, read } = items[index];
    Object.assign(item, {
      text,
      captionThen,
      actionsThen: actionCount - actions,
      timeThen: performance.now() - age,
      alreadyRead: new Set(alreadyRead),
    });
    item.element.classList.toggle('read', read);
  });
}

/* In another language the same texts are not new: what was read stays read. */
export function keepRead() {
  for (const { caption, items } of stages.values()) {
    for (const item of items) {
      item.text = textOf(item.element);
      if (item.element.classList.contains('read')) item.alreadyRead.add(item.text);
      item.captionThen = caption?.textContent || '';
    }
  }
}

/* The caption keeps its height while a pointer is down. */
function holdCaptions(held) {
  for (const { caption } of stages.values()) {
    if (caption) caption.style.minHeight = held ? `${caption.offsetHeight}px` : '';
  }
}

window.addEventListener('pointerdown', () => {
  actionCount++;
  isPressed = true;
  holdCaptions(true);
}, true);
for (const type of ['pointerup', 'pointercancel']) {
  window.addEventListener(type, () => {
    isPressed = false;
    holdCaptions(false);
  }, true);
}
window.addEventListener('keydown', () => actionCount++, true);
// a click with no pointer behind it: a screen reader, for instance
window.addEventListener('click', (event) => {
  if (event.detail === 0) actionCount++;
}, true);
