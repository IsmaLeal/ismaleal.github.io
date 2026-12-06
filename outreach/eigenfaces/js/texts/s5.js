/* The texts of stage 5 · eigenfaces (see ../texts.js). */
export default {
  s5h: { es: 'Caras propias', en: 'Eigenfaces' },
  s5p1: {
    es: 'En la etapa 4 mirábamos solo 2 puntitos de cada cara, y la nube de caras era más larga en una dirección. Ahora, con los unos 5000 puntitos de cada cara, el ordenador busca lo mismo: la dirección en la que la nube de caras es más larga.',
    en: 'In stage 4 we looked at only 2 dots of each face, and the cloud of faces was longest in one direction. Now, with all of about 5000 dots of each face, the computer looks for the same thing: the direction in which the cloud of faces is longest.',
  },

  /* key ideas */
  s5k0: {
    es: 'Las direcciones en las que la nube de caras es más larga parecen caras. En mates: caras propias.',
    en: 'The directions in which the cloud of faces is longest look like faces. In maths: eigenfaces.',
  },
  s5k1light: {
    es: 'Lo que más cambia de una foto a otra no es la persona: es la luz.',
    en: 'What changes most from one photo to the next is not the person: it is the light.',
  },
  s5k1: {
    es: 'Mover las barras es viajar por el espacio de las caras.',
    en: 'Moving the sliders is travelling through face space.',
  },
  s5k2: {
    es: 'Una sonrisa no es una cara propia: es un poco de muchas.',
    en: 'A smile is not one eigenface: it is a little of many.',
  },
  s5k3: {
    es: 'Una cara = la cara media + lo que la hace distinta. Exagera eso: una caricatura.',
    en: 'A face = the mean face + what makes it different. Exaggerate that: a caricature.',
  },
  s5k4: {
    es: 'En la etapa 3, un punto al azar era ruido. Aquí, un punto al azar es una cara.',
    en: 'In stage 3, a random point was noise. Here, a random point is a face.',
  },

  /* step 0: the eigenfaces, one at a time */
  s5c0: {
    es: 'Con 5000 puntitos, una dirección es una foto. Esta es la dirección en la que la nube de caras es más larga: la 1. Pulsa + una más.',
    en: 'With 5000 dots, a direction is a photo. This is the direction in which the cloud of faces is longest: number 1. Press + one more.',
  },
  s5c0two: {
    es: 'La 2: de las direcciones que no repiten nada de la 1, aquella en la que la nube es más larga. Pulsa + una más.',
    en: 'Number 2: of the directions that repeat nothing of number 1, the one in which the cloud is longest. Press + one more.',
  },
  s5c0more: {
    es: (number) => `La ${number}: igual, sin repetir nada de las anteriores. Pulsa + una más.`,
    en: (number) => `Number ${number}: the same, repeating nothing of the ones before. Press + one more.`,
  },
  s5c0done: {
    es: 'La nube es cada vez más corta: mira sus rayas. Y todas parecen caras fantasma. Pulsa siguiente.',
    en: 'The cloud gets shorter and shorter: look at their lines. And they all look like ghost faces. Press next.',
  },

  /* step 1: travelling with the sliders */
  s5c1: {
    es: 'Esta es la cara media. Cada barra la mueve en una de esas direcciones. Mueve la barra 1.',
    en: 'This is the mean face. Each slider moves it in one of those directions. Move slider 1.',
  },
  s5c1tag: {
    es: '¿Qué cambia la 1? Ponle nombre abajo.',
    en: 'What does number 1 change? Name it below.',
  },
  s5c1light: {
    es: 'La 1 es sobre todo la luz: de qué lado le da a la cara. Ahora mueve la barra 2.',
    en: 'Number 1 is mostly the light: which side it hits the face from. Now move slider 2.',
  },
  s5c1more: {
    es: 'Prueba las demás barras y ponles nombre.',
    en: 'Try the other sliders and name them.',
  },
  s5c1done: {
    es: 'Con cada barra, la cara viaja en una dirección. Pulsa siguiente.',
    en: 'With each slider, the face travels in one direction. Press next.',
  },

  /* step 2: sliders with names */
  s5c2: {
    es: 'Estas barras tienen nombre: salen de comparar fotos con sonrisa y sin ella, con gafas y sin ellas… Mueve la sonrisa.',
    en: 'These sliders have names: they come from comparing photos with and without a smile, with and without glasses… Move the smile.',
  },
  s5c2mix: {
    es: 'Abajo, de qué está hecha: un poco de muchas caras propias, no de una sola. Prueba otra barra.',
    en: 'Below, what it is made of: a little of many eigenfaces, not one alone. Try another slider.',
  },
  s5c2done: {
    es: 'Ninguna de las cuatro es una sola cara propia: cada una es una mezcla. Pulsa siguiente.',
    en: 'None of the four is a single eigenface: each one is a mix. Press next.',
  },

  /* step 3: the identity line */
  s5c3: {
    es: (name) => `Una línea recta va de la cara media, que no es nadie, a ${name}. Arrastra el punto hasta ${name}.`,
    en: (name) => `A straight line goes from the mean face, which is nobody, to ${name}. Drag the dot to ${name}.`,
  },
  s5c3person: {
    es: (name, short) => `La cara de ${name}: la media de sus fotos. Sigue más allá, hasta súper-${short}.`,
    en: (name, short) => `The face of ${name}: the average of their photos. Keep going, to super-${short}.`,
  },
  s5c3super: {
    es: (name, short) => `Lo que hace distinto a ${name}, el doble: una caricatura. Ahora cruza hasta anti-${short}.`,
    en: (name, short) => `What makes ${name} different, doubled: a caricature. Now cross over to anti-${short}.`,
  },
  s5c3anti: {
    es: (short, opposite) => `Anti-${short}: lo contrario. La persona real que más se le parece: ${opposite}. Si quieres, pulsa 👁 mirar 8 s.`,
    en: (short, opposite) => `Anti-${short}: the opposite. The real person who looks most like it: ${opposite}. If you like, press 👁 stare 8 s.`,
  },
  s5c3stare: {
    es: (seconds) => `Mira el punto rojo sin mover los ojos… ${seconds}`,
    en: (seconds) => `Look at the red dot without moving your eyes… ${seconds}`,
  },
  s5c3after: {
    es: (name) => `¿Ves algo de ${name} en la cara media? Muchas personas lo ven un instante.`,
    en: (name) => `Do you see something of ${name} in the mean face? Many people see it for a moment.`,
  },
  s5c3done: {
    es: 'Elige otro famoso y recorre su línea, o pulsa siguiente.',
    en: 'Pick another celebrity and travel along their line, or press next.',
  },

  /* step 4: free play */
  s5c4: {
    es: 'Ahora juega: mueve las barras hasta llegar a la cara a buscar. La aguja dice si te acercas.',
    en: 'Now play: move the sliders until you reach the face to find. The needle tells you if you are getting closer.',
  },
  s5c4found: {
    es: '¡La encontraste! Pulsa «otra cara a buscar».',
    en: 'You found it! Press «another face to find».',
  },

  /* buttons and menus */
  s5more: { es: '+ una más', en: '+ one more' },
  s5tagwho: {
    es: (number) => `la ${number} cambia:`,
    en: (number) => `number ${number} changes:`,
  },
  s5tagpick: { es: 'elige…', en: 'pick…' },
  s5taglight: { es: 'la luz', en: 'the light' },
  s5tagturn: { es: 'el giro', en: 'head turn' },
  s5tagnod: { es: 'arriba o abajo', en: 'up or down' },
  s5tagsmile: { es: 'la sonrisa', en: 'the smile' },
  s5tagmouth: { es: 'la boca', en: 'the mouth' },
  s5tagwide: { es: 'lo ancha', en: 'width' },
  s5tagother: { es: 'otra cosa', en: 'other' },
  s5who: { es: 'famoso:', en: 'celebrity:' },
  s5known: { es: 'muy conocidos', en: 'well known' },
  s5everyone: { es: 'todos', en: 'everyone' },
  s5stare: { es: '👁 mirar 8 s', en: '👁 stare 8 s' },
  s5newtarget: { es: 'otra cara a buscar', en: 'another face to find' },
  s5reset: { es: '↻ cara media', en: '↻ mean face' },

  /* labels of the figure */
  s5legendgrey: {
    es: 'cada foto es una dirección: gris, no cambia nada · claro, se aclara · oscuro, se oscurece',
    en: 'each picture is a direction: grey, no change · light, gets brighter · dark, gets darker',
  },
  s5legendlength: {
    es: 'su raya: cuánto de larga es la nube de caras en esa dirección',
    en: 'its line: how long the cloud of faces is in that direction',
  },
  s5mean: { es: 'la cara media', en: 'the mean face' },
  s5moved: { es: 'la cara media + las barras', en: 'the mean face + the sliders' },
  s5smile: { es: 'sonrisa', en: 'smile' },
  s5glasses: { es: 'gafas', en: 'glasses' },
  s5beard: { es: 'barba', en: 'beard' },
  s5mouthOpen: { es: 'boca abierta', en: 'mouth open' },
  s5mixof: {
    es: (name) => `${name}: cuánto lleva de cada cara propia`,
    en: (name) => `${name}: how much of each eigenface it has`,
  },
  s5eigenfaces: { es: 'caras propias', en: 'eigenfaces' },
  s5nobody: { es: 'nadie', en: 'nobody' },
  s5anti: { es: (short) => `anti-${short}`, en: (short) => `anti-${short}` },
  s5super: { es: (short) => `súper-${short}`, en: (short) => `super-${short}` },
  s5opposite: {
    es: (short) => `quien más se parece a anti-${short}`,
    en: (short) => `who looks most like anti-${short}`,
  },
  s5wikipedia: { es: 'fotos: Wikipedia', en: 'photos: Wikipedia' },
  s5yours: { es: 'la de tus barras', en: 'your sliders’ face' },
  s5target: { es: 'la cara a buscar, al azar', en: 'the face to find, at random' },
  s5foundmark: { es: '¡encontrada!', en: 'found!' },
  s5cold: { es: 'frío', en: 'cold' },
  s5hot: { es: 'caliente', en: 'hot' },
  s5loadfail: {
    es: 'No se han podido cargar las caras. Recarga la página.',
    en: 'The faces could not be loaded. Reload the page.',
  },
};
