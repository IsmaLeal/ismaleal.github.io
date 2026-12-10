/* The feed: the weeks of the diary, newest first, each with its days as cards; and above it,
   the bar with one button per month.

   Everything is made from data/diary.json (the top of ../tools/build_diary.py describes it):
     a week   its dates as a heading, its summary, its days
     a day    the date (a link to the day), the title, the summary, the figures, one button per
              attachment, and the "Full notes" button (notes.js opens the notes)
   The texts of diary.json are pieces of HTML that the build wrote; their formulas are drawn
   later, by renderMaths of maths.js, once the whole feed is in the page. */
import { make, plainText, scrollToElement } from './dom.js';
import { dayLabel, monthKey, monthLabel, rangeLabel } from './dates.js';
import { showAttachment } from './overlay.js';

/* A caption with this many characters or fewer is the name of its attachment's button. */
const SHORT_CAPTION = 36;

/* In a strip every figure sits in a box of one shape, so that the captions line up and no figure
   leaves a hole under it. The shape (width / height) is that of the first figure, kept between
   these two; ../diary.css reads it as --shape. */
const TALLEST_SHAPE = 1.25;
const FLATTEST_SHAPE = 2.2;
const USUAL_SHAPE = 16 / 9;   // for a figure whose size diary.json does not give

/* ---------- figures ---------- */

/* One figure: the picture, a link that opens it large (overlay.js), and its caption. */
function makeFigure(figure) {
  const picture = make('img', {
    src: figure.src,
    width: figure.width,     // with both sizes set, the page keeps the picture's room before it loads
    height: figure.height,
    loading: 'lazy',
    decoding: 'async',
    alt: plainText(figure.caption) || 'Figure',
  });
  const link = make('a', { class: 'zoom', href: figure.full || figure.src, 'data-kind': figure.kind || 'image' }, [picture]);
  const caption = figure.caption ? make('figcaption', { html: figure.caption }) : null;
  return make('figure', {}, [link, caption]);
}

/* Which figure of a strip the reader is looking at, from 0.
   (offsetLeft counts from the strip's left edge, because ../diary.css gives the strip
   position: relative.) */
function slideInView(strip) {
  const atTheEnd = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
  if (atTheEnd) return strip.children.length - 1;
  let nearest = 0;
  let nearestDistance = Infinity;
  [...strip.children].forEach((slide, index) => {
    const distance = Math.abs(slide.offsetLeft - strip.scrollLeft);
    if (distance < nearestDistance) {
      nearest = index;
      nearestDistance = distance;
    }
  });
  return nearest;
}

/* The figures of a day, as a list of elements for its card.
   One figure stands alone, in its own shape. Several make a strip that the reader slides
   sideways, one figure per stop, with the next one showing at the right edge; under it,
   "2 / 7" says where the reader is. */
function makeFigures(figures) {
  if (!figures || figures.length === 0) return [];
  if (figures.length === 1) return [make('div', { class: 'figures' }, [makeFigure(figures[0])])];

  const strip = make('div', {
    class: 'figures strip', tabindex: '0', role: 'group', 'aria-label': `${figures.length} figures`,
  }, figures.map(makeFigure));
  const first = figures[0];
  const shape = first.width && first.height ? first.width / first.height : USUAL_SHAPE;
  strip.style.setProperty('--shape', Math.min(FLATTEST_SHAPE, Math.max(TALLEST_SHAPE, shape)).toFixed(3));
  const counter = make('p', { class: 'count', 'aria-hidden': 'true', text: `1 / ${figures.length}` });

  let waitingForFrame = false;   // the counter changes at most once per frame
  strip.addEventListener('scroll', () => {
    if (waitingForFrame) return;
    waitingForFrame = true;
    requestAnimationFrame(() => {
      waitingForFrame = false;
      counter.textContent = `${slideInView(strip) + 1} / ${figures.length}`;
    });
  }, { passive: true });
  return [strip, counter];
}

/* ---------- a day ---------- */

/* The name of an attachment's button, as HTML: its caption when the caption is short (formulas
   in it are drawn with the rest of the feed), and otherwise what kind of thing it opens. */
function attachmentLabel(attachment) {
  const caption = plainText(attachment.caption);
  if (caption && caption.length <= SHORT_CAPTION) return `▶ ${attachment.caption}`;
  if (attachment.kind === 'html') return '▶ interactive';
  if (attachment.kind === 'video') return '▶ video';
  return '▶ figure';
}

