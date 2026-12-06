/* The texts of stage 6 · a face in a hundred numbers (see ../texts.js). */

/* "1 número", "5 números"; "1 number", "5 numbers" */
const numbersEs = (count) => (count === 1 ? '1 número' : `${count} números`);
const numbersEn = (count) => (count === 1 ? '1 number' : `${count} numbers`);
const eigenfacesEs = (count) => (count === 1 ? '1 cara propia' : `${count} caras propias`);
const eigenfacesEn = (count) => (count === 1 ? '1 eigenface' : `${count} eigenfaces`);

export default {
  s6h: { es: 'Una cara en cien números', en: 'A face in a hundred numbers' },
  s6p1: {
    es: 'Una foto de una cara son miles de números, uno por puntito. Para volver a dibujarla, al ordenador le bastan unos cien.',
    en: 'A photo of a face is thousands of numbers, one per dot. To draw it again, the computer needs only about a hundred.',
  },

  /* key ideas */
  s6k: {
    es: 'Una cara ≈ la cara media + un poco de cada cara propia. Esos pocos números son su carné.',
    en: 'A face ≈ the mean face + a little of each eigenface. Those few numbers are its ID card.',
  },
  s6k2: {
    es: 'Unos pocos números bastan para saber quién es.',
    en: 'A few numbers are enough to tell who it is.',
  },

  /* captions */
  s6c0: {
    es: (name) => `A la izquierda, una foto de ${name}. A la derecha, la suma: la cara media más 1 cara propia. Mueve la barra para sumar más.`,
    en: (name) => `On the left, a photo of ${name}. On the right, the sum: the mean face plus 1 eigenface. Move the slider to add more.`,
  },
  // level: 0 to 3, how alike the sum and the original are
  s6c0n: {
    es: (count, level) => `${eigenfacesEs(count)}: `
      + ['la suma aún no se parece al original. Suma más.', 'la suma ya se parece. Suma más.',
        'casi igual que el original. Pulsa siguiente.',
        'igual que el original. Pulsa siguiente.'][level],
    en: (count, level) => `${eigenfacesEn(count)}: `
      + ['the sum does not look like the original yet. Add more.',
        'the sum is starting to look like it. Add more.',
        'almost the same as the original. Press next.',
        'the same as the original. Press next.'][level],
  },
  s6c1: {
    es: (count, dots) => `Dentro de la suma: la cara media más un poco de cada cara propia; la barrita de cada una dice cuánto. ${count === 1 ? 'Es' : 'Son'} ${numbersEs(count)} en vez de unos ${dots} puntitos. Pulsa siguiente.`,
    en: (count, dots) => `Inside the sum: the mean face plus a little of each eigenface; the small slider of each says how much. That is ${numbersEn(count)} instead of about ${dots.toLocaleString('en-US')} dots. Press next.`,
  },
  s6c2: {
    es: 'Adivina quién es. Ahora es la cara media: 0 números. Pulsa +1 número.',
    en: 'Guess who it is. Right now it is the mean face: 0 numbers. Press +1 number.',
  },
  s6c2n: {
    es: (count) => `${numbersEs(count)}. ¿Sabes ya quién es? Pulsa ¡Lo sé! Si no, +1 número.`,
    en: (count) => `${numbersEn(count)}. Do you know who it is yet? Press I know! If not, +1 number.`,
  },
  s6c2all: {
    es: (count) => `Ya están los ${count} números. Pulsa ¡Lo sé!`,
    en: (count) => `All ${count} numbers are in. Press I know!`,
  },
  // computer, you: how many numbers the computer and the reader needed
  s6c2x: {
    es: (name, computer, you) => `Es ${name}. `
      + `El ordenador lo supo con ${numbersEs(computer)}; tú, con ${you}.`,
    en: (name, computer, you) => `It is ${name}. `
      + `The computer knew with ${numbersEn(computer)}; you, with ${you}.`,
  },
  s6c2next: { es: 'Pulsa siguiente.', en: 'Press next.' },
  s6c3: {
    es: 'Ahora juega: arrastra sobre el carné para cambiar sus números, y mira la suma.',
    en: 'Now play: drag over the ID card to change its numbers, and watch the sum.',
  },
  s6c3b: {
    es: 'Vuelve al original, prueba otra cara o pide otro misterio.',
    en: 'Go back to the original, try another face or ask for another mystery.',
  },
  s6c3again: { es: '¿Otro misterio?', en: 'Another mystery?' },
  s6nodata: {
    es: 'No se han podido cargar las caras. Vuelve a esta etapa para probar otra vez.',
    en: 'The faces could not be loaded. Come back to this stage to try again.',
  },

  /* controls */
  s6slider: { es: 'caras propias', en: 'eigenfaces' },
  s6more: { es: '+1 número', en: '+1 number' },
  s6know: { es: '¡Lo sé!', en: 'I know!' },
  s6another: { es: 'otra cara', en: 'another face' },
  s6newmystery: { es: 'otro misterio', en: 'another mystery' },
  s6reset: { es: '↻ como el original', en: '↻ like the original' },

  /* labels of the figure */
  s6original: { es: 'original', en: 'original' },
  s6sum: { es: 'suma', en: 'sum' },
  s6mean: { es: 'cara media', en: 'mean face' },
  s6eigenface: { es: (k) => `cara propia ${k}`, en: (k) => `eigenface ${k}` },
  s6andmore: { es: (count) => `y ${count} más`, en: (count) => `and ${count} more` },
  s6howmuch: { es: 'cuánto lleva de cada cara propia', en: 'how much of each eigenface it takes' },
  s6card: {
    es: (name, count) => `carné de ${name}: ${numbersEs(count)}`,
    en: (name, count) => `${name}’s ID card: ${numbersEn(count)}`,
  },
  s6mysterycard: {
    es: (count) => `carné del misterio: ${numbersEs(count)}`,
    en: (count) => `the mystery’s ID card: ${numbersEn(count)}`,
  },
  s6who: { es: '¿quién es?', en: 'who is it?' },
  s6drag: { es: '↕ arrastra', en: '↕ drag' },
};
