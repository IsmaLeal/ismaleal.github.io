/* The texts of stage 4 · the long side of the cloud (see ../texts.js). */
export default {
  s4h: { es: 'El lado largo de la nube', en: 'The long side of the cloud' },
  s4p1: {
    es: 'En el sonido, la cuerda de la guitarra elegía las ondas puras. En las caras no las elige nadie: las eligen las propias caras. ¿Cómo? Por la forma de la nube que forman.',
    en: 'For sound, the guitar string chose the pure waves. For faces, nobody chooses them: the faces choose them. How? By the shape of the cloud they make.',
  },

  /* key ideas */
  s4k0: {
    es: 'Dos puntitos vecinos casi siempre se parecen.',
    en: 'Two neighbouring dots almost always look alike.',
  },
  s4k1: {
    es: 'Los vecinos se parecen; los lejanos, no tanto.',
    en: 'Neighbours look alike; dots far apart, not so much.',
  },
  s4k2: {
    es: 'La dirección del lado largo de la nube. En mates: un vector propio.',
    en: 'The direction of the long side of the cloud. In maths: an eigenvector.',
  },
  s4k3: {
    es: 'Una dirección en este espacio es una foto.',
    en: 'A direction in this space is a photo.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s4c0: {
    es: 'Fíjate en dos puntitos vecinos de la mejilla, A y B, aquí ampliados. Pulsa ▶ pasar caras.',
    en: 'Look at two neighbouring dots on the cheek, A and B, enlarged here. Press ▶ flip through faces.',
  },
  s4c0b: {
    es: 'Cada cara deja un punto en el mapa: cuanto más claro A, más a la derecha; cuanto más claro B, más arriba.',
    en: 'Each face leaves a point on the map: the lighter A, the further right; the lighter B, the higher up.',
  },
  s4c0c: {
    es: 'Los puntos forman una nube con forma de puro: larga en un sentido y estrecha en el otro. Su lado largo va por la raya de mismo brillo: cuando A es claro, B también. Pulsa siguiente.',
    en: 'The points make a cloud shaped like a cigar: long one way and narrow the other. Its long side runs along the line of same brightness: when A is light, so is B. Press next.',
  },
  s4c1: {
    es: 'Ahora dos puntitos lejanos: C, en la frente, y D, en una esquina del fondo. Pulsa ▶ pasar caras.',
    en: 'Now two dots far apart: C, on the forehead, and D, in a corner of the background. Press ▶ flip through faces.',
  },
  s4c1b: {
    es: 'Como antes: cuanto más claro C, más a la derecha; cuanto más claro D, más arriba.',
    en: 'As before: the lighter C, the further right; the lighter D, the higher up.',
  },
  s4c1c: {
    es: 'Esta nube es mucho más redonda, y su lado largo ya no va por la raya: que C sea claro dice poco de D. Pulsa siguiente.',
    en: 'This cloud is much rounder, and its long side no longer runs along the line: C being light says little about D. Press next.',
  },
  s4c2: {
    es: 'Una flecha cruza la nube. Cada punto deja su sombra en ella, como bajo una lámpara. Gira la flecha: arrástrala.',
    en: 'An arrow crosses the cloud. Each point casts its shadow on it, as under a lamp. Turn the arrow: drag it.',
  },
  s4c2b: {
    es: 'Según adónde apunte la flecha, las sombras se esparcen más o menos. Busca dónde se esparcen más.',
    en: 'Depending on where the arrow points, the shadows spread out more or less. Find where they spread out the most.',
  },
  s4c2c: {
    es: '¡Ahí! La flecha va justo por el lado largo de la nube, y las sombras se esparcen lo máximo. Ese lado largo es la clave de todo lo que viene. Pulsa siguiente.',
    en: 'There! The arrow lies exactly along the long side of the cloud, and the shadows spread out the most. That long side is the key to everything that follows. Press next.',
  },
  s4c3: {
    es: 'Cada punto del mapa es una foto de dos puntitos. Arrastra el punto por la flecha y mira su foto.',
    en: 'Each point on the map is a photo of two dots. Drag the point along the arrow and watch its photo.',
  },
  s4c3b: {
    es: 'Por la flecha, A y B se aclaran a la vez. Así que la flecha misma es una foto: los dos puntitos, más claros. Pulsa siguiente.',
    en: 'Along the arrow, A and B get lighter together. So the arrow itself is a photo: both dots, lighter. Press next.',
  },
  s4c4: {
    es: 'Ahora juega: gira la flecha y mira cómo cambia su foto. Prueba también con los puntitos lejanos.',
    en: 'Now play: turn the arrow and watch its photo change. Try the dots far apart too.',
  },
  s4c4b: {
    es: 'Cada nube tiene su lado largo. Con los 5000 puntitos de una cara, la dirección del lado largo es una foto de 5000 puntitos: lo verás en la etapa siguiente.',
    en: 'Every cloud has its long side. With the 5000 dots of a face, the direction of the long side is a photo of 5000 dots: you will see it in the next stage.',
  },

  /* buttons */
  s4flip: { es: '▶ pasar caras', en: '▶ flip through faces' },
  s4again: { es: '↻ otra vez', en: '↻ again' },
  s4near: { es: 'vecinos: A y B', en: 'neighbours: A and B' },
  s4far: { es: 'lejanos: C y D', en: 'far apart: C and D' },

  /* labels of the figure */
  s4brightness: {
    es: (name) => `brillo de ${name}`,
    en: (name) => `brightness of ${name}`,
  },
  s4same: { es: 'mismo brillo', en: 'same brightness' },
  s4long: { es: 'lado largo', en: 'long side' },
  s4short: { es: 'lado corto', en: 'short side' },
  s4more: {
    es: (count) => `y ${count} caras más`,
    en: (count) => `and ${count} more faces`,
  },
  s4spread: { es: 'cuánto se esparcen las sombras', en: 'how spread out the shadows are' },
  s4most: { es: 'lo máximo', en: 'the most' },
  s4dragme: { es: 'arrástrame', en: 'drag me' },
  s4point: { es: 'este punto, como foto', en: 'this point, as a photo' },
  s4arrow: { es: 'la flecha, como foto', en: 'the arrow, as a photo' },
  s4lighter: { es: 'más claro', en: 'lighter' },
  s4darker: { es: 'más oscuro', en: 'darker' },
  s4unchanged: { es: 'igual', en: 'the same' },

  /* status */
  s4nodata: {
    es: 'No se han podido cargar las caras. Vuelve a esta etapa para intentarlo otra vez.',
    en: 'The faces could not be loaded. Come back to this stage to try again.',
  },
};
