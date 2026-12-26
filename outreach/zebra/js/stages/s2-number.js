/* Stage 2 · one number. A slider moves along a strip of the patterns it gives; the number it
   changes is how fast the golden substance fades (`kill` in ../recipe.js), and the picture
   turns into the pattern under the knob. A touch on the picture is a drop. A button empties
   the picture: the reader then puts the first drop wherever they like, and watches what the
   number chosen makes of it.
   On the whole screen (createFullView in ../dom.js) a panel gives the rest to play with: the other
   numbers of the model (FEED and SPREAD_V), the size of the pattern, the speed, a rain of drops
   and the look. Leaving the whole screen puts them all back as they were. A dashed button of the
   panel opens the optional maths (s2-maths.js), which take its place until they are closed.
   A small button takes back what the reader has done (../undo.js); on the whole screen, only what was done there:
   leaving it is a way back too. */
import { byId, createFullView, figureBox, setHighlighted, showGuide } from '../dom.js';
import { t } from '../i18n.js';
import { FEED, SPREAD_U, SPREAD_V } from '../recipe.js';
import { LOOKS } from '../skin.js';
import { createUndo } from '../undo.js';
import setupMaths from './s2-maths.js';

/* The pattern that each value of the slider gives, seen in the model: [up to this value, caption]. */
const PATTERNS = [[0.0578, 's2holes'], [0.0597, 's2maze'], [0.0618, 's2stripes'], [Infinity, 's2dots']];

/* The looks of stage 3, over the whole screen: no silhouette, the ground of the body everywhere. */
const PAGE_LOOKS = [
  LOOKS.gold,
  { ...LOOKS.fish, shapeAmount: 0 },
  { ...LOOKS.zebra, shapeAmount: 0 },
  { ...LOOKS.finger, shapeAmount: 0 },
];

