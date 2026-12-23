/* The texts of stage 4 · the long side of the cloud (see ../texts.js). */
export default {
  s4h: { es: 'El lado largo de la nube', en: 'The long side of the cloud' },
  s4p1: {
    es: 'Las caras forman una nube. ¿Y qué forma tiene esa nube? Pues resulta que ahí está todo el truco. Pero 5000 dimensiones no se pueden ver, así que empiezo con dos.',
    en: 'Faces make a cloud. And what shape is that cloud? Well, it turns out that’s the whole trick. But you can’t see 5,000 dimensions, so I’ll start with two.',
  },

  /* key ideas */
  s4k0: {
    es: 'Dos puntitos vecinos casi siempre se parecen.',
    en: 'Two neighbouring dots almost always look alike.',
  },
  s4k1: {
    es: 'Los vecinos se parecen. Los que están lejos, cada uno a lo suyo.',
    en: 'Neighbours look alike. Far-apart dots do their own thing.',
  },
  s4k2: {
    es: 'La dirección del lado largo de la nube. En mates tiene nombre: vector propio.',
    en: 'The direction of the long side of the cloud. In maths it has a name: eigenvector.',
  },
  s4k3: {
    es: 'Una flecha también es una foto: la de lo que le hace a cada puntito.',
    en: 'An arrow is a photo too: a photo of what it does to each dot.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s4c0: {
    es: 'Dos puntitos pegados de la mejilla, A y B, aquí ampliados. | Dale a ▶ pasar caras y mira el mapa.',
    en: 'Two dots side by side on the cheek, A and B, enlarged here. | Press ▶ flip through faces and watch the map.',
  },
  s4c0b: {
    es: 'Cada cara deja un punto en el mapa: más a la derecha si A es claro, más arriba si B es claro. | Mira qué forma sale.',
    en: 'Each face leaves a point on the map: further right if A is light, higher up if B is light. | Watch the shape that comes out.',
  },
  s4c0c: {
    es: '¡Un puro! Largo por un lado y estrecho por el otro. Tiene sentido: si A es claro, su vecino B también. | Dale a siguiente.',
    en: 'A cigar! Long one way and narrow the other. Makes sense: if A is light, so is its neighbour B. | Press next.',
  },
  s4c1: {
    es: 'Ahora dos puntitos que no se conocen de nada: C, en la frente, y D, en una esquina del fondo. | Dale a ▶ pasar caras.',
    en: 'Now two dots that have never met: C, on the forehead, and D, in a corner of the background. | Press ▶ flip through faces.',
  },
  s4c1b: {
    es: 'Las mismas caras, otros dos puntitos. | Compara esta nube con la de antes.',
    en: 'The same faces, two other dots. | Compare this cloud with the one before.',
  },
  s4c1c: {
    es: 'De puro, nada: es mucho más redonda. Que C sea claro no me dice casi nada de D. | Dale a siguiente.',
    en: 'No cigar this time: it’s much rounder. C being light tells me almost nothing about D. | Press next.',
  },
  s4c2: {
    es: 'Vuelvo a los vecinos. Cada punto cae a la flecha por el camino más corto, y me quedo con un solo número por cara: dónde cae. | Arrastra la punta de la flecha.',
    en: 'Back to the neighbours. Each point drops onto the arrow the shortest way, and I keep one number per face: where it lands. | Drag the tip of the arrow.',
  },
  s4c2b: {
    es: 'Según hacia dónde apunte, los puntos caen apretujados o bien separados. Separados es mejor: ese número distingue más. | Gírala hasta llenar la barra de abajo.',
    en: 'Depending on where it points, they land squashed together or well apart. Apart is better: that number tells more faces from each other. | Turn it until the bar below is full.',
  },
  s4c2c: {
    es: '¡Ahí! Justo por el lado largo de la nube. Un solo número, y es el que más te cuenta de cada cara. Quédate con esto, que es la clave de todo. | Dale a siguiente.',
    en: 'There! Right along the long side of the cloud. One single number, and it’s the one that tells you the most. Hold on to this, it’s the key to everything. | Press next.',
  },
  s4c3: {
    es: 'Cada punto del mapa es una foto de dos puntitos: arriba tienes la de este. | Arrastra el punto por la flecha y mira A y B.',
    en: 'Each point on the map is a photo of two dots: this one’s is right there. | Drag the point along the arrow and watch A and B.',
  },
  s4c3b: {
    es: 'Hacia la punta, A y B se aclaran a la vez. Pues eso es lo que hace la flecha: claro es que aclara, oscuro que oscurece, gris que ni lo toca. | Dale a siguiente.',
    en: 'Towards the tip, A and B get lighter together. That’s what the arrow does: light means it lightens, dark it darkens, grey it leaves alone. | Press next.',
  },
  s4c4: {
    es: 'La flecha y lo que les hace a A y a B. | Gírala a ver qué cambia, y prueba con C y D, los lejanos.',
    en: 'The arrow and what it does to A and B. | Turn it and see what changes, then try C and D, the far-apart ones.',
  },
  s4c4b: {
    es: 'Toda nube tiene su lado largo, aunque sea casi redonda. | Juega un rato o pasa a la siguiente etapa.',
    en: 'Every cloud has its long side, even an almost round one. | Play for a while, or go to the next stage.',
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
  s4arrow: {
    es: 'lo que hace la flecha',
    en: 'what the arrow does',
  },
  s4lighter: { es: 'aclara', en: 'lighter' },
  s4darker: { es: 'oscurece', en: 'darker' },
  s4unchanged: { es: 'igual', en: 'same' },

  /* status */
  s4nodata: {
    es: 'No se han podido cargar las caras. | Vuelve a esta etapa para intentarlo otra vez.',
    en: 'The faces could not be loaded. | Come back to this stage to try again.',
  },
};
