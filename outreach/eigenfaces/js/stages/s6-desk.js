/* Stage 6 · a desk of tiles. Each tile is a picture (an eigenface, or a direction with a name),
   its name under it, and under the name either a slider drawn on the canvas or a bar that says
   how long that side of the cloud of faces is.

   A tile is drawn from an item:
     picture     a small canvas of the painter (see s6-pictures.js); null draws an empty oval
     number      shown first in the name, in the colour of the curves (or '' for none)
     name        shown after the number, in its own colour (or '' for none)
     position    the knob of the slider, from 0 (left end) to 1 (right end); or
     bar         the bar, from 0 to 1 (the whole track)
     zeroAt      where the slider leaves the picture as it is, from 0 to 1 (a tick on the track)
     alpha       how much the tile has faded in, from 0 to 1 */
import { TAU, clamp } from '../math.js';
import { COLOR, stroke, fillRect, pencilLine, dot, label, labelWidth, pulseAt, isPhone } from '../draw.js';

const NAME_ROOM = 20;       // px under the picture for the name
const SLIDER_ROOM = 26;     // px under the name for the slider or the bar
const GAP = 10;             // px between tiles
const MOST_PICTURE = 150;   // px, the tallest picture of a tile
const TRACK_REACH = 16;     // px above and below a track where a press grabs the knob
const KNOB = 7;             // px, the radius of a knob
const NAME_SIZE = 13;       // px, the type of a name, made smaller (down to the next) to fit
const SMALLEST_NAME_SIZE = 10;
const LEAST_PICTURE = 30;   // px: when the picture of a tile with a name would be lower, it goes at the left of the name
const LEAST_COLUMN = 72;    // px, on a phone, the narrowest tile whose name can be read

/* Where `count` tiles go in a region { x, y, width, height }: in the number of columns (one
   that divides count) that gives the tallest pictures. aspect: the width over the height of a
   picture. names: the tiles have names, not only numbers, and need the width to read them. Returns one tile per item:
   { x, y, width, height, pictureX, pictureY, pictureHeight, nameX, nameY, nameRoom, trackY, trackLeft, trackRight },
   where (pictureX, pictureY) is the middle of the picture, and nameX that of the name, which has nameRoom px. */
export function layoutDesk(region, count, aspect, names = false) {
  let best = null;
  for (let columns = 1; columns <= count; columns++) {
    if (count % columns !== 0) continue;
    const rows = count / columns;
    const width = (region.width - GAP * (columns - 1)) / columns;
    const height = (region.height - GAP * (rows - 1)) / rows;
    const pictureHeight = Math.min(MOST_PICTURE, height - NAME_ROOM - SLIDER_ROOM,
      (width - 8) / aspect);
    if (isPhone() && names && columns > 1 && width < LEAST_COLUMN) continue;
    if (!best || pictureHeight > best.pictureHeight) {
      best = { columns, rows, width, height, pictureHeight };
    }
  }
  if (names && best.pictureHeight < LEAST_PICTURE) return layoutAside(region, count, aspect, best);
  const { columns, rows, width } = best;
  const pictureHeight = Math.max(1, best.pictureHeight);
  const tileHeight = pictureHeight + NAME_ROOM + SLIDER_ROOM;
  const top = region.y + (region.height - rows * tileHeight - (rows - 1) * GAP) / 2;
  const trackHalf = Math.min(width - 2 * KNOB - 4, Math.max(pictureHeight * aspect * 1.5, 80)) / 2;
  const tiles = [];
  for (let index = 0; index < count; index++) {
    const x = region.x + (index % columns) * (width + GAP);
    const y = top + Math.floor(index / columns) * (tileHeight + GAP);
    const middle = x + width / 2;
    tiles.push({
      x, y, width, height: tileHeight,
      pictureX: middle,
      pictureY: y + pictureHeight / 2,
      pictureHeight,
      nameX: middle,
      nameY: y + pictureHeight + NAME_ROOM - 5,
      nameRoom: width - 4,
      trackY: y + pictureHeight + NAME_ROOM + SLIDER_ROOM / 2,
      trackLeft: middle - trackHalf,
      trackRight: middle + trackHalf,
    });
  }
  return tiles;
}

/* The same tiles where the figure is too low for a picture over its name (a small phone): the picture at the left, and
   beside it the name, with the slider under it. */
