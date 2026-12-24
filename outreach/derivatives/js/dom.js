/* The page's elements: finding them, showing and hiding them, and which control leads. */
import { t } from './i18n.js';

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

/* Writes the one sentence of a stage: the text with this key, or what its function gives for
   the arguments. */
export function say(element, key, ...args) {
  const text = t(key);
  element.textContent = typeof text === 'function' ? text(...args) : text;
}
