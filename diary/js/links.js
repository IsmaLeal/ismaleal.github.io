/* Addresses inside the page.
     #<day id>            a day: #2026-12-10
     #<day id>--<name>    a place inside the full notes of a day: a figure, an equation, a reference
   Following one opens the notes of that day (fetching them if needed) and then scrolls to the
   place. It happens for the address the page is opened with, for the links of the page, and when
   the address changes (the browser's back and forward buttons). */
import { byId, scrollToElement, fontsSettled } from './dom.js';
import { openNotes } from './notes.js';

const PLACE_SEPARATOR = '--';
const MARK_SECONDS = 2.5;   // how long the place a link led to stays marked (class "aimed" in ../diary.css)

function markPlace(element) {
  element.classList.add('aimed');
  setTimeout(() => element.classList.remove('aimed'), MARK_SECONDS * 1000);
}

/* Goes where the address says. instant: jump there instead of gliding (when the page opens). */
export async function followAddress({ instant = false } = {}) {
  let name = location.hash.slice(1);
  try {
    name = decodeURIComponent(name);
  } catch (error) {
    // not a valid encoding: the address is taken as it is written
  }
  if (!name) return;

  const dayId = name.split(PLACE_SEPARATOR)[0];
  const card = byId(dayId);
  if (card && card.classList.contains('day')) {
    await openNotes(dayId);
    await fontsSettled();   // the notes just shown may bring fonts that move everything below them
    const place = name === dayId ? card : byId(name) || card;
    scrollToElement(place, { instant });
    if (place !== card) markPlace(place);
    return;
  }
  const other = byId(name);   // a week, or anything else with that id
  if (other) {
    await fontsSettled();
    scrollToElement(other, { instant });
  }
}

function onClick(event) {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const address = link.getAttribute('href');
  if (address === '#') return;
  event.preventDefault();
  // the same link pressed twice changes no address: the page still has to go there
  if (location.hash !== address) history.pushState(null, '', address);
  followAddress();
}

/* Called once, when the feed is in the page. */
export function startLinks() {
  document.addEventListener('click', onClick);
  window.addEventListener('hashchange', () => followAddress());
  followAddress({ instant: true });
}