function layoutAside(region, count, aspect, { columns, rows, width }) {
  const height = Math.min(MOST_PICTURE, (region.height - GAP * (rows - 1)) / rows);
  const pictureHeight = Math.max(1, Math.min(height, (width / 3) / aspect));
  const across = pictureHeight * aspect;
  const top = region.y + (region.height - rows * height - (rows - 1) * GAP) / 2;
  return Array.from({ length: count }, (_, index) => {
    const x = region.x + (index % columns) * (width + GAP);
    const y = top + Math.floor(index / columns) * (height + GAP);
    const left = x + across + 6;
    const middle = y + height / 2;
    return {
      x, y, width, height,
      pictureX: x + across / 2,
      pictureY: middle,
      pictureHeight,
      nameX: (left + x + width) / 2,
      nameY: middle - 2,
      nameRoom: x + width - left,
      trackY: middle + 13,
      trackLeft: left + KNOB + 2,
      trackRight: x + width - KNOB - 2,
    };
  });
}

/* The tile under (x, y), or -1. */
export function tileAt(tiles, x, y) {
  return tiles.findIndex((tile) => x >= tile.x && x <= tile.x + tile.width
    && y >= tile.y - 4 && y <= tile.trackY + TRACK_REACH);
}

/* Is (·, y) close enough to the track of the tile to grab its knob? */
export function isOnTrack(tile, y) {
  return Math.abs(y - tile.trackY) <= TRACK_REACH;
}

/* The position of the knob, from 0 to 1, under a pointer at x. */
export function positionAt(tile, x) {
  return clamp((x - tile.trackLeft) / (tile.trackRight - tile.trackLeft), 0, 1);
}

/* The number of a tile, then its name in its own colour, centred at (x, y), in a type small
   enough to fit in `room` px across. */
function drawName(ctx, number, name, x, y, room, alpha) {
  const parts = [];
  if (number !== '') parts.push({ text: `${number}`, color: COLOR.curve });
  if (number !== '' && name) parts.push({ text: ' · ', color: COLOR.ink });
  if (name) parts.push({ text: name, color: COLOR.a3 });
  const widthsAt = (size) => parts.map((part) => labelWidth(ctx, part.text, size));
  const totalAt = (size) => widthsAt(size).reduce((sum, width) => sum + width, 0);
  let size = NAME_SIZE;
  while (size > SMALLEST_NAME_SIZE && totalAt(size) > room) size -= 1;
  const widths = widthsAt(size);
  let penX = x - totalAt(size) / 2;
  parts.forEach((part, index) => {
    label(ctx, part.text, penX, y, { size, color: part.color, alpha: 0.95 * alpha });
    penX += widths[index];
  });
}

/* "Touch this" on the figure: a ring that pulses around a knob. */
export function drawKnobHint(ctx, x, y, seconds) {
  const pulse = pulseAt(seconds);
  stroke(ctx, { color: COLOR.a1, alpha: 0.4 + 0.6 * pulse, width: 2 }, () => {
    ctx.arc(x, y, KNOB + 5 + 4 * pulse, 0, TAU);
  });
}

/* Draws the tiles. options: { selected: index of the tile outlined in the accent colour (-1:
   none), hinted: index of the tile whose knob pulses (-1: none), seconds: for the pulse }. */
export function drawDesk(ctx, painter, tiles, items, options = {}) {
  const { selected = -1, hinted = -1, seconds = 0 } = options;
  items.forEach((item, index) => {
    const tile = tiles[index];
    const alpha = item.alpha ?? 1;
    const isSelected = index === selected;
    if (item.picture) {
      painter.draw(ctx, item.picture, tile.pictureX, tile.pictureY, tile.pictureHeight, {
        alpha, outline: isSelected ? COLOR.a1 : COLOR.ink,
      });
    } else {
      painter.drawEmpty(ctx, tile.pictureX, tile.pictureY, tile.pictureHeight, 0.35);
    }
    drawName(ctx, item.number ?? '', item.name ?? '', tile.nameX, tile.nameY, tile.nameRoom,
      item.picture ? 1 : 0.5);

    const { trackLeft, trackRight, trackY } = tile;
    const length = trackRight - trackLeft;
    if (item.bar !== undefined) {
      fillRect(ctx, trackLeft, trackY - 3, length, 6, COLOR.ink, 0.12);
      fillRect(ctx, trackLeft, trackY - 3, length * item.bar, 6, COLOR.curve, alpha);
      return;
    }
    if (item.position === undefined) return;
    pencilLine(ctx, trackLeft, trackY, trackRight, trackY, COLOR.ink, 0.7);
    const zeroX = trackLeft + length * item.zeroAt;
    stroke(ctx, { color: COLOR.ink, alpha: 0.7, width: 1.2 }, () => {
      ctx.moveTo(zeroX, trackY - 6);
      ctx.lineTo(zeroX, trackY + 6);
    });
    const knobX = trackLeft + length * item.position;
    dot(ctx, knobX, trackY, KNOB, isSelected ? COLOR.a1 : COLOR.curve, alpha);
    if (index === hinted) drawKnobHint(ctx, knobX, trackY, seconds);
  });
}
