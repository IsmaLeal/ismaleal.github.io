/* Stage 5 · any two stars. The reader picks them in a sky everybody knows, or drags to any other
   part of the sky, says who is closer, and leaves the Earth to see it. The lines and the names of
   the constellations come and go as the sky moves, and a field finds one, or a star, by its name; those of the stars picked leave the Earth too,
   and come apart. The sky can be zoomed, and can take the whole screen. On a phone, a button makes
   the view follow where the phone points (phone-sky.js). */
import { byId, say, createBack, createFold, createLead, setVisible } from '../dom.js';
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
const AROUND_STAR = 0.38;  // radians: how much sky is seen around a star found by its name
const TIE = 0.06;    // two distances nearer than this fraction of each other are called a tie
const KEY_ZOOM = 0.35;     // of the keys + and −: see zoom in voyage.js
const ENOUGH = 1;    // pairs after which the arrow to the next stage leads

export default function setup() {
  const view = openCanvas('c5');
  const themButton = byId('s5them');
  const meButton = byId('s5me');
  const homeButton = byId('s5home');
  const otherButton = byId('s5other');
  const dropButton = byId('s5drop');
  const aimButton = byId('s5aim');
  const captionElement = byId('s5cap');
  const statusElement = byId('s5st');
  const lead = createLead('s5');
  const fold = createFold('s5');
  const searchBox = byId('s5search');
  const search = createSearch(byId('s5find'), byId('s5found'), showFound);

  const fullSky = createFullSky(byId('s5'), byId('s5full'), (isFull) => {
    if (voyage) voyage.alone = isFull;
    view.stale = true;
  });

  let stars = null;
  let voyage = null;
  let failed = false;
  let sky = 0;
  let figures = [];            // the constellations, once they have arrived
  let found = '';              // the one found by its name, until another sky is asked for
  let strayed = false;         // the view has gone to a star found by its name: no sky of the list any more
  let guess = null;
  let right = 0;
  let played = 0;
  let hadPicks = 0;            // stars touched at the last update
  let knowsDrop = false;       // told already: how to let go of a star
  let knowsAim = false;        // told already: what the sky behind the phone is
  let aiming = 'off';          // see onState in phone-sky.js
  let turnedNorth = false;     // the reader has dragged the sky while it follows the phone
  const isFollowing = () => ['on', 'flat', 'noNorth'].includes(aiming);
  const isAiming = () => isFollowing() || aiming === 'asking' || aiming === 'noSensor';
  // without a north, once the reader has dragged the sky it is as with one: what is behind the phone, and a star to touch
  const aimTold = () => (aiming === 'noNorth' && turnedNorth ? 'on' : aiming);
  const phone = createPhoneSky((forward, up) => voyage?.aim(forward, up), (state) => {
    aiming = state;
    if (state === 'asking') turnedNorth = false;
    if (!isFollowing()) voyage?.stopAiming();
    else if (voyage?.picks.length === 0) {
      // no sky of the list any more: the names follow the view, as after a drag
      voyage?.constellations?.follow();
      search.clear();
      found = '';
    }
    update();
  });
  const stopAiming = () => {
    if (aiming !== 'off') phone.stop();
  };

  /* A star found by its name is touched at once, and the view goes to it, or to the pair. */
  function showStar(star) {
    stopAiming();
    if (voyage.picks.length === 2) voyage.pickUp();
    voyage.suggested = null;
    strayed = true;
    voyage.pick(star);
    voyage.constellations?.follow();
    voyage.lookAt(voyage.picks, false, AROUND_STAR);
    update();
  }

  // the field keeps its keys for itself: act
  function showFound(id) {
    undo.act(() => {
      undo.did();
      search.show(id);
      fold.turnPage();
      fold.tell();
      goToFound(id);
    });
  }

  function goToFound(id) {
    if (typeof id === 'number') {
      showStar(id);
      return;
    }
    stopAiming();
    const pieces = figures.filter((figure) => figure.id === id);
    if (pieces.length === 0) return;     // the lines have not arrived
    found = id;
    strayed = false;
    voyage.pickUp();
    voyage.suggested = null;
    voyage.named = pieces.flatMap((figure) => [...figure.stars]).filter(stars.name);
    voyage.constellations.prefer(id);
    voyage.lookTowards(pieces.flatMap((figure) => figure.samples));
    update();
  }

  function showSky(cut) {
    found = '';
    strayed = false;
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
    const parts = [t((guess === 'me') === yours ? 's5right' : 's5wrong')];
    parts.push(yours ? t('s5cYou')(stars.name(near) || t('nameless')) : t('s5cThem'));
    if (stars.angle(a, b) > 60) parts.push(t('s5cSure'));
    else if (Math.abs(stars.between(a, b) / stars.distance[near] - 1) < TIE) parts.push(t('s5cTie'));
    return parts.join(' ');
  }

  function caption() {
    if (failed) return t('failed');
    if (!voyage) return t('loading');
    if (voyage.place === 'leaving') return t('leaving');
    if (voyage.place === 'returning') return t('returning');
    if (voyage.place === 'space') return verdict();
    if (voyage.picks.length === 2) return t('who')(stars.angle(...voyage.picks));
    if (voyage.picks.length === 1) return t(knowsDrop ? 's5c1again' : 's5c1')(stars.name(voyage.picks[0]) || t('nameless'));
    if (aiming !== 'off' && !(aimTold() === 'on' && knowsAim)) {
      const guessed = isFollowing() && !phone.knowsPlace() ? ` ${t('s5aimGuessed')}` : '';
      return t(`s5aim_${aimTold()}`) + guessed;
    }
    return voyage.wandered || strayed || (played > 0 && !found) ? t('s5cAny') : t('s5c0')(found ? t('constellationNames')[found] : t(SKIES[sky].name));
  }

  function update() {
    const onGround = Boolean(voyage) && voyage.place === 'ground';
    const asking = onGround && voyage.picks.length === 2;
    const told = Boolean(voyage) && voyage.place === 'space';
    setVisible(themButton, asking);
    setVisible(meButton, asking);
    setVisible(homeButton, told);
    setVisible(otherButton, onGround && voyage.picks.length === 0);
    setVisible(dropButton, onGround && voyage.picks.length > 0);
    dropButton.textContent = t(asking ? 's5dropBoth' : 's5drop');
    setVisible(aimButton, phone.canTry && onGround && !asking);
    aimButton.textContent = t(isAiming() ? 's5aimOff' : 's5aimOn');
    aimButton.setAttribute('aria-pressed', String(isFollowing()));
    searchBox.classList.toggle('on', onGround);
    if (asking) lead(themButton, meButton);
    else if (told) lead(homeButton);
    else lead();
    fold.see(voyage && !onGround ? 'seeSpace' : 's5see');
    say(captionElement, caption(), onGround);
    // with the sky alone on the screen the caption shows only once there is something going on
    byId('s5').classList.toggle('quiet', !voyage || (aiming === 'off' && voyage.place === 'ground' && voyage.picks.length === 0));
    if (played > 0 || (voyage && hadPicks > voyage.picks.length)) knowsDrop = true;
    hadPicks = voyage?.picks.length ?? 0;
    if (hadPicks > 0 && aimTold() === 'on') knowsAim = true;
    statusElement.textContent = played > 0 ? t('s5score')(right, played) : '';
  }

  const undo = createBack('s5', fold, {
    get: () => ({
      sky, found, strayed, guess, right, played, hadPicks, knowsDrop, knowsAim, turnedNorth,
      written: search.chosen(), phone: phone.keep(), voyage: voyage?.keep(),
    }),
    set(kept) {
      phone.putBack(kept.phone);
      voyage.putBack(kept.voyage);
      ({ sky, found, strayed, guess, right, played, hadPicks, knowsDrop, knowsAim, turnedNorth } = kept);
      if (!kept.voyage.sky && voyage.constellations) {      // the lines have arrived since
        if (voyage.wandered) voyage.constellations.follow();
        else voyage.constellations.prefer(SKIES[sky].leader);
      }
      search.show(kept.written);
      update();
    },
  });

  function answer(choice) {
    undo.did();
    guess = choice;
    voyage.leave();
    update();
  }
  themButton.addEventListener('click', () => answer('them'));
  meButton.addEventListener('click', () => answer('me'));
  homeButton.addEventListener('click', () => {
    undo.did();
    voyage.goBack();
    update();
  });
  aimButton.addEventListener('click', () => {
    if (voyage) undo.did();
    if (isAiming()) phone.stop();
    else if (voyage) phone.start();
  });
  dropButton.addEventListener('click', () => {
    undo.did();
    voyage.pickUp();
    voyage.onPick();
  });
  otherButton.addEventListener('click', () => {
    undo.did();
    stopAiming();
    sky = (sky + 1) % SKIES.length;
    voyage.pickUp();
    showSky(false);
    update();
  });

  document.addEventListener('keydown', (event) => {
    if (!voyage || !isActive('s5') || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '+') undo.act(() => voyage.zoom(-KEY_ZOOM), true);
    else if (event.key === '-') undo.act(() => voyage.zoom(KEY_ZOOM), true);
  });

  update();
  loadStars().then((loaded) => {
    stars = loaded;
    voyage = createVoyage(view, byId('s5box'), stars);
    voyage.canLook = true;
    voyage.onDeed = undo.did;
    voyage.act = (change) => undo.act(change, true);
    voyage.onAimDrag = (degrees) => {
      phone.turnNorth(degrees);
      turnedNorth = true;
    };
    view.element.addEventListener('pointerup', update);      // the words change once the finger is up
    voyage.alone = fullSky.isFull();
    voyage.onPick = () => {
      if (voyage.picks.length > 0 || voyage.wandered) voyage.suggested = null;
      if (voyage.picks.length > 0 && aiming === 'denied') phone.stop();      // told already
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
    search.addStars(stars);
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
