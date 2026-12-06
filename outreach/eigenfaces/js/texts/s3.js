/* The texts of stage 3 · where the faces live (see ../texts.js). */

/* A whole number as the language writes it: Spanish groups thousands with a space from
   10 000 on (one that never breaks the line), English with a comma from 1,000 on. */
const spanishNumber = (n) => (n >= 10000 ? n.toLocaleString('en-US').replace(/,/g, ' ') : `${n}`);
const englishNumber = (n) => n.toLocaleString('en-US');

export default {
  s3h: { es: '¿Dónde viven las caras?', en: 'Where do faces live?' },
  s3p1: {
    es: 'Una foto de 5000 puntitos es un punto de un espacio de 5000 dimensiones. '
      + '¿Cuántos puntos de ese espacio son caras?',
    en: 'A photo of 5000 dots is a point in a space with 5000 dimensions. '
      + 'How many points of that space are faces?',
  },
  // male, white: how many of every 10 photos show men, and white people
  s3note: {
    es: (male, white) => `De cada 10 fotos, unas ${male} son de hombres y unas ${white}, `
      + 'de personas blancas. Son fotos de noticias de los años 2000: muchos políticos.',
    en: (male, white) => `Of every 10 photos, about ${male} are of men and about ${white} `
      + 'of white people. They are news photos from the 2000s: lots of politicians.',
  },

  /* key ideas */
  s3k0: {
    es: 'Casi todos los puntos de este espacio son ruido, no caras.',
    en: 'Almost every point of this space is static, not a face.',
  },
  s3k1: {
    es: 'Las caras viven juntas: entre dos caras, todavía algo con cara.',
    en: 'Faces live together: between two faces, still something face-like.',
  },
  s3k2: {
    es: 'La cara media: el centro de la nube de caras.',
    en: 'The mean face: the centre of the cloud of faces.',
  },
  s3k3: {
    es: 'La cara media se parece a quien está en la nube.',
    en: 'The mean face looks like whoever is in the cloud.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s3c0: {
    es: 'Elige un punto al azar de este espacio: cada puntito de la foto, con un brillo '
      + 'cualquiera. Pulsa 🎲 punto al azar.',
    en: 'Pick a random point of this space: every dot of the photo with any brightness at all. '
      + 'Press 🎲 random point.',
  },
  s3c0b: {
    es: 'Ruido de tele. En la cara de barras, cualquier punto daba una cara. Aquí, no. '
      + 'Pulsa otra vez.',
    en: 'TV static. With the slider face, any point gave a face. Not here. Press again.',
  },
  s3c0c: {
    es: 'Ruido, una y otra vez. Las caras ocupan un rincón diminuto de este espacio: casi todo '
      + 'lo demás es ruido. Pulsa siguiente.',
    en: 'Static, again and again. Faces take up a tiny corner of this space: almost everything '
      + 'else is static. Press next.',
  },
  s3c1: {
    es: 'Ahora dos caras de verdad, con los ojos en los mismos puntitos. Mueve la barra: cada '
      + 'puntito pasa poco a poco del brillo de una al de la otra.',
    en: 'Now two real faces, with the eyes on the same dots. Move the slider: every dot goes '
      + 'little by little from its brightness in one face to its brightness in the other.',
  },
  s3c1mid: { es: 'Ahora deja la barra en la mitad.', en: 'Now leave the slider in the middle.' },
  s3c1b: {
    es: 'A medio camino, las dos caras se mezclan: un fantasma. Pero sigue pareciendo una cara, '
      + 'nada que ver con el ruido. Pulsa siguiente.',
    en: 'Halfway, the two faces blend into a ghost. But it still looks like a face, nothing '
      + 'like the static. Press next.',
  },
  s3c2: {
    es: 'Ahora muchas caras a la vez: en cada puntito, la media de sus brillos. Sube la barra.',
    en: 'Now many faces at once: on every dot, the average of their brightnesses. '
      + 'Move the slider up.',
  },
  s3c2few: {
    es: (count) => `La media de ${count} caras: aún se distinguen caras sueltas. Sube más.`,
    en: (count) => `The average of ${count} faces: single faces still show through. Go higher.`,
  },
  s3c2many: {
    es: 'Cuantas más caras, menos cambia la media: se va calmando. Súbela hasta el final.',
    en: 'The more faces, the less the average changes: it settles down. Take it all the way.',
  },
  s3c2all: {
    es: (photos) => `La media de todas, unas ${spanishNumber(photos)} fotos: la cara media. `
      + 'Todas las caras juntas son una nube de puntos, y la cara media está en su centro. '
      + 'Pulsa siguiente.',
    en: (photos) => `The average of all of them, about ${englishNumber(photos)} photos: `
      + 'the mean face. All the faces together are a cloud of points, and the mean face '
      + 'sits at its centre. Press next.',
  },
  s3c3: {
    es: (people) => `¿Quién está en la nube? Unas ${spanishNumber(people)} personas: `
      + 'cada cuadro es una, más grande cuantas más fotos tiene. Toca uno.',
    en: (people) => `Who is in the cloud? About ${englishNumber(people)} people: `
      + 'each square is one of them, bigger the more photos they have. Tap one.',
  },
  s3c3b: {
    es: (name, photos) => `${name}: ${photos}. Toca otros, o pulsa siguiente.`,
    en: (name, photos) => `${name}: ${photos}. Tap others, or press next.`,
  },
  s3c4: {
    es: 'Ahora juega: toca a quien quieras y la cara viaja hasta esa persona, pasando por los '
      + 'fantasmas de en medio. O ve a la cara media, o a un punto al azar.',
    en: 'Now play: tap anyone and the face travels to them, through the ghosts in between. '
      + 'Or go to the mean face, or to a random point.',
  },
  s3loadfail: {
    es: 'No se han podido cargar las caras. Recarga la página.',
    en: 'The faces could not be loaded. Reload the page.',
  },

  /* controls */
  s3random: { es: '🎲 punto al azar', en: '🎲 random point' },
  s3meanbutton: { es: 'cara media', en: 'mean face' },
  s3faces: { es: 'caras en la media', en: 'faces in the average' },
  s3all: { es: 'todas', en: 'all' },

  /* labels of the figure */
  s3penface: { es: 'cara de barras al azar', en: 'random slider face' },
  s3randomphoto: { es: 'foto al azar', en: 'random photo' },
  s3sketch: { es: 'esquema: todas las fotos posibles', en: 'sketch: every possible photo' },
  s3cloud: { es: 'caras', en: 'faces' },
  s3static: { es: 'ruido', en: 'static' },
  s3average: { es: 'media', en: 'average' },
  s3meanface: { es: 'la cara media', en: 'the mean face' },
  s3one: { es: '1 cara, sin mezclar', en: '1 face, unmixed' },
  s3averageof: {
    es: (count) => `la media de ${spanishNumber(count)} caras`,
    en: (count) => `the average of ${englishNumber(count)} faces`,
  },
  s3andmore: { es: '… y las demás', en: '… and the rest' },
  s3photos: {
    es: (count) => (count === 1 ? '1 foto' : `${spanishNumber(count)} fotos`),
    en: (count) => (count === 1 ? '1 photo' : `${englishNumber(count)} photos`),
  },
  s3fromto: {
    es: (from, to) => `de ${from} a ${to}`,
    en: (from, to) => `from ${from} to ${to}`,
  },
  s3tapme: { es: 'tócame', en: 'tap me' },
};
