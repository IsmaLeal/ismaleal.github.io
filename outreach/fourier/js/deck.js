/* The deck: the stages, one screen each, one below another.
   This file moves between them (scroll, arrow keys, the dots at the right, the arrow at the bottom)
   and runs the animation loop, which draws only the stages on screen.

   A stage is an object with any of these, all optional:
     view         its canvas (see openCanvas in draw.js)
     draw(dt)     called every frame while the stage is on screen; dt = seconds since the last frame
     enter()      the stage has become the one that fills the screen
     leave()      it no longer is
     done()       true once the reader has done all that the stage asks: the arrow to the next
                  stage then leads (it pulses; see "one lead" in ../fourier.css), and goes on
                  leading on that stage whatever the reader does there afterwards, unless what the
                  reader has done is taken back (data-done of the section; see createTakingBack in dom.js)
     translate()  the language has changed */
import { byId } from './dom.js';
import { clamp } from './math.js';
import { t, onLanguageChange, startLanguage } from './i18n.js';
import { stopAllSounds } from './audio.js';
import { foldRead, keepRead, toggleReread } from './reading.js';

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

/* The reader has asked the system for less motion. */
const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function stageAt(index) {
  return stages[sections[index].id];
}

/* Is the section with this id the one that fills the screen? */
export function isActive(id) {
  return sections[activeIndex].id === id;
}

function scrollToSection(index) {
  index = clamp(index, 0, sections.length - 1);
  const behavior = lessMotion.matches ? 'auto' : 'smooth';
  sections[index].scrollIntoView({ behavior, block: 'start' });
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
    const name = t(sections[index].querySelector('h1, h2 [data-i18n], h2[data-i18n]').dataset.i18n);
    button.setAttribute('aria-label', `${t('stage')} ${index}: ${name}`);
    button.title = name;
  });
  dotList.setAttribute('aria-label', t('stages'));
  counter.textContent = `${activeIndex} / ${lastIndex}`;
  nextButton.hidden = activeIndex === lastIndex;
  nextButton.setAttribute('aria-label', t('nextStage'));
}

/* ---------- which stage is on screen ---------- */

function setActive(index) {
  if (index === activeIndex) return;
  stopAllSounds();
  stageAt(activeIndex)?.leave?.();
  activeIndex = index;
  stageAt(activeIndex)?.enter?.();
  updateNavigation();
  document.body.dataset.stage = sections[index].id;
  // the address of the page names the stage, so that a link or a reload comes back to it
  history.replaceState(null, '', activeIndex === 0 ? window.location.pathname : `#${sections[index].id}`);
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
  const inInput = event.target.tagName === 'INPUT';   // Home and End move a slider that has the focus
  let destination = null;
  if (event.key === 'ArrowDown' || event.key === 'PageDown') destination = activeIndex + 1;
  else if (event.key === 'ArrowUp' || event.key === 'PageUp') destination = activeIndex - 1;
  else if (event.key === 'Home' && !inInput) destination = 0;
  else if (event.key === 'End' && !inInput) destination = sections.length - 1;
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
    for (const index of indicesOnScreen) stageAt(index)?.draw?.(dt);
    foldRead(sections[activeIndex]);
    if (stageAt(activeIndex)?.done?.()) sections[activeIndex].dataset.done = 'yes';
    const isDone = sections[activeIndex].dataset.done === 'yes';
    nextButton.classList.toggle('hint', isDone);
    // led step by step (see createSteps in dom.js): on touch screens the arrow is not there yet
    nextButton.classList.toggle('guided', !isDone && sections[activeIndex].classList.contains('guided'));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* Starts the page.
   stageById: { s0: stage, s1: stage, … }, one per <section class="stage"> of index.html. */
export function startDeck(stageById) {
  stages = stageById;
  buildDots();
  document.body.dataset.stage = sections[activeIndex].id;
  // a tap on the title of a stage brings back its first paragraph, folded away once read
  for (const section of sections) {
    section.querySelector('h2')?.addEventListener('click', () => toggleReread(section));
  }
  nextButton.addEventListener('click', () => scrollToSection(activeIndex + 1));
  watchSections();
  document.addEventListener('keydown', onKeyDown);

  onLanguageChange(() => {
    for (const stage of Object.values(stages)) stage.translate?.();
    keepRead();
    markAllStale();
    updateNavigation();
  });
  startLanguage();
  if (window.location.hash) document.querySelector('.stage:target')?.scrollIntoView({ block: 'start' });

  startAnimation();
  // text drawn before a font has loaded comes out in a fallback font: draw again when the fonts are in
  document.fonts?.ready.then(markAllStale);
}
