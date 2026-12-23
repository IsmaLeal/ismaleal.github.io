/* The texts of stage 8 · the cloud, for real (see ../texts.js).
   "número 1" / "number 1" of a face is how much eigenface 1 it has, as in stages 5 and 6; the
   sides of the cloud are those of stages 4 and 5. */
/* 5366, but 12 105: Spanish groups the thousands from 10 000 on */
const spanishNumber = (n) => (
  n >= 10000 ? n.toLocaleString('en-US').replace(/,/g, '\u00a0') : `${n}`);
const listEs = ([a, b, c]) => `${a}, ${b} y ${c}`;
const listEn = ([a, b, c]) => `${a}, ${b} and ${c}`;

export default {
  s8h: { es: 'La nube, de verdad', en: 'The cloud, for real' },
  s8p1: {
    es: '¿Te acuerdas del esquema de la nube, en la etapa 3? Pues esta es la de verdad: miles de personas, cada una en su punto. De los 200 números de cada cara uso tres, que son los que caben en un dibujo.',
    en: 'Remember the sketch of the cloud, in stage 3? Well, this is the real one: thousands of people, each at their point. Out of the 200 numbers of each face I use three, which is what fits in a drawing.',
  },

  /* key ideas */
  s8k0: {
    es: 'Miles de personas, y cada una es un punto.',
    en: 'Thousands of people, and each one is a point.',
  },
  s8k1: {
    es: 'Avanzar por un lado de la nube es cambiar un solo número.',
    en: 'Moving along one side of the cloud is changing a single number.',
  },
  s8k2: {
    es: 'En un dibujo caben 3 números. Para parecerse hacen falta los 200.',
    en: 'A drawing fits 3 numbers. Looking alike takes all 200.',
  },
  s8k3: {
    es: 'Para un ordenador, tú también eres un punto. Y no estás solo.',
    en: 'To a computer, you’re a point too. And you’re not alone.',
  },

  /* captions */
  s8c0: {
    es: (people) => `${spanishNumber(people)} personas de verdad, cada una donde dicen sus números 1, 2 y 3. | Arrastra la nube para girarla.`,
    en: (people) => `${people.toLocaleString('en-US')} real people, each where their numbers 1, 2 and 3 say. | Drag the cloud to turn it.`,
  },
  s8c0b: {
    es: '¿Entramos? | Lleva la barra del zoom hacia «cerca».',
    en: 'Shall we go in? | Take the zoom slider towards "close".',
  },
  s8c0c: {
    es: 'Cada óvalo es la cara de alguien, hecha con sus números. | Date una vuelta y dale a siguiente.',
    en: 'Each oval is somebody’s face, made from their numbers. | Have a look around and press next.',
  },
  s8c1: {
    es: 'La nube tiene sus lados largos, como el puro de la etapa 4. | Dale a ↔ lado 1, el más largo.',
    en: 'The cloud has its long sides, like the cigar of stage 4. | Press ↔ side 1, the longest.',
  },
  s8c1a: {
    es: 'De izquierda a derecha, la luz cambia de lado. Mira las dos caras de los extremos. | Dale a ↔ lado 2.',
    en: 'From left to right, the light changes sides. Look at the two faces at the ends. | Press ↔ side 2.',
  },
  s8c1b: {
    es: 'Aquí, de caras estrechas a caras anchas. | Dale a ↔ lado 3.',
    en: 'Here, from narrow faces to wide ones. | Press ↔ side 3.',
  },
  s8c1c: {
    es: 'Y aquí, de frentes oscuras (flequillos, gorras) a frentes despejadas. | Dale a siguiente.',
    en: 'And here, from dark foreheads (fringes, caps) to bright ones. | Press next.',
  },
  // example: the name of the example face, or '' for the reader's own
  s8c2: {
    es: (example, strangers, name) => `En verde, ${example || 'tú'}, con rayas a sus parecidos. Pero mira: hay ${strangers === 1 ? '1 persona' : `${spanishNumber(strangers)} personas`} más cerca que ${name}, y es quien más se parece. ¿Cómo puede ser? Porque aquí faltan 197 números. | Dale a 🎲 otros 3 números.`,
    en: (example, strangers, name) => `In green, ${example || 'you'}, with lines to the look-alikes. But look: ${strangers === 1 ? '1 person is' : `${strangers.toLocaleString('en-US')} people are`} nearer than ${name}, the best match. How come? Because 197 numbers are missing here. | Press 🎲 3 other numbers.`,
  },
  s8c2none: {
    es: (example, strangers, name) => `En verde, ${example || 'tú'}, con rayas a sus parecidos. ${name}, quien más se parece, es también quien está más cerca. Pero aquí faltan 197 números. | Dale a 🎲 otros 3 números.`,
    en: (example, strangers, name) => `In green, ${example || 'you'}, with lines to the look-alikes. ${name}, the best match, is also the nearest here. But 197 numbers are missing. | Press 🎲 3 other numbers.`,
  },
  s8c2b: {
    es: (numbers) => `Las mismas caras, colocadas por sus números ${listEs(numbers)}. Los parecidos son los de antes; lo que cambia es el dibujo. | Dale a siguiente.`,
    en: (numbers) => `The same faces, placed by their numbers ${listEn(numbers)}. The look-alikes are the same as before; what changes is the drawing. | Press next.`,
  },
  s8c3: {
    es: 'La nube es tuya. | Toca cualquier cara, o escribe un famoso.',
    en: 'The cloud is yours. | Tap any face, or type a celebrity.',
  },
  s8c3b: {
    es: 'Abajo, los que más se le parecen. | Toca a uno para saltar hasta él.',
    en: 'Below, the ones who look most alike. | Tap one to hop over there.',
  },

  /* controls */
  s8side1: { es: '↔ lado 1', en: '↔ side 1' },
  s8side2: { es: '↔ lado 2', en: '↔ side 2' },
  s8side3: { es: '↔ lado 3', en: '↔ side 3' },
  s8other: { es: '🎲 otros 3 números', en: '🎲 3 other numbers' },
  s8first: { es: '1, 2 y 3', en: '1, 2 and 3' },
  s8who: { es: 'ir a', en: 'go to' },
  s8random: { es: '🎲 al azar', en: '🎲 at random' },
  s8me: { es: 'volver a mí', en: 'back to me' },
  s8zoom: { es: 'zoom', en: 'zoom' },
  s8far: { es: 'lejos', en: 'far' },
  s8near: { es: 'cerca', en: 'close' },

  /* labels of the figure */
  s8you: { es: 'tú', en: 'you' },
  s8alike: { es: 'los que más se le parecen', en: 'the most alike' },
  s8trio: {
    es: (numbers) => `sitio: números ${listEs(numbers)}`,
    en: (numbers) => `place: numbers ${listEn(numbers)}`,
  },
  s8enlarged: { es: (times) => `ampliado ${times} veces`, en: (times) => `enlarged ${times} times` },
  s8sidename: {
    es: (number) => `más cara propia ${number} →`,
    en: (number) => `more eigenface ${number} →`,
  },
  s8dragme: { es: 'arrastra para girar', en: 'drag to turn' },

  /* status */
  s8noface: {
    es: 'Cara de ejemplo. Pon la tuya en la etapa 7.',
    en: 'Example face. Put yours in, in stage 7.',
  },
  s8nodata: {
    es: 'No se han podido cargar las caras. Vuelve a esta etapa para intentarlo otra vez.',
    en: 'The faces could not be loaded. Come back to this stage to try again.',
  },
  s8nowebgl: {
    es: 'Este navegador no sabe dibujar la nube en 3D. | Prueba con otro.',
    en: 'This browser can’t draw the cloud in 3D. | Try another one.',
  },
};
