/* The region card: the name of the region under the mouse or the finger, and one line about it. */
import { byId, language } from "./dom.js";
import { REGION_LINES, regionName } from "./names.js";

const card = byId("rcard");

let last = { x: 0, y: 0, touch: false };       // where the card was put

export function hideCard() {
  card.hidden = true;
}

/* region: an entry of data/regions.json, or null to hide the card; x, y: where the pointer is;
   touch: it is a finger; line: what to say of a region that has no line of its own in names.js. */
export function showCard(region, x, y, { touch = false, line = "" } = {}) {
  if (region === null) { hideCard(); return; }
  const own = REGION_LINES[region.id];
  byId("rn").textContent = regionName(region, language());
  byId("rl").textContent = [own ? own[language()] : "", line].filter(Boolean).join(" ");
  card.hidden = false;
  put(x, y, touch);
}

/* The figure has moved under the card: the card goes with its region, to (x, y). */
export function moveCard(x, y) {
  if (!card.hidden) put(x, y, last.touch);
}

function put(x, y, touch) {
  last = { x, y, touch };
  // beside the pointer, kept on screen; above it when there is no room below; a finger hides what is
  // under it, so after a touch the card goes above
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  const left = Math.max(8, Math.min(touch ? x - w / 2 : x + 16, window.innerWidth - w - 8));
  let top = touch ? y - h - 34 : y + 18;
  if (top + h > window.innerHeight - 8) top = y - h - 18;
  card.style.left = `${left}px`;
  card.style.top = `${Math.max(8, top)}px`;
}
