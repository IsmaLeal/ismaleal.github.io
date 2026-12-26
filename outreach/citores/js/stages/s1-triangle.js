/* Stage 1 · the Summer Triangle: two pairs of stars. The reader touches a pair, says who is closer
   to whom, and leaves the Earth to see it.
     step 0   Vega and Deneb look like neighbours: Deneb is more than fifty times farther away
     step 1   Vega and Altair look farther apart: they are the neighbours */
import { byId, createSteps, setVisible, showKeyIdea } from '../dom.js';
import { openCanvas, clear } from '../draw.js';
import { t } from '../i18n.js';
import { loadStars } from '../stars.js';
import { createVoyage } from '../voyage.js';

const PAIRS = [['Vega', 'Deneb'], ['Vega', 'Altair']];

export default function setup() {
  const view = openCanvas('c1');
  const key = byId('s1key');
  const themButton = byId('s1them');
  const meButton = byId('s1me');

  let stars = null;
  let voyage = null;
  let failed = false;
  let guess = null;         // 'them' or 'me', once the reader has answered
  let finished = false;

  const steps = createSteps('s1', PAIRS.length - 1, () => {
    guess = null;
    if (voyage) begin();
    update();
  });

  const pair = () => PAIRS[steps.step].map(stars.find);

  function begin() {
    if (voyage.place === 'ground') {
      voyage.pickUp();
      voyage.wanted = pair();
    } else {
      voyage.wanted = [];
      voyage.goBack();    // onReturn begins again
    }
  }

  function caption() {
    if (failed) return t('failed');
    if (!voyage) return t('loading');
    if (voyage.place === 'returning') return t('returning');
    if (voyage.place === 'leaving') return t('leaving');
    if (voyage.place === 'space') {
      const right = (guess === 'me') === stars.youAreCloser(...pair());
      return t(`s1c${steps.step}${right ? 'yes' : 'no'}`);
    }
    if (voyage.picks.length === 2) return t('who')(stars.angle(...pair()));
    if (voyage.picks.length === 1) {
      const [other] = pair().filter((i) => !voyage.picks.includes(i));
      return t('nowTouch')(stars.name(other));
    }
    return t(`s1c${steps.step}`);
  }

  function update() {
    const asking = Boolean(voyage) && voyage.place === 'ground' && voyage.picks.length === 2;
    const told = Boolean(voyage) && voyage.place === 'space';
    const last = steps.step === PAIRS.length - 1;
    setVisible(themButton, asking);
    setVisible(meButton, asking);
    if (asking) steps.lead(themButton, meButton);
    else if (told && !last) steps.lead(steps.nextButton);
    else steps.lead();
    if (told && last) finished = true;
    showKeyIdea(key, told ? `s1k${steps.step}` : '');
    steps.see(voyage && voyage.place !== 'ground' ? 'seeSpace' : 's1see');
    steps.say(caption(), Boolean(voyage) && voyage.place === 'ground');
  }

  function answer(choice) {
    steps.did();
    guess = choice;
    voyage.leave();
    update();
  }
  themButton.addEventListener('click', () => answer('them'));
  meButton.addEventListener('click', () => answer('me'));

  steps.undoes({
    get: () => ({ guess, finished, voyage: voyage?.keep() }),
    set(kept) {
      ({ guess, finished } = kept);
      voyage.putBack(kept.voyage);
      update();
    },
  });

  steps.goTo(0);
  loadStars().then((loaded) => {
    stars = loaded;
    voyage = createVoyage(view, byId('s1box'), stars);
    voyage.named = ['Vega', 'Deneb', 'Altair'].map(stars.find);
    voyage.lookAt(voyage.named, true);
    voyage.onPick = update;
    voyage.onDeed = steps.did;
    voyage.onArrive = update;
    voyage.onReturn = () => {
      begin();
      update();
    };
    begin();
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
    done: () => finished,
    guided: () => steps.guided && !failed,      // without the stars the next step cannot be reached
  };
}
