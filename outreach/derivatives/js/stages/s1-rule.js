/* Stage 1 · rule of three. A car drives at a constant speed; the graph of its position against t
   is a straight line. After the first hour the reader drags a ghost of the car along the road to
   where the car will be at a later hour; a faint line on the graph goes from the present to the
   ghost. Then the car drives there: the prediction was right if the faint line was the straight
   line, extended. A miss is drawn, from the ghost to the car, and said in km: the reader tries
   again. Meanwhile the rule of three is written as at school, in the corner of the graph:
   "1 h → 100 km" over "3 h → ?", and the "?" becomes the km of the ghost as the reader drags. */
import { TAU, clamp } from '../math.js';
import { byId, createLead, createParts, pointerPosition, setVisible, tell } from '../dom.js';
import { GUESS, REAL, clear, openCanvas, pencilLine, pulseAt, stroke } from '../draw.js';
import { CAR_LENGTH } from '../car.js';
import { drawCarAt, drawRoad, drawRuleOfThree, drawTimeAxis, placePlot } from '../plot.js';

const SPEED = 100;              // km/h
const WATCHED = 1;              // hours the car is watched before the reader predicts
const ASKED = 3;                // the hour the reader predicts
const RANGE = { t: [0, 3.4], x: [0, 400] };
const MARKS = [100, 200, 300, 400].map((km) => ({ km, text: `${km} km` }));
const NEAR = 15;                // km: a prediction this close to the car is a hit
const HOURS_PER_SECOND = 0.6;   // how fast the hours pass on screen
const GRAB_REACH = 50;          // px
const SHINE_SECONDS = 0.9;      // the straight line shines this long when the prediction is right

