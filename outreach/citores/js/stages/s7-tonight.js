/* Stage 7 · tonight: the whole sky over the reader, as somebody lying on the ground sees it, with the
   hour on a slider; and the 60 degrees measured with the fist of a stretched arm, about 10 degrees.
   The first star touched paints lilac all that is more than 60 degrees from it; the second one is
   joined to it by a row of fists.

   The projection is stereographic, with the zenith at the centre and the horizon at the edge: circles
   of the sky are circles here. North is up and east at the left, as when lying with the head to
   the north. The sky is that of Citores, or of where the reader is if the reader says so. */
import { clamp, TAU } from '../math.js';
import { byId, say, createBack, createFold, createLead, pointerPosition } from '../dom.js';
import { COLOR, YOU, big, openCanvas, clear, dot as drawDot, label, labelWidth, stroke, touchMark } from '../draw.js';
import { t, currentLanguage } from '../i18n.js';
import { loadStars, TINTS } from '../stars.js';
import { createLabelPlacer, loadConstellations } from '../constellations.js';
import { add, cross, dot, normalize, scale } from '../space.js';
import { horizonAt, nightAt, sunAt, wanderersAt } from '../almanac.js';

const DEGREE = Math.PI / 180;
const CITORES = { latitude: 42.39, longitude: -3.98, zone: 'Europe/Madrid' };
const SURE = 60 * DEGREE;
const FIST = 10;                 // degrees
const STEP = 600000;             // ms of the slider, ten minutes
const USUAL_HOUR = 3;            // hours of dark before the hour shown first, when it is day now
const TOUCHABLE = 3.6;           // magnitude of the faintest star that can be touched
const NAMED = 1.45;              // and of the faintest one with its name
const REACH = 34;                // px
const ON_PICK = 26;              // px: a tap this near a star already touched lets go of it
const PLANET_TINTS = { venus: '#F4EFE6', mars: '#FFB08A', jupiter: '#FBE7B8', saturn: '#F3DDA0' };

