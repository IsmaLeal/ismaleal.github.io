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
    es: 'Antes, cualquier punto de la caja era una cara. ¿Y en este espacio, el de las fotos de verdad, con sus 5000 dimensiones? ¿Cuántos puntos son caras?',
    en: 'Before, any point in the box was a face. What about this space, the one of real photos, with its 5,000 dimensions? How many of its points are faces?',
  },
  // male, white: how many of every 100 photos show men, and white people
  s3note: {
    es: (male, white) => `¿Te recuerda a alguien? Se parece a quien más sale en las fotos: de cada 100, unas ${male} son de hombres y unas ${white}, de personas blancas. Son fotos de noticias de los años 2000, o sea, muchos políticos.`,
    en: (male, white) => `Remind you of anyone? It looks like whoever is in most of the photos: of every 100, about ${male} are of men and about ${white} of white people. They’re news photos from the 2000s, so, lots of politicians.`,
  },

  /* key ideas */
  s3k0: {
    es: 'Casi todos los puntos de este espacio son ruido. No caras: ruido.',
    en: 'Almost every point of this space is static. Not faces: static.',
  },
  s3k1: {
    es: 'Las caras viven juntas: vas de una a otra y por el camino sigue habiendo caras.',
    en: 'Faces live together: go from one to another and it’s faces all the way.',
  },
  s3k2: {
    es: 'La cara media: el centro de la nube de caras.',
    en: 'The mean face: the centre of the cloud of faces.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s3c0: {
    es: 'A la izquierda, la cara de las barras. A la derecha, una foto de verdad, aún por elegir. | Dale a 🎲 punto al azar, a ver qué sale.',
    en: 'On the left, the face with sliders. On the right, a real photo, still to be picked. | Press 🎲 random point and see what comes out.',
  },
  s3c0b: {
    es: 'Ruido de tele. Con las barras, cualquier punto era una cara; aquí, ni de broma. | Dale otra vez.',
    en: 'TV static. With the sliders any point was a face; here, not a chance. | Press again.',
  },
  s3c0c: {
    es: 'Ruido, una y otra vez. ¿Pues cuántas fotos distintas hay aquí? | Dale a siguiente.',
    en: 'Static, again and again. So how many different photos are there in here? | Press next.',
  },
  // greys: the numbers a dot can hold; dots: the dots of a photo
  s3c1: {
    es: (greys, dots) => `Cada puntito puede tener ${greys} grises, y hay ${dots} puntitos. Así que ${greys} × ${greys} × ${greys} × …, ${dots} veces. | Espera a que termine de escribirse.`,
    en: (greys, dots) => `Each dot can be ${greys} greys, and there are ${englishNumber(dots)} dots. So ${greys} × ${greys} × ${greys} × …, ${englishNumber(dots)} times. | Wait for it to finish writing itself.`,
  },
  s3c1b: {
    es: (digits) => `Un número de ${spanishNumber(digits)} cifras. Los átomos del universo, a su lado, son una rayita. Y las caras, un rincón diminuto de todo esto. | Dale a siguiente.`,
    en: (digits) => `A number with ${englishNumber(digits)} digits. Next to it, the atoms in the universe are a tiny line. And faces are one tiny corner of all this. | Press next.`,
  },
  s3c2: {
    es: 'La barra de antes, pero ahora con todos los puntitos a la vez. | Muévela y fíjate en los números.',
    en: 'The slider from before, but now with every dot at once. | Move it and keep an eye on the numbers.',
  },
  s3c2mid: {
    es: 'Una cara se va convirtiendo en la otra. | Déjala justo en la mitad.',
    en: 'One face is turning into the other. | Leave it right in the middle.',
  },
  s3c2b: {
    es: 'Un fantasma, sí. Pero un fantasma con cara, nada que ver con el ruido de antes. | Dale a siguiente.',
    en: 'A ghost, yes. But a ghost with a face, nothing like the static from before. | Press next.',
  },
  s3c3: {
    es: 'La media de dos caras. ¿Y la de tres? | Dale a + otra cara.',
    en: 'The average of two faces. And of three? | Press + another face.',
  },
  s3c3few: {
    es: (count) => `La media de ${count} caras. Todavía se cuela alguna suelta, ¿la ves? | Echa más.`,
    en: (count) => `The average of ${count} faces. You can still make some of them out, can’t you? | Throw in more.`,
  },
  s3c3many: {
    es: 'Cuantas más echas, menos cambia. Se va calmando. | Sigue echando caras.',
    en: 'The more you add, the less it changes. It’s settling down. | Keep adding faces.',
  },
  s3c3all: {
    es: (photos) => `Unas ${spanishNumber(photos)} fotos, todas juntas: la cara media. No es nadie, y es el centro de la nube. | Pasa a la siguiente etapa.`,
    en: (photos) => `About ${englishNumber(photos)} photos, all together: the mean face. It’s nobody, and it’s the centre of the cloud. | Go to the next stage.`,
  },
  s3loadfail: {
    es: 'No se han podido cargar las caras. | Recarga la página.',
    en: 'The faces could not be loaded. | Reload the page.',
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
  s3penface: {
    es: 'cara de barras al azar',
    en: 'random slider face',
  },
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
