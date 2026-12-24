/* The deck: the stages, one screen each, one below another.
   This file moves between them (scroll, arrow keys, the dots at the right, the arrow at the bottom)
   and runs the animation loop, which draws only the stages on screen.

   A stage is an object with any of these, all optional:
     view         its canvas (see openCanvas in draw.js)
     draw(dt)     called every frame while the stage is on screen; dt = seconds since the last frame
     enter()      the stage has become the one that fills the screen
     leave()      it no longer is
     translate()  the language has changed */
import { byId } from './dom.js';
import { clamp } from './math.js';
import { t, onLanguageChange, startLanguage } from './i18n.js';

const deck = byId('deck');
const sections = [...document.querySelectorAll('.stage')];
const dotList = document.querySelector('.dots');
const counter = document.querySelector('.counter');
const nextButton = document.querySelector('.next-stage');

let stages = {};                      // stage objects by section id: s0, s1, s2, …
let activeIndex = 0;                  // the section that fills the screen
const indicesOnScreen = new Set();    // the sections of which any part is on screen

/* A section counts as the active one when this fraction of it is on screen. */
const ACTIVE_FRACTION = 0.55;
/* The longest time one frame may count for. After the tab was in the background, the real time
   since the last frame is long; without this limit every animation would jump. */
const LONGEST_FRAME = 0.05;   // seconds

function stageAt(index) {
  return stages[sections[index].id];
}

/* Is the section with this id the one that fills the screen? */
export function isActive(id) {
  return sections[activeIndex].id === id;
}

function scrollToSection(index) {
  index = clamp(index, 0, sections.length - 1);
  sections[index].scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- the dots, the counter and the arrow ---------- */

function buildDots() {
  sections.forEach((section, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => scrollToSection(index));
    item.appendChild(button);
    dotList.appendChild(item);
  });
}

/* Shows where the reader is: the filled dot, the counter, and no arrow on the last stage. */
function updateNavigation() {
  const lastIndex = sections.length - 1;
  [...dotList.querySelectorAll('button')].forEach((button, index) => {
    button.setAttribute('aria-current', index === activeIndex ? 'true' : 'false');
    button.setAttribute('aria-label', `${t('stage')} ${index}`);
  });
  dotList.setAttribute('aria-label', t('stages'));
  counter.textContent = `${activeIndex} / ${lastIndex}`;
  // a stage with steps has its own way on, at its last step: one arrow less to wonder about
  nextButton.hidden = activeIndex === lastIndex
    || sections[activeIndex].querySelector('.ctl') !== null;
  // the arrow is there only on a stage that asks nothing of the reader: it is the thing to press
  nextButton.classList.toggle('hint', !nextButton.hidden);
  nextButton.setAttribute('aria-label', t('nextStage'));
}

/* ---------- which stage is on screen ---------- */

function setActive(index) {
  if (index === activeIndex) return;
  stageAt(activeIndex)?.leave?.();
  activeIndex = index;
  rememberStage();
  stageAt(activeIndex)?.enter?.();
  updateNavigation();
}

/* The address of the page keeps the stage (…#s8): reloading, or a link sent to somebody, opens
   it there. */
function rememberStage() {
  try {
    history.replaceState(null, '', activeIndex > 0 ? `#${sections[activeIndex].id}` : './');
  } catch (error) {
    // the browser allows only so many changes of the address in a row: nothing is lost
  }
}

function openStageOfAddress() {
  const asked = sections.find((section) => `#${section.id}` === location.hash);
  if (asked) asked.scrollIntoView({ behavior: 'instant', block: 'start' });
}

/* The browser calls the observer whenever a section crosses 0 % or ACTIVE_FRACTION of visibility. */
function watchSections() {
  const observer = new IntersectionObserver((entries) => {
    // on a busy page the entries of several frames come together, grouped by section: taken in order of time,
    // the last one to win is the section that is on screen now
    for (const entry of [...entries].sort((a, b) => a.time - b.time)) {
      const index = sections.indexOf(entry.target);
      if (entry.isIntersecting) indicesOnScreen.add(index);
      else indicesOnScreen.delete(index);
      if (entry.intersectionRatio >= ACTIVE_FRACTION) setActive(index);
    }
  }, { root: deck, threshold: [0, ACTIVE_FRACTION] });
  for (const section of sections) observer.observe(section);
}

/* ---------- keyboard ---------- */

function onKeyDown(event) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const { tagName, type } = event.target;
  // the arrows choose in a menu, and in the list under a box where the reader types
  if (tagName === 'SELECT' || (tagName === 'INPUT' && type === 'text')) return;
  const inInput = tagName === 'INPUT';   // these keys move a slider that has the focus
  let destination = null;
  if (event.key === 'ArrowDown' || event.key === 'PageDown') destination = activeIndex + 1;
  else if (event.key === 'ArrowUp' || event.key === 'PageUp') destination = activeIndex - 1;
  else if (event.key === 'Home' && !inInput) destination = 0;
  else if (event.key === 'End' && !inInput) destination = sections.length - 1;
  else if (!inInput && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
    // → and ← go through the steps of the stage
    const { id } = sections[activeIndex];
    const button = byId(id + (event.key === 'ArrowRight' ? 'next' : 'prev'));
    if (button && button.style.display !== 'none') {
      event.preventDefault();
      button.click();
    }
    return;
  }
  if (destination === null) return;
  event.preventDefault();
  scrollToSection(destination);
}

/* ---------- drawing ---------- */

function markAllStale() {
  for (const stage of Object.values(stages)) {
    if (stage.view) stage.view.stale = true;
  }
}

function startAnimation() {
  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(LONGEST_FRAME, (now - lastTime) / 1000);
    lastTime = now;
    requestAnimationFrame(frame);   // first: an error in one stage must not stop the others
    for (const index of indicesOnScreen) {
      try {
        stageAt(index)?.draw?.(dt);
      } catch (error) {
        console.error(error);
      }
    }
  }
  requestAnimationFrame(frame);
}

/* Starts the page.
   stageById: { s0: stage, s1: stage, … }, one per <section class="stage"> of index.html. */
export function startDeck(stageById) {
  stages = stageById;
  buildDots();
  nextButton.addEventListener('click', () => scrollToSection(activeIndex + 1));
  watchSections();
  document.addEventListener('keydown', onKeyDown);
  deck.addEventListener('nextstage', () => scrollToSection(activeIndex + 1));

  onLanguageChange(() => {
    for (const stage of Object.values(stages)) stage.translate?.();
    markAllStale();
    updateNavigation();
  });
  startLanguage();

  openStageOfAddress();
  startAnimation();
  // text drawn before a font has loaded comes out in a fallback font: draw again when the fonts are in
  document.fonts?.ready.then(markAllStale);
}
