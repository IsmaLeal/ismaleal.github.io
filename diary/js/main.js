/* PhD Diary: where the page starts. Plain ES modules, no build step.

   A map of the section:
     ../index.html       the frame of the page: header, month bar, feed, overlay
     ../diary.css        its styles
     ../data/            BUILT by ../tools/build_diary.py from the LaTeX notes; never edited by hand
        diary.json         the weeks and their days: titles, summaries, figures, attachments
        days/<id>.html     the full notes of one day
        fig/, attach/      the figures; the interactive files and videos
     ../curation.toml    the texts written by hand (summaries, titles, captions); the build reads it
     main.js             this file: reads diary.json and puts the page together
     feed.js             the feed (weeks, day cards, figure strips) and the month bar
     notes.js            the full notes of a day: fetching, showing, hiding
     overlay.js          what opens large: a figure, an interactive file, a video
     links.js            addresses inside the page: #<day id> and #<day id>--<place>
     maths.js            formulas (KaTeX) and the colours of the notes
     dates.js            dates as the page writes them
     dom.js              finding, making and reaching elements

   KaTeX and the text font are the ones the outreach pages use: ../../outreach/vendor/katex and
   ../../outreach/fonts. */
import { byId, make } from './dom.js';
import { fullDayLabel, plainDateLabel } from './dates.js';
import { renderMaths, setNoteColours } from './maths.js';
import { buildFeed, buildMonthBar } from './feed.js';
import { startNotes } from './notes.js';
import { startOverlay } from './overlay.js';
import { startLinks } from './links.js';

/* Like every path of diary.json, relative to the page (index.html). */
const DIARY_ADDRESS = 'data/diary.json';

async function readDiary() {
  const response = await fetch(DIARY_ADDRESS);
  if (!response.ok) throw new Error(`${DIARY_ADDRESS}: ${response.status}`);
  return response.json();
}

/* The header: the sentence under the title, the notation, and the date of the newest entry. */
function fillHeader(diary) {
  if (diary.lead) {
    const lead = byId('lead');
    lead.innerHTML = diary.lead;
    lead.hidden = false;
  }

  const entries = diary.glossary || [];
  if (entries.length > 0) {
    const list = byId('glossary');
    for (const [term, meaning] of entries) {
      list.append(make('dt', { html: term }), make('dd', { html: meaning }));
    }
    byId('notation').hidden = false;
  }

  const newestDay = diary.weeks.flatMap((week) => week.days)[0];   // weeks and days come newest first
  if (newestDay) byId('latest').textContent = `Last entry: ${fullDayLabel(newestDay.date)}`;
  if (diary.built) byId('built').textContent = `Built from my LaTeX notes on ${plainDateLabel(diary.built)}.`;
}

async function start() {
  const status = byId('status');
  let diary;
  try {
    diary = await readDiary();
  } catch (error) {
    status.textContent = 'The diary could not be loaded. Try reloading the page.';
    return;
  }
  if (!diary.weeks || diary.weeks.length === 0) {
    status.textContent = 'The diary has no entries yet.';
    return;
  }

  const feed = byId('feed');
  status.remove();
  fillHeader(diary);
  setNoteColours(diary.colors);
  buildFeed(diary, feed);
  buildMonthBar(diary, byId('months'), feed);
  renderMaths(document.body);

  startOverlay();
  startNotes(feed);
  startLinks();   // last: the address may name a day, and its card has to be in the page
}

start();