export default function setup() {
  const view = openCanvas('c1');
  const { ctx, element } = view;
  const line = byId('s1line');
  const goButton = byId('s1go');
  const againButton = byId('s1again');
  const lead = createLead('s1');

  /* parked → watching → predicting → driving → hit, or miss and predicting again */
  let phase = 'parked';
  let hours = 0;                // the time of the car
  let guess = SPEED * WATCHED;  // km: where the ghost is
  let dragged = false;          // has the reader moved the ghost?
  let grabbed = null;           // px from the finger to the ghost, while dragging
  let shining = SHINE_SECONDS;  // seconds since the prediction was right
  let time = 0;

  function update() {
    if (phase === 'parked') tell(line, 's1parked');
    else if (phase === 'watching') tell(line, 's1watching');
    else if (phase === 'hit') tell(line, 's1hit');
    else if (phase === 'miss') tell(line, 's1miss', Math.round(Math.abs(guess - SPEED * ASKED)));
    else if (phase === 'driving') tell(line, 's1driving');
    else tell(line, dragged ? 's1check' : 's1ask', `${ASKED} h`);
    const canGo = phase === 'parked' || (phase === 'predicting' && dragged);
    setVisible(goButton, canGo);
    setVisible(againButton, phase === 'miss');
    lead(canGo ? goButton : phase === 'miss' ? againButton : undefined);
    parts();
  }
  /* The parts: the car parked, the question, the answer. */
  const asked = () => phase === 'watching' || phase === 'predicting';
  const parts = createParts('s1', {
    canBack: () => phase !== 'parked',
    canOn: () => phase === 'parked' || asked(),
    back() {
      if (asked()) {
        phase = 'parked';
        hours = 0;
        guess = SPEED * WATCHED;
        dragged = false;
      } else {
        phase = 'predicting';
        hours = WATCHED;
        if (!dragged) guess = SPEED * WATCHED;      // the answer was given without the reader: the ghost goes back
      }
      update();
    },
    on() {
      if (phase === 'parked' || phase === 'watching') {
        phase = 'predicting';
        hours = WATCHED;
      } else {
        // the answer, with the ghost at the right place if the reader has not moved it
        if (!dragged) guess = SPEED * ASKED;
        hours = ASKED;
        arrive();
      }
      update();
    },
    undo: {
      sign: () => JSON.stringify([phase === 'watching' ? 'predicting' : phase === 'driving' || phase === 'miss' ? 'hit' : phase, dragged, phase === 'predicting' && dragged && guess]),
      keep: () => ({ phase, hours, guess, dragged }),
      restore(kept) {
        ({ phase, hours, guess, dragged } = kept);
        grabbed = null;
        shining = SHINE_SECONDS;
        update();
      },
    },
  });
  /* The car is where it was asked for: a ghost near enough is a hit, and goes to the car. */
  function arrive() {
    phase = Math.abs(guess - SPEED * ASKED) <= NEAR ? 'hit' : 'miss';
    if (phase === 'hit') {
      guess = SPEED * ASKED;
      shining = 0;
    }
  }

  goButton.addEventListener('click', () => {
    phase = phase === 'parked' ? 'watching' : 'driving';
    update();
  });
  againButton.addEventListener('click', () => {
    phase = 'predicting';
    hours = WATCHED;
    dragged = false;            // the ghost stays where it was, to be moved again
    update();
  });

  /* ---------- dragging the ghost ---------- */

  const plotNow = () => placePlot(view, RANGE);

  function moveGhost(y) {
    guess = clamp(plotNow().kmAt(y), RANGE.x[0], RANGE.x[1]);
    if (!dragged) {
      dragged = true;
      update();
    }
  }
  element.addEventListener('pointerdown', (event) => {
    if (phase !== 'predicting') return;
    const y = pointerPosition(element, event)[1];
    const ghostY = plotNow().py(guess);
    // near the ghost the drag is relative; anywhere else the ghost comes to the height of the finger
    grabbed = Math.abs(y - ghostY) < GRAB_REACH ? ghostY - y : 0;
    element.setPointerCapture?.(event.pointerId);
    if (grabbed === 0) moveGhost(y);
  });
  element.addEventListener('pointermove', (event) => {
    if (grabbed === null) return;
    moveGhost(pointerPosition(element, event)[1] + grabbed);
  });
  for (const end of ['pointerup', 'pointercancel']) {
    element.addEventListener(end, () => {
      grabbed = null;
    });
  }

  /* ---------- drawing ---------- */

  function advance(dt) {
    if (phase !== 'watching' && phase !== 'driving') return;
    const until = phase === 'watching' ? WATCHED : ASKED;
    hours = Math.min(until, hours + HOURS_PER_SECOND * dt);
    if (hours < until) return;
    if (phase === 'watching') phase = 'predicting';
    else arrive();
    update();
  }

  /* A ring that pulses around the ghost and an arrow up the road: drag me. */
  function drawDragHint(plot) {
    const y = plot.py(guess);
    const beat = pulseAt(time);
    stroke(ctx, { color: GUESS, width: 2, alpha: 0.95 - 0.5 * beat }, () => {
      ctx.arc(plot.road, y, CAR_LENGTH / 2 + 5 + 5 * beat, 0, TAU);
    });
    const tip = y - CAR_LENGTH / 2 - 26 - 6 * beat;
    stroke(ctx, { color: GUESS, width: 2.4, cap: 'round', join: 'round' }, () => {
      ctx.moveTo(plot.road - 7, tip + 8);
      ctx.lineTo(plot.road, tip);
      ctx.lineTo(plot.road + 7, tip + 8);
    });
  }

  function draw(dt) {
    time += dt;
    shining += dt;
    advance(dt);
    clear(view);
    const plot = plotNow();
    const asking = phase !== 'parked' && phase !== 'watching';
    drawRoad(ctx, plot, MARKS);
    drawTimeAxis(ctx, plot, [1, 2, 3].map((hour) => ({
      t: hour, text: `${hour} h`, color: asking && hour === ASKED ? GUESS : undefined,
    })));

    if (asking) {
      pencilLine(ctx, plot.px(ASKED), plot.bottom, plot.px(ASKED), plot.top, GUESS, 0.7);
      stroke(ctx, { color: GUESS, width: 2, dash: [6, 5], cap: 'round' }, () => {
        ctx.moveTo(plot.px(WATCHED), plot.py(SPEED * WATCHED));
        ctx.lineTo(plot.px(ASKED), plot.py(guess));
      });
    }
    stroke(ctx, { color: REAL, width: 3, cap: 'round' }, () => {
      ctx.moveTo(plot.px(0), plot.py(0));
      ctx.lineTo(plot.px(hours), plot.py(SPEED * hours));
    });
    if (phase === 'hit' && shining < SHINE_SECONDS) {
      // right: the straight line, whole, shines and fades
      stroke(ctx, { color: REAL, width: 9, cap: 'round', alpha: 0.7 * (1 - shining / SHINE_SECONDS) }, () => {
        ctx.moveTo(plot.px(0), plot.py(0));
        ctx.lineTo(plot.px(ASKED), plot.py(SPEED * ASKED));
      });
    }
    if (phase === 'miss') {
      // the miss: from where the reader said, to where the car is
      stroke(ctx, { color: GUESS, width: 5 }, () => {
        ctx.moveTo(plot.px(ASKED), plot.py(guess));
        ctx.lineTo(plot.px(ASKED), plot.py(SPEED * ASKED));
      });
    }
    drawCarAt(ctx, plot, SPEED * hours, hours, REAL);
    if (asking) drawCarAt(ctx, plot, guess, ASKED, GUESS, true);
    if (asking) {
      drawRuleOfThree(ctx, plot, [
        { from: `${WATCHED} h`, to: `${SPEED * WATCHED} km`, color: REAL },
        { from: `${ASKED} h`, to: phase === 'hit' ? `${SPEED * ASKED} km` : dragged ? `${Math.round(guess)} km` : '?', color: GUESS },
      ]);
    }
    if (phase === 'predicting' && !dragged) drawDragHint(plot);
  }

  update();
  return {
    draw,
    translate: update,
    done: () => phase === 'hit',
    guided: () => phase === 'parked' || phase === 'watching',    // the last part is the prediction
  };
}
