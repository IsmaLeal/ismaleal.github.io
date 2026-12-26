/* The constellations: the 88 of the whole sky, their lines and their names (../data/constellations.json,
   built from d3-celestial; its licence is next to it).

   As the camera moves, the lines of the constellations in view fade in and out with their names.
   One of them leads, the one nearest the middle of the view: brighter lines and a larger name, which
   stays on the figure even when its place in the sky has gone past the edge. A name is written
   only where there is room for it.

   loadConstellations(stars) gives, once the file has arrived, the figures: a list of
     id          the three letters of the IAU; the name is in texts.js under them
     segments    [from, to, isKnown]: two places among the stars, in light years, and whether the
                 distance of both is known. From the Earth only the direction of a place shows
     stars       the indices of its stars
     samples     directions along its lines, to measure how near it is to the middle of the view
     namesAt     the directions where its name can go, the best first
   The Serpent is one constellation in two pieces: two figures with the same id.

   createConstellations(figures) gives an object with
     prefer(id)                    that one leads until follow() is called
     follow()                      the one nearest the middle of the view leads
     keep(), putBack(kept)         which one leads and how each one looks, as it is now and as it was
     takeAlong(stars)              the Earth is left: the leading one and those of these stars go along
     drawLines(ctx, scene)         scene: { camera, view, frame, dt, away }, away from 0 on the ground
                                   to 1 out there
     drawNames(ctx, scene, placer, leading)
                                   writes the name of the leading one or, with leading false, those of
                                   the others; placer: see createLabelPlacer. Call drawLines first */
import { CALM, clamp, mix, smoothStep } from './math.js';
import { COLOR, big, label, labelWidth, stroke } from './draw.js';
import { t } from './i18n.js';
import { add, dot, normalize, project, projectSegment, scale } from './space.js';

const DEGREE = Math.PI / 180;
const SOMEWHERE = 500;          // light years: where a point without a known distance is put
const SAMPLE_STEP = 2 * DEGREE;
const FADE = CALM ? 1000 : 5;   // per second: how quickly lines and names come and go
const CENTER_WEIGHT = 0.35;     // how much the place of the name counts in what is nearest, beside the lines
const STAY = 0.1;               // of the width of the view: how much nearer another must be to take the lead
const LEADING = { alpha: 0.8, width: 1.5, size: 21, name: 0.95 };
const DISCREET = { alpha: 0.32, width: 1, size: 14, name: 0.6 };
const ALONG_ALPHA = 0.42;       // of the lines that leave the Earth with the reader
const STAR_GAP = 5;             // px between the end of a line and its star
const OUTSIDE = 0.4;            // of the strength of a line where it runs under the words of the page
const EDGE = 18;                // px over which a name fades near the edge of the figure; the leading one stays inside

const angleBetween = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));

/* ---------- the figures ---------- */

