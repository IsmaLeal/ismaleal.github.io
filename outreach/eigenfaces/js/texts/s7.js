/* The texts of stage 7 · a face in a hundred numbers (see ../texts.js). */

/* "1 número", "5 números"; "1 number", "5 numbers" */
const numbersEs = (count) => (count === 1 ? '1 número' : `${count} números`);
const numbersEn = (count) => (count === 1 ? '1 number' : `${count} numbers`);
const eigenfacesEs = (count) => (count === 1 ? '1 cara propia' : `${count} caras propias`);
const eigenfacesEn = (count) => (count === 1 ? '1 eigenface' : `${count} eigenfaces`);

export default {
  s7h: {
    es: 'Una cara en cien números',
    en: 'A face in a hundred numbers',
  },
  s7p1: {
    es: 'Una foto son miles de números. Pero ahora tengo caras propias, y en vez de guardar puntitos puedo guardar cuánto lleva de cada una. ¿Cuántos números me hacen falta? Unos cien.',
    en: 'A photo is thousands of numbers. But now I have eigenfaces, and instead of storing dots I can store how much of each one it has. How many numbers do I need? About a hundred.',
  },

  /* key ideas */
  s7k: {
    es: 'Una cara es la cara media más un poco de cada cara propia. Esos pocos números son su carné.',
    en: 'A face is the mean face plus a little of each eigenface. Those few numbers are its ID card.',
  },
  s7k2: {
    es: 'Con unos pocos números ya se sabe quién es.',
    en: 'A few numbers are enough to tell who it is.',
  },

  /* captions */
  s7c0: {
    es: (name) => `Una suma, con dibujos: cara media más un poco de la cara propia 1. Al final, la foto de ${name} que quiero rehacer. | Mueve la barra y suma más caras propias.`,
    en: (name) => `A sum, in pictures: the mean face plus a little of eigenface 1. At the end, the photo of ${name} I want to rebuild. | Move the slider and add more eigenfaces.`,
  },
  // level: 0 to 3, how alike the sum and the original are
  s7c0n: {
    es: (count, level) => `${eigenfacesEs(count)}. `
      + ['La suma todavía podría ser cualquiera. | Suma más.', 'Oye, ya se va pareciendo. | Suma más.',
        'Casi clavada al original. | Dale a siguiente.', 'Clavada al original. | Dale a siguiente.'][level],
    en: (count, level) => `${eigenfacesEn(count)}. `
      + ['The sum could still be anyone. | Add more.', 'Hey, it’s starting to look like it. | Add more.',
        'Almost identical to the original. | Press next.', 'Identical to the original. | Press next.'][level],
  },
  s7c2: {
    es: 'Hay alguien famoso escondido. Empiezo sin saber nada, o sea, con la cara media. | Dale a +1 número y adivina quién es.',
    en: 'Somebody famous is hiding. I start knowing nothing, so, with the mean face. | Press +1 number and guess who it is.',
  },
  s7c2n: {
    es: (count) => `${numbersEs(count)} en su carné. ¿Quién es? | Si lo sabes, dale a ¡Lo sé! Si no, +1 número.`,
    en: (count) => `${numbersEn(count)} on the ID card. Who is it? | If you know, press I know! If not, +1 number.`,
  },
  s7c2all: {
    es: (count) => `Ya están los ${count} números, no hay más. | Dale a ¡Lo sé!`,
    en: (count) => `All ${count} numbers are in, there are no more. | Press I know!`,
  },
  // computer, you: how many numbers the computer and the reader needed
  s7c2x: {
    es: (name, computer, you) => `¡Es ${name}! El ordenador lo supo con ${numbersEs(computer)}; tú, con ${you}.`,
    en: (name, computer, you) => `It’s ${name}! The computer knew with ${numbersEn(computer)}; you, with ${you}.`,
  },
  s7c2next: {
    es: '| Dale a siguiente.',
    en: '| Press next.',
  },
  s7c3: {
    es: 'El carné de una cara: una barrita por número. | Arrastra por encima y mira qué le haces a la cara.',
    en: 'A face’s ID card: one small bar per number. | Drag over it and watch what you do to the face.',
  },
  // the reader said who it was before the first number
  s7c3empty: {
    es: 'El carné de una cara: una barrita por número. Este está vacío. | Dale a +1 número.',
    en: 'A face’s ID card: one small bar per number. This one is empty. | Press +1 number.',
  },
  s7c3b: {
    es: 'Así de fácil es convertirse en otra persona. | Vuelve al original, prueba otra cara o pasa a la siguiente etapa.',
    en: 'That’s how easy it is to turn into someone else. | Go back to the original, try another face or go to the next stage.',
  },
  s7c3again: {
    es: '| Pide otro misterio o pasa a la siguiente etapa.',
    en: '| Ask for another mystery or go to the next stage.',
  },
  s7nodata: {
    es: 'No se han podido cargar las caras. | Vuelve a esta etapa para probar otra vez.',
    en: 'The faces could not be loaded. | Come back to this stage to try again.',
  },

  /* controls */
  s7slider: { es: 'caras propias', en: 'eigenfaces' },
  s7more: { es: '+1 número', en: '+1 number' },
  s7know: { es: '¡Lo sé!', en: 'I know!' },
  s7another: { es: 'otra cara', en: 'another face' },
  s7newmystery: { es: 'otro misterio', en: 'another mystery' },
  s7reset: { es: '↻ como el original', en: '↻ like the original' },

  /* labels of the figure */
  s7original: { es: 'original', en: 'original' },
  s7sum: { es: 'suma', en: 'sum' },
  s7mean: { es: 'cara media', en: 'mean face' },
  s7eigenface: { es: (k) => `cara propia ${k}`, en: (k) => `eigenface ${k}` },
  s7andmore: { es: (count) => `y ${count} más`, en: (count) => `and ${count} more` },
  s7card: {
    es: (name, count) => `carné de ${name}: ${numbersEs(count)}`,
    en: (name, count) => `${name}’s ID card: ${numbersEn(count)}`,
  },
  s7mysterycard: {
    es: (count) => `carné del misterio: ${numbersEs(count)}`,
    en: (count) => `the mystery’s ID card: ${numbersEn(count)}`,
  },
  s7who: { es: '¿quién es?', en: 'who is it?' },
  s7drag: { es: '↕ arrastra', en: '↕ drag' },
};
