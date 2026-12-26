/* Stage b · spreading and reacting, seen so close that the balls can be counted (../worlds/balls.js).
   Step 0: only spreading. Step 1: only reacting: nobody moves. Step 2: both at once, and the gold advances. */
import { byId, createSteps, figureBox, setHighlighted, setVisible, showGuide } from '../dom.js';
import { t } from '../i18n.js';
import { clamp } from '../math.js';
import { createUndo } from '../undo.js';
import { createBalls } from '../worlds/balls.js';

const HANDFUL = [130, 110, 50];      // golden balls in a tap, at each step
const REACH = [0.08, 0.2, 0.08];     // how far from the finger they fall, in shorter sides of the box
const GREEN_SPACE = 480;             // px² of box for each green ball
const SEEN = [3.5, 1.6, 4];          // seconds after the first tap at which each step has shown its idea
/* The switches of the balls at each step: [moves, reacts]. */
const SWITCHES = [[true, false], [false, true], [true, true]];

export default function setup(skin) {
  const balls = createBalls();
  const again = byId('sbagain');
  let active = false;
  let seconds = 0;
  let sincePour = -1;                // seconds since the first tap of this step; -1 before it
  let laid = '';                     // the size of the box when it was last filled

  const steps = createSteps('sb', SWITCHES.length - 1, () => empty());

  const undo = createUndo('sb', {
    steps,
    take: () => ({ sincePour, laid, balls: balls.keep() }),
    put(kept) {
      ({ sincePour, laid } = kept);
      balls.putBack(kept.balls);
      skin.hold();
      showGuidance();
    },
  });

  function empty() {
    const [, , width, height] = figureBox('sb');
    laid = `${Math.round(width)} ${Math.round(height)}`;
    balls.start(width, height, steps.step === 0 ? 0 : Math.round((width * height) / GREEN_SPACE));
    [balls.moves, balls.reacts] = SWITCHES[steps.step];
    sincePour = -1;
    showGuidance();
  }

  function showGuidance() {
    const { step } = steps;
    const poured = sincePour >= 0;
    const seen = sincePour > SEEN[step];
    const last = step === SWITCHES.length - 1;
    showGuide('sb', `sbsee${step}${poured ? 'b' : ''}`, seen ? (last ? 'doGoOn' : 'doNext') : poured ? '' : `sbdo${step}`, seen ? `sbk${step}` : '');
    setHighlighted(steps.nextButton, seen);
    setVisible(again, poured);
  }

  byId('sb').querySelector('.play').addEventListener('pointerdown', (event) => {
    const [left, top, width, height] = figureBox('sb');
    const x = event.clientX - left;
    const y = event.clientY - top;
    if (event.button > 0 || x < 0 || y < 0 || x > width || y > height) return;
    undo.mark();
    balls.pour(x, y, HANDFUL[steps.step], REACH[steps.step] * clamp(Math.min(width, height), 260, 560));
    if (sincePour < 0) sincePour = 0;
    showGuidance();
  });
  again.addEventListener('click', () => {
    undo.mark();
    empty();
  });

  steps.goTo(0);
  return {
    enter() {
      active = true;
      skin.rest(true);
      undo.clear();
      empty();
    },
    leave() {
      active = false;
      skin.rest(false);
    },
    draw(dt) {
      if (!active) return;
      const [left, top, width, height] = figureBox('sb');
      if (!skin.held && sincePour < 0 && laid !== `${Math.round(width)} ${Math.round(height)}`) empty();
      seconds += dt;
      if (sincePour >= 0) sincePour += dt;
      balls.step(dt);

      const { marks } = skin;
      marks.save();
      marks.fillStyle = 'rgba(0, 18, 42, 0.75)';
      marks.strokeStyle = 'rgba(244, 239, 230, 0.55)';
      marks.lineWidth = 1.5;
      marks.beginPath();
      marks.roundRect(left - 6, top - 6, width + 12, height + 12, 10);
      marks.fill();
      marks.stroke();
      marks.clip();
      balls.draw(marks, left, top, clamp(width / 200, 2.6, 4));
      marks.restore();
      if (sincePour < 0) {
        const corner = steps.step === 2;
        skin.callOut(left + width * (corner ? 0.2 : 0.5), top + height * (corner ? 0.25 : 0.45), t('sbon'), seconds);
      }
      showGuidance();
    },
    translate: showGuidance,
    done: () => steps.step === SWITCHES.length - 1 && sincePour > SEEN[steps.step],
  };
}
