/* Dates as the page writes them. A date is a string 'YYYY-MM-DD', as in data/diary.json.
   Nothing here depends on the reader's language or time zone. */

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function partsOf(date) {
  const [year, month, day] = date.split('-').map(Number);
  return { year, month, day };
}

function weekdayOf(date) {
  const { year, month, day } = partsOf(date);
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

/* 'Thu 10 Dec' */
export function dayLabel(date) {
  const { month, day } = partsOf(date);
  return `${weekdayOf(date)} ${day} ${MONTHS[month - 1]}`;
}

/* 'Thu 10 Dec 2026' */
export function fullDayLabel(date) {
  return `${dayLabel(date)} ${partsOf(date).year}`;
}

/* '10 Dec 2026' */
export function plainDateLabel(date) {
  const { year, month, day } = partsOf(date);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/* The month of a date, as a key that sorts in time: '2026-12'. */
export function monthKey(date) {
  return date.slice(0, 7);
}

/* 'Dec 2026', from a month key. */
export function monthLabel(key) {
  const [year, month] = key.split('-').map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

/* A week, from its Monday to its Sunday: '7 – 13 Dec 2026', '31 Aug – 6 Sep 2026',
   '28 Dec 2026 – 3 Jan 2027'. */
export function rangeLabel(from, to) {
  const start = partsOf(from);
  const end = partsOf(to);
  const endText = `${end.day} ${MONTHS[end.month - 1]} ${end.year}`;
  if (start.year !== end.year) return `${plainDateLabel(from)} – ${endText}`;
  if (start.month !== end.month) return `${start.day} ${MONTHS[start.month - 1]} – ${endText}`;
  return `${start.day} – ${endText}`;
}
