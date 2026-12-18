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

  /* Everyday names by which the search of stage 4 finds a constellation too. */
  constellationNicknames: {
    UMa: ['El Carro', 'Big Dipper', 'Plough', 'Great Bear'], UMi: ['Little Dipper', 'Little Bear'],
    Cru: ['Southern Cross'], Cyg: ['Swan', 'Cruz del Norte', 'Northern Cross'], Sco: ['Escorpión', 'Scorpio'],
    Cap: ['Capricorn'],
  },

  /* The 88 constellations, by the three letters of the IAU: in Spanish the usual Spanish names, in
     English the official ones, which are Latin. */
  constellationNames: {
    es: {
      And: 'Andrómeda', Ant: 'Máquina Neumática', Aps: 'Ave del Paraíso', Aqr: 'Acuario', Aql: 'Águila',
      Ara: 'Altar', Ari: 'Aries', Aur: 'Cochero', Boo: 'Boyero', Cae: 'Cincel', Cam: 'Jirafa', Cnc: 'Cáncer',
      CVn: 'Lebreles', CMa: 'Can Mayor', CMi: 'Can Menor', Cap: 'Capricornio', Car: 'Quilla', Cas: 'Casiopea',
      Cen: 'Centauro', Cep: 'Cefeo', Cet: 'Ballena', Cha: 'Camaleón', Cir: 'Compás', Col: 'Paloma',
      Com: 'Cabellera de Berenice', CrA: 'Corona Austral', CrB: 'Corona Boreal', Crv: 'Cuervo', Crt: 'Copa',
      Cru: 'Cruz del Sur', Cyg: 'Cisne', Del: 'Delfín', Dor: 'Dorado', Dra: 'Dragón', Equ: 'Caballito',
      Eri: 'Erídano', For: 'Horno', Gem: 'Géminis', Gru: 'Grulla', Her: 'Hércules', Hor: 'Reloj', Hya: 'Hidra',
      Hyi: 'Hidra Macho', Ind: 'Indio', Lac: 'Lagarto', Leo: 'Leo', LMi: 'León Menor', Lep: 'Liebre',
      Lib: 'Libra', Lup: 'Lobo', Lyn: 'Lince', Lyr: 'Lira', Men: 'Mesa', Mic: 'Microscopio', Mon: 'Unicornio',
      Mus: 'Mosca', Nor: 'Escuadra', Oct: 'Octante', Oph: 'Ofiuco', Ori: 'Orión', Pav: 'Pavo', Peg: 'Pegaso',
      Per: 'Perseo', Phe: 'Fénix', Pic: 'Pintor', Psc: 'Piscis', PsA: 'Pez Austral', Pup: 'Popa',
      Pyx: 'Brújula', Ret: 'Retículo', Sge: 'Flecha', Sgr: 'Sagitario', Sco: 'Escorpio', Scl: 'Escultor',
      Sct: 'Escudo', Ser: 'Serpiente', Sex: 'Sextante', Tau: 'Tauro', Tel: 'Telescopio', Tri: 'Triángulo',
      TrA: 'Triángulo Austral', Tuc: 'Tucán', UMa: 'Osa Mayor', UMi: 'Osa Menor', Vel: 'Vela', Vir: 'Virgo',
      Vol: 'Pez Volador', Vul: 'Zorra',
    },
    en: {
      And: 'Andromeda', Ant: 'Antlia', Aps: 'Apus', Aqr: 'Aquarius', Aql: 'Aquila', Ara: 'Ara', Ari: 'Aries',
      Aur: 'Auriga', Boo: 'Boötes', Cae: 'Caelum', Cam: 'Camelopardalis', Cnc: 'Cancer', CVn: 'Canes Venatici',
      CMa: 'Canis Major', CMi: 'Canis Minor', Cap: 'Capricornus', Car: 'Carina', Cas: 'Cassiopeia',
      Cen: 'Centaurus', Cep: 'Cepheus', Cet: 'Cetus', Cha: 'Chamaeleon', Cir: 'Circinus', Col: 'Columba',
      Com: 'Coma Berenices', CrA: 'Corona Australis', CrB: 'Corona Borealis', Crv: 'Corvus', Crt: 'Crater',
      Cru: 'Crux', Cyg: 'Cygnus', Del: 'Delphinus', Dor: 'Dorado', Dra: 'Draco', Equ: 'Equuleus',
      Eri: 'Eridanus', For: 'Fornax', Gem: 'Gemini', Gru: 'Grus', Her: 'Hercules', Hor: 'Horologium',
      Hya: 'Hydra', Hyi: 'Hydrus', Ind: 'Indus', Lac: 'Lacerta', Leo: 'Leo', LMi: 'Leo Minor', Lep: 'Lepus',
      Lib: 'Libra', Lup: 'Lupus', Lyn: 'Lynx', Lyr: 'Lyra', Men: 'Mensa', Mic: 'Microscopium', Mon: 'Monoceros',
      Mus: 'Musca', Nor: 'Norma', Oct: 'Octans', Oph: 'Ophiuchus', Ori: 'Orion', Pav: 'Pavo', Peg: 'Pegasus',
      Per: 'Perseus', Phe: 'Phoenix', Pic: 'Pictor', Psc: 'Pisces', PsA: 'Piscis Austrinus', Pup: 'Puppis',
      Pyx: 'Pyxis', Ret: 'Reticulum', Sge: 'Sagitta', Sgr: 'Sagittarius', Sco: 'Scorpius', Scl: 'Sculptor',
      Sct: 'Scutum', Ser: 'Serpens', Sex: 'Sextans', Tau: 'Taurus', Tel: 'Telescopium', Tri: 'Triangulum',
      TrA: 'Triangulum Australe', Tuc: 'Tucana', UMa: 'Ursa Major', UMi: 'Ursa Minor', Vel: 'Vela',
      Vir: 'Virgo', Vol: 'Volans', Vul: 'Vulpecula',
    },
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

  /* ---------- Stage 3 · two stars that almost touch ----------
     s3cN is what step N asks, s3cNtold… what it says afterwards, s3kN its key idea. */
  s3h: { es: '¿Y si se ven casi pegadas?', en: 'What if they almost touch?' },
  s3p1: {
    es: 'Muy separadas, ya lo sabes: siempre estás tú más cerca de una. Ahora, lo contrario: dos que casi se tocan. Vamos poco a poco.',
    en: 'Far apart, you already know: you are always closer to one of them. Now the opposite: two that almost touch. Let’s take it slowly.',
  },
  s3seen: { es: 'lo que ves tú', en: 'what you see' },
  s3side: { es: 'visto de lado, a escala', en: 'seen from the side, to scale' },
  s3cFar: { es: 'A ver a qué distancia está cada una…', en: 'Let’s see how far away each one is…' },

  s3c0: { es: 'Mira estas dos. Casi se tocan, y hasta se llaman casi igual. ¿Quién está más cerca?', en: 'Look at these two. They almost touch, and they even have almost the same name. Who is closer?' },
  s3c0told: {
    es: (right) => `${right ? '¡Eso es!' : 'Pues no.'} Una está casi doce veces más lejos que la otra. Solo parecían juntas.`,
    en: (right) => `${right ? 'That’s it!' : 'Not this time.'} One is almost twelve times farther away than the other. They only looked close.`,
  },
  s3c1: { es: 'Otras dos, igual de pegadas. ¿Y ahora? ¿Quién está más cerca?', en: 'Another two, just as close. And now? Who is closer?' },
  s3c1told: {
    es: (right) => `${right ? '¡Eso es!' : 'Esta vez son ellas.'} Estas sí están juntas: son hermanas. Nacieron en el mismo grupo, las Híades.`,
    en: (right) => `${right ? 'That’s it!' : 'This time it is them.'} These two really are together: they are sisters. They were born in the same group, the Hyades.`,
  },
  s3k1: { es: 'En el cielo, las dos parejas se ven igual de juntas. Mirando no se sabe.', en: 'In the sky, both pairs look just as close. You cannot tell by looking.' },

  s3c2: { es: 'Imagina que puedes mover la de atrás. Llévatela lejos hasta que cambie el color.', en: 'Imagine you can move the one behind. Pull it away until the colour changes.' },
  s3c2you: { es: '¡Ahí! En cuanto está a más del doble de lejos que la de delante, ganas tú.', en: 'There! As soon as it is more than twice as far as the one in front, you win.' },
  s3c2them: { es: 'Aquí, a menos del doble, ganan ellas: están más cerca entre sí.', en: 'Here, at less than twice as far, they win: they are closer to each other.' },
  s3k2: { es: 'Y arriba, en el cielo, no se ha movido del sitio.', en: 'And up in the sky, it has not moved from its place.' },
  s3double: { es: 'el doble de lejos', en: 'twice as far' },

  s3c3: { es: 'Vamos a sacar parejas al azar, todas así de pegadas. ¿Saldrás tú, o saldrán ellas?', en: 'Let’s take pairs at random, all as close as these. Will it be you, or them?' },
  s3toss: { es: 'sacar una pareja', en: 'take a pair' },
  s3tossAgain: { es: 'otra pareja', en: 'another pair' },
  s3cTossing: { es: '¿Tú, o ellas?', en: 'You, or them?' },
  s3cTossYou: { es: 'Esta, tú. Saca otra.', en: 'This one, you. Take another.' },
  s3cTossThem: { es: 'Esta, ellas. Saca otra.', en: 'This one, them. Take another.' },
  s3cTosses: {
    es: (you, them) => {
      if (them === 0) return `${you} de ${you}, todas tuyas. ¡Menuda racha! Con una moneda también pasa.`;
      if (you === 0) return `${them} de ${them}, todas de ellas. ¡Menuda racha! Con una moneda también pasa.`;
      return `Tú, ${you}. Ellas, ${them}. Y antes de sacarlas no había manera de saberlo.`;
    },
    en: (you, them) => {
      if (them === 0) return `${you} out of ${you}, all yours. What a streak! It happens with a coin too.`;
      if (you === 0) return `${them} out of ${them}, all theirs. What a streak! It happens with a coin too.`;
      return `You, ${you}. Them, ${them}. And there was no way to know beforehand.`;
    },
  },
  s3k3: { es: 'Se parece mucho a tirar una moneda al aire.', en: 'It is a lot like tossing a coin.' },

  s3c4: {
    es: (pairs) => `Con las estrellas que se ven a simple vista y sabemos a qué distancia están, salen ${pairs} parejas así de pegadas. ¿Las contamos todas?`,
    en: (pairs) => `The stars we can see with the naked eye, and whose distance we know, make ${en(pairs)} pairs as close as these. Shall we count them all?`,
  },
  s3count: { es: 'contarlas todas', en: 'count them all' },
  s3cCounting: { es: 'Contando…', en: 'Counting…' },
  s3c4told: {
    es: (each) => `Cada punto son unas ${each} parejas. Y sale mitad y mitad.`,
    en: (each) => `Each dot is about ${each} pairs. And it comes out half and half.`,
  },
  s3k4: { es: 'Casi pegadas: una moneda al aire.', en: 'Almost touching: the toss of a coin.' },
  s3you: { es: 'tú, más cerca de una', en: 'you, closer to one' },
  s3them: { es: 'ellas, entre sí', en: 'they, to each other' },

  s3c5: { es: 'Y si se ven cada vez más separadas, ¿seguirá siendo una moneda? Mueve la barra.', en: 'And if they look farther and farther apart, is it still a coin toss? Move the slider.' },
  s3cTouching: { es: 'Así de juntas, ellas ganan más veces. Algunas son vecinas de verdad, como Mizar y Alcor.', en: 'This close, they win more often. Some are true neighbours, like Mizar and Alcor.' },
  s3cMore: { es: 'Cuanto más separadas se ven, más puntos tuyos. ¿Cuándo serán todos?', en: 'The farther apart they look, the more dots are yours. When will it be all of them?' },
  s3cAll: { es: '¡Los 100! Son los 60° de la parte 2: aquí se acaba la suerte.', en: 'All 100! It is the 60° of part 2: here luck runs out.' },
  s3k5: { es: 'Desde 60°, siempre tú. Hay 9 millones de parejas así, y ni una excepción.', en: 'From 60° on, always you. There are 9 million pairs like that, and not one exception.' },
  s3close: { es: 'pegadas', en: 'touching' },
  s3apart: { es: 'separadas', en: 'far apart' },
  s3range: { es: (a) => `de ${a}° a ${a + 1}°`, en: (a) => `${a}° to ${a + 1}°` },

  /* ---------- Stage 4 · any two stars ---------- */
  s4h: { es: 'Ahora tú', en: 'Your turn' },
  s4p1: { es: 'Toca dos estrellas, las que quieras. Arrastra el cielo para mirar alrededor, y acércate con dos dedos o con la rueda del ratón.', en: 'Touch any two stars. Drag the sky to look around, and zoom with two fingers or the mouse wheel.' },
  s4note: { es: 'Las distancias son las del catálogo, redondeadas. Las más largas son poco seguras.', en: 'The distances are those of the catalogue, rounded. The longest are uncertain.' },
  s4search: { es: 'busca una constelación', en: 'find a constellation' },
  s4full: { es: 'solo el cielo, a pantalla completa', en: 'only the sky, full screen' },
  s4leaveFull: { es: 'salir de la pantalla completa', en: 'leave full screen' },
  s4searchNone: { es: 'Ninguna se llama así.', en: 'None has that name.' },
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
  s4aimOn: { es: '📱 orientar con el móvil', en: '📱 aim with your phone' },
  s4aimOff: { es: '📱 dejar de orientar', en: '📱 stop aiming' },
  s4cAim: {
    es: 'Apunta el móvil al cielo: ves las estrellas que hay en esa dirección, desde donde estás, ahora. Si apuntas al suelo, ves las que están al otro lado de la Tierra. Toca una estrella.',
    en: 'Point your phone at the sky: you see the stars that are in that direction, from where you are, now. Point it at the ground and you see those on the other side of the Earth. Touch a star.',
  },
  s4aim_asking: {
    es: 'Para seguir al móvil hace falta saber hacia dónde apunta y dónde estás: el navegador te pedirá permiso.',
    en: 'To follow your phone the page needs to know where it points and where you are: the browser will ask you.',
  },
  s4aim_noSensor: {
    es: 'Este aparato no le dice al navegador hacia dónde apunta.',
    en: 'This device does not tell the browser where it points.',
  },
  s4aim_noPlace: {
    es: 'Sin saber dónde estás no se puede saber qué cielo tienes encima.',
    en: 'Without knowing where you are, there is no knowing which sky is above you.',
  },
  s4aim_denied: {
    es: 'Sin permiso para el sensor de orientación no se puede seguir al móvil.',
    en: 'Without permission for the orientation sensor the view cannot follow your phone.',
  },
  skyDipper: { es: 'El Carro, en la Osa Mayor', en: 'The Big Dipper, in Ursa Major' },
  skyOrion: { es: 'Orión', en: 'Orion' },
  skyCassiopeia: { es: 'Casiopea', en: 'Cassiopeia' },
  skyGemini: { es: 'Géminis, con Cástor y Pólux', en: 'Gemini, with Castor and Pollux' },
  skyCross: { es: 'La Cruz del Sur, con Alfa y Beta Centauri', en: 'The Southern Cross, Crux, with Alpha and Beta Centauri' },

  /* ---------- Stage 5 · the end ---------- */
  s5h: { es: 'Esta noche, túmbate', en: 'Tonight, lie down' },
  s5p1: {
    es: 'Si dos estrellas se ven a más de 60° una de otra, estás más cerca de una de ellas que ellas entre sí. Sin excepciones.',
    en: 'If two stars look more than 60° apart, you are closer to one of them than they are to each other. No exceptions.',
  },
  s5credits: {
    es: 'Estrellas: catálogo HYG v4.0, de The Astronomy Nexus (astronexus.com), con licencia CC BY-SA 4.0; aquí, las de magnitud 6 o más brillantes con distancia conocida. Quedan fuera 105 estrellas sin distancia. Líneas de las constelaciones: d3-celestial, de Olaf Frohn, con licencia BSD de 3 cláusulas. Los porcentajes dependen de qué estrellas se cuentan; los 60°, no.',
    en: 'Stars: HYG catalogue v4.0, by The Astronomy Nexus (astronexus.com), licence CC BY-SA 4.0; here, those of magnitude 6 or brighter with a known distance. 105 stars without a known distance are left out. Constellation lines: d3-celestial, by Olaf Frohn, BSD 3-clause licence. The percentages depend on which stars are counted; the 60° do not.',
  },
};
