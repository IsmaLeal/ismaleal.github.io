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
    es: 'Una flecha también es una foto: la de lo que hace a cada puntito.',
    en: 'An arrow is a photo too: the photo of what it does to each dot.',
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
    es: 'Mira qué forma toma esta nube.',
    en: 'Watch what shape this cloud takes.',
  },
  s4c1c: {
    es: 'Esta nube es mucho más redonda, y su lado largo ya no va por la raya: que C sea claro dice poco de D. Pulsa siguiente.',
    en: 'This cloud is much rounder, and its long side no longer runs along the line: C being light says little about D. Press next.',
  },
  s4c2: {
    es: 'Cada punto baja a la flecha por el camino más corto (las rayas): así cada cara queda en un solo número, dónde cae. Gira la flecha: arrástrala.',
    en: 'Each point drops onto the arrow the shortest way (the dashed lines): so each face comes down to one number, where it lands. Turn the arrow: drag it.',
  },
  s4c2b: {
    es: 'Según adónde apunte la flecha, los puntos caen más juntos o más separados. Cuanto más separados, mejor distingue ese número unas caras de otras. Busca dónde caen más separados.',
    en: 'Depending on where the arrow points, the points land closer together or further apart. The further apart, the better that one number tells faces apart. Find where they land furthest apart.',
  },
  s4c2c: {
    es: '¡Ahí! La flecha va justo por el lado largo de la nube: los puntos caen lo más separados posible, y un solo número dice lo máximo de cada cara. Ese lado largo es la clave de todo lo que viene. Pulsa siguiente.',
    en: 'There! The arrow lies exactly along the long side of the cloud: the points land as far apart as they can, and one number says the most about each face. That long side is the key to everything that follows. Press next.',
  },
  s4c3: {
    es: 'Cada punto del mapa es una foto de dos puntitos: «este punto, como foto». Arrastra el punto por la flecha y mira A y B.',
    en: 'Each point on the map is a photo of two dots: "this point, as a photo". Drag the point along the arrow and watch A and B.',
  },
  s4c3b: {
    es: 'Hacia la punta de la flecha, A y B se aclaran a la vez: eso es lo que hace la flecha. En «lo que hace la flecha», claro es que aclara, oscuro que oscurece y gris que deja igual. Pulsa siguiente.',
    en: 'Towards the tip of the arrow, A and B get lighter together: that is what the arrow does. In "what the arrow does", light means it makes a dot lighter, dark darker, grey the same. Press next.',
  },
  s4c4: {
    es: 'Ahora juega: gira la flecha y mira cómo cambia «lo que hace la flecha». Prueba también con los puntitos lejanos.',
    en: 'Now play: turn the arrow and watch "what the arrow does" change. Try the dots far apart too.',
  },
  s4c4b: {
    es: 'Cada nube tiene su lado largo.',
    en: 'Every cloud has its long side.',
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
  s4spread: { es: 'cuánto se separan en la flecha', en: 'how far apart they land' },
  s4most: { es: 'lo máximo', en: 'the most' },
  s4dragme: { es: 'arrástrame', en: 'drag me' },
  s4point: { es: 'este punto, como foto', en: 'this point, as a photo' },
  s4arrow: { es: 'lo que hace la flecha', en: 'what the arrow does' },
  s4lighter: { es: 'aclara', en: 'lighter' },
  s4darker: { es: 'oscurece', en: 'darker' },
  s4unchanged: { es: 'igual', en: 'same' },

  /* status */
  s4nodata: {
    es: 'No se han podido cargar las caras. Vuelve a esta etapa para intentarlo otra vez.',
    en: 'The faces could not be loaded. Come back to this stage to try again.',
  },
};
