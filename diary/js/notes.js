/* The full notes of a day: fetched the first time the reader asks for them, shown under the
   day's card, hidden again on request.

   A card of feed.js that has notes carries:
     <button class="more" aria-expanded="false" aria-controls="notes-<day id>" data-notes="data/days/<day id>.html">
     <div class="notes" id="notes-<day id>" hidden>
   The notes are a piece of HTML that ../tools/build_diary.py made from the LaTeX of that day
   (the top of that file describes what it contains). */
import { byId, make } from './dom.js';
import { renderMaths } from './maths.js';

const OPEN_LABEL = 'Full notes';
const CLOSE_LABEL = 'Close notes';

const fetched = new Map();   // day id → Promise that the day's notes are in the page

function buttonOf(dayId) {
  return byId(dayId)?.querySelector('button.more') || null;
}

/* Puts the notes in their panel, with a second "close" button at their end: the notes can be
   long, and the first button is then far above. */
function fillPanel(panel, html) {
  const body = make('div', { class: 'notesbody', html });
  // links that leave the page open in a tab of their own, and the diary stays where it is
  for (const link of body.querySelectorAll('a.alone, a[href^="http"]')) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  const closeAtEnd = make('button', { type: 'button', class: 'closenotes', text: `${CLOSE_LABEL} ↑` });
  panel.replaceChildren(body, closeAtEnd);
  renderMaths(body);
}

/* A formula, a table or a piece of code wider than the panel scrolls sideways. While some of it
   is still hidden at the right, it carries the class "cut", which fades its right edge
   (../diary.css): the reader sees that there is more. Called once the notes are on screen. */
function watchWidePieces(panel) {
  const pieces = [...panel.querySelectorAll('.math.display, .tablewrap, pre')];
  const mark = (piece) => {
    const hiddenAtRight = piece.scrollWidth - piece.clientWidth - piece.scrollLeft;
    piece.classList.toggle('cut', hiddenAtRight > 2);
  };
  for (const piece of pieces) {
    piece.addEventListener('scroll', () => mark(piece), { passive: true });
  }
  // the first measure, and a new one whenever the panel changes width (a turned phone, a resized window)
  new ResizeObserver(() => pieces.forEach(mark)).observe(panel);
}

async function fetchNotes(address) {
  const response = await fetch(address);
  if (!response.ok) throw new Error(`${address}: ${response.status}`);
  return response.text();
}

/* Shows the notes of a day, fetching them first if they are not in the page yet.
   Resolves when they are on screen; to false for a day that has no notes or whose notes could
   not be fetched. */
export async function openNotes(dayId) {
  const button = buttonOf(dayId);
  if (!button) return false;
  const panel = byId(button.getAttribute('aria-controls'));

  if (!fetched.has(dayId)) {
    button.disabled = true;
    button.textContent = 'Loading…';
    fetched.set(dayId, fetchNotes(button.dataset.notes).then((html) => {
      fillPanel(panel, html);
      watchWidePieces(panel);
    }));
  }
  try {
    await fetched.get(dayId);
  } catch (error) {
    fetched.delete(dayId);   // the next press tries again
    panel.replaceChildren(make('p', { class: 'missing', text: 'The notes of this day could not be loaded. Press "Full notes" to try again.' }));
    panel.hidden = false;
    button.disabled = false;
    button.textContent = OPEN_LABEL;
    button.setAttribute('aria-expanded', 'false');
    return false;
  }
  panel.hidden = false;
  button.disabled = false;
  button.textContent = CLOSE_LABEL;
  button.setAttribute('aria-expanded', 'true');
  return true;
}

/* Hides the notes of a day. The reader may be far down inside them: the card comes back to the
   top of the screen, so that the reader stays at this day and not wherever the page lands. */
export function closeNotes(dayId) {
  const button = buttonOf(dayId);
  if (!button) return;
  const card = byId(dayId);
  const panel = byId(button.getAttribute('aria-controls'));
  for (const video of panel.querySelectorAll('video')) video.pause();
  panel.hidden = true;
  button.textContent = OPEN_LABEL;
  button.setAttribute('aria-expanded', 'false');
  if (card.getBoundingClientRect().top < 0) card.scrollIntoView({ behavior: 'auto', block: 'start' });
  button.focus({ preventScroll: true });
}

/* Connects the "Full notes" and "Close notes" buttons of the feed. Called once, when the page starts. */
export function startNotes(feed) {
  feed.addEventListener('click', (event) => {
    const button = event.target.closest('button.more, button.closenotes');
    if (!button) return;
    const dayId = button.closest('.day').id;
    const isOpen = buttonOf(dayId).getAttribute('aria-expanded') === 'true';
    if (button.classList.contains('closenotes') || isOpen) closeNotes(dayId);
    else openNotes(dayId);
  });
}
