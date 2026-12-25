/* The texts of stage 6 · eigenfaces (see ../texts.js). */
export default {
  s6h: { es: 'Caras propias', en: 'Eigenfaces' },
  s6p1: {
    es: 'Cada lado largo de la nube es una flecha. Y una flecha, ya lo viste con A y B, también es una foto: la de lo que le hace a cada puntito. ¿Y qué pinta tienen las de la nube de caras? Pues mira.',
    en: 'Each long side of the cloud is an arrow. And an arrow, as you saw with A and B, is a photo too: a photo of what it does to each dot. So what do the ones of the cloud of faces look like? Well, see for yourself.',
  },

  /* key ideas */
  s6k0: {
    es: 'Los lados largos de la nube de caras… ¡parecen caras! En mates: caras propias.',
    en: 'The long sides of the cloud of faces… look like faces! In maths: eigenfaces.',
  },
  s6k1light: {
    es: 'Lo que más cambia de una foto a otra no eres tú. Es la luz.',
    en: 'What changes most from one photo to the next isn’t you. It’s the light.',
  },
  s6k1: {
    es: 'Mover las barras es viajar por el espacio de las caras.',
    en: 'Moving the sliders is travelling through face space.',
  },
  s6k2: {
    es: 'Una sonrisa no es una cara propia: es un poquito de muchas.',
    en: 'A smile isn’t one eigenface: it’s a little bit of many.',
  },
  s6k3: {
    es: 'Una cara es la cara media más lo que la hace distinta. Exagera eso y tienes una caricatura.',
    en: 'A face is the mean face plus what makes it different. Exaggerate that and you get a caricature.',
  },
  s6k4: {
    es: 'En la etapa 3, un punto al azar era ruido. Aquí ya es una cara.',
    en: 'In stage 3, a random point was static. Here it’s already a face.',
  },

  /* step 0: the eigenfaces, one at a time */
  s6c0: {
    es: 'El lado 1, el de la luz, pintado como la flecha de la etapa 4: lo que le hace a cada puntito. | Dale a + una más.',
    en: 'Side 1, the one with the light, painted like the arrow of stage 4: what it does to each dot. | Press + one more.',
  },
  s6c0two: {
    es: 'La 2: el siguiente lado más largo, sin repetir nada de la 1. | Dale a + una más.',
    en: 'Number 2: the next longest side, repeating nothing of number 1. | Press + one more.',
  },
  s6c0more: {
    es: (number) => `La ${number}, sin repetir nada de las anteriores. | Dale a + una más.`,
    en: (number) => `Number ${number}, repeating nothing of the ones before. | Press + one more.`,
  },
  s6c0done: {
    es: 'Todas parecen caras fantasma, y su raya dorada es cada vez más corta: cada lado cuenta menos. | Dale a siguiente.',
    en: 'They all look like ghost faces, and their gold line gets shorter and shorter: each side matters less. | Press next.',
  },

  /* step 1: travelling with the sliders */
  s6c1: {
    es: 'La cara media, y ocho barras nuevas: una por cara propia. | Mueve la bolita de la 1.',
    en: 'The mean face, and eight new sliders: one per eigenface. | Move the knob of number 1.',
  },
  s6c1tag: {
    es: '¿Qué dirías que cambia? | Ponle nombre en el menú de “la 1 cambia”.',
    en: 'What would you say it changes? | Name it in the "number 1 changes" menu.',
  },
  s6c1light: {
    es: 'La 1 es sobre todo la luz: de qué lado te da. | Ahora mueve la 2.',
    en: 'Number 1 is mostly the light: which side it hits you from. | Now move number 2.',
  },
  s6c1more: {
    es: 'No todas se dejan nombrar, y está bien: las eligió la nube, no yo. | Prueba las demás barras.',
    en: 'Not all of them are easy to name, and that’s fine: the cloud chose them, not me. | Try the other sliders.',
  },
  s6c1done: {
    es: 'Cada barra, una dirección. Y siempre sale algo con cara. | Dale a siguiente.',
    en: 'Each slider, one direction. And you always get something with a face. | Press next.',
  },

  /* step 2: sliders with names */
  s6c2: {
    es: 'Estas sí tienen nombre. Salen de comparar fotos con sonrisa y sin ella, con gafas y sin ellas… | Mueve la sonrisa.',
    en: 'These ones do have names. They come from comparing photos with a smile and without, with glasses and without… | Move the smile.',
  },
  s6c2mix: {
    es: 'Abajo tienes la receta: un poquito de muchas caras propias. | Prueba otra barra.',
    en: 'Below is the recipe: a little bit of many eigenfaces. | Try another slider.',
  },
  s6c2done: {
    es: 'Ninguna de las cuatro es una sola cara propia. Todas son mezclas. | Dale a siguiente.',
    en: 'None of the four is a single eigenface. They’re all mixes. | Press next.',
  },

  /* step 3: the identity line */
  s6c3: {
    es: (name) => `Una línea recta: en “nadie”, la cara media; más allá, ${name}. | Arrastra el punto hasta ${name}.`,
    en: (name) => `A straight line: at "nobody", the mean face; further along, ${name}. | Drag the point to ${name}.`,
  },
  s6c3person: {
    es: (name, short) => `Aquí está ${name}: la media de sus fotos. ¿Y si me paso de largo? | Sigue hasta súper-${short}.`,
    en: (name, short) => `Here’s ${name}: the average of their photos. And if I overshoot? | Keep going, to super-${short}.`,
  },
  // the same, once the reader has already been further along
  s6c3here: {
    es: (name) => `Aquí está ${name}: la media de sus fotos.`,
    en: (name) => `Here’s ${name}: the average of their photos.`,
  },
  s6c3super: {
    es: (name, short) => `Lo que hace distinto a este famoso, multiplicado por dos: una caricatura. | Ahora cruza al otro lado, hasta anti-${short}.`,
    en: (name, short) => `What makes ${name} different, times two: a caricature. | Now cross to the other side, to anti-${short}.`,
  },
  s6c3anti: {
    es: (short, opposite) => `Anti-${short}: todo lo contrario. La persona real que más se le parece es ${opposite}. | Dale a 👁 mirar 8 s, que tiene truco.`,
    en: (short, opposite) => `Anti-${short}: the exact opposite. The real person who looks most like it is ${opposite}. | Press 👁 stare 8 s, there’s a trick to it.`,
  },
  s6c3stare: {
    es: (seconds) => `Aguanta: ${seconds} | Mira el punto rojo sin mover los ojos.`,
    en: (seconds) => `Hold on: ${seconds} | Look at the red dot without moving your eyes.`,
  },
  s6c3after: {
    es: (name) => `Esta es la cara media, la de nadie. ¿A que por un momento has visto algo de ${name}? A mucha gente le pasa. | Parpadea y sigue mirando.`,
    en: (name) => `This is the mean face, nobody’s face. Did you see something of ${name} for a moment? Many people do. | Blink and keep looking.`,
  },
  s6c3done: {
    es: 'Cada famoso tiene su línea, y su anti. | Elige otro en el menú, o dale a siguiente.',
    en: 'Every celebrity has their line, and their anti. | Pick another in the menu, or press next.',
  },

  /* step 4: free play */
  s6c4: {
    es: 'Dos caras: la tuya, la de las barras, y una al azar que hay que encontrar. | Mueve las barras. Si la aguja va a caliente, vas bien.',
    en: 'Two faces: yours, the one the sliders make, and a random one to find. | Move the sliders. If the needle goes to hot, you’re on track.',
  },
  s6c4found: {
    es: '¡La encontraste! Eso ha sido viajar por el espacio de las caras. | Busca otra o pasa a la siguiente etapa.',
    en: 'You found it! That was travelling through face space. | Find another, or go to the next stage.',
  },

  /* buttons and menus */
  s6more: { es: '+ una más', en: '+ one more' },
  s6tagwho: {
    es: (number) => `la ${number} cambia:`,
    en: (number) => `number ${number} changes:`,
  },
  s6tagpick: { es: 'elige…', en: 'pick…' },
  s6taglight: { es: 'la luz', en: 'the light' },
  s6tagturn: { es: 'el giro', en: 'head turn' },
  s6tagnod: { es: 'arriba o abajo', en: 'up or down' },
  s6tagsmile: { es: 'la sonrisa', en: 'the smile' },
  s6tagmouth: { es: 'la boca', en: 'the mouth' },
  s6tagwide: { es: 'lo ancha', en: 'width' },
  s6tagother: { es: 'otra cosa', en: 'other' },
  s6who: { es: 'famoso:', en: 'celebrity:' },
  s6known: { es: 'muy conocidos', en: 'well known' },
  s6everyone: { es: 'todos', en: 'everyone' },
  s6stare: { es: '👁 mirar 8 s', en: '👁 stare 8 s' },
  s6newtarget: {
    es: 'otra cara',
    en: 'another face',
  },
  s6reset: { es: '↻ cara media', en: '↻ mean face' },

  /* labels of the figure */
  s6legendgrey: {
    es: 'gris: ni lo toca · claro: aclara · oscuro: oscurece',
    en: 'grey: no change · light: lightens · dark: darkens',
  },
  s6legendlength: {
    es: 'raya: lo largo que es ese lado de la nube',
    en: 'line: how long that side of the cloud is',
  },
  s6mean: { es: 'la cara media', en: 'the mean face' },
  s6moved: { es: 'la cara media + las barras', en: 'the mean face + the sliders' },
  s6smile: { es: 'sonrisa', en: 'smile' },
  s6glasses: { es: 'gafas', en: 'glasses' },
  s6beard: { es: 'barba', en: 'beard' },
  s6mouthOpen: { es: 'boca abierta', en: 'mouth open' },
  s6mixof: {
    es: (name) => `receta de ${name}`,
    en: (name) => `recipe for ${name}`,
  },
  s6eigenfaces: { es: 'caras propias', en: 'eigenfaces' },
  s6nobody: { es: 'nadie', en: 'nobody' },
  s6anti: { es: (short) => `anti-${short}`, en: (short) => `anti-${short}` },
  s6super: { es: (short) => `súper-${short}`, en: (short) => `super-${short}` },
  s6opposite: {
    es: (short) => `quien más se parece a anti-${short}`,
    en: (short) => `looks most like anti-${short}`,
  },
  s6wikipedia: { es: 'fotos: Wikipedia', en: 'photos: Wikipedia' },
  s6yours: { es: 'la de tus barras', en: 'your sliders’ face' },
  s6target: {
    es: 'la que buscas',
    en: 'the one to find',
  },
  s6foundmark: { es: '¡encontrada!', en: 'found!' },
  s6cold: { es: 'frío', en: 'cold' },
  s6hot: { es: 'caliente', en: 'hot' },
  s6loadfail: {
    es: 'No se han podido cargar las caras. Recarga la página.',
    en: 'The faces could not be loaded. Reload the page.',
  },
};
