/* Stage 7 · the picture the reader can keep: their face as the computer sees it, its first 100
   numbers and the celebrities who look most like it. Drawn here, in the browser: the photo goes
   nowhere unless the reader sends it. The celebrities appear as the computer sees them. */
import { COLOR, fillRect, stroke, label } from '../draw.js';
import { t } from '../i18n.js';
import { drawPicture, drawName, faceOfPerson } from './s7-pictures.js';

const WIDTH = 1080;
const HEIGHT = 1350;
const NUMBERS = 100;
const GRID = 60;
const ADDRESS = 'ismaleal.github.io/outreach/eigenfaces';

/* A <canvas> with the picture. face: as setFace of s7-you.js makes it. */
export function resultCard(faces, face) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  const middle = WIDTH / 2;
  const write = (text, x, y, size, color = COLOR.ink, align = 'center') => {
    label(ctx, text, x, y, { size, color, align, alpha: 1, exact: true });
  };

  fillRect(ctx, 0, 0, WIDTH, HEIGHT, COLOR.bg);
  stroke(ctx, { color: COLOR.ink, alpha: 0.055, width: 1 }, () => {
    for (let x = GRID; x < WIDTH; x += GRID) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
    }
    for (let y = GRID; y < HEIGHT; y += GRID) {
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
    }
  });
  write(t('s7cardtitle'), middle, 108, 66);

  const [first, ...rest] = face.lookalikes;
  const pictures = [
    [face.normalized, face.example ? face.example.name : t('s7you'), 110, COLOR.a2],
    [faceOfPerson(faces, first.person), first.person.name, 590, COLOR.a1],
  ];
  for (const [pixels, name, x, color] of pictures) {
    drawPicture(ctx, pixels, faces, x, 170, 380, 475);
    drawName(ctx, name, x + 190, 662, 440, { size: 40, color, alpha: 1, exact: true });
  }
  write('≈', middle, 430, 90, COLOR.curve);

  const slot = (WIDTH - 160) / rest.length;
  rest.forEach(({ person }, place) => {
    const centre = 80 + slot * (place + 0.5);
    drawPicture(ctx, faceOfPerson(faces, person), faces, centre - 72, 770, 144, 180);
    drawName(ctx, person.name, centre, 962, slot - 14, { size: 26, alpha: 1, exact: true });
  });

  // the numbers: a bar each, up or down from a line, next to how much that number usually varies
  const left = 80;
  const step = (WIDTH - 2 * left) / NUMBERS;
  const base = 1135;
  for (let k = 0; k < NUMBERS; k++) {
    const amount = Math.max(-2.6, Math.min(2.6, face.coords[k] / faces.spread[k]));
    const reach = 26 * amount;
    fillRect(ctx, left + k * step, Math.min(base, base - reach), step - 3, Math.abs(reach) + 2,
      COLOR.curve);
  }
  write(t('s7cardnumbers'), middle, 1252, 34, COLOR.curve);
  write(ADDRESS, middle, 1312, 28, COLOR.ink);
  return canvas;
}

/* Hands the picture over: on a phone, the menu to share or save it; elsewhere, a download. */
export async function keepCard(canvas) {
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
  const file = new File([blob], 'eigenfaces.png', { type: 'image/png' });
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;   // the reader closed the menu
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
