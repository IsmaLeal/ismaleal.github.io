/* Stage 2 · the rule fails. The car changes speed, so the graph of its position against t is a
   curve. At the moment NOW the speedometer gives a speed, and the rule of three a straight line
   from there. The reader predicts with that line an hour ahead, then a minute, then a second:
   each time the graph is enlarged around the present, the car drives, and the miss is what is
   left between the line and the curve. The shorter the time, the smaller the miss.

   The first prediction is the reader's own, as in stage 1: a ghost of the car is dragged up the
   road to where the car will be in an hour, and a line on the graph goes from the present to the
   ghost. At the speed of now that is the mark of 100 km: a ghost let go near it goes to it, and
   the line is then the curve, extended straight. The other two the page makes, with the same
   rule; each is written in the corner of the graph, as at school.

   Enlarging is seen as such: a frame marks the piece of the graph that is going to fill it, and
   grows; the line and the curve already drawn stay on screen and are enlarged with it.

   Inside this file times are in hours from NOW and positions in km from where the car is at
   NOW, so that enlarging the graph is dividing the numbers of its range. */
import { TAU, clamp, mix, smoothStep } from '../math.js';
import { byId, createLead, createParts, pointerPosition, setVisible, tell } from '../dom.js';
import { COLOR, GUESS, REAL, big, clear, openCanvas, pencilLine, pulseAt, stroke } from '../draw.js';
import { CAR_LENGTH, NOW, SPEED_NOW, drawSpeedometer, positionAt, speedAt } from '../car.js';
import { drawCarAt, drawRoad, drawRuleOfThree, drawTimeAxis, placePlot, rangeBetween, roadMarks } from '../plot.js';
import { t } from '../i18n.js';

const placeAt = (hours) => positionAt(NOW + hours) - positionAt(NOW);

/* The three predictions: how far ahead in hours, the name of the button, the mark on the axis. */
const HORIZONS = [
  { ahead: 1, key: 'hour', tick: '1 h' },
  { ahead: 1 / 60, key: 'minute', tick: '1 min' },
  { ahead: 1 / 3600, key: 'second', tick: '1 s' },
];
/* What the graph shows for each: the whole trip for the hour; for the others the prediction and
   a little of the past, which is the same picture divided by 60 and by 3600. */
const BEHIND = 0.35, BEYOND = 1.1;     // in times the time ahead
const RANGES = HORIZONS.map(({ ahead }, index) => ({
  t: [index === 0 ? -NOW : -BEHIND * ahead, BEYOND * ahead],
  x: [index === 0 ? placeAt(-NOW) : -BEHIND * SPEED_NOW * ahead, BEYOND * SPEED_NOW * ahead],
}));

const ARRIVE_SECONDS = 3;       // the drive up to NOW
const AIM_SECONDS = 1.2;        // drawing the line of the first prediction
const ZOOM_SECONDS = 3.2;       // enlarging the graph, the wait before it included
const WAIT = 0.25;              // the part of it in which the frame shows up and the graph is still
const DRIVE_SECONDS = 3;        // the drive to the end of a prediction
const CURVE_POINTS = 80;
const NEAR_RULE = 10;           // km: a ghost let go this near the place the rule gives goes to it
const GRAB_REACH = 50;          // px
const LOCK_SECONDS = 0.6;       // the line shines this long when the ghost has gone to its place

