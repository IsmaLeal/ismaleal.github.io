/* The texts of stage 9 · you, in the cloud (see ../texts.js).
   "número 1" / "number 1" of a face is how much eigenface 1 it has, as in stages 6 and 7; the
   cloud is that of stage 5. */
/* 5366, but 12 105: Spanish groups the thousands from 10 000 on */
const spanishNumber = (n) => (
  n >= 10000 ? n.toLocaleString('en-US').replace(/,/g, '\u00a0') : `${n}`);
const listEs = ([a, b, c]) => `${a}, ${b} y ${c}`;
const listEn = ([a, b, c]) => `${a}, ${b} and ${c}`;
const peopleEs = (n) => (n === 1 ? '1 persona' : `${spanishNumber(n)} personas`);
const peopleEn = (n) => (n === 1 ? '1 person' : `${n.toLocaleString('en-US')} people`);

export default {
  s9h: { es: 'Tú, en la nube', en: 'You, in the cloud' },
  s9p1: {
    es: 'Lo que te dije al principio: para un ordenador, tu cara es un punto. Pues aquí lo tienes, metido en la nube de antes, con una raya hasta cada uno de tus parecidos.',
    en: 'What I told you at the start: to a computer, your face is a point. Well, here it is, inside the cloud from before, with a line to each of your look-alikes.',
  },

  /* key ideas */
  s9k0: {
    es: 'En un dibujo caben 3 números. Para parecerse hacen falta todos.',
    en: 'A drawing fits 3 numbers. Looking alike takes all of them.',
  },
  s9k1: {
    es: 'Para un ordenador, tú también eres un punto. Y no estás solo.',
    en: 'To a computer, you’re a point too. And you’re not alone.',
  },

  /* captions. example: the name of the example face, or '' for the reader's own;
     strangers: how many people the drawing puts nearer than `name`, the best match */
  s9c0: {
    es: (example, strangers, name) => `En verde, ${example || 'tú'}. Pero mira: en el dibujo hay ${peopleEs(strangers)} más cerca que ${name}, que es quien más se parece. ¿Y eso? Aquí solo caben 3 números de cada cara, y tiene muchos más. | Dale a 🎲 otros 3 números.`,
    en: (example, strangers, name) => `In green, ${example || 'you'}. But look: in the drawing there ${strangers === 1 ? 'is' : 'are'} ${peopleEn(strangers)} nearer than ${name}, the best match. How come? Only 3 numbers of each face fit in here, and it has many more. | Press 🎲 3 other numbers.`,
  },
  s9c0none: {
    es: (example, strangers, name) => `En verde, ${example || 'tú'}. ${name}, quien más se parece, es también quien está más cerca. Pero aquí solo caben 3 números de cada cara, y tiene muchos más. | Dale a 🎲 otros 3 números.`,
    en: (example, strangers, name) => `In green, ${example || 'you'}. ${name}, the best match, is also the nearest here. But only 3 numbers of each face fit in here, and it has many more. | Press 🎲 3 other numbers.`,
  },
  s9c0b: {
    es: (numbers) => `Las mismas caras, colocadas ahora con sus números ${listEs(numbers)}. Los parecidos son los de antes: lo que cambia es el dibujo. | Dale a siguiente.`,
    en: (numbers) => `The same faces, now placed by their numbers ${listEn(numbers)}. The look-alikes are the same as before: what changes is the drawing. | Press next.`,
  },
  s9c1: {
    es: 'La nube es tuya. | Toca cualquier cara, o escribe un famoso.',
    en: 'The cloud is yours. | Tap any face, or type a celebrity.',
  },
  s9c1b: {
    es: 'Abajo, los que más se le parecen. | Toca a uno para saltar hasta él.',
    en: 'Below, the ones who look most alike. | Tap one to hop over there.',
  },
  s9c1c: {
    es: 'Abajo, los que más se le parecen. | Sigue saltando o pasa a la siguiente etapa.',
    en: 'Below, the ones who look most alike. | Keep hopping or go to the next stage.',
  },

  /* controls */
  s9other: { es: '🎲 otros 3 números', en: '🎲 3 other numbers' },
  s9first: { es: '1, 2 y 3', en: '1, 2 and 3' },
  s9who: { es: 'ir a', en: 'go to' },
  s9typeone: { es: 'escribe un famoso', en: 'type a celebrity' },
  s9random: { es: '🎲 al azar', en: '🎲 at random' },
  s9me: { es: 'volver a mí', en: 'back to me' },
  s9zoom: { es: 'zoom', en: 'zoom' },
  s9far: { es: 'lejos', en: 'far' },
  s9near: { es: 'cerca', en: 'close' },

  /* labels of the figure */
  s9you: { es: 'tú', en: 'you' },
  s9alike: { es: 'los que más se le parecen', en: 'the most alike' },
  s9trio: {
    es: (numbers) => `sitio: números ${listEs(numbers)}`,
    en: (numbers) => `place: numbers ${listEn(numbers)}`,
  },
  s9enlarged: { es: (times) => `ampliado ${times} veces`, en: (times) => `enlarged ${times} times` },

  /* status */
  s9noface: {
    es: 'Cara de ejemplo. Pon la tuya en la etapa 8.',
    en: 'Example face. Put yours in, in stage 8.',
  },
  s9nodata: {
    es: 'No se han podido cargar las caras. Vuelve a esta etapa para intentarlo otra vez.',
    en: 'The faces could not be loaded. Come back to this stage to try again.',
  },
  s9nowebgl: {
    es: 'Este navegador no sabe dibujar la nube en 3D. | Prueba con otro.',
    en: 'This browser can’t draw the cloud in 3D. | Try another one.',
  },
};
