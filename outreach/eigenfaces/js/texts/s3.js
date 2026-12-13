/* The texts of stage 3 · where the faces live (see ../texts.js).
   As in stages 1 and 2: stage 1's face is "la cara con barras" / "the face with sliders"; a dot
   of a photo is a "puntito" / "dot" and holds a number, from 0 (black) to 255 (white), and a photo
   has about 5000 of them; "la media" / "the average" of two faces is what stage 2 ends with, and
   "la cara media" / "the mean face", as the later stages call it, is the average of every face. */

/* A whole number as the language writes it: Spanish groups thousands with a space from
   10 000 on (one that never breaks the line), English with a comma from 1,000 on. */
const spanishNumber = (n) => (
  n >= 10000 ? n.toLocaleString('en-US').replace(/,/g, '\u00a0') : `${n}`);
const englishNumber = (n) => n.toLocaleString('en-US');

export default {
  s3h: { es: '¿Dónde viven las caras?', en: 'Where do faces live?' },
  s3p1: {
    es: 'Una foto de unos 5000 puntitos es un punto de un espacio de unas 5000 dimensiones. '
      + '¿Cuántos puntos de ese espacio son caras?',
    en: 'A photo of about 5,000 dots is a point in a space of about 5,000 dimensions. '
      + 'How many points of that space are faces?',
  },
  // male, white: how many of every 100 photos show men, and white people
  s3note: {
    es: (male, white) => `Se parece a quien más sale en las fotos: de cada 100, unas ${male} son `
      + `de hombres y unas ${white}, de personas blancas. Son fotos de noticias de los años `
      + '2000: muchos políticos.',
    en: (male, white) => `It looks like whoever is in most of the photos: of every 100, about `
      + `${male} are of men and about ${white} of white people. They are news photos from the `
      + '2000s: lots of politicians.',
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

  /* captions: one per step, and within a step one per thing to do next */
  s3c0: {
    es: 'Elige un punto al azar de este espacio: cada puntito de la foto, con un número '
      + 'cualquiera. Pulsa 🎲 punto al azar.',
    en: 'Pick a random point of this space: every dot of the photo with any number at all. '
      + 'Press 🎲 random point.',
  },
  s3c0b: {
    es: 'Ruido de tele. En la cara con barras, cualquier punto daba una cara. Aquí, no. '
      + 'Pulsa otra vez.',
    en: 'TV static. For the face with sliders, any point gave a face. Not here. Press again.',
  },
  s3c0c: {
    es: 'Ruido, una y otra vez. ¿Cuántas fotos distintas hay en este espacio? Pulsa siguiente.',
    en: 'Static, again and again. How many different photos are there in this space? '
      + 'Press next.',
  },
  // greys: the numbers a dot can hold; dots: the dots of a photo
  s3c1: {
    es: (greys, dots) => `Cada puntito puede tener ${greys} números distintos, y hay ${dots} `
      + `puntitos. Las fotos posibles: ${greys} × ${greys} × ${greys} × …, ${dots} veces.`,
    en: (greys, dots) => `Each dot can hold ${greys} different numbers, and there are `
      + `${englishNumber(dots)} dots. The possible photos: ${greys} × ${greys} × ${greys} × …, `
      + `${englishNumber(dots)} times.`,
  },
  s3c1b: {
    es: (digits) => `Un número de ${spanishNumber(digits)} cifras: hay muchísimas más fotos `
      + 'posibles que átomos en el universo. Las caras ocupan un rincón diminuto de este '
      + 'espacio: casi todo lo demás es ruido. Pulsa siguiente.',
    en: (digits) => `A number with ${englishNumber(digits)} digits: there are vastly more `
      + 'possible photos than atoms in the universe. Faces take up a tiny corner of this '
      + 'space: almost everything else is static. Press next.',
  },
  // marked: how many dots the figure marks, 1 or 2
  s3c2: {
    es: (marked) => 'La barra de antes, ahora con todos los puntitos de la foto: cada uno va de '
      + 'su número en una cara a su número en la otra. Muévela y mira '
      + `${marked === 1 ? 'el puntito marcado' : 'los dos puntitos marcados'}.`,
    en: (marked) => 'The slider from before, now with every dot of the photo: each one goes '
      + 'from its number in one face to its number in the other. Move it and watch the '
      + `${marked === 1 ? 'marked dot' : 'two marked dots'}.`,
  },
  s3c2mid: { es: 'Ahora deja la barra en la mitad.', en: 'Now leave the slider in the middle.' },
  s3c2b: {
    es: 'A medio camino, la media de las dos caras: un fantasma. Pero sigue pareciendo una '
      + 'cara, nada que ver con el ruido. Pulsa siguiente.',
    en: 'Halfway, the average of the two faces: a ghost. But it still looks like a face, '
      + 'nothing like the static. Press next.',
  },
  s3c3: {
    es: 'La media de dos caras: en cada puntito, el número de en medio. ¿Y la media de tres? '
      + 'Pulsa + otra cara.',
    en: 'The average of two faces: on each dot, the number in the middle. And the average of '
      + 'three? Press + another face.',
  },
  s3c3few: {
    es: (count) => `La media de ${count} caras: en cada puntito, la media de sus ${count} `
      + 'números. Aún se distinguen caras sueltas. Añade más.',
    en: (count) => `The average of ${count} faces: on each dot, the average of its ${count} `
      + 'numbers. Single faces still show through. Add more.',
  },
  s3c3many: {
    es: 'Cuantas más caras, menos cambia la media: se va calmando. Sigue añadiendo.',
    en: 'The more faces, the less the average changes: it settles down. Keep adding.',
  },
  s3c3all: {
    es: (photos) => `La media de todas, unas ${spanishNumber(photos)} fotos: la cara media. `
      + 'Todas las caras juntas son una nube de puntos, y la cara media está en su centro.',
    en: (photos) => `The average of all of them, about ${englishNumber(photos)} photos: `
      + 'the mean face. All the faces together are a cloud of points, and the mean face '
      + 'sits at its centre.',
  },
  s3loadfail: {
    es: 'No se han podido cargar las caras. Recarga la página.',
    en: 'The faces could not be loaded. Reload the page.',
  },

  /* controls */
  s3random: { es: '🎲 punto al azar', en: '🎲 random point' },
  s3add: { es: '+ otra cara', en: '+ another face' },
  s3addmany: {
    es: (count) => `+ ${count} caras`,
    en: (count) => `+ ${count} faces`,
  },
  s3addall: { es: '+ todas las demás', en: '+ all the rest' },

  /* labels of the figure */
  s3penface: { es: 'cara con barras al azar', en: 'random face with sliders' },
  s3randomphoto: { es: 'foto al azar', en: 'random photo' },
  s3atoms: {
    es: (zeros) => `átomos del universo: un 1 y unos ${zeros} ceros`,
    en: (zeros) => `atoms in the universe: a 1 and about ${zeros} zeros`,
  },
  s3possible: {
    es: (digits) => `fotos posibles: un número de ${spanishNumber(digits)} cifras`,
    en: (digits) => `possible photos: a number with ${englishNumber(digits)} digits`,
  },
  s3sketch: { es: 'esquema: todas las fotos posibles', en: 'sketch: every possible photo' },
  s3zoomed: {
    es: 'esquema, ampliado: la nube de caras',
    en: 'sketch, zoomed in: the cloud of faces',
  },
  s3cloud: { es: 'caras', en: 'faces' },
  s3static: { es: 'ruido', en: 'static' },
  s3average: { es: 'media', en: 'average' },
  s3meanface: { es: 'la cara media', en: 'the mean face' },
  s3averageof: {
    es: (count) => `la media de ${spanishNumber(count)} caras`,
    en: (count) => `the average of ${englishNumber(count)} faces`,
  },
  s3andmore: {
    es: (count) => `… y ${spanishNumber(count)} más`,
    en: (count) => `… and ${englishNumber(count)} more`,
  },
  s3andrest: {
    es: (count) => `… y unas ${spanishNumber(count)} más`,
    en: (count) => `… and about ${englishNumber(count)} more`,
  },
};
