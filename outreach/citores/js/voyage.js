/* A voyage: the sky from the ground, two stars touched, and the way out of the Earth until the
   triangle you - star - star is seen from its side, at its true proportions. Stages 1 and 5 share it.

   On the ground the camera is where you are, at (0, 0, 0). Each star is where it really is, at its
   distance, but nobody can tell: from that point only its direction shows. The way out only moves
   the camera; not one star moves.

   createVoyage(view, box, stars) gives an object with
     what the stage sets:
       wanted         stars the reader is asked to touch (they pulse); empty: any star will do
       suggested      a star that pulses to say that stars can be touched, or null
       constellations the lines and the names of the sky (see constellations.js), or null
       named          stars whose name is shown on the ground
       canLook        may the reader look around? A drag on the ground turns the view, which glides
                      on a little when let go; two fingers or the wheel zoom, here and out there;
                      and with two stars touched, a third one starts another pair
       onPick()       called when a star has been touched or let go, or the view dragged away
       onArrive()     called at the end of the way out
       onReturn()     called at the end of the way back
       onDeed()       called when the reader has changed something: a star, the view, the zoom
       act(change)    does a change that the wheel brings (see createUndoing in dom.js)
       alone          the sky is all there is on the screen: no hints, and the wheel only zooms
     what the stage reads:
       picks          the stars touched, none to two
       wandered       has the reader dragged the view away since the last lookAt?
       place          'ground', 'leaving', 'space' or 'returning'
     what the stage calls:
       lookAt(group, cut, least)   turns the view to that group of stars; cut: at once; least: radians
                            of sky, at the least, from the middle to the edge
       lookTowards(directions, cut)   the same with directions, of length 1
       aim(forward, up)     follows a direction given from outside (the phone, see phone-sky.js):
                            the view turns towards it, smoothly, until two stars are touched.
                            A drag then turns the compass: onAimDrag(degrees), clockwise
       stopAiming()
       zoom(amount)         zooms smoothly: below 0 comes closer, above 0 goes away
       pickUp()             forgets the stars touched
       pick(star)           touches that star; with two touched, it is the first of another pair
       leave(), goBack()
       keep(), putBack(kept)   the stars touched, the view and the way out, as they are now and as they were
       draw(dt)
   box: the element of the page whose place on the canvas is free for the figure; the sky itself
   fills the whole canvas. */
import { CALM, TAU, clamp, mix, smoothStep } from './math.js';
import { pointerPosition } from './dom.js';
import { t } from './i18n.js';
import {
  COLOR, THEM, YOU, HEAD_FROM_MIDDLE, big, clear, dot as drawDot, label, labelWidth, lyingPerson,
  penStroke, pencilLine, pulseAt, stroke, touchMark,
} from './draw.js';
import {
  add, scale, dot, cross, normalize, turnLooking, turnAbout, combine, turnTowards, turnBetween,
  cameraAt, project, projectSegment, createStarPainter,
} from './space.js';
import { createLabelPlacer } from './constellations.js';

const NORTH = [0, 0, 1];
const HOME = [0, 0, 0];
const ACROSS = [1, 0, 0];         // the axes of the camera
const UPWARDS = [0, 1, 0];

const OUT_SECONDS = CALM ? 0.01 : 4.2;
const BACK_SECONDS = CALM ? 0.01 : 2.4;
const TURN_SECONDS = CALM ? 0.01 : 1.4;     // from one group of stars to another
const VERDICT_SECONDS = 0.7;                // the colour of the shortest side fades in
const SWAY = CALM ? 0 : 0.16;               // radians the view sways once out there, to show depth
const SWAY_SECONDS = 9;
const ORBIT = 0.008;                        // radians per px dragged
const ROAMING_RADIUS = 0.35;                // radians: the view opens to at least this once dragged
const ROAMING_PACE = 1.6;                   // per second: how quickly it opens
const AIM_PACE = 9;                         // per second: how quickly the view follows the phone
const GLIDE_LOSS = 4.5;                     // per second: how quickly the sky stops once let go
const GLIDE_LONGEST = 0.08;                 // s between the last move and letting go, for it to glide
const TAP = 8;                              // px a finger may move and still be tapping
const REACH = 34;                           // px from a star within which a tap finds it
const FAINT_COST = 3.5;                     // px a star seems farther from the tap per magnitude
const VIEW_MARGIN = 1.22;                   // room around a group of stars
const SMALLEST_RADIUS = 0.14;                // radians: a tiny group is seen with some sky around it
const LARGEST_RADIUS = 1;                   // and a huge one, without stretching the sky too much
const CLOSEST_RADIUS = 0.02;                // radians: how far the reader can zoom in, about one degree
const WIDEST_RADIUS = 0.95;                 // and out
const USUAL_RADII = [0.2, 0.4];             // between these the stars keep their size
const NEAREST = 0.12;                       // out there: of the distance from which the triangle fits
const FARTHEST = 8;
const WHOLE_SKY = 6000;                     // light years: from here nearly every star is in view
const ZOOM_PACE = 13;                       // per second: how quickly the view follows the wheel
const WHEEL_RESTS = 300;                    // ms without a turn of the wheel: the next one is another gesture
const PINCH_WANDERS = 60;                   // px two fingers may slide together without leaving the place
const ON_PICK = 26;                         // px from a star already touched: a tap there lets go of it
const SETTLES = 0.8;                        // seconds: the words over the figure have unfolded
const PERSON = 38;                          // px

