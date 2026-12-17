/* Finding a constellation by its name (stage 4): a field that offers, as the reader writes, the
   names that fit. With nothing written it offers them all.

   Capital letters and accents do not count. A name is found in either language of the page, and by
   a few everyday names (constellationNicknames in texts.js); the list shows it in the language of
   the page, followed by the name that fits when that is another one.
   Up and down move along the list, Enter takes the marked one, Escape closes it.

   createSearch(field, list, onChoose)   field: the <input>, list: the <ul> under it;
                                         onChoose(id) gets the three letters of the IAU
   gives an object with
     clear()       empties the field
     translate()   after a change of language */
import { t } from './i18n.js';
import { TEXTS } from './texts.js';

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/* How well a name fits what is written: 0 it is that, 1 it starts so, 2 one of its words does, 3 it
   is somewhere inside, Infinity it does not fit. */
function fit(name, written) {
  const at = plain(name).indexOf(written);
  if (at < 0) return Infinity;
  if (at === 0) return plain(name) === written ? 0 : 1;
  return plain(name).includes(` ${written}`) ? 2 : 3;
}

function find(text) {
  const written = plain(text.trim());
  const names = t('constellationNames');
  const { es, en } = TEXTS.constellationNames;
  return Object.keys(names)
    .map((id) => {
      const all = [names[id], es[id], en[id], ...(TEXTS.constellationNicknames[id] ?? [])];
      const fits = all.map((name) => fit(name, written));
      const best = Math.min(...fits);
      const fitting = all[fits.indexOf(best)];
      return { id, name: names[id], best, other: fits[0] === Infinity ? fitting : '' };
    })
    .filter((found) => found.best < Infinity)
    .sort((a, b) => a.best - b.best || a.name.localeCompare(b.name));
}

export function createSearch(field, list, onChoose) {
  let found = [];
  let marked = 0;
  let chosen = '';        // the name in the field when the reader leaves it without choosing

  const isOpen = () => !list.hidden;

  function close() {
    list.hidden = true;
    field.setAttribute('aria-expanded', 'false');
    field.removeAttribute('aria-activedescendant');
  }

  function mark(index) {
    marked = index;
    [...list.children].forEach((option, i) => option.setAttribute('aria-selected', String(i === marked)));
    const option = found.length > 0 ? list.children[marked] : null;
    if (!option) {
      field.removeAttribute('aria-activedescendant');
      return;
    }
    field.setAttribute('aria-activedescendant', option.id);
    // only the list scrolls: scrollIntoView would move the page too
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    const below = option.offsetTop + option.offsetHeight - list.clientHeight;
    if (below > list.scrollTop) list.scrollTop = below;
  }

  function choose({ id, name }) {
    chosen = name;
    close();
    field.blur();     // the keyboard of a phone goes away and leaves the sky in view
    onChoose(id);
  }

  function open(text) {
    found = find(text);
    list.replaceChildren(...found.map((one) => {
      const option = document.createElement('li');
      option.id = `${list.id}-${one.id}`;
      option.setAttribute('role', 'option');
      option.textContent = one.name;
      if (one.other) {
        const other = document.createElement('small');
        other.textContent = ` ${one.other}`;
        option.append(other);
      }
      option.addEventListener('click', () => choose(one));
      return option;
    }));
    if (found.length === 0) {
      const nothing = document.createElement('li');
      nothing.className = 'nothing';
      nothing.textContent = t('s4searchNone');
      list.append(nothing);
    }
    list.hidden = false;
    list.scrollTop = 0;
    field.setAttribute('aria-expanded', 'true');
    mark(0);
  }

  field.addEventListener('focus', () => {
    field.select();
    open('');
  });
  field.addEventListener('click', () => {
    if (!isOpen()) open('');
  });
  field.addEventListener('input', () => open(field.value));
  field.addEventListener('blur', () => {
    close();
    field.value = chosen;
  });
  // a press on the list does not take the focus from the field, which would close the list
  list.addEventListener('mousedown', (event) => event.preventDefault());
  field.addEventListener('keydown', (event) => {
    event.stopPropagation();      // in here the arrows do not change stage
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen()) open(field.value);
      else if (found.length > 0) mark((marked + (event.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (isOpen() && found.length > 0) choose(found[marked]);
    } else if (event.key === 'Escape') {
      close();
    }
  });

  function translate() {
    field.placeholder = t('s4search');
    field.setAttribute('aria-label', t('s4search'));
    list.setAttribute('aria-label', t('s4search'));
    chosen = '';
    if (!isOpen()) field.value = '';
  }
  translate();

  return {
    clear() {
      chosen = '';
      field.value = '';
    },
    translate,
  };
}
