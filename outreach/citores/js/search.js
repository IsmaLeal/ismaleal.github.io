/* Finding a constellation or a star by its name (stage 5): a field that offers, as the reader writes,
   the names that fit. With nothing written it offers the brightest stars and all the constellations.

   Capital letters and accents do not count. A name is found in either language of the page, and by
   a few everyday names (constellationNicknames in texts.js); the list shows it in the language of
   the page, followed by the name that fits when that is another one, and by what it is. The Greek
   letter of a star can be written as a letter or as a word: δ Ori, delta Ori.
   Up and down move along the list, Enter takes the marked one, Escape closes it.

   createSearch(field, list, onChoose)   field: the <input>, list: the <ul> under it;
                                         onChoose(id) gets the three letters of the IAU, or the
                                         index of the star, and calls show(id)
   gives an object with
     addStars(stars)   from now on it finds the stars too (see stars.js)
     show(id)      writes that name in the field; null empties it
     clear()       empties the field
     chosen()      the id of the name in the field, or null
     translate()   after a change of language */
import { t } from './i18n.js';
import { TEXTS } from './texts.js';

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const GREEK = {
  α: 'alfa alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta', ι: 'iota',
  κ: 'kappa', λ: 'lambda', μ: 'mu', ν: 'nu', ξ: 'xi', ο: 'omicron', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau',
  υ: 'upsilon', φ: 'fi phi', χ: 'ji chi', ψ: 'psi', ω: 'omega',
};
const MOST = 60;              // names in the list
const BRIGHTEST = 12;         // stars offered with nothing written

/* The other ways to write the name of a star whose Greek letter comes first. */
function spelledOut(name) {
  // δ3 Tau is found as delta3 tau and as delta tau
  return (GREEK[name[0]]?.split(' ') ?? []).flatMap((word) => [word + name.slice(1), word + name.slice(1).replace(/^\d+/, '')]);
}

/* How well a name, already plain, fits what is written: 0 it is that, 1 it starts so, 2 one of its
   words does, 3 it is somewhere inside, Infinity it does not fit. */
function fit(name, written) {
  const at = name.indexOf(written);
  if (at < 0) return Infinity;
  if (at === 0) return name === written ? 0 : 1;
  return name.includes(` ${written}`) ? 2 : 3;
}

/* What can be found: { id, names }, the names in all their forms, as they are read and plain. */
const entry = (id, names) => {
  const all = [...new Set(names.filter(Boolean))];
  return { id, all, plain: all.map(plain) };
};
const CONSTELLATIONS = Object.keys(TEXTS.constellationNames.es).map((id) => entry(id, [
  TEXTS.constellationNames.es[id], TEXTS.constellationNames.en[id], ...(TEXTS.constellationNicknames[id] ?? []),
]));

function starEntries(stars) {
  const { es, en } = TEXTS.starNames;
  const seen = new Set();
  const entries = [];
  for (let i = 0; i < stars.count; i++) {
    const name = stars.catalogueName(i);
    if (!name || seen.has(name)) continue;      // of two stars with one name, the brighter
    seen.add(name);
    entries.push(entry(i, [name, es[name], en[name], ...spelledOut(name)]));
  }
  return entries;
}

export function createSearch(field, list, onChoose) {
  let stars = null;
  let starList = [];

  const shownName = (id) => (typeof id === 'number' ? stars.name(id) : t('constellationNames')[id]);

  function find(text) {
    const written = plain(text.trim());
    const byName = (a, b) => a.name.localeCompare(b.name);
    if (!written) {
      const show = ({ id }) => ({ id, name: shownName(id), other: '' });
      return [...starList.slice(0, BRIGHTEST).map(show), ...CONSTELLATIONS.map(show).sort(byName)];
    }
    return [...CONSTELLATIONS, ...starList]
      .map(({ id, all, plain: names }) => {
        const fits = names.map((name) => fit(name, written));
        const best = Math.min(...fits);
        return { id, best, all, fitting: fits.indexOf(best) };
      })
      .filter((one) => one.best < Infinity)
      // the constellations first, and the stars from the brightest to the faintest: as they come
      .sort((a, b) => a.best - b.best)
      .slice(0, MOST)
      .map(({ id, all, fitting }) => {
        const name = shownName(id);
        const isThat = plain(name).includes(written) || GREEK[name[0]];
        return { id, name, other: isThat ? '' : all[fitting] };
      });
  }

  let found = [];
  let marked = 0;
  let chosen = '';        // the name in the field when the reader leaves it without choosing
  let chosenId = null;    // and whose it is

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

  function show(id) {
    chosenId = id;
    chosen = id === null ? '' : shownName(id);
    field.value = chosen;
  }

  function choose({ id }) {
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
      const kind = document.createElement('small');
      kind.className = 'kind';
      kind.textContent = t(typeof one.id === 'number' ? 's5star' : 's5constellation');
      option.append(kind);
      option.addEventListener('click', () => choose(one));
      return option;
    }));
    if (found.length === 0) {
      const nothing = document.createElement('li');
      nothing.className = 'nothing';
      nothing.textContent = t('s5searchNone');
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
    field.placeholder = t('s5search');
    field.setAttribute('aria-label', t('s5searchLabel'));
    list.setAttribute('aria-label', t('s5searchLabel'));
    chosen = '';
    chosenId = null;
    if (!isOpen()) field.value = '';
  }
  translate();

  return {
    addStars(loaded) {
      stars = loaded;
      starList = starEntries(stars);
    },
    show,
    clear: () => show(null),
    chosen: () => chosenId,
    translate,
  };
}