const rectsOverlap = (a, b) => (
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]))
  * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])));

export function createVoyage(view, box, stars) {
  const { ctx, element } = view;
  const paintStars = createStarPainter(stars);
  const at = (i) => [stars.x[i], stars.y[i], stars.z[i]];
  const directionOf = (i) => scale(at(i), 1 / stars.distance[i]);

  const voyage = {
    wanted: [], suggested: null, constellations: null, named: [], canLook: false, alone: false,
    onPick() {}, onArrive() {}, onReturn() {}, onAimDrag() {}, onDeed() {}, act: (change) => change(),
    picks: [], place: 'ground', wandered: false,
  };

  let frame = null;            // where the box is on the canvas: { x, y, width, height }, eased
  let time = 0;
  let journey = 0;             // 0 on the ground, 1 out there
  let arrived = 0;             // seconds since the arrival
  let groundTurn = [0, 0, 0, 1];
  let viewRadius = 0.4;        // radians from the middle of the view to the edge of the frame
  let turning = null;          // { from, to, fromRadius, toRadius, u } while the view turns
  let spaceTurn = [0, 0, 0, 1];
  let triangle = null;         // see measureTriangle
  let orbited = false;         // has the reader turned the triangle yet?
  let swayFrom = 0;
  let zoomed = false;          // has the reader zoomed since the last lookAt?
  let zoomLeft = null;         // { amount, x, y }: what is still to be zoomed (see zoomSmoothly)
  let spaceZoom = 1;           // out there: the distance of the camera, 1 where the triangle fits
  let glide = null;            // [x, y], px per second, while the sky glides on after a drag
  let aimed = null;            // the turn that the phone asks for, while it aims (see aim)
  const placer = createLabelPlacer();
  let names = null;            // { kept, until }: just put back, those of then while the words over the figure unfold
  let spots = new Map();       // where each label was last put, so that it does not jump

  /* ---------- the figure's place on the canvas ---------- */

  function followBox(dt) {
    const canvasBox = element.getBoundingClientRect();
    const target = box.getBoundingClientRect();
    const place = {
      x: target.left - canvasBox.left, y: target.top - canvasBox.top,
      width: Math.max(80, target.width), height: Math.max(80, target.height),
    };
    const step = frame && !view.stale ? 1 - Math.exp(-dt * 7) : 1;
    view.stale = false;
    frame ??= place;
    for (const side of Object.keys(place)) frame[side] = mix(frame[side], place[side], step);
  }

  const focal = () => Math.min(frame.width, frame.height) / 2 / Math.tan(viewRadius);
  const isWide = () => frame.width > 1.1 * frame.height;

  /* ---------- the camera ---------- */

  /* The triangle you - star - star seen from its side: how the camera must be turned, where its
     middle is and how large it is. On a wide screen the stars are to your right; on an upright
     one, above you. */
  function measureTriangle() {
    const [a, b] = voyage.picks.map(at);
    let away = add(a, b);                       // from you towards the stars
    if (Math.hypot(...away) < 1e-6 * Math.hypot(...a)) away = a;
    away = normalize(away);
    let side = cross(a, b);
    if (Math.hypot(...side) < 1e-9 * Math.hypot(...a) * Math.hypot(...b)) side = cross(a, NORTH);
    const aside = normalize(cross(side, away));  // in the plane of the triangle, square to `away`
    const wide = isWide();
    // of the two sides it can be seen from, the one that needs the smaller turn
    const turns = [1, -1].map((sign) => {
      const up = wide ? scale(aside, sign) : away;
      const right = wide ? away : scale(aside, sign);
      return turnLooking(cross(up, right), up);
    });
    const ground = voyage.place === 'space' ? spaceTurn : groundTurn;
    const turn = turnBetween(ground, turns[0]) <= turnBetween(ground, turns[1]) ? turns[0] : turns[1];
    const along = [0, dot(a, away), dot(b, away)];
    const across = [0, dot(a, aside), dot(b, aside)];
    const middle = (values) => (Math.min(...values) + Math.max(...values)) / 2;
    const extent = (values) => Math.max(...values) - Math.min(...values);
    triangle = {
      turn, wide,
      middle: add(scale(away, middle(along)), scale(aside, middle(across))),
      length: extent(along), breadth: extent(across),
    };
  }

  /* How far from the triangle the camera ends up: where it fills the frame but for its labels. */
  function endDistance() {
    const roomX = Math.max(0.5 * frame.width, frame.width - big(190));
    const roomY = Math.max(0.5 * frame.height, frame.height - big(120));
    const [spanX, spanY] = triangle.wide
      ? [triangle.length, triangle.breadth] : [triangle.breadth, triangle.length];
    const pxPerLightYear = Math.min(roomX / Math.max(spanX, 1e-9), roomY / Math.max(spanY, 1e-9));
    return spaceZoom * focal() / pxPerLightYear;
  }

  function currentCamera() {
    const centerX = frame.x + frame.width / 2;
    const centerY = frame.y + frame.height / 2;
    if (journey === 0) return cameraAt(HOME, groundTurn, focal(), centerX, centerY);
    const u = smoothStep(journey);
    let end = spaceTurn;
    if (!orbited && voyage.place === 'space') {
      const sway = SWAY * smoothStep((time - swayFrom) / 3) * Math.sin(TAU * (time - swayFrom) / SWAY_SECONDS);
      end = combine(end, turnAbout(triangle.wide ? UPWARDS : ACROSS, sway));
    }
    const turn = turnTowards(groundTurn, end, u);
    const far = endDistance();
    const depth = Math.max(Math.hypot(...triangle.middle), 0.2 * far);
    // the camera looks at a point that goes from straight ahead of you to the middle of the triangle
    const ahead = scale(cameraAt(HOME, groundTurn, 1, 0, 0).forward, depth);
    const target = add(scale(ahead, 1 - u), scale(triangle.middle, u));
    const away = Math.exp(mix(Math.log(depth), Math.log(far), u));
    const { forward } = cameraAt(HOME, turn, 1, 0, 0);
    return cameraAt(add(target, scale(forward, -away)), turn, focal(), centerX, centerY);
  }

  /* ---------- what the stage asks for ---------- */

  voyage.lookAt = (group, cut, least) => voyage.lookTowards(group.map(directionOf), cut, least);

  voyage.lookTowards = (directions, cut = false, least = SMALLEST_RADIUS) => {
    voyage.wandered = false;
    zoomed = false;
    zoomLeft = null;
    glide = null;
    const middle = normalize(directions.reduce(add));
    const reach = Math.max(...directions.map((one) => Math.acos(clamp(dot(middle, one), -1, 1))));
    const radius = clamp(reach * VIEW_MARGIN, least, LARGEST_RADIUS);
    const turn = turnLooking(middle, NORTH);
    if (cut || CALM) {
      turning = null;
      groundTurn = turn;
      viewRadius = radius;
    } else {
      turning = { from: groundTurn, to: turn, fromRadius: viewRadius, toRadius: radius, u: 0 };
    }
  };

  voyage.aim = (forward, up) => {
    aimed = turnLooking(forward, up);
    voyage.wandered = true;
    turning = null;
    glide = null;
  };

  voyage.stopAiming = () => {
    aimed = null;
  };

  voyage.pick = (star) => {
    if (voyage.picks.includes(star)) return;
    if (voyage.picks.length === 2) voyage.picks = [star];
    else voyage.picks.push(star);
    voyage.onPick();
  };

  voyage.pickUp = () => {
    voyage.picks = [];
  };

  voyage.leave = () => {
    voyage.place = 'leaving';
    glide = null;
    zoomLeft = null;
    spaceZoom = 1;
    voyage.constellations?.takeAlong(voyage.picks);
    measureTriangle();
    spaceTurn = triangle.turn;
    orbited = false;
    spots = new Map();
  };

  voyage.goBack = () => {
    if (voyage.place === 'ground') return;
    voyage.place = 'returning';
    zoomLeft = null;
  };

  voyage.keep = () => {
    const { picks, place, wandered, suggested, wanted, named } = voyage;
    return {
      told: { picks, place, wandered, suggested, wanted, named },
      sky: voyage.constellations?.keep() ?? null,
      names: placer.keep(),
      sway: time - swayFrom,
      journey, arrived, groundTurn, viewRadius, turning, spaceTurn, triangle, orbited, zoomed, spaceZoom, spots,
    };
  };

  voyage.putBack = (kept) => {
    Object.assign(voyage, kept.told);
    if (kept.sky) voyage.constellations.putBack(kept.sky);
    ({
      journey, arrived, groundTurn, viewRadius, turning, spaceTurn, triangle, orbited, zoomed, spaceZoom, spots,
    } = kept);
    names = { kept: kept.names, until: time + SETTLES };
    view.stale = true;         // the frame goes to its place at once: on its way it could ask for another side of the triangle
    swayFrom = time - kept.sway;
    [glide, zoomLeft, press, pinch] = [null, null, null, null];
  };

  /* Turns the view as if the sky had been dragged that many px. */
  function dragSky(dx, dy) {
    if (aimed && voyage.picks.length < 2) {      // the phone decides where the view looks
      voyage.onAimDrag(-dx / focal() * 180 / Math.PI);
      return;
    }
    groundTurn = combine(groundTurn, combine(turnAbout(UPWARDS, dx / focal()), turnAbout(ACROSS, dy / focal())));
  }

  function travel(dt) {
    // towards the phone's direction, smoothly: the sensor trembles. With two stars touched the view
    // holds still, so that the reader can look at the pair and answer
    if (aimed && voyage.place === 'ground' && voyage.picks.length < 2) groundTurn = turnTowards(groundTurn, aimed, 1 - Math.exp(-AIM_PACE * dt));
    if (glide) {
      dragSky(glide[0] * dt, glide[1] * dt);
      glide = glide.map((speed) => speed * Math.exp(-GLIDE_LOSS * dt));
      if (Math.hypot(...glide) < 4) glide = null;
    }
    if (turning) {
      turning.u = Math.min(1, turning.u + dt / TURN_SECONDS);
      const u = smoothStep(turning.u);
      groundTurn = turnTowards(turning.from, turning.to, u);
      viewRadius = mix(turning.fromRadius, turning.toRadius, u);
      if (turning.u === 1) turning = null;
    }
    if (zoomLeft) {
      const part = zoomLeft.amount * (1 - Math.exp(-ZOOM_PACE * dt));
      zoomBy(Math.exp(part), zoomLeft.x, zoomLeft.y);
      zoomLeft.amount -= part;
      if (Math.abs(zoomLeft.amount) < 0.002) zoomLeft = null;
    }
    if (voyage.wandered && !zoomed && voyage.place === 'ground' && viewRadius < ROAMING_RADIUS) {
      viewRadius = mix(viewRadius, ROAMING_RADIUS, 1 - Math.exp(-ROAMING_PACE * dt));
    }
    if (voyage.place === 'leaving') {
      journey = Math.min(1, journey + dt / OUT_SECONDS);
      if (journey === 1) {
        voyage.place = 'space';
        arrived = 0;
        swayFrom = time;
        voyage.onArrive();
      }
    } else if (voyage.place === 'returning') {
      journey = Math.max(0, journey - dt / BACK_SECONDS);
      if (journey === 0) {
        voyage.place = 'ground';
        voyage.onReturn();
      }
    } else if (voyage.place === 'space') {
      arrived += dt;
      // the phone has been turned, or the window has changed shape
      if (triangle.wide !== isWide()) {
        measureTriangle();
        spaceTurn = triangle.turn;
      }
    }
  }

  /* ---------- fingers and mouse ---------- */

  let press = null;   // { x, y, lastX, lastY, dragging, speed, movedAt }

  function starAt(x, y) {
    const camera = currentCamera();
    const choices = voyage.wanted.length > 0 ? voyage.wanted : [...stars.distance.keys()];
    const reach = voyage.wanted.length > 0 ? 1.6 * REACH : REACH;
    let best = -1;
    let bestCost = Infinity;
    for (const i of choices) {
      if (voyage.picks.includes(i)) continue;
      const seen = project(camera, at(i));
      if (!seen) continue;
      const gap = Math.hypot(seen[0] - x, seen[1] - y);
      const cost = gap + FAINT_COST * stars.magnitude[i];
      if (gap < reach && cost < bestCost) {
        best = i;
        bestCost = cost;
      }
    }
    return best;
  }

  /* The star already touched on which the tap falls, unless this other one is nearer; or -1. */
  function pickAt(x, y, star) {
    const camera = currentCamera();
    const gapTo = (i) => {
      const seen = project(camera, at(i));
      return seen ? Math.hypot(seen[0] - x, seen[1] - y) : Infinity;
    };
    const gaps = voyage.picks.map(gapTo);
    const nearest = Math.min(...gaps);
    const isOther = star >= 0 && gapTo(star) < nearest;
    return nearest < ON_PICK && !isOther ? voyage.picks[gaps.indexOf(nearest)] : -1;
  }

  function tap(x, y) {
    if (voyage.place !== 'ground') return;
    const star = starAt(x, y);
    const picked = pickAt(x, y, star);
    if (picked >= 0) {
      voyage.onDeed();
      voyage.picks = voyage.picks.filter((i) => i !== picked);
      voyage.onPick();
      return;
    }
    // a third star lets go of the two before it, and is the first of another pair
    if (star >= 0 && (voyage.picks.length < 2 || voyage.canLook)) {
      voyage.onDeed();
      voyage.pick(star);
    }
  }

  function wander() {
    if (voyage.wandered) return;
    voyage.wandered = true;
    voyage.onPick();   // the stage has something new to say
  }

  const startPress = ([x, y], event, dragging) => {
    names = null;
    press = { x, y, lastX: x, lastY: y, dragging, speed: [0, 0], movedAt: event.timeStamp };
  };

  const fingers = new Map();   // where each finger is, by its pointerId
  let pinch = null;            // { gap, x, y, moved }: between two fingers, and the middle of the two

  function measurePinch() {
    const [[x0, y0], [x1, y1]] = [...fingers.values()];
    return { gap: Math.max(20, Math.hypot(x1 - x0, y1 - y0)), x: (x0 + x1) / 2, y: (y0 + y1) / 2, moved: 0 };
  }

  function followPinch() {
    const now = measurePinch();
    voyage.onDeed();
    zoomBy(pinch.gap / now.gap, now.x, now.y);
    if (voyage.place === 'ground') {
      const [dx, dy] = [now.x - pinch.x, now.y - pinch.y];
      dragSky(dx, dy);
      now.moved = pinch.moved + Math.hypot(dx, dy);
      if (now.moved > PINCH_WANDERS) wander();
    }
    pinch = now;
  }

  element.addEventListener('pointerdown', (event) => {
    const place = pointerPosition(element, event);
    if (!frame) followBox(0);        // touched before the first frame is drawn
    glide = null;
    element.setPointerCapture?.(event.pointerId);
    if (event.isPrimary) fingers.clear();
    fingers.set(event.pointerId, place);
    if (fingers.size === 1) {
      pinch = null;
      startPress(place, event, false);
    } else if (voyage.canLook && fingers.size === 2) {
      press = null;
      zoomLeft = null;
      pinch = measurePinch();
    }
  });
  element.addEventListener('pointermove', (event) => {
    if (!fingers.has(event.pointerId)) return;
    const [x, y] = pointerPosition(element, event);
    fingers.set(event.pointerId, [x, y]);
    if (pinch) {
      followPinch();
      return;
    }
    if (!press) return;
    if (!press.dragging && Math.hypot(x - press.x, y - press.y) < TAP) return;
    press.dragging = true;
    const dx = x - press.lastX;
    const dy = y - press.lastY;
    press.lastX = x;
    press.lastY = y;
    if (voyage.place === 'space') {
      orbited = true;
      voyage.onDeed();
      spaceTurn = combine(spaceTurn, combine(turnAbout(UPWARDS, -ORBIT * dx), turnAbout(ACROSS, -ORBIT * dy)));
    } else if (voyage.place === 'ground' && voyage.canLook) {
      turning = null;
      voyage.onDeed();
      wander();
      dragSky(dx, dy);
      const seconds = Math.max(0.004, (event.timeStamp - press.movedAt) / 1000);
      press.speed = [mix(press.speed[0], dx / seconds, 0.4), mix(press.speed[1], dy / seconds, 0.4)];
      press.movedAt = event.timeStamp;
    }
  });
  function liftFinger(event) {
    fingers.delete(event.pointerId);
    if (pinch) {
      pinch = fingers.size >= 2 ? measurePinch() : null;
      // the finger that stays goes on dragging, and is never a tap
      if (fingers.size === 1) startPress([...fingers.values()][0], event, true);
      return;
    }
    if (fingers.size > 0) return;
    const ended = press;
    press = null;
    if (!ended || event.type === 'pointercancel') return;
    if (!ended.dragging) {
      tap(ended.x, ended.y);
      return;
    }
    const isFlung = (event.timeStamp - ended.movedAt) / 1000 < GLIDE_LONGEST;
    if (isFlung && !CALM && voyage.place === 'ground' && voyage.canLook) glide = ended.speed;
  }
  element.addEventListener('pointerup', liftFinger);
  element.addEventListener('pointercancel', liftFinger);

  /* ---------- zoom ---------- */

  const isStill = () => voyage.place === 'ground' || voyage.place === 'space';

  /* What is seen becomes `factor` times as wide: less than 1 comes closer. On the ground the place
     of the sky under x, y stays there; out there the camera nears the triangle, or leaves it. */
  function zoomBy(factor, x, y) {
    if (voyage.place === 'space') {
      const far = endDistance() / spaceZoom;
      spaceZoom = clamp(spaceZoom * factor, NEAREST, Math.max(FARTHEST, WHOLE_SKY / far));
      return;
    }
    if (voyage.place !== 'ground') return;
    turning = null;
    zoomed = true;
    const before = focal();
    viewRadius = clamp(Math.atan(Math.tan(viewRadius) * factor), CLOSEST_RADIUS, WIDEST_RADIUS);
    const after = focal();
    const [fromX, fromY] = [x - frame.x - frame.width / 2, y - frame.y - frame.height / 2];
    const gap = Math.hypot(fromX, fromY);
    if (gap < 1) return;
    const angle = Math.atan(gap / after) - Math.atan(gap / before);
    groundTurn = combine(groundTurn, turnAbout([fromY / gap, fromX / gap, 0], angle));
  }

  /* The same little by little: amount is the logarithm of the factor. */
  function zoomSmoothly(amount, x, y) {
    if (!isStill()) return;
    voyage.onDeed();
    zoomLeft = { amount: clamp((zoomLeft?.amount ?? 0) + amount, -2, 2), x, y };
  }

  /* The stars grow a little as the reader comes closer, and shrink with the whole sky in view,
     where they would be a blot. */
  function starSize() {
    if (!voyage.canLook) return 1;
    const [near, wide] = USUAL_RADII;
    if (viewRadius < near) return (near / viewRadius) ** 0.35;
    return viewRadius > wide ? (wide / viewRadius) ** 0.7 : 1;
  }

  function isAtWidest() {
    if (voyage.place === 'space') return false;
    return Math.tan(viewRadius) * Math.exp(zoomLeft?.amount ?? 0) >= 0.98 * Math.tan(WIDEST_RADIUS);
  }

  /* The wheel zooms, but it also scrolls the page: whoever comes scrolling goes on until the wheel
     rests, and once the view is at its widest the next turn of the wheel goes on to the next stage. */
  let scrolledAt = -Infinity;
  let zoomedAt = -Infinity;
  function onWheel(event) {
    if (!voyage.canLook || event.target !== element) return;
    const now = event.timeStamp;
    const isPinch = event.ctrlKey;      // two fingers on a trackpad arrive as a wheel with Ctrl
    if (!voyage.alone && !isPinch) {
      const isSettled = Math.abs(element.getBoundingClientRect().top) < 2;
      const isLeaving = event.deltaY > 0 && isAtWidest() && now - zoomedAt > WHEEL_RESTS;
      if (!isSettled || now - scrolledAt < WHEEL_RESTS || isLeaving) {
        scrolledAt = now;
        return;
      }
    }
    event.preventDefault();
    zoomedAt = now;
    const px = event.deltaY * [1, 16, 400][event.deltaMode];
    voyage.act(() => zoomSmoothly(clamp(px * (isPinch ? 0.01 : 0.0018), -0.5, 0.5), ...pointerPosition(element, event)));
  }
  element.addEventListener('wheel', onWheel, { passive: false });

  /* In its own full screen Chrome gives the wheel to the canvas only if the window listens too; a
     passive listener does, and does not slow down the scroll of the page. */
  window.addEventListener('wheel', () => {}, { passive: true });

  voyage.zoom = (amount) => zoomSmoothly(amount, frame.x + frame.width / 2, frame.y + frame.height / 2);

  /* ---------- drawing ---------- */

  /* Labels around their points: each goes to the first side with room, clear of the others, of
     the sides of the triangle and of the edges, and stays there while it can.
     items: { id, x, y, gap, lines: [{ text, size, color }] }; taken: rectangles already in use. */
  function placeLabels(items, taken, alpha) {
    const SIDES = [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]];
    // beside the point. The distance between the stars, that nobody takes for a name, also a line or two farther
    const PLACES = [0, 24, 48].flatMap((farther) => SIDES.map(([x, y]) => [x, y, big(farther)]));
    const edges = [frame.x - 6, frame.y - 10, frame.x + frame.width + 6, frame.y + frame.height + 6];
    for (const item of items) {
      const width = Math.max(...item.lines.map(({ text, size }) => labelWidth(ctx, text, size))) + 6;
      const height = item.lines.reduce((sum, { size }) => sum + big(1.2 * size), 0);
      let best = null;
      PLACES.slice(0, item.id === 'between' ? PLACES.length : SIDES.length).forEach(([toX, toY, farther], index) => {
        let middleX = item.x + toX * (item.gap + farther + width / 2);
        // a long label over a point near the edge moves in, and is read whole
        if (toY !== 0 && item.x > edges[0] && item.x < edges[2]) {
          middleX = Math.max(edges[0] + width / 2, Math.min(edges[2] - width / 2, middleX));
        }
        const middleY = item.y + toY * (item.gap + farther + height / 2);
        const rect = [middleX - width / 2, middleY - height / 2, middleX + width / 2, middleY + height / 2];
        let cost = 0.03 * index * width * height;
        for (const other of taken) cost += 20 * rectsOverlap(rect, other);
        cost += 40 * (width * height - rectsOverlap(rect, edges));
        if (spots.get(item.id) === index) cost -= 0.4 * width * height;
        if (!best || cost < best.cost) best = { cost, rect, index };
      });
      spots.set(item.id, best.index);
      taken.push(best.rect);
      ctx.save();
      ctx.globalAlpha = 0.6 * alpha;
      ctx.fillStyle = COLOR.bg;
      ctx.fillRect(best.rect[0], best.rect[1], width, height);
      ctx.restore();
      let y = best.rect[1];
      for (const { text, size, color } of item.lines) {
        y += big(1.2 * size);
        label(ctx, text, (best.rect[0] + best.rect[2]) / 2, y - big(0.3 * size), { size, color, align: 'center', alpha });
      }
    }
  }

  /* Small rectangles along a segment, for the labels to keep off it. */
  function alongSegment([x0, y0, x1, y1]) {
    const pieces = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14) + 1;
    return Array.from({ length: pieces }, (_, i) => {
      const x = mix(x0, x1, i / pieces);
      const y = mix(y0, y1, i / pieces);
      return [x - 5, y - 5, x + 5, y + 5];
    });
  }

  const segment = (camera, a, b) => projectSegment(camera, a, b, view.width, view.height);

  function drawStarNames(camera, picked, alpha) {
    // the names of the stars of the figure, but for those that would fall on another name
    const taken = picked.filter(Boolean).map(([x, y]) => [x - 30, y - big(36), x + 30, y + big(36)]);
    const asked = voyage.wanted.find((i) => !voyage.picks.includes(i));
    for (const i of voyage.named) {
      if (voyage.picks.includes(i)) continue;
      const seen = project(camera, at(i));
      if (!seen) continue;
      const name = stars.name(i);
      const rect = [seen[0] + 7, seen[1] + 4, seen[0] + 11 + labelWidth(ctx, name, 14), seen[1] + big(20)];
      if (taken.some((other) => rectsOverlap(rect, other) > 0)) continue;
      taken.push(rect);
      const aside = i === asked ? 14 : 0;       // off the ring that asks for a touch
      label(ctx, name, seen[0] + 9 + aside, seen[1] + big(16) + aside / 2, { size: 14, alpha: 0.7 * alpha, italic: true });
    }
  }

  const isInFrame = ([x, y]) => x > frame.x && x < frame.x + frame.width && y > frame.y && y < frame.y + frame.height;

  /* Where the angle between the two touched stars is written: its text, its middle and its rectangle. */
  function angleSpot([x0, y0], [x1, y1]) {
    const text = t('degrees')(stars.angle(...voyage.picks));
    const length = Math.max(1, Math.hypot(x1 - x0, y1 - y0));
    let aside = [(y1 - y0) / length, (x0 - x1) / length];
    if (aside[1] > 0) aside = [-aside[0], -aside[1]];
    const half = 0.5 * labelWidth(ctx, text, 20);
    const gap = big(15) + half * Math.abs(aside[0]);
    const [x, y] = [(x0 + x1) / 2 + gap * aside[0], (y0 + y1) / 2 + gap * aside[1]];
    return { text, x, y, rect: [x - half, y - big(12), x + half, y + big(12)] };
  }

  /* The names of the sky, where there is room for them: that of the leading constellation, those of
     the stars of the figure, and those of the other constellations. All of them keep off the stars
     touched and off the mark that says what to touch. */
  function drawSkyNames(scene, picked, alpha) {
    const taken = picked.filter(Boolean).map(([x, y], order) => {
      const half = Math.max(30, labelWidth(ctx, stars.name(voyage.picks[order]) || t('nameless'), 17) / 2 + 4);
      return [x - half, y - big(36), x + half, y + big(36)];
    });
    if (taken.length === 2) taken.push(angleSpot(...picked).rect);
    if (voyage.suggested !== null && voyage.picks.length === 0) {
      const seen = project(scene.camera, at(voyage.suggested));
      if (seen) taken.push([seen[0] - big(34), seen[1] - 26 - big(18), seen[0] + big(34), seen[1] + 22]);
    }
    placer.start(scene.dt, [frame.x, frame.y, frame.x + frame.width, frame.y + frame.height], taken);
    voyage.constellations.drawNames(ctx, scene, placer, true);
    for (const i of voyage.named) {
      const seen = project(scene.camera, at(i));
      if (!seen) continue;
      const name = stars.name(i);
      const rect = [seen[0] + 7, seen[1] + 4, seen[0] + 11 + labelWidth(ctx, name, 14), seen[1] + big(20)];
      const light = placer.place(name, rect, !voyage.picks.includes(i));
      if (light > 0) label(ctx, name, seen[0] + 9, seen[1] + big(16), { size: 14, alpha: 0.7 * alpha * light, italic: true });
    }
    voyage.constellations.drawNames(ctx, scene, placer, false);
  }

  function drawGround(scene, alpha) {
    if (alpha <= 0) return;
    const { camera } = scene;
    const picked = voyage.picks.map((i) => project(camera, at(i)));
    if (voyage.constellations) drawSkyNames(scene, picked, alpha);
    else drawStarNames(camera, picked, alpha);
    picked.forEach((seen, order) => {
      if (!seen) return;
      const i = voyage.picks[order];
      const other = picked[1 - order];
      const below = other ? seen[1] > other[1] : false;
      stroke(ctx, { color: COLOR.ink, width: 1.6, alpha: 0.9 * alpha }, () => ctx.arc(seen[0], seen[1], 11, 0, TAU));
      label(ctx, stars.name(i) || t('nameless'), seen[0], seen[1] + (below ? 15 + big(17) : -19), {
        size: 17, align: 'center', alpha,
      });
    });
    if (picked.length === 2 && picked[0] && picked[1]) {
      // the angle, beside the middle of the line, on its upper side
      const { text, x, y } = angleSpot(...picked);
      label(ctx, text, x, y, {
        size: 20, align: 'center', base: 'middle', alpha,
      });
    }
  }

  function drawTriangle(camera, u) {
    const [a, b] = voyage.picks;
    const between = segment(camera, at(a), at(b));
    const toA = segment(camera, HOME, at(a));
    const toB = segment(camera, HOME, at(b));
    for (const line of [toA, toB]) if (line) pencilLine(ctx, ...line, COLOR.ink, 0.75 * Math.min(1, 5 * u));
    if (between) {
      stroke(ctx, { color: COLOR.ink, width: 1.4, alpha: 0.8 }, () => {
        ctx.moveTo(between[0], between[1]);
        ctx.lineTo(between[2], between[3]);
      });
    }
    const you = project(camera, HOME);
    const verdict = voyage.place === 'space' ? smoothStep(arrived / VERDICT_SECONDS) : u > 0.97 ? 1 - (1 - u) / 0.03 : 0;
    if (verdict > 0) {
      const yours = stars.youAreCloser(a, b);
      const shortest = !yours ? between : stars.distance[a] < stars.distance[b] ? toA : toB;
      if (shortest) penStroke(ctx, [shortest[0], shortest[2]], [shortest[1], shortest[3]], yours ? YOU : THEM, 6, verdict);
    }
    for (const i of [a, b]) {
      const seen = project(camera, at(i));
      if (seen) drawDot(ctx, seen[0], seen[1], 4.5, COLOR.ink);
    }
    if (!you) return;
    const seenFromFar = smoothStep((u - 0.15) / 0.35);
    // your head is the corner of the triangle; your body lies away from the stars
    const flipped = triangle.wide;
    const bodyX = you[0] + (flipped ? 1 : -1) * HEAD_FROM_MIDDLE[0] * PERSON;
    const bodyY = you[1] + HEAD_FROM_MIDDLE[1] * PERSON;
    lyingPerson(ctx, bodyX, bodyY, PERSON, YOU, seenFromFar, flipped);

    const named = smoothStep((u - 0.75) / 0.25);
    if (named <= 0) return;
    const taken = [[bodyX - 0.5 * PERSON, bodyY - 0.3 * PERSON, bodyX + 0.5 * PERSON, bodyY + 3]];
    for (const line of [between, toA, toB]) if (line) taken.push(...alongSegment(line));
    if (voyage.canLook && !voyage.alone && !orbited) {
      // room for drawTurnHint
      const [x, y] = [frame.x + frame.width / 2, frame.y + frame.height];
      taken.push([x - big(85), y - big(22), x + big(85), y]);
    }
    const nearFirst = [a, b].sort((i, j) => stars.distance[i] - stars.distance[j]);
    const items = nearFirst.map((i) => {
      const seen = project(camera, at(i));
      return seen && {
        id: i, x: seen[0], y: seen[1], gap: 10,
        lines: [
          { text: stars.name(i) || t('nameless'), size: 17, color: COLOR.ink },
          { text: t('fromYou')(stars.distance[i]), size: 14, color: COLOR.ink },
        ],
      };
    }).filter(Boolean);
    items.push({ id: 'you', x: bodyX, y: bodyY - 0.12 * PERSON, gap: 0.3 * PERSON, lines: [{ text: t('you'), size: 17, color: YOU }] });
    if (between) {
      items.push({
        id: 'between', x: (between[0] + between[2]) / 2, y: (between[1] + between[3]) / 2, gap: 9,
        lines: [{ text: t('betweenThem')(stars.between(a, b)), size: 14, color: stars.youAreCloser(a, b) ? COLOR.ink : THEM }],
      });
    }
    placeLabels(items, taken, named);
  }

  /* How to turn the triangle, until the reader does it. */
  function drawTurnHint() {
    if (voyage.place !== 'space' || voyage.alone || orbited || arrived < 1.5) return;
    const x = frame.x + frame.width / 2;
    const y = frame.y + frame.height - 6;
    label(ctx, t('turnMe'), x, y, { size: 16, color: COLOR.a1, align: 'center', alpha: 1 - 0.55 * pulseAt(time) });
  }

  voyage.draw = (dt) => {
    time += dt;
    if (names) placer.putBack(names.kept);
    if (names && time > names.until) names = null;
    followBox(dt);
    travel(dt);
    element.style.cursor = voyage.place === 'space' || (voyage.canLook && press?.dragging) ? 'grab' : 'pointer';
    const camera = currentCamera();
    const u = smoothStep(journey);
    clear(view);
    paintStars(ctx, camera, view.width, view.height, 1 - 0.5 * u, 1 - 0.75 * u, mix(starSize(), 1, u));
    const scene = { camera, view, frame, dt, away: u };
    voyage.constellations?.drawLines(ctx, scene);
    if (voyage.picks.length === 2) drawTriangle(camera, u);
    drawGround(scene, 1 - smoothStep(6 * u));
    if (voyage.place === 'ground' && !turning && !voyage.alone) {
      const missing = voyage.wanted.filter((i) => !voyage.picks.includes(i));
      if (voyage.suggested !== null && voyage.picks.length === 0) missing.push(voyage.suggested);
      missing.slice(0, 1).forEach((i) => {
        const seen = project(camera, at(i));
        if (seen && isInFrame(seen)) touchMark(ctx, seen[0], seen[1], t('touchMe'), time);
      });
    }
    drawTurnHint();
  };

  return voyage;
}