export default function setup() {
  const view = openCanvas('c7');
  const { ctx, element } = view;
  const slider = byId('s7hour');
  const hereButton = byId('s7here');
  const lead = createLead('s7');
  const fold = createFold('s7');
  const placer = createLabelPlacer();

  let stars = null;
  let figures = [];              // the constellations
  let failed = false;
  let place = CITORES;
  let night = nightAt(Date.now(), place.latitude, place.longitude);
  let chosen = 0;                // where the slider is, in steps; the slider itself moves before the page is told
  let state = '';                // of the search for the reader's place: '', 'finding', 'noPlace' or 'yours'
  let attempt = 0;               // each search for the place, and each way back, is another one: late answers to an old one do nothing
  let picks = [];                // what has been touched, none to two: the index of a star, or the id of a planet
  let measured = false;
  let time = 0;
  let sky = null;                // { axes, wanderers, sun }, at the hour of the slider

  const hour = () => night.from + chosen * STEP;
  const clock = () => new Intl.DateTimeFormat(currentLanguage(), {
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: place.zone,
  }).format(hour());

  /* ---------- the sky at that hour ---------- */

  const directionOf = (one) => (typeof one === 'number'
    ? scale([stars.x[one], stars.y[one], stars.z[one]], 1 / stars.distance[one])
    : sky.wanderers.find(({ id }) => id === one).direction);
  const nameOf = (one) => (typeof one === 'number' ? stars.name(one) || t('nameless') : t('s7wanderers')[one]);
  const heightOf = (direction) => dot(direction, sky.axes.zenith);

  function setHour() {
    sky = {
      axes: horizonAt(hour(), place.latitude, place.longitude), wanderers: wanderersAt(hour()), sun: sunAt(hour()),
    };
    if (stars) picks = picks.filter((one) => heightOf(directionOf(one)) > 0);      // what has set is let go
  }

  const lastStep = () => Math.round((night.to - night.from) / STEP);

  function setNight() {
    night = nightAt(Date.now(), place.latitude, place.longitude);
    const last = lastStep();
    const now = Math.round((Date.now() - night.from) / STEP);
    chosen = now >= 0 && now <= last ? now : Math.min(USUAL_HOUR * 6, Math.round(last / 2));
    showHour();
  }

  function showHour() {
    slider.max = lastStep();
    slider.value = chosen;
    setHour();
  }

  /* ---------- on the canvas ---------- */

  function layout() {
    const room = big(20);        // for the letters of the compass
    const radius = Math.max(60, Math.min(view.width, view.height) / 2 - room);
    return { x: view.width / 2, y: view.height / 2, radius };
  }

  /* Where a direction is seen. Below the horizon it falls outside the circle. */
  function spot({ x, y, radius }, direction) {
    const { east, north, zenith } = sky.axes;
    const reach = radius / Math.max(0.02, 1 + dot(direction, zenith));
    return [x - reach * dot(direction, east), y - reach * dot(direction, north)];
  }

  function angleBetween([a, b]) {
    return Math.acos(clamp(dot(directionOf(a), directionOf(b)), -1, 1)) / DEGREE;
  }

  /* ---------- what the reader is told ---------- */

  function caption() {
    if (failed) return t('failed');
    if (!stars) return t('loading');
    if (state === 'finding') return t('s7finding');
    if (picks.length === 2) {
      const angle = angleBetween(picks);
      const fists = Math.max(1, Math.round(angle / FIST));
      // 60 is said only of what reaches it
      const degrees = angle < 60 ? Math.min(59, Math.round(angle)) : Math.round(angle);
      return t(angle >= 60 ? 's7cFar' : 's7cNear')(...picks.map(nameOf), degrees, fists);
    }
    if (picks.length === 1) return t('s7c1')(nameOf(picks[0]));
    if (state === 'noPlace') return t('s7noPlace');
    return t('s7c0')(t(state === 'yours' ? 's7yours' : 's7citores'), clock());
  }

  function update() {
    byId('s7time').textContent = clock();
    hereButton.style.display = navigator.geolocation && state !== 'yours' ? '' : 'none';
    lead();
    say(byId('s7cap'), caption(), Boolean(stars) && picks.length < 2);
  }

  slider.addEventListener('input', () => {
    undo.did();
    chosen = Number(slider.value);
    setHour();
    update();
  });
  function findPlace() {
    attempt += 1;
    const mine = attempt;
    state = 'finding';
    update();
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (mine !== attempt) return;
      place = { latitude: coords.latitude, longitude: coords.longitude, zone: undefined };
      state = 'yours';
      picks = [];
      setNight();
      update();
    }, () => {
      if (mine !== attempt || state !== 'finding') return;       // the reader has gone on touching stars
      state = 'noPlace';
      picks = [];
      update();
    }, { timeout: 20000, maximumAge: 86400000 });
  }
  hereButton.addEventListener('click', () => {
    undo.did();
    findPlace();
  });

  const undo = createBack('s7', fold, {
    get: () => ({ place, night, chosen, state, picks, measured, names: placer.keep() }),
    set(kept) {
      attempt += 1;
      ({ place, night, chosen, state, picks, measured } = kept);
      placer.putBack(kept.names);
      showHour();
      if (state === 'finding') findPlace();
      else update();
    },
  });

  /* ---------- touching ---------- */

  element.addEventListener('click', (event) => {
    if (!stars) return;
    const [x, y] = pointerPosition(element, event);
    const where = layout();
    const gapTo = (one) => {
      const [sx, sy] = spot(where, directionOf(one));
      return Math.hypot(sx - x, sy - y);
    };
    let best = null;
    let bestCost = Infinity;
    const consider = (one, magnitude) => {
      if (picks.includes(one) || heightOf(directionOf(one)) <= 0) return;
      const gap = gapTo(one);
      const cost = gap + 4 * magnitude;
      if (gap < REACH && cost < bestCost) [best, bestCost] = [one, cost];
    };
    for (let i = 0; i < stars.count && stars.magnitude[i] < TOUCHABLE; i++) consider(i, stars.magnitude[i]);
    for (const { id } of sky.wanderers) consider(id, -2);
    const touched = picks.find((one) => gapTo(one) < ON_PICK && (best === null || gapTo(one) <= gapTo(best)));
    if (touched === undefined && best === null) return;
    undo.did();
    if (touched !== undefined) picks = picks.filter((one) => one !== touched);
    else picks = picks.length === 2 ? [best] : [...picks, best];
    if (state === 'noPlace' || state === 'finding') state = '';
    if (picks.length === 2) measured = true;
    update();
  });

  /* ---------- drawing ---------- */

  /* All that is more than 60 degrees from that direction, over the horizon. */
  function drawSure(where, center) {
    const aside = normalize(cross(center, Math.abs(center[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const other = cross(center, aside);
    const trace = () => {
      for (let i = 0; i <= 96; i++) {
        const angle = TAU * i / 96;
        const point = add(scale(center, Math.cos(SURE)), scale(
          add(scale(aside, Math.cos(angle)), scale(other, Math.sin(angle))), Math.sin(SURE)));
        const [px, py] = spot(where, point);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    };
    ctx.save();
    ctx.beginPath();
    ctx.arc(where.x, where.y, where.radius, 0, TAU);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(where.x, where.y, where.radius, 0, TAU);
    ctx.closePath();
    trace();
    ctx.fillStyle = YOU;
    ctx.globalAlpha = 0.17;
    ctx.fill('evenodd');
    stroke(ctx, { color: YOU, width: 1.8, alpha: 0.9 }, trace);
    ctx.restore();
  }

  /* A fist with its four fingers, `size` px across them, on a line that goes along `angle`. */
  function drawFist(x, y, size, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = color;
    if (size < 20) {        // too small for fingers: only its shape
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.roundRect(-0.44 * size, -0.45 * size, 0.88 * size, 0.9 * size, 0.28 * size);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.fillStyle = COLOR.bg;
    const width = size / 4;
    ctx.beginPath();
    for (let finger = 0; finger < 4; finger++) {
      const inset = finger === 0 || finger === 3 ? 0.06 * size : 0;
      ctx.roundRect(-size / 2 + finger * width, -0.42 * size + inset, width, 0.62 * size - inset, 0.42 * width);
    }
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.beginPath();        // the thumb, across them
    ctx.roundRect(-0.36 * size, 0.02 * size, 0.56 * size, 0.24 * size, 0.12 * size);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawFists(where, [a, b]) {
    const [from, to] = [directionOf(a), directionOf(b)];
    const whole = angleBetween([a, b]) * DEGREE;
    const color = whole >= SURE ? YOU : COLOR.ink;
    const at = (angle) => spot(where, add(
      scale(from, Math.sin(whole - angle) / Math.sin(whole)), scale(to, Math.sin(angle) / Math.sin(whole))));
    stroke(ctx, { color, width: 1.4, alpha: 0.7 }, () => {
      for (let i = 0; i <= 40; i++) ctx.lineTo(...at(whole * i / 40));
    });
    const count = Math.max(1, Math.round(whole / DEGREE / FIST));
    const each = whole / count;
    for (let i = 0; i < count; i++) {
      const [[x0, y0], [x1, y1]] = [at(each * i), at(each * (i + 1))];
      drawFist((x0 + x1) / 2, (y0 + y1) / 2, 0.92 * Math.hypot(x1 - x0, y1 - y0), Math.atan2(y1 - y0, x1 - x0), color);
    }
  }

  /* The Moon with its lit side towards the Sun. */
  function drawMoon(where, [x, y], direction) {
    const radius = big(6.5);
    const lit = (1 - dot(direction, sky.sun)) / 2;        // the part of the disc that is lit
    const [sx, sy] = spot(where, normalize(add(direction, scale(sky.sun, 0.02))));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(sy - y, sx - x));
    drawDot(ctx, 0, 0, radius, '#3A5272');
    ctx.fillStyle = COLOR.ink;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
    ctx.ellipse(0, 0, Math.abs(1 - 2 * lit) * radius, radius, 0, Math.PI / 2, -Math.PI / 2, lit < 0.5);
    ctx.fill();
    ctx.restore();
  }

  function drawLines(where) {
    stroke(ctx, { color: COLOR.a2, width: 1, alpha: 0.3 }, () => {
      for (const { segments } of figures) {
        for (const [from, to] of segments) {
          const [a, b] = [normalize(from), normalize(to)];
          if (heightOf(a) < -0.1 && heightOf(b) < -0.1) continue;
          ctx.moveTo(...spot(where, a));
          ctx.lineTo(...spot(where, b));
        }
      }
    });
  }

  function drawStars(where) {
    const { zenith } = sky.axes;
    // in a small circle, smaller stars, and not the faintest
    const size = clamp(where.radius / 260, 0.55, 1.1);
    const faintest = 3.4 + 2.6 * size;
    for (let i = stars.count - 1; i >= 0; i--) {
      if (stars.magnitude[i] > faintest) continue;
      const direction = directionOf(i);
      if (dot(direction, zenith) <= 0) continue;
      const magnitude = stars.magnitude[i];
      const radius = 0.4 + 3.4 * size * 10 ** (-0.17 * (magnitude + 1.5));
      const [x, y] = spot(where, direction);
      if (magnitude < 2) drawDot(ctx, x, y, 2.6 * radius, TINTS[stars.tint[i]], 0.16);
      drawDot(ctx, x, y, radius, TINTS[stars.tint[i]], clamp(1.3 - 0.18 * magnitude, 0.25, 1));
    }
  }

  function drawNames(where, dt, suggested) {
    const { x, y, radius } = where;
    const taken = picks.map((one) => {
      const [sx, sy] = spot(where, directionOf(one));
      const half = labelWidth(ctx, nameOf(one), 17) / 2 + 4;
      return [sx - half, sy - big(34), sx + half, sy + 14];
    });
    if (suggested !== null) {
      const [sx, sy] = spot(where, directionOf(suggested));
      taken.push([sx - big(28), sy - big(38), sx + big(28), sy + 20]);
    }
    placer.start(dt, [x - radius, y - radius, x + radius, y + radius], taken);
    const write = (one, color, gap) => {
      const direction = directionOf(one);
      if (picks.includes(one)) return;
      const [sx, sy] = spot(where, direction);
      const text = nameOf(one);
      const rect = [sx + gap, sy - big(9), sx + gap + labelWidth(ctx, text, 14), sy + big(8)];
      const light = placer.place(one, rect, heightOf(direction) > 0.03);
      if (light > 0) label(ctx, text, sx + gap, sy + big(5), { size: 14, italic: true, color, alpha: 0.9 * light, halo: true });
    };
    for (const { id } of sky.wanderers) write(id, COLOR.a1, big(9));
    for (let i = 0; i < stars.count && stars.magnitude[i] < NAMED; i++) write(i, COLOR.ink, 8);
  }

  /* What to touch: the brightest star that is high; then, one that is surely far enough. */
  function suggestion() {
    for (let i = 0; i < stars.count && stars.magnitude[i] < 2.6; i++) {
      const direction = directionOf(i);
      if (picks.includes(i) || heightOf(direction) < 0.35) continue;
      if (picks.length === 0 || angleBetween([picks[0], i]) > 62) return i;
    }
    return null;
  }

  function draw(dt) {
    time += dt;
    clear(view);
    const where = layout();
    const { x, y, radius } = where;
    ctx.save();
    ctx.fillStyle = '#001834';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.clip();
    if (stars) {
      drawLines(where);
      drawStars(where);
    }
    ctx.restore();
    if (stars) {
      if (picks.length > 0) drawSure(where, directionOf(picks[0]));
      for (const { id, direction } of sky.wanderers) {
        if (heightOf(direction) <= 0) continue;
        const seen = spot(where, direction);
        if (id === 'moon') drawMoon(where, seen, direction);
        else {
          drawDot(ctx, ...seen, 9, PLANET_TINTS[id], 0.2);
          drawDot(ctx, ...seen, 4, PLANET_TINTS[id]);
        }
      }
      if (picks.length === 2) drawFists(where, picks);
      const suggested = picks.length < 2 && !measured ? suggestion() : null;
      drawNames(where, dt, suggested);
      for (const one of picks) {
        const [sx, sy] = spot(where, directionOf(one));
        stroke(ctx, { color: COLOR.ink, width: 1.8 }, () => ctx.arc(sx, sy, 11, 0, TAU));
        const half = labelWidth(ctx, nameOf(one), 17) / 2;
        label(ctx, nameOf(one), clamp(sx, half + 2, view.width - half - 2), sy - 18, { size: 17, align: 'center', alpha: 1, halo: true });
      }
      if (suggested !== null) touchMark(ctx, ...spot(where, directionOf(suggested)), t('touchMe'), time);
    }
    stroke(ctx, { color: COLOR.ink, width: 1.5, alpha: 0.6 }, () => ctx.arc(x, y, radius, 0, TAU));
    const away = radius + big(10);
    const [north, east, south, west] = t('s7compass');
    const style = { size: 15, align: 'center', base: 'middle', alpha: 0.85 };
    label(ctx, north, x, y - away, style);
    label(ctx, south, x, y + away, style);
    label(ctx, east, x - away, y, style);
    label(ctx, west, x + away, y, style);
  }
  view.redraw = () => draw(0);

  setNight();
  update();
  loadStars().then((loaded) => {
    stars = loaded;
    update();
    loadConstellations(stars).then((loadedFigures) => {
      figures = loadedFigures;
    }, () => {
      // without the lines, the stars stay
    });
  }, () => {
    failed = true;
    update();
  });

  return { view, draw, translate: update };
}
