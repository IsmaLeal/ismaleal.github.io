/* Language ("i18n" is the usual short name for internationalization):
   which language is shown, and putting the texts of texts.js on the page.

   The rule: an element with data-i18n="key" always shows TEXTS[key] in the current language,
   and one with data-i18n-label="key" has it as its aria-label. */
import { TEXTS } from './texts.js';

const LANGUAGES = ['es', 'en'];
const STORAGE_KEY = 'isma-lang';   // where the browser remembers the reader's choice

let language = 'es';
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (LANGUAGES.includes(saved)) language = saved;
} catch (error) {
  // the browser forbids storage (private mode, blocked cookies): the page starts in Spanish
}

/* The text with this key in the current language.
   Most are strings; a text with a number or a name in it is a function that builds the sentence. */
export function t(key) {
  return TEXTS[key]?.[language];
}

/* Writes a text in an element. What comes after a line break, in a caption, is what the reader
   has to do now: it goes on a line of its own, highlighted (class .do in ../fourier.css). */
export function writeText(element, text) {
  const [shown, ...toDo] = text.split('\n').map((part) => part.trim());
  element.textContent = shown;
  if (toDo.length === 0) return;
  const line = document.createElement('span');
  line.className = 'do';
  line.textContent = toDo.join(' ');
  element.append(' ', line);
}

/* Shows the text with this key in an element, now and after every change of language.
   An empty key empties the element. */
export function setText(element, key) {
  if (key) {
    element.dataset.i18n = key;
    writeText(element, t(key));
  } else {
    delete element.dataset.i18n;
    element.textContent = '';
  }
}

/* The name of the note with frequency `hertz`, in equal temperament with A = 440 Hz. */
export function noteName(hertz) {
  const semitonesFromA = Math.round(12 * Math.log2(hertz / 440));
  return t('notes')[((semitonesFromA % 12) + 12) % 12];
}

/* Functions to call after every change of language. They update what data-i18n cannot reach:
   labels drawn on a canvas, sentences put together by a script. */
const listeners = [];
export function onLanguageChange(listener) {
  listeners.push(listener);
}

function showLanguage() {
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll('[data-i18n]')) {
    const text = t(element.dataset.i18n);
    if (typeof text === 'string') writeText(element, text);
  }
  for (const element of document.querySelectorAll('[data-i18n-label]')) {
    element.setAttribute('aria-label', t(element.dataset.i18nLabel));
  }
  for (const button of document.querySelectorAll('.lang button')) {
    button.setAttribute('aria-pressed', button.dataset.lang === language ? 'true' : 'false');
  }
  document.title = `${t('s0h')} | Isma Leal`;
  for (const listener of listeners) listener();
}

/* Fills the page with text and connects the ES / EN buttons. Called once, when the page starts. */
export function startLanguage() {
  for (const button of document.querySelectorAll('.lang button')) {
    button.addEventListener('click', () => {
      language = button.dataset.lang;
      try {
        localStorage.setItem(STORAGE_KEY, language);
      } catch (error) {
        // storage forbidden: the choice lasts until the page is closed
      }
      showLanguage();
    });
  }
  showLanguage();
}
