/* Language ("i18n" is the usual short name for internationalization):
   which language is shown, and putting the texts of texts.js on the page.

   The rule: an element with data-i18n="key" always shows TEXTS[key] in the current language. */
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

/* Shows the text with this key in an element, now and after every change of language.
   An empty key empties the element. */
export function setText(element, key) {
  if (key) {
    if (element.dataset.i18n === key && element.textContent === t(key)) return;    // nothing to write
    element.dataset.i18n = key;
    element.textContent = t(key);
  } else if (element.dataset.i18n || element.textContent) {
    delete element.dataset.i18n;
    element.textContent = '';
  }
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
    if (typeof text === 'string') element.textContent = text;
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
