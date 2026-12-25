/* The texts of stage 5 · the cloud, for real (see ../texts.js).
   The words are those of stage 4: "el lado largo de la nube" / "the long side of the cloud",
   "el puro" / "the cigar", and its dots A and B; C is a third neighbour. "La cara media" /
   "the mean face" is that of stage 3. */
/* 5366, but 12 105: Spanish groups the thousands from 10 000 on */
const spanishNumber = (n) => (
  n >= 10000 ? n.toLocaleString('en-US').replace(/,/g, '\u00a0') : `${n}`);

export default {
  s5h: { es: 'La nube, de verdad', en: 'The cloud, for real' },
  s5p1: {
    es: 'Con dos puntitos, las caras hacían un puro en un mapa. ¿Y con tres? Tres números son una caja, como la del principio. Solo que ahora no meto una cara: las meto todas.',
    en: 'With two dots, the faces made a cigar on a map. And with three? Three numbers make a box, like the one at the start. Only this time I’m not putting one face in: I’m putting them all in.',
  },

  /* key ideas */
  s5k0: {
    es: 'Tres números por cara, pero con uno casi basta: a qué altura del puro está.',
    en: 'Three numbers per face, but one is almost enough: how far along the cigar it is.',
  },
  s5k1: {
    es: 'Miles de personas, y cada una es un punto.',
    en: 'Thousands of people, and each one is a point.',
  },
  s5k2: {
    es: 'Cada lado largo de la nube es un vector propio. Y como aquí los puntos son caras, lo que hace es cambiar una cara entera.',
    en: 'Each long side of the cloud is an eigenvector. And since the points here are faces, what it does is change a whole face.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s5c0: {
    es: (people) => `${spanishNumber(people)} personas de verdad. Cada una está donde dicen tres puntitos vecinos de su mejilla: A, B y C. | Arrastra la caja para girarla.`,
    en: (people) => `${people.toLocaleString('en-US')} real people. Each one sits where three neighbouring dots of their cheek say: A, B and C. | Drag the box to turn it.`,
  },
  s5c0b: {
    es: 'Otra vez un puro: va de la esquina oscura a la clara, y el resto de la caja está vacío. Normal: los tres vecinos son claros u oscuros a la vez. | Dale a siguiente.',
    en: 'A cigar again: it runs from the dark corner to the light one, and the rest of the box is empty. No wonder: the three neighbours are light or dark together. | Press next.',
  },
  s5c1: {
    es: '¿Y con los 5000 puntitos? Eso no cabe en ninguna caja. Pero la nube sigue teniendo sus lados largos, y el ordenador sabe encontrarlos. | Dale a «con todos los puntitos».',
    en: 'And with all 5,000 dots? That fits in no box. But the cloud still has its long sides, and the computer knows how to find them. | Press "with every dot".',
  },
  s5c1b: {
    es: 'La misma gente, ahora con todos sus puntitos. De todos los lados de la nube, el ordenador se queda con los tres más largos y me la enseña desde ahí. | Entra: lleva la barra del zoom hacia «cerca».',
    en: 'The same people, now with all their dots. Of all the sides of the cloud, the computer keeps the three longest and shows it to me from there. | Go in: take the zoom slider towards "close".',
  },
  s5c1c: {
    es: 'Cada óvalo es la cara de alguien. | Date una vuelta y dale a siguiente.',
    en: 'Each oval is somebody’s face. | Have a look around and press next.',
  },
  s5c2: {
    es: 'Los tres lados más largos de la nube: tres flechas, como la del puro. | Dale a ↔ lado 1, el más largo.',
    en: 'The three longest sides of the cloud: three arrows, like the cigar’s. | Press ↔ side 1, the longest.',
  },
  // what walking along each side does to a face; the thing to do comes after it
  s5c2a: {
    es: 'Abajo, la cara media andando por la flecha 1. No cambia quién es: cambia de qué lado le da la luz.',
    en: 'Below, the mean face walking along arrow 1. It doesn’t change who it is: it changes which side the light hits.',
  },
  s5c2b: {
    es: 'Por la flecha 2, la cara va de estrecha a ancha.',
    en: 'Along arrow 2, the face goes from narrow to wide.',
  },
  s5c2c: {
    es: 'Por la flecha 3, la cara va de frente oscura (flequillos, gorras) a frente despejada.',
    en: 'Along arrow 3, the face goes from a dark forehead (fringes, caps) to a bright one.',
  },
  s5c2watch: {
    es: 'Mira la cara de abajo.',
    en: 'Watch the face below.',
  },
  s5c2other: {
    es: (number) => `Mueve tú la barra, o dale a ↔ lado ${number}.`,
    en: (number) => `Move the slider yourself, or press ↔ side ${number}.`,
  },
  s5c2done: {
    es: 'Mueve tú la barra, o pasa a la siguiente etapa.',
    en: 'Move the slider yourself, or go to the next stage.',
  },

  /* controls */
  s5all: { es: 'con todos los puntitos', en: 'with every dot' },
  s5side1: { es: '↔ lado 1', en: '↔ side 1' },
  s5side2: { es: '↔ lado 2', en: '↔ side 2' },
  s5side3: { es: '↔ lado 3', en: '↔ side 3' },
  s5walk: { es: 'andar', en: 'walk' },
  s5zoom: { es: 'zoom', en: 'zoom' },
  s5far: { es: 'lejos', en: 'far' },
  s5near: { es: 'cerca', en: 'close' },

  /* labels of the figure */
  s5side: { es: (number) => `lado ${number}`, en: (number) => `side ${number}` },
  s5dark: { es: 'los tres oscuros', en: 'all three dark' },
  s5light: { es: 'los tres claros', en: 'all three light' },
  s5dragme: { es: 'arrastra para girar', en: 'drag to turn' },

  /* status */
  s5nodata: {
    es: 'No se han podido cargar las caras. Vuelve a esta etapa para intentarlo otra vez.',
    en: 'The faces could not be loaded. Come back to this stage to try again.',
  },
  s5nowebgl: {
    es: 'Este navegador no sabe dibujar la nube en 3D. | Prueba con otro.',
    en: 'This browser can’t draw the cloud in 3D. | Try another one.',
  },
};
