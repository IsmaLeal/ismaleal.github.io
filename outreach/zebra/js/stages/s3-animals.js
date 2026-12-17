/* Stage 3 · animals. The pattern grows on a silhouette: an emperor angelfish, a zebra or a
   fingertip. A ring shows what to try (a stroke down the head, a stroke along the back, a tap
   on the pad); the stripes start from wherever the reader's finger passes, across the stroke.
   Once something has grown, the caption says what is known about that animal. */
import { byId, figureBox, showKeyIdea, setPressed } from '../dom.js';
import { t, setText } from '../i18n.js';
import { clamp, mix } from '../math.js';
import { LOOKS } from '../skin.js';
import { SHAPES } from '../shapes.js';

/* kill: how fast the dark (or light) substance fades on this animal, chosen by eye
   stripes: how many fit across the silhouette
   stroke: the stroke to try, as points in the units of the shape; one point is a tap
   word: the word beside it
   say / fact: the captions before and after the reader's first touch */
const ANIMALS = {
  fish: {
    kill: 0.060, stripes: 30, word: 's3stroke', say: 's3dofish', fact: 's3cfish',
    stroke: [[184, 370], [184, 690]],
  },
  zebra: {
    kill: 0.0595, stripes: 28, word: 's3stroke', say: 's3dozebra', fact: 's3czebra',
    stroke: [[470, 115], [690, 195], [845, 210], [1000, 185], [1150, 160], [1300, 170], [1385, 205]],
  },
  finger: {
    kill: 0.060, stripes: 18, word: 's3tap', say: 's3dofinger', fact: 's3cfinger',
    stroke: [[400, 500]],
  },
};

const HINT_SECONDS = 2.6;    // one pass of the ring along the stroke, and a short rest

/* The point `along` (0 to 1) of the way through a line of points. */
function pointAlong(points, along) {
  if (points.length === 1) return points[0];
  const place = clamp(along, 0, 1) * (points.length - 1);
  const from = Math.min(points.length - 2, Math.floor(place));
  return [0, 1].map((axis) => mix(points[from][axis], points[from + 1][axis], place - from));
}

export default function setup(skin) {
  const caption = byId('s3cap');
  const keyIdea = byId('s3key');
  const buttons = { fish: byId('s3fish'), zebra: byId('s3zebra'), finger: byId('s3finger') };
  let active = false;
  let seconds = 0;
  let name = 'fish';
  let drawn = false;        // has the reader touched this silhouette since it was last empty?
  let everDrawn = false;

  function showGuidance() {
    setText(caption, drawn ? ANIMALS[name].fact : ANIMALS[name].say);
    showKeyIdea(keyIdea, everDrawn ? 's3k' : '');
    for (const [animal, button] of Object.entries(buttons)) setPressed(button, animal === name);
    byId('s3again').disabled = !drawn;
  }

  /* Puts the silhouette in the figure, empty. */
  function place() {
    const [left, top, width, height] = figureBox('s3');
    const shape = SHAPES[name];
    const shownWidth = shape.width * Math.min(width / shape.width, height / shape.height);
    skin.show({
      kill: ANIMALS[name].kill,
      stripe: shownWidth / ANIMALS[name].stripes,
      look: LOOKS[name],
      shape: { name, box: [left, top, width, height] },
    });
    skin.wipe();
    drawn = false;
    seconds = 0;
    showGuidance();
  }

  for (const [animal, button] of Object.entries(buttons)) {
    button.addEventListener('click', () => {
      name = animal;
      if (active) place();
    });
  }
  byId('s3again').addEventListener('click', () => { if (active) place(); });
  window.addEventListener('resize', () => { if (active) place(); });
  skin.listen(byId('s3').querySelector('.play'), () => 'drop', () => {
    drawn = true;
    everDrawn = true;
    showGuidance();
  });

  /* What to try: a dashed line with a ring that runs along it, or a ring to tap; and a word above. */
  function drawHint() {
    const points = ANIMALS[name].stroke.map(([x, y]) => skin.onShape(x, y));
    const { marks } = skin;
    marks.save();
    marks.strokeStyle = '#FEAC9E';
    marks.globalAlpha = 0.55;
    marks.lineWidth = 1.5;
    marks.setLineDash([4, 5]);
    marks.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? marks.moveTo(x, y) : marks.lineTo(x, y)));
    marks.stroke();
    marks.restore();
    const along = (seconds % HINT_SECONDS) / (HINT_SECONDS - 0.6);
    skin.callOut(...pointAlong(points, along), '', seconds);
    const top = Math.min(...points.map(([, y]) => y));
    const middle = (Math.min(...points.map(([x]) => x)) + Math.max(...points.map(([x]) => x))) / 2;
    skin.word(t(ANIMALS[name].word), middle, top - 32);
  }

  showGuidance();
  return {
    enter() {
      active = true;
      place();
    },
    leave() {
      active = false;
    },
    draw(dt) {
      if (!active) return;
      seconds += dt;
      if (!drawn) drawHint();
    },
    translate: showGuidance,
    done: () => everDrawn,
  };
}
