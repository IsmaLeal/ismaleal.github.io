/* The texts of stage 2 · a photo is many numbers (see ../texts.js).
   A dot of a photo is a "puntito" / "dot"; a point of a space is a "punto" / "point". How light a dot is goes from 0 (black) to 255 (white), as the colours
   of stage 1. 5000 in the key idea s2k2 is the dots of a face picture, 64 × 80, rounded.
   "La cara con barras" / "the face with sliders" is the face of stage 1, after its title. */
export default {
  s2h: { es: 'Una foto son muchos números', en: 'A photo is many numbers' },
  s2p1: {
    es: 'Vale, pero tu cara no es un dibujito con tres barras. Es una foto. ¿Y qué es una foto? Puntitos, cada uno de un gris. Para el ordenador, cada puntito es un número: lo claro que es.',
    en: 'Fine, but your face isn’t a doodle with three sliders. It’s a photo. And what is a photo? Dots, each one a shade of grey. To the computer, each dot is a number: how light it is.',
  },

  /* key ideas */
  s2k1: {
    es: 'Cada puntito de una foto es una dimensión.',
    en: 'Each dot of a photo is a dimension.',
  },
  s2k2: {
    es: 'Una cara es un punto en un espacio de unas 5000 dimensiones. Cinco mil.',
    en: 'A face is a point in a space of about 5,000 dimensions. Five thousand.',
  },
  s2k3: {
    es: 'La media de dos caras: el punto que está justo a medio camino.',
    en: 'The average of two faces: the point exactly halfway.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s2c0: {
    es: (name) => `Una foto de ${name}. Parece una foto normal, ¿no? | Mueve la barra del zoom y acércate.`,
    en: (name) => `A photo of ${name}. Looks like a normal photo, right? | Move the zoom slider and get closer.`,
  },
  s2c0b: {
    es: 'Esto es lo que ve el ordenador: 0 es negro, 255 es blanco. | Arrastra la foto para darte una vuelta por ella.',
    en: 'This is what the computer sees: 0 is black, 255 is white. | Drag the photo to have a look around.',
  },
  s2c0c: {
    es: 'Toda la foto es así. Números y nada más. | Dale a siguiente.',
    en: 'The whole photo is like this. Numbers and nothing else. | Press next.',
  },
  s2c1: {
    es: 'Cada puntito tiene su propia barra, como los ojos o la nariz de antes. | Mueve la del puntito marcado.',
    en: 'Each dot has a slider of its own, like the eyes and the nose before. | Move the one for the marked dot.',
  },
  s2c1b: {
    es: 'Solo cambia ese. | Toca otro puntito.',
    en: 'Only that one changes. | Tap another dot.',
  },
  s2c1c: {
    es: 'Este también tiene la suya. | Mueve su barra.',
    en: 'This one has its own too. | Move its slider.',
  },
  s2c1d: {
    es: 'Cada uno cambia sin molestar a los demás. ¿Te suena? Es una dimensión. | Dale a siguiente.',
    en: 'Each one changes without bothering the others. Ring a bell? It’s a dimension. | Press next.',
  },
  s2c2: {
    es: '¿Y cuántos puntitos hay en total? | Aléjate del todo con la barra del zoom.',
    en: 'So how many dots are there in total? | Zoom all the way out with the slider.',
  },
  s2c2b: {
    es: (across, down, total) => `${across} de ancho por ${down} de alto: unos ${total} puntitos. O sea, unas ${total} barras. | Dale a siguiente.`,
    en: (across, down, total) => `${across} across and ${down} down: about ${total.toLocaleString('en-US')} dots. So, about ${total.toLocaleString('en-US')} sliders. | Press next.`,
  },
  s2c3: {
    es: 'Me quedo con tres puntitos y tengo otra vez una caja: esta foto es un punto de ella. | Mueve una de las tres barras.',
    en: 'I keep just three dots and I get a box again: this photo is a point in it. | Move one of the three sliders.',
  },
  s2c3b: {
    es: (total) => `Las otras ${total} barras también mueven el punto, cada una en su propia dirección. Lo que pasa es que no sé dibujarlas (ni yo ni nadie). | Dale a + otra cara.`,
    en: (total) => `The other ${total.toLocaleString('en-US')} sliders move the point too, each in its own direction. I just can’t draw them (nobody can). | Press + another face.`,
  },
  s2c4: {
    es: 'Otra cara, otro punto. Y entre los dos, un camino. | Mueve la barra para ir de una cara a la otra.',
    en: 'Another face, another point. And between the two, a path. | Move the slider to go from one face to the other.',
  },
  s2c4b: {
    es: 'El punto va de una cara a la otra. | Ahora déjalo justo en la mitad.',
    en: 'The point goes from one face to the other. | Now leave it right in the middle.',
  },
  // from, to: the number of dot 1 in each face, in the order of the slider; middle: the number
  // halfway
  s2c4c: {
    es: (from, to, middle) => `Esto es la media de las dos: en cada puntito, el número de en medio. En el puntito 1, entre ${from} y ${to}, sale ${middle}. | Pasa a la siguiente etapa.`,
    en: (from, to, middle) => `This is the average of the two: on each dot, the number in the middle. On dot 1, between ${from} and ${to}, that’s ${middle}. | Go to the next stage.`,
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
