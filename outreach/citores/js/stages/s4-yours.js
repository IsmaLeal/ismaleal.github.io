/* Stage 4 · any two stars. The reader picks them in a sky everybody knows, or drags to any other
   part of the sky, says who is closer, and leaves the Earth to see it. The lines and the names of
   the constellations come and go as the sky moves, and a field finds one by its name; those of the stars picked leave the Earth too,
   and come apart. The sky can be zoomed, and can take the whole screen. On a phone, a button makes
   the view follow where the phone points (phone-sky.js). */
import { byId, createLead, setVisible } from '../dom.js';
import { openCanvas, clear } from '../draw.js';
import { t } from '../i18n.js';
import { loadStars } from '../stars.js';
import { createConstellations, loadConstellations } from '../constellations.js';
import { createSearch } from '../search.js';
import { createFullSky } from '../fullsky.js';
import { isActive } from '../deck.js';
import { createVoyage } from '../voyage.js';
import { createPhoneSky } from '../phone-sky.js';

/* Each sky: the key of its name in texts.js, the constellation that leads and the stars to frame,
   whose names are shown. The first of them is the one that asks to be touched. */
const SKIES = [
  { name: 'skyDipper', leader: 'UMa', stars: ['Alkaid', 'Mizar', 'Alioth', 'Megrez', 'Phecda', 'Merak', 'Dubhe'] },
  {
    name: 'skyOrion', leader: 'Ori',
    stars: ['Betelgeuse', 'Bellatrix', 'Mintaka', 'Alnilam', 'Alnitak', 'Saiph', 'Rigel', 'Meissa'],
  },
  { name: 'skyCassiopeia', leader: 'Cas', stars: ['Caph', 'Schedar', 'Cih', 'Ruchbah', 'Segin'] },
  {
    name: 'skyGemini', leader: 'Gem',
    stars: ['Castor', 'Mebsuta', 'Tejat', 'Propus', 'Pollux', 'Wasat', 'Mekbuda', 'Alhena'],
  },
  { name: 'skyCross', leader: 'Cru', stars: ['Acrux', 'Gacrux', 'Mimosa', 'Imai', 'Rigil Kentaurus', 'Hadar'] },
];
const TIE = 0.06;    // two distances nearer than this fraction of each other are called a tie
const KEY_ZOOM = 0.35;     // of the keys + and −: see zoom in voyage.js
const ENOUGH = 1;    // pairs after which the arrow to the next stage leads

