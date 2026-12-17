/* Stage 4 · any two stars. The reader picks them in a sky everybody knows, or drags to any other
   part of the sky, says who is closer, and leaves the Earth to see it. The lines of the
   constellation go along, and come apart. */
import { byId, createLead, setVisible } from '../dom.js';
import { openCanvas, clear } from '../draw.js';
import { t } from '../i18n.js';
import { loadStars } from '../stars.js';
import { createVoyage } from '../voyage.js';

/* Each sky: the key of its name in texts.js and its lines, each through the stars named. */
const SKIES = [
  { name: 'skyDipper', lines: [['Alkaid', 'Mizar', 'Alioth', 'Megrez', 'Phecda', 'Merak', 'Dubhe', 'Megrez']] },
  {
    name: 'skyOrion',
    lines: [
      ['Betelgeuse', 'Bellatrix', 'Mintaka', 'Alnilam', 'Alnitak', 'Saiph', 'Rigel', 'Mintaka'],
      ['Alnitak', 'Betelgeuse', 'Meissa', 'Bellatrix'],
    ],
  },
  { name: 'skyCassiopeia', lines: [['Caph', 'Schedar', 'Cih', 'Ruchbah', 'Segin']] },
  {
    name: 'skyGemini',
    lines: [['Castor', 'Mebsuta', 'Tejat', 'Propus'], ['Castor', 'Pollux', 'Wasat', 'Mekbuda', 'Alhena']],
  },
  { name: 'skyCross', lines: [['Acrux', 'Gacrux'], ['Mimosa', 'Imai'], ['Rigil Kentaurus', 'Hadar']] },
];
const TIE = 0.06;    // two distances nearer than this fraction of each other are called a tie
const ENOUGH = 1;    // pairs after which the arrow to the next stage leads

export default function setup() {
  const view = openCanvas('c4');
  const themButton = byId('s4them');
  const meButton = byId('s4me');
  const homeButton = byId('s4home');
  const otherButton = byId('s4other');
  const captionElement = byId('s4cap');
  const statusElement = byId('s4st');
  const lead = createLead('s4');

  let stars = null;
  let voyage = null;
  let failed = false;
  let sky = 0;
  let guess = null;
  let right = 0;
  let played = 0;

  function showSky(cut) {
    const { lines } = SKIES[sky];
    const groups = lines.map((names) => names.map(stars.find));
    voyage.lines = groups.flatMap((group) => group.slice(1).map((star, i) => [group[i], star]));
    voyage.named = [...new Set(groups.flat())];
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
    return voyage.wandered ? t('s4cAny') : t('s4c0')(t(SKIES[sky].name));
  }

  function update() {
    const onGround = Boolean(voyage) && voyage.place === 'ground';
    const asking = onGround && voyage.picks.length === 2;
    const told = Boolean(voyage) && voyage.place === 'space';
    setVisible(themButton, asking);
    setVisible(meButton, asking);
    setVisible(homeButton, told);
    setVisible(otherButton, onGround && !asking);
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
  otherButton.addEventListener('click', () => {
    sky = (sky + 1) % SKIES.length;
    voyage.pickUp();
    showSky(false);
    update();
  });

  update();
  loadStars().then((loaded) => {
    stars = loaded;
    voyage = createVoyage(view, byId('s4box'), stars);
    voyage.canLook = true;
    voyage.onPick = () => {
      if (voyage.picks.length > 0 || voyage.wandered) voyage.suggested = null;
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
    translate: update,
    done: () => played >= ENOUGH,
  };
}
