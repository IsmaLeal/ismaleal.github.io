/* Every word on the page, in Spanish (es) and English (en). To change a sentence, change it here
   and nowhere else.

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     the scripts ask for the others with t('key').
   A text that contains a number is a function that builds the sentence.

   Names of the keys of a stage N:  sNh its title · the rest, the one sentence of each moment. */

/* A distance given in km, in the unit in which it reads best: "60 km", "1.7 km", "71 m", "2 cm". */
function distance(km) {
  if (km >= 10) return `${Math.round(km)} km`;
  if (km >= 1) return `${Math.round(10 * km) / 10} km`;
  if (km >= 0.001) return `${Math.round(1000 * km)} m`;
  return `${Math.round(100000 * km)} cm`;
}
const withComma = (text) => text.replace('.', ',');

export const TEXTS = {

  /* ---------- The whole page ---------- */
  title: { es: 'Derivadas', en: 'Derivatives' },
  home: { es: '← mi lienzo científico-artístico', en: '← my scientific-artistic canvas' },
  stages: { es: 'Etapas', en: 'Stages' },
  stage: { es: 'etapa', en: 'stage' },
  nextStage: { es: 'siguiente etapa', en: 'next stage' },
  arrowNext: { es: '↓ siguiente', en: '↓ next' },

  /* ---------- What several stages use ---------- */
  go: { es: '▶', en: '▶' },
  now: { es: 'ahora', en: 'now' },
  distance: { es: (km) => withComma(distance(km)), en: distance },
  metres: { es: (m) => withComma(`${m.toFixed(1)} m`), en: (m) => `${m.toFixed(1)} m` },

  /* ---------- 0 · The title ---------- */
  s0line: {
    es: 'Entender una derivada es entender el mundo.',
    en: 'To understand a derivative is to understand the world.',
  },
  s0hint: { es: 'toca la flecha ↓', en: 'tap the arrow ↓' },
  // the button of each scene under the title
  planets: { es: 'planetas', en: 'planets' },
  pendulum: { es: 'péndulo', en: 'pendulum' },
  waves: { es: 'ondas', en: 'waves' },
  butterfly: { es: 'clima', en: 'weather' },
  epidemic: { es: 'epidemia', en: 'epidemic' },

  /* ---------- 1 · Rule of three ---------- */
  s1h: { es: 'Regla de tres', en: 'Rule of three' },
  s1parked: { es: 'Este coche va siempre igual de rápido.', en: 'This car always goes equally fast.' },
  s1ask: {
    es: (time) => `Arrastra el coche hasta donde estará a las ${time}.`,
    en: (time) => `Drag the car to where it will be at ${time}.`,
  },
  s1hit: { es: 'Predecir es alargar la recta.', en: 'To predict is to extend the line.' },
  s1miss: { es: 'La recta sigue recta.', en: 'The line stays straight.' },
  again: { es: 'otra vez', en: 'again' },

  /* ---------- 2 · The rule fails ---------- */
  s2h: { es: 'La regla falla', en: 'The rule fails' },
  s2start: {
    es: 'En el mundo real, las cosas cambian continuamente. ¿Y si piso el acelerador?',
    en: 'In the real world, things change continuously. What if I step on the accelerator?',
  },
  s2now: {
    es: (speed) => `Por ejemplo, ahora mismo vamos a ${speed} km/h. Puedo intentar hacerlo como antes, y hacer una regla de tres: extender la recta. A ${speed} km/h, ¿cuánto habrá avanzado el coche en 1 h?`,
    en: (speed) => `For example, right now we are going at ${speed} km/h. I can try to do as before, and make a rule of three: extend the line. At ${speed} km/h, how far will the car have gone in 1 h?`,
  },
  hour: { es: '1 hora', en: '1 hour' },
  minute: { es: '1 minuto', en: '1 minute' },
  second: { es: '1 segundo', en: '1 second' },
  s2brake: {
    es: (km) => `¿Pero y si piso el freno? Mi predicción falla por ${withComma(distance(km))}.`,
    en: (km) => `But what if I step on the brake? My prediction misses by ${distance(km)}.`,
  },
  s2shorter: { es: 'Puedo hacer mi regla de 3 a más corto plazo.', en: 'I can make my rule of 3 over a shorter time.' },
  s2rule: {
    es: (speed, time, km) => `A ${speed} km/h, en ${time}: ${withComma(distance(km))}.`,
    en: (speed, time, km) => `At ${speed} km/h, in ${time}: ${distance(km)}.`,
  },
  s2miss: {
    es: (km) => `Ahora fallo solo por ${withComma(distance(km))}.`,
    en: (km) => `Now I miss by only ${distance(km)}.`,
  },

  /* ---------- 3 · Small steps ---------- */
  s3h: { es: 'De regla de 3 en regla de 3...', en: 'From rule of 3 to rule of 3...' },
  s3line: {
    es: '¿Y si parto el tiempo cada vez más, concatenando muchas reglas de 3?',
    en: 'What if I split the time more and more, chaining many rules of 3?',
  },
  s3one: { es: 'Usar 1 regla de 3', en: 'Use 1 rule of 3' },
  s3ask: {
    es: (count) => `¿Cuántas reglas de 3 quieres usar? ${count}`,
    en: (count) => `How many rules of 3 do you want to use? ${count}`,
  },
  s3smooth: { es: 'Muchas reglas de tres pequeñas siguen la curva.', en: 'Many small rules of three follow the curve.' },

  /* ---------- 4 · No speedometer ---------- */
  s4h: { es: '¿Y si no tengo velocímetro?', en: 'What if I have no speedometer?' },
  s4start: {
    es: 'Mi velocímetro está tapado. Solo tengo la curva de mi viaje. ¿En qué momento del viaje voy más rápido?',
    en: 'My speedometer is covered. I only have the curve of my trip. At what moment of the trip do I go fastest?',
  },
  s4startMore: {
    es: 'Arrastra el botón redondo de abajo. La lupa muestra cuántos metros avanzo en 1 segundo.',
    en: 'Drag the round knob at the bottom. The lens shows how many metres I go in 1 second.',
  },
  s4here: { es: 'Aquí voy más rápido', en: 'Here I go fastest' },
  s4miss: {
    es: (speed) => `Aquí voy a ${speed} km/h, pero en otro momento voy más rápido: donde la curva está más inclinada.`,
    en: (speed) => `Here I go at ${speed} km/h, but at another moment I go faster: where the curve is steepest.`,
  },
  s4missMore: {
    es: 'Arrastra el botón redondo hasta el círculo que late.',
    en: 'Drag the round knob to the ring that beats.',
  },
  s4hit: {
    es: (gone, speed) => `Aquí avanzo ${gone} en 1 segundo. Con mi regla de 3, en 3600 segundos son ${speed} km: voy a ${speed} km/h.`,
    en: (gone, speed) => `Here I go ${gone} in 1 second. With my rule of 3, in 3600 seconds that is ${speed} km: I go at ${speed} km/h.`,
  },
  s4hitMore: {
    es: 'Cuanto más inclinada está la curva, más rápido voy. Esa inclinación, la de cada instante, es la derivada.',
    en: 'The steeper the curve, the faster I go. That steepness, the steepness at each instant, is the derivative.',
  },
};