export default function setup(skin) {
  const slider = byId('s2kill');
  const clearButton = byId('s2clear');
  const fullButton = byId('s2full');
  const knobs = {
    feed: byId('s2feed'),
    ratio: byId('s2ratio'),          // the spread of U over the spread of V
    size: byId('s2size'),            // the stripe distance, over the one that fills the screen
    speed: byId('s2speed'),
    rain: byId('s2rain'),            // drops per second
  };
  const lookButton = byId('s2look');
  const resetButton = byId('s2reset');
  const starting = Object.fromEntries(Object.entries(knobs).map(([name, knob]) => [name, knob.value]));
  let active = false;
  let moved = false;
  const ends = { low: false, high: false };     // has the knob been at each end of the strip?
  let beenFull = false;     // the reader has been on the whole screen
  let empty = false;        // the reader has emptied the picture and not touched it since
  let seconds = 0;          // since the picture was emptied
  let lookIndex = 0;
  let rainOwed = 0;         // drops
  let sinceSow = 0;         // seconds since drops fell by themselves
  let dead = false;         // the gold has gone out everywhere by itself (not by "clear all")

  // where the sliders are: they move by themselves, before the page is told
  const places = () => Object.fromEntries(Object.entries({ kill: slider, ...knobs }).map(([name, knob]) => [name, knob.value]));
  let placed = places();
  const take = () => ({ moved, ends: { ...ends }, beenFull, empty, seconds, lookIndex, rainOwed, sinceSow, dead, placed, picture: skin.keep() });
  function put({ picture, ...kept }) {
    Object.assign(ends, kept.ends);
    ({ moved, beenFull, empty, seconds, lookIndex, rainOwed, sinceSow, dead, placed } = kept);
    for (const [name, knob] of Object.entries({ kill: slider, ...knobs })) knob.value = placed[name];
    if (!skin.putBack(picture)) apply();
    showGuidance();
  }
  const drop = ({ picture }) => skin.forget(picture);
  const undo = createUndo('s2', {
    take, put, drop,
    words: () => ['s2cap', 's2do', 's2key', 's2look'].map((id) => byId(id).textContent).join('|'),
  });

  const fullView = createFullView('s2', fullButton, (full) => {
    beenFull = true;
    if (full) undo.enter();
    else {
      maths.close();
      putBack();
      undo.leave();
    }
    showGuidance();
  });
  // the maths take the place of the strip and the panel (class "reading" on the stage, see ../zebra.css)
  const maths = setupMaths({ feed: knobs.feed, kill: slider, ratio: knobs.ratio }, (open) => {
    byId('s2').classList.toggle('reading', open);
  }, {
    // the last step of the maths moves this picture too: what is taken back there is taken back here
    keep: () => ({ count: undo.count, state: take() }),
    putBack({ count, state }) {
      put(state);
      undo.cutTo(count);
    },
    drop: ({ state }) => drop(state),
  });
  byId('s2maths').addEventListener('click', () => maths.open());

  const kill = () => Number(slider.value);
  const isFull = () => fullView.full;

  /* The numbers of the panel, to the picture. */
  function apply() {
    if (!active) return;
    skin.show({
      kill: kill(),
      feed: Number(knobs.feed.value),
      spreadV: SPREAD_U / Number(knobs.ratio.value),
      stripe: skin.wideStripe * Number(knobs.size.value),
      look: PAGE_LOOKS[lookIndex],
    });
    skin.setSpeed(Number(knobs.speed.value));
  }

  /* The panel as at the start. */
  function putBack() {
    for (const [name, knob] of Object.entries(knobs)) knob.value = starting[name];
    placed = places();
    lookIndex = 0;
    apply();
  }

  /* The strip, and the captions of its patterns, are of the starting numbers. */
  const onStrip = () => Math.abs(Number(knobs.feed.value) - FEED) < 1e-6
    && Math.abs(SPREAD_U / Number(knobs.ratio.value) - SPREAD_V) < 1e-4;

  /* What the picture shows, what to do and the key idea; the two lines stay on the whole screen. */
  function showGuidance() {
    let see = moved ? PATTERNS.find(([upTo]) => kill() < upTo)[1] : 's2c0';
    let todo = !moved ? 's2do0' : !ends.low && !ends.high ? 's2do1' : !ends.low || !ends.high ? 's2do1b' : beenFull ? 'doGoOn' : 's2do2';
    if (isFull()) todo = 's2dofull';
    if (!onStrip()) see = 's2k';
    if (empty) [see, todo] = ['s2cempty', 's2doempty'];
    if (dead) [see, todo] = ['s2dead', 's2dodead'];
    showGuide('s2', see, todo, moved ? 's2k' : '');
    setHighlighted(slider, !moved);
    setHighlighted(fullButton, moved && ends.low && ends.high && !beenFull);
    slider.setAttribute('aria-label', t('s2knob'));
    for (const [name, knob] of Object.entries(knobs)) knob.setAttribute('aria-label', t(`s2${name}`));
    lookButton.textContent = t('s2look')(t('s2looks')[lookIndex]);
    slider.classList.toggle('other', !onStrip());      // with other numbers, the strip fades
  }

  slider.addEventListener('input', () => {
    undo.mark();
    placed = places();
    moved = true;
    if (kill() < PATTERNS[0][0]) ends.low = true;
    if (kill() > PATTERNS[2][0]) ends.high = true;
    apply();
    showGuidance();
  });
  for (const knob of Object.values(knobs)) {
    knob.addEventListener('input', () => {
      undo.mark();
      placed = places();
      apply();
      showGuidance();
    });
  }
  lookButton.addEventListener('click', () => {
    undo.mark();
    lookIndex = (lookIndex + 1) % PAGE_LOOKS.length;
    apply();
    showGuidance();
  });
  resetButton.addEventListener('click', () => {
    undo.mark();
    putBack();
    showGuidance();
  });
  clearButton.addEventListener('click', () => {
    if (!active) return;
    undo.mark();
    skin.sow(0);      // no drops still to come from the arrival at the stage
    skin.wipe();
    empty = true;
    seconds = 0;
    showGuidance();
  });
  skin.listen(byId('s2').querySelector('.play'), () => 'drop', () => {
    if (!empty) return;
    empty = false;
    showGuidance();
  }, () => undo.mark());

  showGuidance();
  return {
    enter() {
      active = true;
      skin.show({ kill: kill(), stripe: skin.wideStripe, look: LOOKS.gold, shape: null });
      apply();
      skin.sow(6);
      // the drops just asked for fill the picture again
      empty = false;
      showGuidance();
    },
    leave() {
      fullView.leave();
      active = false;
      skin.show({ feed: FEED, spreadV: SPREAD_V });
      skin.setSpeed(1);
    },
    draw(dt) {
      if (!active) return;
      maths.draw(dt);
      // the rain: drops at random places clear of the controls
      rainOwed += Number(knobs.rain.value) * dt;
      for (let tries = 0; rainOwed >= 1 && tries < 20; tries++) {
        const x = Math.random() * skin.width;
        const y = Math.random() * skin.height;
        if (!skin.isClear(x, y, 12)) continue;
        skin.drop(x, y);
        rainOwed -= 1;
        if (empty) {
          empty = false;
          showGuidance();
        }
      }
      rainOwed = Math.min(rainOwed, 1);
      // the gold may go out everywhere with some numbers: v = 0 then stays, even if the numbers
      // come back, until new drops are put in
      let nowDead = !empty && skin.goldShare() < 0.001;
      if (nowDead && !isFull()) {
        // every number of the strip has its pattern: if a sudden change has put it out, new drops fall.
        // goldShare() may still tell the old share for half a second, so the drops are asked for once
        if (sinceSow > 2) {
          skin.sow(8);
          sinceSow = 0;
        }
        nowDead = false;
      }
      sinceSow += dt;
      if (nowDead !== dead) {
        dead = nowDead;
        showGuidance();
      }
      if ((!empty && !dead) || maths.isOpen) return;
      seconds += dt;
      const [left, top, width, height] = figureBox('s2');
      if (height > 110) skin.callOut(left + width / 2, top + height / 2 - 14, t('s2tap'), seconds);
    },
    translate() {
      showGuidance();
      maths.translate();
    },
    done: () => moved && ends.low && ends.high,
  };
}
