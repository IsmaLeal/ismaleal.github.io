/* The page's elements: finding them, making new ones, and scrolling to them. */

export function byId(id) {
  return document.getElementById(id);
}

/* A new element.
   attributes: { name: value }. Three names are short ways to fill the element:
     class   its class names
     text    its text
     html    its content as HTML (only for the texts of data/diary.json, which the build wrote)
   A value of null or false leaves the attribute out.
   children: elements (null ones are skipped), appended in order. */
export function make(tag, attributes = {}, children = []) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === null || value === undefined || value === false) continue;
    if (name === 'class') element.className = value;
    else if (name === 'text') element.textContent = value;
    else if (name === 'html') element.innerHTML = value;
    else element.setAttribute(name, value === true ? '' : value);
  }
  for (const child of children) {
    if (child) element.appendChild(child);
  }
  return element;
}

/* The text of a piece of HTML, without its tags: for alt texts and labels. */
export function plainText(html) {
  const holder = document.createElement('div');
  holder.innerHTML = html || '';
  return holder.textContent.replace(/\s+/g, ' ').trim();
}

/* Has the reader asked the system for less motion? */
export function wantsLessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* Brings an element to the top of the screen (below the month bar: see scroll-margin-top
   in ../diary.css). instant: jump there instead of gliding. */
export function scrollToElement(element, { instant = false } = {}) {
  const glide = !instant && !wantsLessMotion();
  element.scrollIntoView({ behavior: glide ? 'smooth' : 'auto', block: 'start' });
}

/* Resolves when the fonts the page needs so far have arrived, or after `patience` milliseconds,
   whichever comes first. Text is first set in a fallback font and changes size when its own font
   arrives: a place measured before that is somewhere else afterwards. */
export async function fontsSettled(patience = 1500) {
  if (!document.fonts || !document.fonts.ready) return;
  // two frames: the browser asks for a font only once it has laid out text that uses it
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await Promise.race([
    document.fonts.ready,
    new Promise((resolve) => setTimeout(resolve, patience)),
  ]);
}