export default function setup() {
  const view = openCanvas('c2');
  const { ctx, element } = view;
  const line = byId('s2line');
  const goButton = byId('s2go');
  const horizonButtons = HORIZONS.map(({ key }) => byId('s2' + key));
  const lead = createLead('s2');

  let arrival = 0;              // the drive up to NOW, from 0 to 1
  let arriving = false;
  let selected = -1;            // the prediction on screen: an index of HORIZONS, or none yet
  let lastReached = false;      // has the reader ever selected the last prediction?
  const driven = [0, 0, 0];     // the drive of each prediction, from 0 to 1
  let driving = false;
  let aim = 1;                  // the graph going from `rangeFrom` to that of the selected prediction, from 0 to 1
  let rangeFrom = RANGES[0];
  let carFrom = 0;              // where the car was when the prediction was selected, in hours from NOW
  let lineReach = 0;            // how far the line of the rule of three has been drawn, in hours from NOW
  let curveReach = 0;           // how far the car has ever driven, in hours from NOW
  let guess = 0;                // km from the car: where the reader has put the ghost of the first prediction
  let dragged = false;          // has the reader moved that ghost?
  let astray = false;           // has the reader let it go away from the place the rule gives?
  let grabbed = null;           // px from the finger to the ghost, while dragging
  let locked = 0;               // seconds since the ghost went to its place; the line shines meanwhile
  let time = 0;

  const isZoom = () => selected >= 0 && rangeFrom.t[1] !== RANGES[selected].t[1];
  const wait = () => (isZoom() ? WAIT : 0);
  /* How much of the way to the selected prediction is done, from 0 to 1, once the wait is over. */
  const progress = () => smoothStep((aim - wait()) / (1 - wait()));
  const rangeNow = () => (selected < 0 ? RANGES[0] : rangeBetween(rangeFrom, RANGES[selected], progress()));
  /* The time of the car, in hours from NOW. During the wait it goes back to where the selected
     prediction left it. */
  function carHoursNow() {
    if (selected < 0) return (arrival - 1) * NOW;
    const target = HORIZONS[selected].ahead * driven[selected];
    return aim < wait() ? mix(carFrom, target, smoothStep(aim / wait())) : target;
  }
  const missOf = (index) => SPEED_NOW * HORIZONS[index].ahead - placeAt(HORIZONS[index].ahead);
  /* Is the reader aiming the first prediction? From NOW, until the ghost is at the place the rule gives. */
  const aiming = () => arrival === 1 && selected < 0;

  function update() {
    const moving = arriving || driving;
    const canGo = !moving && (arrival === 0 || (selected >= 0 && driven[selected] === 0));
    setVisible(goButton, canGo);
    let next;                   // the first prediction not seen yet, once the one before it has been
    horizonButtons.forEach((button, index) => {
      // the hour is the reader's own: its button comes once the ghost is in its place, to come back to it;
      // each of the others, once every longer one has been driven
      const open = arrival === 1 && selected >= 0 && driven.slice(0, index).every((drive) => drive === 1);
      setVisible(button, open);
      button.disabled = moving;
      button.setAttribute('aria-pressed', index === selected ? 'true' : 'false');
      if (open && driven[index] === 0 && index !== selected) next = button;
    });
    lead(canGo ? goButton : moving ? undefined : next);

    if (arrival < 1) tell(line, arriving ? 's2arriving' : 's2start');
    else if (selected < 0) tell(line, astray ? 's2astray' : 's2now', SPEED_NOW);
    // a prediction not driven yet: its rule, and while the car is not driving, what to press
    else if (driven[selected] < 1) {
      tell(line, (selected === 0 ? 's2hour' : 's2rule') + (driving ? 'Run' : ''), SPEED_NOW, t(HORIZONS[selected].key), SPEED_NOW * HORIZONS[selected].ahead);
    }
    else if (selected === HORIZONS.length - 1) tell(line, 's2last', missOf(selected));
    // once the reader has been at the shortest time, a longer one does not miss by "only" so much
    else if (lastReached) tell(line, 's2missed', t(HORIZONS[selected].key), missOf(selected));
    else tell(line, selected === 0 ? 's2brake' : 's2miss', missOf(selected), t(HORIZONS[selected + 1].key));
    parts();
  }

  /* The prediction with this index comes on screen; -1: none, and the reader aims the first one anew. */
  function select(index) {
    carFrom = carHoursNow();
    rangeFrom = rangeNow();
    selected = index;
    if (index === HORIZONS.length - 1) lastReached = true;
    aim = index < 0 ? 1 : 0;
    if (index < 0) {
      guess = 0;
      dragged = false;
      astray = false;
      grabbed = null;
      lineReach = 0;
      curveReach = 0;           // what the car drove after NOW is not known yet
    }
  }
  /* The parts: before the drive up to now; now; and for each prediction, asked and then driven. */
  const parts = createParts('s2', {
    canBack: () => arrival > 0,
    canOn: () => !(selected === HORIZONS.length - 1 && driven[selected] === 1),
    back() {
      if (selected >= 0 && driven[selected] > 0) driven[selected] = 0;
      else if (selected >= 0) select(selected - 1);
      else {
        arrival = 0;
        select(-1);
      }
      arriving = false;
      driving = false;
      update();
    },
    on() {
      if (arrival < 1) arrival = 1;
      else if (selected < 0) select(0);
      else if (driven[selected] < 1) driven[selected] = 1;
      else select(selected + 1);
      arriving = false;
      driving = false;
      update();
    },
    undo: {
      sign: () => JSON.stringify([arriving || arrival > 0, selected, driven.map((drive, index) => drive > 0 || (driving && index === selected)), selected < 0 && [guess, dragged, astray]]),
      keep: () => ({ arrival, arriving, selected, lastReached, driven, driving, aim, rangeFrom, carFrom, lineReach, curveReach, guess, dragged, astray }),
      restore(kept) {
        // another prediction that was on screen: the graph goes back to it as it came
        const zoomed = kept.selected >= 0 && kept.selected !== selected;
        const [range, car] = [rangeNow(), carHoursNow()];
        ({ arrival, arriving, selected, lastReached, driving, aim, rangeFrom, carFrom, lineReach, curveReach, guess, dragged, astray } = kept);
        kept.driven.forEach((drive, index) => { driven[index] = drive; });
        if (zoomed) [rangeFrom, carFrom, aim] = [range, car, 0];
        grabbed = null;
        locked = LOCK_SECONDS;
        update();
      },
    },
  });
  goButton.addEventListener('click', () => {
    if (arrival === 0) arriving = true;
    else driving = true;
    update();
  });
  horizonButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (index === selected) return;
      select(index);
      update();
    });
  });

  /* ---------- dragging the ghost of the first prediction ---------- */

  function moveGhost(y) {
    guess = clamp(placePlot(view, RANGES[0]).kmAt(y), 0, RANGES[0].x[1]);
    dragged = true;
  }
  element.addEventListener('pointerdown', (event) => {
    if (!aiming() || arriving) return;
    const y = pointerPosition(element, event)[1];
    const ghostY = placePlot(view, RANGES[0]).py(guess);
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
      if (grabbed === null) return;
      grabbed = null;
      if (!aiming() || !dragged) return;
      const ruled = SPEED_NOW * HORIZONS[0].ahead;      // where the rule of three says
      if (Math.abs(guess - ruled) <= NEAR_RULE) {
        // the ghost goes to its place, and the prediction is made: the line is there already
        guess = ruled;
        select(0);
        aim = 1;
        locked = 0;
      } else astray = true;
      update();
    });
  }

  /* ---------- drawing ---------- */

  function advance(dt) {
    time += dt;
    locked += dt;
    if (arriving) {
      arrival = Math.min(1, arrival + dt / ARRIVE_SECONDS);
      arriving = arrival < 1;
      if (!arriving) update();
    }
    aim = Math.min(1, aim + dt / (isZoom() ? ZOOM_SECONDS : AIM_SECONDS));
    if (driving) {
      driven[selected] = Math.min(1, driven[selected] + dt / DRIVE_SECONDS);
      driving = driven[selected] < 1;
      if (!driving) update();
    }
  }

  function drawCurve(plot, from, to, alpha = 1) {
    if (to <= from) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(plot.left, 0, view.width, plot.bottom);    // what the graph leaves behind as it grows is not drawn
    ctx.clip();
    stroke(ctx, { color: REAL, width: 3, cap: 'round', join: 'round', alpha }, () => {
      for (let i = 0; i <= CURVE_POINTS; i++) {
        const hours = mix(from, to, i / CURVE_POINTS);
        ctx.lineTo(plot.px(hours), plot.py(placeAt(hours)));
      }
    });
    ctx.restore();
  }

  /* The piece of the graph that fills it after being enlarged (or filled it before being
     reduced), as a frame that grows with the graph and fades as it reaches its edges. */
  function drawZoomFrame(plot) {
    if (!isZoom() || aim === 1) return;
    const target = RANGES[selected];
    const piece = target.t[1] < rangeFrom.t[1] ? target : rangeFrom;
    const shown = Math.min(1, aim / (0.5 * WAIT)) * Math.min(1, (1 - aim) / 0.12);
    const left = Math.max(plot.px(piece.t[0]), plot.left);
    const bottom = Math.min(plot.py(piece.x[0]), plot.bottom);
    const right = plot.px(piece.t[1]);
    const top = plot.py(piece.x[1]);
    stroke(ctx, { color: COLOR.ink, width: 1.5, alpha: 0.9 * shown }, () => {
      ctx.rect(left, top, right - left, bottom - top);
    });
    if (aim < WAIT) {
      // a ring that closes on the frame while the graph is still: this is where to look
      const closing = smoothStep(aim / WAIT);
      const radius = mix(70, Math.hypot(right - left, bottom - top) / 2 + 4, closing);
      stroke(ctx, { color: COLOR.ink, width: 1.5, alpha: 0.7 * closing }, () => {
        ctx.arc((left + right) / 2, (top + bottom) / 2, radius, 0, 2 * Math.PI);
      });
    }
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

  /* The rule of three of the moment, in the corner of the graph: the time ahead, and how far the
     ghost is from the car. While the reader aims, the km follow the ghost. */
  function drawRule(plot) {
    if (arrival < 1 || arriving || (selected >= 0 && isZoom() && aim < 1)) return;
    const ahead = HORIZONS[Math.max(0, selected)].ahead;
    const km = selected < 0 ? guess : SPEED_NOW * ahead;
    drawRuleOfThree(ctx, plot, [{
      from: HORIZONS[Math.max(0, selected)].tick,
      to: selected < 0 && !dragged ? '?' : t('distance')(selected < 0 ? Math.round(km) : km),
      color: GUESS,
    }]);
  }

  function draw(dt) {
    advance(dt);
    clear(view);
    const range = rangeNow();
    const plot = placePlot(view, range);
    const horizon = HORIZONS[selected];
    const carHours = carHoursNow();
    // where the ghost car of the selected prediction is, in hours from NOW
    const ghostHours = selected < 0 ? 0 : horizon.ahead * (driven[selected] > 0 ? 1 : progress());
    lineReach = Math.max(lineReach, ghostHours);
    curveReach = Math.max(curveReach, carHours);

    drawRoad(ctx, plot, roadMarks(range.x));
    const ticks = [];
    if (arrival === 1) ticks.push({ t: 0, text: t('now') });
    if (aiming() && !arriving) ticks.push({ t: HORIZONS[0].ahead, text: HORIZONS[0].tick, color: GUESS });
    // the marks of the longer predictions already seen leave by the right as the graph is enlarged
    HORIZONS.forEach(({ ahead, tick }, index) => {
      const seen = index === selected || (index < selected && driven[index] === 1);
      const clearOfNow = plot.px(ahead) - plot.px(0) > big(48);      // or its words would lie on those of "now"
      if (seen && ahead <= range.t[1] && clearOfNow) ticks.push({ t: ahead, text: tick, color: GUESS });
    });
    drawTimeAxis(ctx, plot, ticks);

    // the line of the rule of three is one and the same for every prediction
    const lineEnd = Math.min(lineReach, range.t[1]);
    if (lineEnd > 0) {
      stroke(ctx, { color: GUESS, width: 2, dash: [6, 5], cap: 'round' }, () => {
        ctx.moveTo(plot.px(0), plot.py(0));
        ctx.lineTo(plot.px(lineEnd), plot.py(SPEED_NOW * lineEnd));
      });
      if (selected === 0 && locked < LOCK_SECONDS) {
        // the ghost has just gone to its place: the line shines, whole, and fades
        stroke(ctx, { color: GUESS, width: 5, cap: 'round', alpha: 0.8 * (1 - locked / LOCK_SECONDS) }, () => {
          ctx.moveTo(plot.px(0), plot.py(0));
          ctx.lineTo(plot.px(lineEnd), plot.py(SPEED_NOW * lineEnd));
        });
      }
    }
    const first = HORIZONS[0].ahead;
    if (aiming() && !arriving) {
      // the reader's own line: from the present to the ghost, an hour ahead
      pencilLine(ctx, plot.px(first), plot.bottom, plot.px(first), plot.top, GUESS, 0.7);
      stroke(ctx, { color: GUESS, width: 2, dash: [6, 5], cap: 'round' }, () => {
        ctx.moveTo(plot.px(0), plot.py(0));
        ctx.lineTo(plot.px(first), plot.py(guess));
      });
    }
    // what the car drove in an earlier prediction stays, fainter, ahead of the car
    drawCurve(plot, Math.max(0, carHours), Math.min(curveReach, range.t[1]), 0.3);
    drawCurve(plot, Math.max(-NOW, range.t[0]), carHours);
    HORIZONS.forEach(({ ahead }, index) => {
      if (driven[index] < 1 || ahead > range.t[1] || (index !== selected && aim === 1)) return;
      // the miss: from where the car got to, to where the line said
      stroke(ctx, { color: GUESS, width: 5, alpha: index === selected ? 1 : 0.5 }, () => {
        ctx.moveTo(plot.px(ahead), plot.py(placeAt(ahead)));
        ctx.lineTo(plot.px(ahead), plot.py(SPEED_NOW * ahead));
      });
    });
    drawZoomFrame(plot);
    drawCarAt(ctx, plot, placeAt(carHours), carHours, REAL);
    if (horizon) drawCarAt(ctx, plot, SPEED_NOW * ghostHours, ghostHours, GUESS, true);
    if (aiming() && !arriving) {
      drawCarAt(ctx, plot, guess, first, GUESS, true);
      if (!dragged) drawDragHint(plot);
    }
    drawRule(plot);

    const radius = clamp(0.2 * Math.min(plot.right - plot.left, plot.bottom - plot.top), 36, 92);
    // under the curve, at the right, where nothing else is ever drawn
    drawSpeedometer(ctx, plot.right - radius - 6, plot.bottom - 0.55 * radius - 2 * big(Math.max(14, radius / (3.4 * big(1)))) - 6, radius, speedAt(NOW + carHours));
  }

  update();
  return { draw, translate: update, done: () => driven[2] === 1, guided: () => !lastReached };
}
