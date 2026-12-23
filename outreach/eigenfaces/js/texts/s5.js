/* The texts of stage 5 · eigenfaces (see ../texts.js). */
export default {
  s5h: { es: 'Caras propias', en: 'Eigenfaces' },
  s5p1: {
    es: 'Lo mismo que antes, pero a lo bestia: ya no con 2 puntitos de cada cara, sino con los 5000. El ordenador busca el lado largo de esa nube. ¿Y qué pinta tiene? Pues mira.',
    en: 'Same thing as before, but turned up to the max: not 2 dots of each face any more, but all 5,000. The computer looks for the long side of that cloud. And what does it look like? Well, see for yourself.',
  },

  /* key ideas */
  s5k0: {
    es: 'Los lados largos de la nube de caras… ¡parecen caras! En mates: caras propias.',
    en: 'The long sides of the cloud of faces… look like faces! In maths: eigenfaces.',
  },
  s5k1light: {
    es: 'Lo que más cambia de una foto a otra no eres tú. Es la luz.',
    en: 'What changes most from one photo to the next isn’t you. It’s the light.',
  },
  s5k1: {
    es: 'Mover las barras es viajar por el espacio de las caras.',
    en: 'Moving the sliders is travelling through face space.',
  },
  s5k2: {
    es: 'Una sonrisa no es una cara propia: es un poquito de muchas.',
    en: 'A smile isn’t one eigenface: it’s a little bit of many.',
  },
  s5k3: {
    es: 'Una cara es la cara media más lo que la hace distinta. Exagera eso y tienes una caricatura.',
    en: 'A face is the mean face plus what makes it different. Exaggerate that and you get a caricature.',
  },
  s5k4: {
    es: 'En la etapa 3, un punto al azar era ruido. Aquí ya es una cara.',
    en: 'In stage 3, a random point was static. Here it’s already a face.',
  },

  /* step 0: the eigenfaces, one at a time */
  s5c0: {
    es: 'El lado más largo de la nube, el número 1, pintado como en la etapa 4: lo que le hace a cada puntito. | Dale a + una más.',
    en: 'The longest side of the cloud, number 1, painted as in stage 4: what it does to each dot. | Press + one more.',
  },
  s5c0two: {
    es: 'La 2: el siguiente lado más largo, sin repetir nada de la 1. | Dale a + una más.',
    en: 'Number 2: the next longest side, repeating nothing of number 1. | Press + one more.',
  },
  s5c0more: {
    es: (number) => `La ${number}, sin repetir nada de las anteriores. | Dale a + una más.`,
    en: (number) => `Number ${number}, repeating nothing of the ones before. | Press + one more.`,
  },
  s5c0done: {
    es: 'Todas parecen caras fantasma, y su raya dorada es cada vez más corta: cada lado cuenta menos. | Dale a siguiente.',
    en: 'They all look like ghost faces, and their gold line gets shorter and shorter: each side matters less. | Press next.',
  },

  /* step 1: travelling with the sliders */
  s5c1: {
    es: 'La cara media, y ocho barras nuevas: una por cara propia. | Mueve la bolita de la 1.',
    en: 'The mean face, and eight new sliders: one per eigenface. | Move the knob of number 1.',
  },
  s5c1tag: {
    es: '¿Qué dirías que cambia? | Ponle nombre en el menú de «la 1 cambia».',
    en: 'What would you say it changes? | Name it in the "number 1 changes" menu.',
  },
  s5c1light: {
    es: 'La 1 es sobre todo la luz: de qué lado te da. | Ahora mueve la 2.',
    en: 'Number 1 is mostly the light: which side it hits you from. | Now move number 2.',
  },
  s5c1more: {
    es: 'No todas se dejan nombrar, y está bien: las eligió la nube, no yo. | Prueba las demás barras.',
    en: 'Not all of them are easy to name, and that’s fine: the cloud chose them, not me. | Try the other sliders.',
  },
  s5c1done: {
    es: 'Cada barra, una dirección. Y siempre sale algo con cara. | Dale a siguiente.',
    en: 'Each slider, one direction. And you always get something with a face. | Press next.',
  },

  /* step 2: sliders with names */
  s5c2: {
    es: 'Estas sí tienen nombre. Salen de comparar fotos con sonrisa y sin ella, con gafas y sin ellas… | Mueve la sonrisa.',
    en: 'These ones do have names. They come from comparing photos with a smile and without, with glasses and without… | Move the smile.',
  },
  s5c2mix: {
    es: 'Abajo tienes la receta: un poquito de muchas caras propias. | Prueba otra barra.',
    en: 'Below is the recipe: a little bit of many eigenfaces. | Try another slider.',
  },
  s5c2done: {
    es: 'Ninguna de las cuatro es una sola cara propia. Todas son mezclas. | Dale a siguiente.',
    en: 'None of the four is a single eigenface. They’re all mixes. | Press next.',
  },

  /* step 3: the identity line */
  s5c3: {
    es: (name) => `Una línea recta: en «nadie», la cara media; más allá, ${name}. | Arrastra el punto hasta ${name}.`,
    en: (name) => `A straight line: at "nobody", the mean face; further along, ${name}. | Drag the point to ${name}.`,
  },
  s5c3person: {
    es: (name, short) => `Aquí está ${name}: la media de sus fotos. ¿Y si me paso de largo? | Sigue hasta súper-${short}.`,
    en: (name, short) => `Here’s ${name}: the average of their photos. And if I overshoot? | Keep going, to super-${short}.`,
  },
  s5c3super: {
    es: (name, short) => `Lo que hace distinto a este famoso, multiplicado por dos: una caricatura. | Ahora cruza al otro lado, hasta anti-${short}.`,
    en: (name, short) => `What makes ${name} different, times two: a caricature. | Now cross to the other side, to anti-${short}.`,
  },
  s5c3anti: {
    es: (short, opposite) => `Anti-${short}: todo lo contrario. La persona real que más se le parece es ${opposite}. | Dale a 👁 mirar 8 s, que tiene truco.`,
    en: (short, opposite) => `Anti-${short}: the exact opposite. The real person who looks most like it is ${opposite}. | Press 👁 stare 8 s, there’s a trick to it.`,
  },
  s5c3stare: {
    es: (seconds) => `Aguanta: ${seconds} | Mira el punto rojo sin mover los ojos.`,
    en: (seconds) => `Hold on: ${seconds} | Look at the red dot without moving your eyes.`,
  },
  s5c3after: {
    es: (name) => `Esta es la cara media, la de nadie. ¿A que por un momento has visto algo de ${name}? A mucha gente le pasa. | Parpadea y sigue mirando.`,
    en: (name) => `This is the mean face, nobody’s face. Did you see something of ${name} for a moment? Many people do. | Blink and keep looking.`,
  },
  s5c3done: {
    es: 'Cada famoso tiene su línea, y su anti. | Elige otro en el menú, o dale a siguiente.',
    en: 'Every celebrity has their line, and their anti. | Pick another in the menu, or press next.',
  },

  /* step 4: free play */
  s5c4: {
    es: 'Dos caras: la tuya, la de las barras, y una al azar que hay que encontrar. | Mueve las barras. Si la aguja va a caliente, vas bien.',
    en: 'Two faces: yours, the one the sliders make, and a random one to find. | Move the sliders. If the needle goes to hot, you’re on track.',
  },
  s5c4found: {
    es: '¡La encontraste! Eso ha sido viajar por el espacio de las caras. | Busca otra o pasa a la siguiente etapa.',
    en: 'You found it! That was travelling through face space. | Find another, or go to the next stage.',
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
  s5newtarget: {
    es: 'otra cara',
    en: 'another face',
  },
  s5reset: { es: '↻ cara media', en: '↻ mean face' },

  /* labels of the figure */
  s5legendgrey: {
    es: 'gris: ni lo toca · claro: aclara · oscuro: oscurece',
    en: 'grey: no change · light: lightens · dark: darkens',
  },
  s5legendlength: {
    es: 'raya: lo largo que es ese lado de la nube',
    en: 'line: how long that side of the cloud is',
  },
  s5mean: { es: 'la cara media', en: 'the mean face' },
  s5moved: { es: 'la cara media + las barras', en: 'the mean face + the sliders' },
  s5smile: { es: 'sonrisa', en: 'smile' },
  s5glasses: { es: 'gafas', en: 'glasses' },
  s5beard: { es: 'barba', en: 'beard' },
  s5mouthOpen: { es: 'boca abierta', en: 'mouth open' },
  s5mixof: {
    es: (name) => `receta de ${name}`,
    en: (name) => `recipe for ${name}`,
  },
  s5eigenfaces: { es: 'caras propias', en: 'eigenfaces' },
  s5nobody: { es: 'nadie', en: 'nobody' },
  s5anti: { es: (short) => `anti-${short}`, en: (short) => `anti-${short}` },
  s5super: { es: (short) => `súper-${short}`, en: (short) => `super-${short}` },
  s5opposite: {
    es: (short) => `quien más se parece a anti-${short}`,
    en: (short) => `looks most like anti-${short}`,
  },
  s5wikipedia: { es: 'fotos: Wikipedia', en: 'photos: Wikipedia' },
  s5yours: { es: 'la de tus barras', en: 'your sliders’ face' },
  s5target: {
    es: 'la que buscas',
    en: 'the one to find',
  },
  s5foundmark: { es: '¡encontrada!', en: 'found!' },
  s5cold: { es: 'frío', en: 'cold' },
  s5hot: { es: 'caliente', en: 'hot' },
  s5loadfail: {
    es: 'No se han podido cargar las caras. Recarga la página.',
    en: 'The faces could not be loaded. Reload the page.',
  },
};
