/* The texts of stage 2 · a photo is many numbers (see ../texts.js).
   A dot of a photo is a "puntito" / "dot", the word stage 1 ends on; a point of a space is a
   "punto" / "point". How light a dot is goes from 0 (black) to 255 (white), as the colours
   of stage 1. 5000 in the key idea s2k2 is the dots of a face picture, 64 × 80, rounded. */
export default {
  s2h: { es: 'Una foto son muchos números', en: 'A photo is many numbers' },
  s2p1: {
    es: 'Una foto en blanco y negro está hecha de puntitos, cada uno de un gris. Para el ordenador, cada puntito es un número: lo claro que es.',
    en: 'A black-and-white photo is made of tiny dots, each one a shade of grey. To a computer, each dot is a number: how light it is.',
  },

  /* key ideas */
  s2k1: {
    es: 'Una foto en blanco y negro = un número por puntito. Cada puntito, una dimensión.',
    en: 'A black-and-white photo = one number per dot. Each dot, a dimension.',
  },
  s2k2: {
    es: 'Una cara = un punto en un espacio de unas 5000 dimensiones.',
    en: 'A face = a point in a space of about 5,000 dimensions.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s2c0: {
    es: 'Una foto de solo 3 puntitos. Cada barra dice lo claro que es uno: 0 es negro y 255, blanco. Mueve la del puntito 1.',
    en: 'A photo of just 3 dots. Each slider says how light one of them is: 0 is black and 255 is white. Move the one for dot 1.',
  },
  s2c0b: { es: 'Ahora la del puntito 2.', en: 'Now the one for dot 2.' },
  s2c0c: { es: 'Y ahora la del puntito 3.', en: 'And now the one for dot 3.' },
  s2c0d: {
    es: 'Tres puntitos, tres barras, tres dimensiones: cada foto de 3 puntitos es un punto de esta caja. Pulsa siguiente.',
    en: 'Three dots, three sliders, three dimensions: every 3-dot photo is a point in this box. Press next.',
  },
  s2c1: {
    es: (name) => `Una foto de verdad, de ${name}, también está hecha de puntitos. Acércate con la barra del zoom.`,
    en: (name) => `A real photo, of ${name}, is made of dots too. Zoom in with the zoom slider.`,
  },
  s2c1b: {
    es: 'Cada puntito es un cuadradito de un solo gris, con su número. Arrastra la foto para recorrerla.',
    en: 'Each dot is a little square of a single grey, with its number. Drag the photo to move around it.',
  },
  s2c1c: {
    es: 'Toda la foto son números como estos. Pulsa siguiente.',
    en: 'The whole photo is numbers like these. Press next.',
  },
  s2c2: {
    es: 'Cada puntito tiene su propia barra. Mueve la del puntito marcado.',
    en: 'Each dot has a slider of its own. Move the one for the marked dot.',
  },
  s2c2b: {
    es: 'Solo cambia ese puntito: los demás se quedan como estaban. Toca otro puntito.',
    en: 'Only that dot changes: the others stay as they were. Tap another dot.',
  },
  s2c2c: { es: 'Ahora mueve su barra.', en: 'Now move its slider.' },
  s2c2d: {
    es: 'Un número por puntito, y cada uno cambia por separado. Pulsa siguiente.',
    en: 'One number per dot, and each one changes on its own. Press next.',
  },
  s2c3: {
    es: 'En la mejilla, un puntito y sus cuatro vecinos tienen casi el mismo número. Toca otros puntitos.',
    en: 'On the cheek, a dot and its four neighbours have almost the same number. Tap other dots.',
  },
  s2c3alike: {
    es: 'Aquí también se parecen. Casi siempre, cada puntito se parece a sus vecinos. Pulsa siguiente.',
    en: 'Here too they are alike. Almost always, each dot looks like its neighbours. Press next.',
  },
  s2c3edge: {
    es: 'Aquí hay un borde y los números saltan. Pero casi siempre, cada puntito se parece a sus vecinos. Pulsa siguiente.',
    en: 'Here there is an edge and the numbers jump. But almost always, each dot looks like its neighbours. Press next.',
  },
  s2c4: {
    es: 'Ahora aléjate del todo con la barra del zoom.',
    en: 'Now zoom all the way out with the zoom slider.',
  },
  s2c4b: {
    es: (across, down, total) => `La foto tiene ${across} puntitos de ancho y ${down} de alto: unos ${total} puntitos. Cada uno, una barra: unas ${total} dimensiones. Pulsa siguiente.`,
    en: (across, down, total) => `The photo is ${across} dots wide and ${down} tall: about ${total.toLocaleString('en-US')} dots. Each one a slider: about ${total.toLocaleString('en-US')} dimensions. Press next.`,
  },
  s2c5: {
    es: 'Tres puntitos de la cara, con las barras de antes. Mueve una: la cara cambia y su punto se mueve por la caja.',
    en: 'Three dots of the face, with the sliders from before. Move one: the face changes and its point moves through the box.',
  },
  s2c5b: {
    es: (total) => `Las demás barras, unas ${total}, también mueven el punto, cada una en su propia dirección: no caben en un dibujo. Pulsa siguiente.`,
    en: (total) => `The other sliders, about ${total.toLocaleString('en-US')} of them, move the point too, each in a direction of its own: they do not fit in a drawing. Press next.`,
  },
  s2c6: {
    es: 'Ahora juega: cambia de cara, acércate, muévete y cambia los puntitos que quieras.',
    en: 'Now play: change faces, zoom in, move around and change any dots you like.',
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
  s2another: { es: 'otra cara', en: 'another face' },
  s2undo: { es: '↻ como era', en: '↻ as it was' },

  /* labels of the figure */
  s2photo3: { es: 'una foto de 3 puntitos', en: 'a photo of 3 dots' },
  s2thisphoto: { es: 'esta foto', en: 'this photo' },
  s2thisface: { es: 'esta cara', en: 'this face' },
  s2allblack: { es: 'todo negro', en: 'all black' },
  s2allwhite: { es: 'todo blanco', en: 'all white' },
  s2whole: { es: 'la foto entera', en: 'the whole photo' },
  s2enlarged: { es: 'lo del recuadro, ampliado', en: 'the framed part, enlarged' },
  s2dragme: { es: '↔ arrastra la foto', en: '↔ drag the photo' },
  s2tapme: { es: 'toca un puntito', en: 'tap a dot' },
  s2thisdot: { es: 'este puntito', en: 'this dot' },
  s2neighbours: { es: 'sus vecinos', en: 'its neighbours' },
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