function directionFrom([rightAscension, declination]) {
  const [ra, dec] = [rightAscension * DEGREE, declination * DEGREE];
  return [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
}

function prepare(data, stars) {
  // a point of a line is the index of a star, or a direction
  const isStar = Number.isInteger;
  const placeOf = (point) => (isStar(point)
    ? [stars.x[point], stars.y[point], stars.z[point]] : scale(directionFrom(point), SOMEWHERE));
  return data.figures.map(([id, namesAt, lines]) => {
    const segments = lines.flatMap((line) => line.slice(1).map((to, i) => (
      [placeOf(line[i]), placeOf(to), isStar(line[i]) && isStar(to)])));
    const samples = segments.flatMap(([from, to]) => {
      const [a, b] = [normalize(from), normalize(to)];
      const pieces = Math.ceil(angleBetween(a, b) / SAMPLE_STEP) + 1;
      return Array.from({ length: pieces + 1 }, (_, i) => (
        normalize(add(scale(a, 1 - i / pieces), scale(b, i / pieces)))));
    });
    return { id, segments, samples, stars: new Set(lines.flat().filter(isStar)), namesAt: namesAt.map(directionFrom) };
  });
}

export function loadConstellations(stars) {
  return fetch(new URL('../data/constellations.json', import.meta.url))
    .then((response) => {
      if (!response.ok) throw new Error(`constellations.json: ${response.status}`);
      return response.json();
    })
    .then((data) => prepare(data, stars));
}

/* ---------- room for the names ---------- */

/* Labels that come and go gently. place(id, rect, wanted) says how strongly to write a label, from
   0 to 1: it fades in if its rectangle is inside `edges` and clear of those placed before it, and
   out if not. A label already there needs less room than a new one: without that difference, one
   at the limit would flicker while the sky is dragged.
   start(dt, edges, taken) begins a frame; taken: the rectangles in use.
   keep() and putBack(kept): which labels are written, as it is now and as it was.
   fits(rect) says whether a new label has room there, isGone(id) whether that one is not written. */
export function createLabelPlacer() {
  const KEEP = -2;        // px of room around a label already there
  const APPEAR = 7;       // px of room around a new one
  const GONE = 0.02;      // weaker than this a label is not written
  const alphas = new Map();
  const isThere = new Map();
  let step = 1;
  let edges = null;
  let taken = [];
  const fits = ([x0, y0, x1, y1], room = APPEAR) => (
    x0 >= edges[0] && y0 >= edges[1] && x1 <= edges[2] && y1 <= edges[3]
    && !taken.some((other) => x0 - room < other[2] && x1 + room > other[0] && y0 - room < other[3] && y1 + room > other[1]));
  return {
    fits,
    isGone: (id) => (alphas.get(id) ?? 0) < GONE,
    keep: () => ({ alphas, isThere }),
    putBack(kept) {
      for (const [now, before] of [[alphas, kept.alphas], [isThere, kept.isThere]]) {
        now.clear();
        before.forEach((value, id) => now.set(id, value));
      }
    },
    start(dt, newEdges, newTaken) {
      step = 1 - Math.exp(-dt * 1.6 * FADE);
      edges = newEdges;
      taken = newTaken;
    },
    place(id, rect, wanted = true) {
      const there = wanted && fits(rect, isThere.get(id) ? KEEP : APPEAR);
      isThere.set(id, there);
      const alpha = mix(alphas.get(id) ?? 0, there ? 1 : 0, step);
      alphas.set(id, alpha);
      if (there || alpha > 0.15) taken.push(rect);
      // weaker towards the edges, so that nothing is ever written beyond them
      const inside = Math.min(rect[0] - edges[0], rect[1] - edges[1], edges[2] - rect[2], edges[3] - rect[3]);
      return alpha < GONE ? 0 : alpha * clamp(inside / EDGE, 0, 1);
    },
  };
}

/* ---------- the constellations of a sky ---------- */

export function createConstellations(figures) {
  // how each one is now: light, from 0 to 1, of its lines; lead, from 0 to 1, how much it stands
  // out; spot, at which of its places its name is
  const shown = figures.map((figure) => ({ figure, light: 0, lead: 0, nearest: 0, spot: 0 }));
  let leader = null;
  let preferred = null;
  let along = new Set();       // the figures that leave the Earth with the reader

  /* Which one leads, and how much light each gets. */
  function look({ camera, view, dt, away }) {
    const reach = Math.atan(Math.hypot(
      Math.max(camera.x, view.width - camera.x), Math.max(camera.y, view.height - camera.y),
    ) / camera.focal);
    if (away === 0) {
      let best = null;
      for (const one of shown) {
        one.nearest = Math.PI;
        for (const sample of one.figure.samples) one.nearest = Math.min(one.nearest, angleBetween(sample, camera.forward));
        one.cost = one.nearest + CENTER_WEIGHT * angleBetween(one.figure.namesAt[0], camera.forward);
        if (!best || one.cost < best.cost) best = one;
      }
      if (preferred) leader = shown.find((one) => one.figure.id === preferred) ?? best;
      else if (!leader || best.cost < leader.cost - STAY * reach) leader = best;
    }
    const step = 1 - Math.exp(-dt * FADE);
    for (const one of shown) {
      const light = one.figure.id === leader?.figure.id ? 1 : 1 - smoothStep((one.nearest / reach - 0.45) / 0.55);
      one.light = mix(one.light, light, step);
      one.lead = mix(one.lead, one === leader ? 1 : 0, step);
    }
  }

  /* The colour of the lines: full on the figure, weaker beyond it, where the words of the page are:
     above and below it on an upright screen, at its left on a wide one. */
  function lineColor(ctx, { view, frame }) {
    const isBeside = frame.x > 60;
    const [from, to, size] = isBeside
      ? [frame.x, view.width, view.width] : [frame.y, frame.y + frame.height, view.height];
    const color = ctx.createLinearGradient(0, 0, isBeside ? size : 0, isBeside ? 0 : size);
    const stops = [[0, OUTSIDE], [from - 24, OUTSIDE], [from + 12, 1], [to - 12, 1], [to + 24, OUTSIDE]];
    for (const [at, strength] of stops) {
      const hex = Math.round(255 * strength).toString(16).padStart(2, '0');
      color.addColorStop(clamp(at / size, 0, 1), COLOR.a2 + hex);
    }
    return color;
  }

  function drawLines(ctx, scene) {
    look(scene);
    const { camera, view, away } = scene;
    const leaving = 1 - smoothStep(6 * away);       // what stays behind, and what has no distance
    const gap = STAR_GAP * leaving;
    const color = lineColor(ctx, scene);
    for (const { figure, light, lead } of shown) {
      const goes = along.has(figure);
      const onGround = light * mix(DISCREET.alpha, LEADING.alpha, lead);
      const alpha = mix(goes ? ALONG_ALPHA : 0, onGround, leaving);
      if (alpha < 0.01) continue;
      stroke(ctx, { color, width: mix(DISCREET.width, LEADING.width, lead), alpha, cap: 'round' }, () => {
        for (const [from, to, isKnown] of figure.segments) {
          if (!isKnown && leaving < 0.5) continue;
          const line = projectSegment(camera, from, to, view.width, view.height);
          if (!line) continue;
          const [x0, y0, x1, y1] = line;
          const length = Math.hypot(x1 - x0, y1 - y0);
          if (length < 3 * gap) continue;
          const [toX, toY] = [gap * (x1 - x0) / length, gap * (y1 - y0) / length];
          ctx.moveTo(x0 + toX, y0 + toY);
          ctx.lineTo(x1 - toX, y1 - toY);
        }
      });
    }
  }

  /* The leading name and the others are written apart because the names of the stars are placed
     between the two: each gives way to the ones before. */
  function drawNames(ctx, { camera, frame, away }, placer, leading) {
    const leaving = 1 - smoothStep(6 * away);
    if (leaving === 0) return;
    // in a steady order, whatever the order in which they came into view
    for (const one of shown) {
      if ((one === leader) !== leading || one.light < 0.02) continue;
      const text = t('constellationNames')[one.figure.id];
      const size = mix(DISCREET.size, LEADING.size, one.lead);
      const halfWidth = labelWidth(ctx, text, size) / 2 + 3;
      const halfHeight = big(0.6 * size);
      const middleOf = (spot) => {
        const seen = project(camera, scale(one.figure.namesAt[spot], SOMEWHERE));
        if (!seen) return null;
        // the leading name stays inside the figure: at its edge, if its place is beyond it
        const insideX = clamp(seen[0], frame.x + halfWidth + EDGE, frame.x + frame.width - halfWidth - EDGE);
        const insideY = clamp(seen[1], frame.y + halfHeight + EDGE, frame.y + frame.height - halfHeight - EDGE);
        return [mix(seen[0], insideX, one.lead), mix(seen[1], insideY, one.lead)];
      };
      const rectAt = ([x, y]) => [x - halfWidth, y - halfHeight, x + halfWidth, y + halfHeight];
      const id = `constellation ${shown.indexOf(one)}`;
      // a name that has faded out for lack of room comes back at another of its places, if it fits
      if (placer.isGone(id)) {
        const spot = one.figure.namesAt.findIndex((_, i) => {
          const middle = middleOf(i);
          return middle && placer.fits(rectAt(middle));
        });
        one.spot = Math.max(0, spot);
      }
      const middle = middleOf(one.spot);
      if (!middle) continue;
      const alpha = placer.place(id, rectAt(middle), one.light > 0.3);
      if (alpha === 0) continue;
      label(ctx, text, ...middle, {
        size, color: COLOR.a2, align: 'center', base: 'middle', halo: true,
        alpha: alpha * leaving * mix(DISCREET.name * Math.min(1, 1.3 * one.light), LEADING.name, one.lead),
      });
    }
  }

  return {
    prefer(id) {
      preferred = id;
    },
    follow() {
      preferred = null;
    },
    keep: () => ({
      preferred, leader: shown.indexOf(leader), along: [...along].map((figure) => figures.indexOf(figure)),
      looks: shown.map(({ light, lead, spot }) => ({ light, lead, spot })),
    }),
    putBack(kept) {
      preferred = kept.preferred;
      leader = shown[kept.leader] ?? null;
      along = new Set(kept.along.map((i) => figures[i]));
      shown.forEach((one, i) => Object.assign(one, kept.looks[i]));
    },
    takeAlong(stars) {
      along = new Set(figures.filter((figure) => (
        figure === leader?.figure || stars.some((star) => figure.stars.has(star)))));
    },
    drawLines,
    drawNames,
  };
}
