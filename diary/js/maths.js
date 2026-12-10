/* Formulas, and the colours of the notes.

   Every formula on the page arrives as text: <span class="math inline">TeX</span> inside a sentence,
   <span class="math display">TeX</span> on a line of its own. KaTeX (loaded by index.html) draws each
   in place. Two classes can appear inside a formula, put there by the build with \htmlClass:
     dkey             a highlighted result (styled in ../diary.css)
     dcolor-<name>    a piece in one of the colours the notes define; setNoteColours gives each
                      of those classes its colour. */

const KATEX_OPTIONS = {
  throwOnError: false,      // a formula KaTeX cannot read is shown as its TeX, in errorColor
  errorColor: '#FEAC9E',
  strict: 'ignore',
  trust: (context) => context.command === '\\htmlClass',
};

/* Draws every formula inside root that has not been drawn yet. */
export function renderMaths(root) {
  if (!window.katex) return;   // KaTeX did not load: the formulas stay as their TeX
  for (const element of root.querySelectorAll('span.math:not([data-drawn])')) {
    const tex = element.textContent;
    const displayMode = element.classList.contains('display');
    window.katex.render(tex, element, { ...KATEX_OPTIONS, displayMode });
    element.dataset.drawn = 'true';
  }
}

/* ---------- the colours of the notes ---------- */

/* The notes choose their colours for white paper. On this page's background some of them
   cannot be read, so each is moved towards the ink colour, step by step, until its contrast with
   the background reaches MINIMUM_CONTRAST.
   Relative luminance, contrast ratio and the value 4.5 for text are those of the Web Content
   Accessibility Guidelines 2.2 (W3C, 2023), technique G18:
   https://www.w3.org/WAI/WCAG22/Techniques/general/G18.html */
const MINIMUM_CONTRAST = 4.5;
const MIX_STEPS = 20;

/* '#0072B2' or '0072B2' → [0, 114, 178] */
function rgbOf(hex) {
  const digits = hex.trim().replace('#', '');
  return [0, 2, 4].map((start) => parseInt(digits.slice(start, start + 2), 16));
}

function hexOf(rgb) {
  return '#' + rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('');
}

/* Relative luminance of an sRGB colour, from 0 (black) to 1 (white). */
function luminanceOf(rgb) {
  const [red, green, blue] = rgb.map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/* Contrast ratio of two colours, from 1 (the same luminance) to 21 (black and white). */
function contrastOf(first, second) {
  const lighter = Math.max(luminanceOf(first), luminanceOf(second));
  const darker = Math.min(luminanceOf(first), luminanceOf(second));
  return (lighter + 0.05) / (darker + 0.05);
}

/* The colour nearest to `colour`, on the way from it to `ink`, that can be read on `background`. */
function readableColour(colour, background, ink) {
  for (let step = 0; step <= MIX_STEPS; step++) {
    const share = step / MIX_STEPS;
    const candidate = colour.map((value, channel) => value + (ink[channel] - value) * share);
    if (contrastOf(candidate, background) >= MINIMUM_CONTRAST) return candidate;
  }
  return ink;
}

/* Gives the class dcolor-<name> its colour, for every colour of the notes.
   colours: { name: '#RRGGBB' }, the "colors" of data/diary.json. */
export function setNoteColours(colours) {
  const page = getComputedStyle(document.documentElement);
  const background = rgbOf(page.getPropertyValue('--bg'));
  const ink = rgbOf(page.getPropertyValue('--ink'));
  const rules = [];
  for (const [name, hex] of Object.entries(colours || {})) {
    if (!/^[\w-]+$/.test(name) || !/^#?[0-9a-f]{6}$/i.test(hex.trim())) continue;
    const readable = hexOf(readableColour(rgbOf(hex), background, ink));
    rules.push(`.dcolor-${name} { color: ${readable}; }`);
  }
  const sheet = document.createElement('style');
  sheet.textContent = rules.join('\n');
  document.head.appendChild(sheet);
}