export default function setup() {
  const view = openCanvas('c4');
  const themButton = byId('s4them');
  const meButton = byId('s4me');
  const homeButton = byId('s4home');
  const otherButton = byId('s4other');
  const aimButton = byId('s4aim');
  const captionElement = byId('s4cap');
  const statusElement = byId('s4st');
  const lead = createLead('s4');
  const searchBox = byId('s4search');
  const search = createSearch(byId('s4find'), byId('s4found'), showFound);

  const fullSky = createFullSky(byId('s4'), byId('s4full'), (isFull) => {
    if (voyage) voyage.alone = isFull;
    view.stale = true;
  });

  let stars = null;
  let voyage = null;
  let failed = false;
  let sky = 0;
  let figures = [];            // the constellations, once they have arrived
  let found = '';              // the one found by its name, until another sky is asked for
  let guess = null;
  let right = 0;
  let played = 0;
  let aiming = 'off';          // see onState in phone-sky.js
  const phone = createPhoneSky((forward, up) => voyage?.aim(forward, up), (state) => {
    aiming = state;
    if (state !== 'on') voyage?.stopAiming();
    if (state === 'on') {
      // no sky of the list any more: the names follow the view, as after a drag
      voyage?.constellations?.follow();
      search.clear();
      found = '';
    }
    update();
  });
  const stopAiming = () => {
    if (aiming === 'on' || aiming === 'asking') phone.stop();
  };

  function showFound(id) {
    stopAiming();
    const pieces = figures.filter((figure) => figure.id === id);
    found = id;
    voyage.pickUp();
    voyage.suggested = null;
    voyage.named = pieces.flatMap((figure) => [...figure.stars]).filter(stars.name);
    voyage.constellations.prefer(id);
    voyage.lookTowards(pieces.flatMap((figure) => figure.samples));
    update();
  }

  function showSky(cut) {
    found = '';
    search.clear();
    voyage.named = SKIES[sky].stars.map(stars.find);
    voyage.constellations?.prefer(SKIES[sky].leader);
    if (played === 0) [voyage.suggested] = voyage.named;
    voyage.lookAt(voyage.named, cut);
  }

  function verdict() {
    const [a, b] = voyage.picks;
    const yours = stars.youAreCloser(a, b);
    const near = stars.distance[a] < stars.distance[b] ? a : b;
    const parts = [t((guess === 'me') === yours ? 's4right' : 's4wrong')];
    parts.push(yours ? t('s4cYou')(stars.name(near) || t('nameless')) : t('s4cThem'));
    if (stars.angle(a, b) > 60) parts.push(t('s4cSure'));
    else if (Math.abs(stars.between(a, b) / stars.distance[near] - 1) < TIE) parts.push(t('s4cTie'));
    return parts.join(' ');
  }

  function caption() {
    if (failed) return t('failed');
    if (!voyage) return t('loading');
    if (voyage.place === 'leaving') return t('leaving');
    if (voyage.place === 'returning') return t('returning');
    if (voyage.place === 'space') return verdict();
    if (voyage.picks.length === 2) return t('who')(stars.angle(...voyage.picks));
    if (voyage.picks.length === 1) return t('s4c1')(stars.name(voyage.picks[0]) || t('nameless'));
    if (aiming === 'on') return t('s4cAim');
    if (aiming !== 'off') return t(`s4aim_${aiming}`);
    return voyage.wandered ? t('s4cAny') : t('s4c0')(found ? t('constellationNames')[found] : t(SKIES[sky].name));
  }

  function update() {
    const onGround = Boolean(voyage) && voyage.place === 'ground';
    const asking = onGround && voyage.picks.length === 2;
    const told = Boolean(voyage) && voyage.place === 'space';
    setVisible(themButton, asking);
    setVisible(meButton, asking);
    setVisible(homeButton, told);
    setVisible(otherButton, onGround && !asking);
    setVisible(aimButton, phone.canTry && onGround && !asking);
    aimButton.textContent = t(aiming === 'on' || aiming === 'asking' ? 's4aimOff' : 's4aimOn');
    aimButton.setAttribute('aria-pressed', String(aiming === 'on'));
    searchBox.classList.toggle('on', onGround && figures.length > 0);
    if (asking) lead(themButton, meButton);
    else if (told) lead(homeButton);
    else lead();
    const text = caption();
    if (captionElement.textContent !== text) captionElement.textContent = text;
    statusElement.textContent = played > 0 ? t('s4score')(right, played) : '';
  }

  function answer(choice) {
    guess = choice;
    voyage.leave();
    update();
  }
  themButton.addEventListener('click', () => answer('them'));
  meButton.addEventListener('click', () => answer('me'));
  homeButton.addEventListener('click', () => {
    voyage.goBack();
    update();
  });
  aimButton.addEventListener('click', () => {
    if (aiming === 'on' || aiming === 'asking') phone.stop();
    else if (voyage) phone.start();
  });
  otherButton.addEventListener('click', () => {
    stopAiming();
    sky = (sky + 1) % SKIES.length;
    voyage.pickUp();
    showSky(false);
    update();
  });

  document.addEventListener('keydown', (event) => {
    if (!voyage || !isActive('s4') || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '+') voyage.zoom(-KEY_ZOOM);
    else if (event.key === '-') voyage.zoom(KEY_ZOOM);
  });

  update();
  loadStars().then((loaded) => {
    stars = loaded;
    voyage = createVoyage(view, byId('s4box'), stars);
    voyage.canLook = true;
    voyage.alone = fullSky.isFull();
    voyage.onPick = () => {
      if (voyage.picks.length > 0 || voyage.wandered) voyage.suggested = null;
      if (voyage.wandered) {
        voyage.constellations?.follow();
        search.clear();
      }
      update();
    };
    voyage.onArrive = () => {
      played += 1;
      if ((guess === 'me') === stars.youAreCloser(...voyage.picks)) right += 1;
      update();
    };
    voyage.onReturn = () => {
      voyage.pickUp();
      update();
    };
    showSky(true);
    update();
    loadConstellations(stars).then((loadedFigures) => {
      figures = loadedFigures;
      voyage.constellations = createConstellations(figures);
      if (!voyage.wandered) voyage.constellations.prefer(SKIES[sky].leader);
      update();
    }, () => {
      // without the lines, the stars stay
    });
  }, () => {
    failed = true;
    update();
  });

  return {
    view,
    draw(dt) {
      if (voyage) voyage.draw(dt);
      else clear(view);
    },
    translate() {
      search.translate();
      fullSky.translate();
      update();
    },
    done: () => played >= ENOUGH,
  };
}
