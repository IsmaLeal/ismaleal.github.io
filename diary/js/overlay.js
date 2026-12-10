/* The overlay: what opens large, over the page. One thing at a time:
     a figure        it fits the screen; a tap or a click on it switches to its natural size, which
                     the reader scrolls, and back; for a figure that is a PDF, a link opens the PDF
     an interactive  an HTML file in a frame, nearly full screen, with a link to open it on its own
     a video
   It closes with the ✕ button, with Esc, with a tap outside what is shown, or with the browser's
   back button: opening adds an entry to the browser's history, and closing takes it away again. */
import { byId, make, plainText } from './dom.js';
import { renderMaths } from './maths.js';

const overlay = byId('overlay');
const shown = byId('overlayShown');
const about = byId('overlayAbout');
const closeButton = byId('overlayClose');

/* A figure this many times larger than it is shown is worth enlarging. */
const ENLARGEABLE = 1.15;

let isOpen = false;
let opener = null;   // what had the focus when the overlay opened; it gets the focus back

/* ---------- opening and closing ---------- */

/* Shows `content` (an element) with a caption under it.
   captionHtml: HTML, its formulas drawn or not; link: { href, text } or null, written after it. */
function open(content, captionHtml, link) {
  if (isOpen) hide();
  opener = document.activeElement;
  shown.replaceChildren(content);
  about.innerHTML = captionHtml || '';
  renderMaths(about);
  if (link) {
    if (captionHtml) about.append(' · ');
    about.append(make('a', { href: link.href, target: '_blank', rel: 'noopener', text: link.text }));
  }
  about.hidden = !about.hasChildNodes();
  overlay.hidden = false;
  document.documentElement.classList.add('overlaid');   // the page behind stops scrolling
  isOpen = true;
  history.pushState({ overlay: true }, '');
  closeButton.focus();
}

function hide() {
  if (!isOpen) return;
  isOpen = false;
  overlay.hidden = true;
  shown.replaceChildren();   // a video or an interactive file stops with it
  about.replaceChildren();
  document.documentElement.classList.remove('overlaid');
  if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  opener = null;
}

/* Closes the overlay from the page: goes back over the history entry that opening added,
   and the 'popstate' listener below hides it. */
export function closeOverlay() {
  if (!isOpen) return;
  if (history.state && history.state.overlay) history.back();
  else hide();
}

/* ---------- what can be shown ---------- */

/* A figure. src: the picture; captionHtml: its caption; pdf: the address of the PDF the picture
   was drawn from, or null. */
export function showFigure({ src, captionHtml = '', pdf = null }) {
  const picture = make('img', {
    src, alt: plainText(captionHtml) || 'Figure', tabindex: '0', title: 'Tap to see it at its natural size',
  });
  const holder = make('div', { class: 'picture' }, [picture]);
  const toggleSize = () => holder.classList.toggle('natural');
  picture.addEventListener('click', toggleSize);
  picture.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleSize();
    }
  });
  holder.addEventListener('click', (event) => {
    if (event.target === holder) closeOverlay();   // a tap beside the picture
  });
  open(holder, captionHtml, pdf ? { href: pdf, text: 'open the PDF' } : null);

  // once the picture has arrived: if it is shown smaller than it is, the caption says how to enlarge it
  const sayItCanGrow = () => {
    if (!picture.isConnected || picture.naturalWidth <= picture.clientWidth * ENLARGEABLE) return;
    about.append(make('span', { class: 'hint', text: 'Tap the figure to see it at its natural size, and again to fit it.' }));
    about.hidden = false;
  };
  if (picture.complete) sayItCanGrow();
  else picture.addEventListener('load', sayItCanGrow, { once: true });
}

/* An attachment of a day: { kind: 'html' | 'video' | 'image', src, caption }. */
export function showAttachment({ kind, src, caption = '' }) {
  if (kind === 'image') {
    showFigure({ src, captionHtml: caption });
  } else if (kind === 'video') {
    const video = make('video', { src, controls: true, preload: 'metadata', playsinline: true });
    open(video, caption, null);
  } else {
    const frame = make('iframe', { src, title: plainText(caption) || 'Interactive figure', allow: 'fullscreen' });
    open(frame, caption, { href: src, text: 'open on its own' });
  }
}

/* A figure of the page: <figure><a class="zoom" href="…" data-kind="image | pdf"><img …></a>
   <figcaption>…</figcaption></figure>, on a day's card or in its full notes. */
function showFigureOfLink(link) {
  const caption = link.closest('figure')?.querySelector('figcaption');
  const captionHtml = caption ? caption.innerHTML : '';
  if (link.dataset.kind === 'pdf') {
    const picture = link.querySelector('img');
    showFigure({ src: picture.currentSrc || picture.src, captionHtml, pdf: link.href });
  } else {
    showFigure({ src: link.href, captionHtml });
  }
}

/* ---------- listening ---------- */

/* Keeps the Tab key inside the overlay while it is open. */
function keepFocusInside(event) {
  const stops = [...overlay.querySelectorAll('button, a[href], img[tabindex], iframe, video')];
  if (stops.length === 0) return;
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/* Connects the overlay to the page. Called once, when the page starts. */
export function startOverlay() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a.zoom');
    // with Ctrl, Shift or the middle button the browser opens the figure in a tab of its own
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    showFigureOfLink(link);
  });

  closeButton.addEventListener('click', closeOverlay);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay || event.target === shown) closeOverlay();   // a tap outside
    // a link in the caption to another place of the page: the overlay gets out of the way
    else if (event.target.closest('a[href^="#"]')) hide();
  });
  document.addEventListener('keydown', (event) => {
    if (!isOpen) return;
    if (event.key === 'Escape') closeOverlay();
    else if (event.key === 'Tab') keepFocusInside(event);
  });
  window.addEventListener('popstate', hide);   // the back button, or closeOverlay
}
