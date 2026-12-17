/* Every word on the page, in Spanish (es) and English (en). To change a sentence, change it here
   and nowhere else.

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     the scripts ask for the others with t('key').
   A text that contains a number or a name is a function that builds the sentence.

   Names of the keys of a stage N:  sNh heading · sNp1 paragraph · sNk… key idea, big in the text
   column · sNc… captions. The rest are labels of buttons and figures.
   The long sentences are left on one line each: a sentence is easier to edit unbroken.

   Distances are rounded to what is known: to the light year when near, to two figures when far. */

function rounded(lightYears) {
  if (lightYears < 10) return Math.round(10 * lightYears) / 10;
  if (lightYears < 300) return Math.round(lightYears);
  const unit = 10 ** (Math.floor(Math.log10(lightYears)) - 1);
  return Math.round(lightYears / unit) * unit;
}
const es = (number) => `${number}`.replace('.', ',');
const en = (number) => (number >= 1000 ? number.toLocaleString('en-US') : `${number}`);
const angle = (degrees) => (degrees < 10 ? Math.round(10 * degrees) / 10 : Math.round(degrees));

export const TEXTS = {

  /* ---------- The whole page ---------- */
  home: { es: '← mi lienzo científico-artístico', en: '← my scientific-artistic canvas' },
  back: { es: '← volver al lienzo', en: '← back to the canvas' },
  stages: { es: 'Etapas', en: 'Stages' },
  stage: { es: 'etapa', en: 'stage' },
  nextStage: { es: 'siguiente etapa', en: 'next stage' },
  prev: { es: '← atrás', en: '← back' },
  next: { es: 'siguiente →', en: 'next →' },
  arrowNext: { es: '↓ siguiente', en: '↓ next' },
  loading: { es: 'Saliendo las estrellas…', en: 'The stars are coming out…' },
  failed: { es: 'Las estrellas no han llegado. Recarga la página.', en: 'The stars did not arrive. Reload the page.' },

  /* ---------- Labels that several stages use ---------- */
  touchMe: { es: 'tócame', en: 'touch me' },
  dragMe: { es: 'arrástrame', en: 'drag me' },
  turnMe: { es: '◀ arrastra para girar ▶', en: '◀ drag to turn ▶' },
  you: { es: 'tú', en: 'you' },
  nameless: { es: 'sin nombre', en: 'nameless' },
  degrees: { es: (a) => `${es(angle(a))}°`, en: (a) => `${angle(a)}°` },
  fromYou: { es: (d) => `a ${es(rounded(d))} años luz de ti`, en: (d) => `${en(rounded(d))} light years from you` },
  betweenThem: { es: (d) => `${es(rounded(d))} años luz entre ellas`, en: (d) => `${en(rounded(d))} light years between them` },
  them: { es: 'Ellas, entre sí', en: 'They are, to each other' },
  me: { es: 'Yo, más cerca de una', en: 'I am, closer to one of them' },
  who: {
    es: (a) => `Se ven a ${es(angle(a))}° una de otra. ¿Quién está más cerca?`,
    en: (a) => `They look ${angle(a)}° apart. Who is closer?`,
  },
  leaving: { es: 'Salimos de la Tierra…', en: 'We are leaving the Earth…' },
  returning: { es: 'Volvemos al suelo…', en: 'Back to the ground…' },

  /* The Spanish names of the stars that have one; the others keep the name of the catalogue. */
  starNames: {
    es: {
      Sirius: 'Sirio', Canopus: 'Canopo', Arcturus: 'Arturo', 'Rigil Kentaurus': 'Alfa Centauri',
      Toliman: 'Alfa Centauri B', Hadar: 'Beta Centauri', Procyon: 'Proción', Aldebaran: 'Aldebarán',
      Spica: 'Espiga', Pollux: 'Pólux', Castor: 'Cástor', Regulus: 'Régulo', Polaris: 'Polar',
    },
    en: { 'Rigil Kentaurus': 'Alpha Centauri', Toliman: 'Alpha Centauri B', Hadar: 'Beta Centauri' },
  },

  /* ---------- Stage 0 · title ---------- */
  s0kicker: { es: 'una idea de Citores del Páramo, Burgos', en: 'an idea from Citores del Páramo, a village in Spain' },
  s0h: { es: 'El teorema de Citores', en: 'The Citores theorem' },
  s0q: {
    es: 'Te tumbas en el suelo. Ves dos estrellas muy juntas. ¿Están cerca la una de la otra?',
    en: 'You lie on the ground. You see two stars very close together. Are they near each other?',
  },
  s0hint: { es: 'toca la flecha ↓, o desliza', en: 'tap the arrow ↓, or swipe' },

  /* ---------- Stage 1 · the Summer Triangle ---------- */
  s1h: { es: 'El cielo no es plano', en: 'The sky is not flat' },
  s1p1: {
    es: 'Las estrellas parecen puntos en un techo. Pero cada una está a su distancia.',
    en: 'Stars look like dots on a ceiling. But each one is at its own distance.',
  },
  s1k0: { es: 'En el cielo, vecinas. En el espacio, ni de lejos.', en: 'Neighbours in the sky. Nowhere near each other in space.' },
  s1k1: { es: 'El cielo parece plano porque no se ve lo lejos que están.', en: 'The sky looks flat because we cannot see how far away the stars are.' },
  s1c0: { es: 'El Triángulo de Verano. Toca Vega y Deneb.', en: 'The Summer Triangle. Touch Vega and Deneb.' },
  s1c1: { es: 'Ahora, dos que se ven más separadas: Vega y Altair. Tócalas.', en: 'Now, two that look farther apart: Vega and Altair. Touch them.' },
  s1c0yes: { es: '¡Eso es! Vega está a 25 años luz de ti. Deneb, a más de mil, pero su distancia es poco segura.', en: 'That’s it! Vega is 25 light years from you. Deneb, more than a thousand, but its distance is uncertain.' },
  s1c0no: { es: 'Pues no: Vega está a 25 años luz de ti. Deneb, a más de mil, pero su distancia es poco segura.', en: 'Not quite: Vega is 25 light years from you. Deneb, more than a thousand, but its distance is uncertain.' },
  s1c1yes: { es: '¡Eso es! Estas dos sí son vecinas, aunque se vean más separadas.', en: 'That’s it! These two are neighbours, even though they look farther apart.' },
  s1c1no: { es: 'Esta vez son ellas: son vecinas, aunque se vean más separadas.', en: 'This time it is them: they are neighbours, even though they look farther apart.' },

  /* ---------- Stage 2 · the 60 degrees ---------- */
  s2h: { es: 'Hasta dónde pueden engañarte', en: 'How far they can fool you' },
  s2p1: { es: 'Tú y dos estrellas siempre forman un triángulo.', en: 'You and two stars always make a triangle.' },
  s2k: {
    es: 'A más de 60°, siempre estás más cerca de una de ellas. Sin excepciones.',
    en: 'More than 60° apart, you are always closer to one of them. No exceptions.',
  },
  s2c0: { es: 'Mueve la estrella. Lila: tú estás más cerca de una. Busca el dorado.', en: 'Move the star. Lilac: you are closer to one of them. Look for the gold.' },
  s2cGold: { es: 'Dorado: ellas están más cerca entre sí. Ábrelas todo lo que puedas sin perder el dorado.', en: 'Gold: they are closer to each other. Open them as wide as you can and stay in the gold.' },
  s2cGoldDone: { es: 'Dorado: ellas están más cerca entre sí.', en: 'Gold: they are closer to each other.' },
  s2cLostDone: { es: 'Lila: tú estás más cerca de una de ellas.', en: 'Lilac: you are closer to one of them.' },
  s2cLost: { es: 'Aquí ya estás tú más cerca de una. Vuelve al dorado.', en: 'Here you are closer to one of them. Go back to the gold.' },
  s2cWide: { es: (a) => `A ${Math.round(a)}° no hay dorado.`, en: (a) => `At ${Math.round(a)}° there is no gold.` },
  s2cNear: { es: 'Casi: todavía caben unos grados más.', en: 'Almost: there is room for a few degrees more.' },
  s2cDone: { es: '60°: los tres lados iguales. De aquí no pasa nadie.', en: '60°: three equal sides. Nobody gets past this.' },
  s2record: { es: (a) => `tu récord: ${a}°`, en: (a) => `your record: ${a}°` },
  s2show: { es: 'enséñamelo', en: 'show me' },

  /* ---------- Stage 3 · every pair of the sky ---------- */
  s3h: { es: '¿Y si se ven casi pegadas?', en: 'What if they almost touch?' },
  s3p1: {
    es: 'Hay 4965 estrellas a simple vista con distancia conocida. De dos en dos, 12 millones de parejas.',
    en: 'There are 4,965 naked-eye stars with a known distance. Two by two, 12 million pairs.',
  },
  s3k0: { es: 'Casi pegadas: casi como una moneda al aire.', en: 'Almost touching: close to a coin toss.' },
  s3k1: { es: 'Desde 60°, siempre tú. Hay 9 millones de parejas así, y ni una excepción.', en: 'From 60° on, always you. There are 9 million pairs like that, and not one exception.' },
  s3c0: {
    es: 'Parejas que se ven a entre 1 y 2 grados. De cada 100, ¿en cuántas estás tú más cerca de una?',
    en: 'Pairs that look between 1 and 2 degrees apart. Out of every 100, in how many are you closer to one?',
  },
  s3few: { es: 'en casi ninguna', en: 'hardly any' },
  s3half: { es: 'en la mitad', en: 'half' },
  s3most: { es: 'en casi todas', en: 'almost all' },
  s3cYes: { es: '¡Eso es! La mitad. Ahora sepáralas con la barra.', en: 'That’s it! Half. Now pull them apart with the slider.' },
  s3cNo: { es: 'La mitad. Ahora sepáralas con la barra.', en: 'Half. Now pull them apart with the slider.' },
  s3cTouching: { es: 'Así de juntas, ellas ganan más de la mitad de las veces. Hay vecinas de verdad, como Mizar y Alcor.', en: 'This close, they win more than half the time. Some are true neighbours, like Mizar and Alcor.' },
  s3cMore: { es: 'Cuanto más separadas se ven, más veces eres tú.', en: 'The farther apart they look, the more often it is you.' },
  s3cAll: { es: 'Todas. Es la regla de los 60°.', en: 'All of them. It is the 60° rule.' },
  s3close: { es: 'pegadas', en: 'touching' },
  s3apart: { es: 'separadas', en: 'far apart' },
  s3range: { es: (a) => `de ${a}° a ${a + 1}°`, en: (a) => `${a}° to ${a + 1}°` },
  s3count: { es: 'de cada 100', en: 'out of every 100' },
  s3you: { es: 'tú, más cerca de una', en: 'you, closer to one' },
  s3them: { es: 'ellas, entre sí', en: 'they, to each other' },
  s3sample: { es: '100 parejas al azar', en: '100 pairs at random' },

  /* ---------- Stage 4 · any two stars ---------- */
  s4h: { es: 'Ahora tú', en: 'Your turn' },
  s4p1: { es: 'Toca dos estrellas, las que quieras. Arrastra el cielo para mirar alrededor.', en: 'Touch any two stars. Drag the sky to look around.' },
  s4note: { es: 'Las distancias son las del catálogo, redondeadas. Las más largas son poco seguras.', en: 'The distances are those of the catalogue, rounded. The longest are uncertain.' },
  s4c0: { es: (sky) => `${sky}. Toca una estrella.`, en: (sky) => `${sky}. Touch a star.` },
  s4cAny: { es: 'Toca una estrella.', en: 'Touch a star.' },
  s4c1: { es: (name) => `${name}. Y ahora, otra.`, en: (name) => `${name}. And now, another.` },
  s4right: { es: '¡Eso es!', en: 'That’s it!' },
  s4wrong: { es: 'Pues no.', en: 'Not this time.' },
  s4cThem: { es: 'Están más cerca entre sí que tú de cualquiera.', en: 'They are closer to each other than you are to either.' },
  s4cYou: { es: (name) => `Tú estás más cerca de ${name} que ellas entre sí.`, en: (name) => `You are closer to ${name} than they are to each other.` },
  s4cTie: { es: 'Por muy poco: con lo que sabemos de sus distancias, casi un empate.', en: 'Only just: with what is known of their distances, almost a tie.' },
  s4cSure: { es: 'Y a más de 60° era seguro.', en: 'And at more than 60° it was certain.' },
  s4score: { es: (right, all) => `aciertos: ${right} de ${all}`, en: (right, all) => `right: ${right} out of ${all}` },
  s4home: { es: 'volver al suelo', en: 'back to the ground' },
  s4other: { es: 'otro cielo', en: 'another sky' },
  skyDipper: { es: 'El Carro, en la Osa Mayor', en: 'The Big Dipper, in Ursa Major' },
  skyOrion: { es: 'Orión', en: 'Orion' },
  skyCassiopeia: { es: 'Casiopea', en: 'Cassiopeia' },
  skyGemini: { es: 'Géminis, con Cástor y Pólux', en: 'Gemini, with Castor and Pollux' },
  skyCross: { es: 'La Cruz del Sur, con Alfa y Beta Centauri', en: 'The Southern Cross, with Alpha and Beta Centauri' },

  /* ---------- Stage 5 · the end ---------- */
  s5h: { es: 'Esta noche, túmbate', en: 'Tonight, lie down' },
  s5p1: {
    es: 'Si dos estrellas se ven a más de 60° una de otra, estás más cerca de una de ellas que ellas entre sí. Sin excepciones.',
    en: 'If two stars look more than 60° apart, you are closer to one of them than they are to each other. No exceptions.',
  },
  s5credits: {
    es: 'Estrellas: catálogo HYG v4.0, de The Astronomy Nexus (astronexus.com), con licencia CC BY-SA 4.0; aquí, las de magnitud 6 o más brillantes con distancia conocida. Quedan fuera 105 estrellas sin distancia. Los porcentajes dependen de qué estrellas se cuentan; los 60°, no.',
    en: 'Stars: HYG catalogue v4.0, by The Astronomy Nexus (astronexus.com), licence CC BY-SA 4.0; here, those of magnitude 6 or brighter with a known distance. 105 stars without a known distance are left out. The percentages depend on which stars are counted; the 60° do not.',
  },
};