function makeAttachmentButton(attachment) {
  const button = make('button', {
    type: 'button', class: 'attach', 'aria-haspopup': 'dialog', html: attachmentLabel(attachment),
  });
  button.addEventListener('click', () => showAttachment(attachment));
  return button;
}

function makeDay(day) {
  const date = make('p', { class: 'date' }, [
    make('a', { href: `#${day.id}` }, [make('time', { datetime: day.date, text: dayLabel(day.date) })]),
  ]);
  const title = day.title ? make('h3', { html: day.title }) : null;
  const summary = day.summary ? make('p', { class: 'sum', html: day.summary }) : null;

  const buttons = (day.attachments || []).map(makeAttachmentButton);
  let notes = null;
  if (day.notes) {
    const notesId = `notes-${day.id}`;
    buttons.push(make('button', {
      type: 'button', class: 'more', 'aria-expanded': 'false', 'aria-controls': notesId,
      'data-notes': day.notes, text: 'Full notes',
    }));
    notes = make('div', { class: 'notes', id: notesId, hidden: true });
  }
  const actions = buttons.length ? make('div', { class: 'actions' }, buttons) : null;

  return make('article', { class: 'day', id: day.id, 'data-month': monthKey(day.date) }, [
    date, title, summary, ...makeFigures(day.figures), actions, notes,
  ]);
}

/* ---------- the feed ---------- */

function weekElementId(week) {
  return `week-${week.id}`;
}

function makeWeek(week) {
  const headingId = `head-${week.id}`;
  return make('section', { class: 'week', id: weekElementId(week), 'aria-labelledby': headingId }, [
    make('h2', { id: headingId, text: rangeLabel(week.from, week.to) }),
    week.summary ? make('p', { class: 'weeksum', html: week.summary }) : null,
    make('div', { class: 'days' }, week.days.map(makeDay)),
  ]);
}

/* Puts every week of the diary in the feed, in the order of diary.json: newest first. */
export function buildFeed(diary, feed) {
  for (const week of diary.weeks) feed.appendChild(makeWeek(week));
}

/* ---------- the month bar ---------- */

/* One button per month that has entries, newest first. A button takes the reader to the week
   of that month's newest day; while the reader scrolls, the button of the month on screen is
   marked. With entries in one month only, the bar stays hidden. */
export function buildMonthBar(diary, bar, feed) {
  // weeks and days come newest first, so the first day met of each month is its newest
  const weekOfMonth = new Map();   // month key → id of the element of that week
  for (const week of diary.weeks) {
    for (const day of week.days) {
      const key = monthKey(day.date);
      if (!weekOfMonth.has(key)) weekOfMonth.set(key, weekElementId(week));
    }
  }
  if (weekOfMonth.size < 2) return;

  const buttonOfMonth = new Map();
  for (const [key, weekId] of weekOfMonth) {
    const button = make('button', { type: 'button', text: monthLabel(key) });
    button.addEventListener('click', () => scrollToElement(document.getElementById(weekId)));
    buttonOfMonth.set(key, button);
    bar.appendChild(button);
  }
  bar.hidden = false;

  const cards = [...feed.querySelectorAll('.day')];
  let markedMonth = null;
  function markMonthOnScreen() {
    // the first card that reaches below the bar is the one the reader is at
    const line = bar.getBoundingClientRect().bottom + 8;
    const card = cards.find((candidate) => candidate.getBoundingClientRect().bottom > line) || cards[cards.length - 1];
    const month = card ? card.dataset.month : null;
    if (month === markedMonth) return;
    markedMonth = month;
    for (const [key, button] of buttonOfMonth) {
      button.setAttribute('aria-current', key === month ? 'true' : 'false');
    }
    // on a narrow screen the bar scrolls sideways: the marked button is kept in sight
    // (offsetLeft counts from the bar's left edge, because ../diary.css makes the bar sticky)
    const marked = buttonOfMonth.get(month);
    if (marked) {
      const left = marked.offsetLeft;
      if (left < bar.scrollLeft) bar.scrollLeft = left - 12;
      else if (left + marked.offsetWidth > bar.scrollLeft + bar.clientWidth) {
        bar.scrollLeft = left + marked.offsetWidth - bar.clientWidth + 12;
      }
    }
  }

  let waitingForFrame = false;
  window.addEventListener('scroll', () => {
    if (waitingForFrame) return;
    waitingForFrame = true;
    requestAnimationFrame(() => {
      waitingForFrame = false;
      markMonthOnScreen();
    });
  }, { passive: true });
  markMonthOnScreen();
}
