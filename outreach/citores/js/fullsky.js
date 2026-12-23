/* The sky alone (stage 5): the stage takes the whole screen and everything else is put away but
   the search and the buttons that are needed at each moment (".fullsky" in citores.css).

   The browser is asked for its own full screen too. Where there is none, as on an iPhone, or
   it is refused, the stage still fills the page. The way out is the same button, or Escape.

   createFullSky(stage, button, onChange)   onChange(isFull) is called when it goes in and out
   gives an object with
     isFull()
     translate()   after a change of language */
import { t } from './i18n.js';

const STAGE_KEYS = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'];
const SETTLE = 600;     // ms the browser may take to change the size of the page

export function createFullSky(stage, button, onChange) {
  let full = false;
  let changedAt = -Infinity;

  // the page changes size, and the stage has to stay in front
  const stay = () => stage.scrollIntoView({ behavior: 'instant', block: 'start' });

  function translate() {
    const text = t(full ? 's5leaveFull' : 's5full');
    button.title = text;
    button.setAttribute('aria-label', text);
  }

  function set(on) {
    if (on === full) return;
    full = on;
    changedAt = performance.now();
    document.body.classList.toggle('fullsky', full);
    translate();
    stay();
    onChange(full);
  }

  function leave() {
    set(false);
    if (document.fullscreenElement) document.exitFullscreen();
  }

  button.addEventListener('click', () => {
    if (full) {
      leave();
      return;
    }
    set(true);
    document.documentElement.requestFullscreen?.().catch(() => {
      // refused: the stage fills the page all the same
    });
  });
  document.addEventListener('fullscreenchange', () => {
    changedAt = performance.now();
    if (!document.fullscreenElement) set(false);
  });
  window.addEventListener('resize', () => {
    if (full || performance.now() - changedAt < SETTLE) stay();
  });
  // before the deck hears them: in here no key changes stage
  document.addEventListener('keydown', (event) => {
    if (!full || event.target.tagName === 'INPUT') return;
    if (event.key === 'Escape') leave();
    else if (STAGE_KEYS.includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  translate();
  return { isFull: () => full, translate };
}
