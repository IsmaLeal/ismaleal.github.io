/* The texts of stage 2 · a photo is many numbers (see ../texts.js).
   A dot of a photo is a "puntito" / "dot"; a point of a space is a "punto" / "point". How light a dot is goes from 0 (black) to 255 (white), as the colours
   of stage 1. 5000 in the key idea s2k2 is the dots of a face picture, 64 × 80, rounded.
   "La cara con barras" / "the face with sliders" is the face of stage 1, after its title. */
export default {
  s2h: { es: 'Una foto son muchos números', en: 'A photo is many numbers' },
  s2p1: {
    es: 'Una foto en blanco y negro está hecha de puntitos, cada uno de un gris. Para el ordenador, cada puntito es un número: lo claro que es.',
    en: 'A black-and-white photo is made of tiny dots, each one a shade of grey. To a computer, each dot is a number: how light it is.',
  },

  /* key ideas */
  s2k1: {
    es: 'Cada puntito de una foto es una dimensión.',
    en: 'Each dot of a photo is a dimension.',
  },
  s2k2: {
    es: 'Una cara = un punto en un espacio de unas 5000 dimensiones.',
    en: 'A face = a point in a space of about 5,000 dimensions.',
  },
  s2k3: {
    es: 'La media de dos caras: el punto a medio camino entre ellas.',
    en: 'The average of two faces: the point halfway between them.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s2c0: {
    es: (name) => `Esta es una foto de ${name}. Acércate con la barra del zoom hasta ver sus puntitos.`,
    en: (name) => `This is a photo of ${name}. Zoom in with the zoom slider until you see its dots.`,
  },
  s2c0b: {
    es: 'Los números van de 0, negro, a 255, blanco. Arrastra la foto para recorrerla.',
    en: 'The numbers go from 0, black, to 255, white. Drag the photo to move around it.',
  },
  s2c0c: {
    es: 'Toda la foto son números como estos. Pulsa siguiente.',
    en: 'The whole photo is numbers like these. Press next.',
  },
  s2c1: {
    es: 'Cada puntito tiene su propia barra. Mueve la del puntito marcado.',
    en: 'Each dot has a slider of its own. Move the one for the marked dot.',
  },
  s2c1b: {
    es: 'Toca otro puntito: también tiene su barra.',
    en: 'Tap another dot: it has a slider too.',
  },
  s2c1c: { es: 'Ahora mueve su barra.', en: 'Now move its slider.' },
  s2c1d: {
    es: 'Cada puntito cambia sin tocar los demás. Pulsa siguiente.',
    en: 'Each dot changes without touching the others. Press next.',
  },
  s2c2: {
    es: 'Ahora aléjate del todo con la barra del zoom.',
    en: 'Now zoom all the way out with the zoom slider.',
  },
  s2c2b: {
    es: (across, down, total) => `La foto tiene ${across} puntitos de ancho y ${down} de alto: unos ${total} puntitos, unas ${total} dimensiones. Pulsa siguiente.`,
    en: (across, down, total) => `The photo is ${across} dots wide and ${down} tall: about ${total.toLocaleString('en-US')} dots, about ${total.toLocaleString('en-US')} dimensions. Press next.`,
  },
  s2c3: {
    es: 'Con tres de sus puntitos, esta cara es un punto de una caja, como la cara con barras. Mueve una barra.',
    en: 'With three of its dots, this face is a point in a box, like the face with sliders. Move a slider.',
  },
  s2c3b: {
    es: (total) => `Las demás barras, unas ${total}, también mueven el punto, cada una en su propia dirección: no caben en un dibujo.`,
    en: (total) => `The other sliders, about ${total.toLocaleString('en-US')} of them, move the point too, each in a direction of its own: they do not fit in a drawing.`,
  },
  s2c4: {
    es: 'Otra cara es otro punto de la caja. Mueve la barra: el punto va de una cara a la otra.',
    en: 'Another face is another point in the box. Move the slider: the point goes from one face to the other.',
  },
  s2c4b: { es: 'Ahora deja la barra en la mitad.', en: 'Now leave the slider in the middle.' },
  // from, to: the number of dot 1 in each face, in the order of the slider; middle: the number
  // halfway
  s2c4c: {
    es: (from, to, middle) => `A medio camino está la media de las dos caras: en cada puntito, el número de en medio. Puntito 1: entre ${from} y ${to}, ${middle}.`,
    en: (from, to, middle) => `Halfway is the average of the two faces: on each dot, the number in the middle. Dot 1: between ${from} and ${to}, ${middle}.`,
  },

  /* the sliders: the name of each, and of its two ends */
  s2dot1: { es: 'puntito 1', en: 'dot 1' },
  s2dot2: { es: 'puntito 2', en: 'dot 2' },
  s2dot3: { es: 'puntito 3', en: 'dot 3' },
  s2marked: { es: 'puntito marcado', en: 'marked dot' },
  s2black: { es: 'negro', en: 'black' },
  s2white: { es: 'blanco', en: 'white' },
  s2zoom: { es: 'zoom', en: 'zoom' },
  s2far: { es: 'lejos', en: 'far' },
  s2near: { es: 'cerca', en: 'close' },

  /* buttons */
  s2add: { es: '+ otra cara', en: '+ another face' },

  /* labels of the figure */
  s2thisface: { es: 'esta cara', en: 'this face' },
  s2mean: { es: 'la media', en: 'the average' },
  s2whole: { es: 'la foto entera', en: 'the whole photo' },
  s2enlarged: { es: 'lo del recuadro, ampliado', en: 'the framed part, enlarged' },
  s2dragme: { es: '↔ arrastra la foto', en: '↔ drag the photo' },
  s2tapme: { es: 'toca un puntito', en: 'tap a dot' },
  s2dots: {
    es: (count) => `${count} puntitos`,
    en: (count) => `${count} dots`,
  },
  s2more: {
    es: (total) => `… y unas ${total} direcciones más`,
    en: (total) => `… and about ${total.toLocaleString('en-US')} more directions`,
  },
  s2nodata: {
    es: 'No se han podido cargar las caras. Prueba a recargar la página.',
    en: 'The faces could not be loaded. Try reloading the page.',
  },
};
