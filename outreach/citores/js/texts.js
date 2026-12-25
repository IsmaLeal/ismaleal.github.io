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
  them: { es: 'entre ellas', en: 'between them' },
  me: { es: 'de mí a una de ellas', en: 'from me to one' },
  who: {
    es: (a) => `Se ven a ${es(angle(a))}°. ¿Qué distancia es más corta?`,
    en: (a) => `They look ${angle(a)}° apart. Which distance is shorter?`,
  },
  nowTouch: { es: (name) => `Ahora toca ${name}.`, en: (name) => `Now touch ${name}.` },
  yourTurn: { es: 'Te toca', en: 'Your turn' },
  seeSpace: { es: 'Las mismas estrellas, vistas desde fuera, a escala. El lado grueso es el más corto.', en: 'The same stars, seen from outside, to scale. The thick side is the shortest.' },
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

  /* Everyday names by which the search of stage 5 finds a constellation too. */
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
    es: 'Dos estrellas se ven muy juntas en el cielo. ¿Están cerca de verdad?',
    en: 'Two stars look very close together in the sky. Are they really close?',
  },
  s0hint: { es: 'toca la flecha ↓', en: 'tap the arrow ↓' },

  /* ---------- Stage 1 · the Summer Triangle ---------- */
  s1h: { es: 'El cielo no es plano', en: 'The sky is not flat' },
  s1p1: {
    es: 'Parece un techo con puntitos. No lo es: unas estrellas están muchísimo más lejos que otras.',
    en: 'It looks like a ceiling with little dots. It isn’t: some stars are much, much farther than others.',
  },
  s1see: { es: 'El cielo de verano, desde el suelo.', en: 'The summer sky, from the ground.' },
  s1k0: { es: 'En el cielo parecen vecinas. En el espacio, ni de lejos.', en: 'In the sky they look like neighbours. In space, not even close.' },
  s1k1: { es: 'En el cielo ves hacia dónde está cada estrella. No lo lejos que está.', en: 'In the sky you see which way each star is. Not how far.' },
  s1c0: { es: 'El Triángulo de Verano. Toca Vega y luego Deneb.', en: 'The Summer Triangle. Touch Vega, then Deneb.' },
  s1c1: { es: 'Ahora toca Vega y Altair: se ven más separadas.', en: 'Now touch Vega and Altair: they look farther apart.' },
  s1c0yes: { es: '¡Eso es! Vega está a 25 años luz. Deneb, a más de mil.', en: 'That’s it! Vega is 25 light years away. Deneb, more than a thousand.' },
  s1c0no: { es: 'Pues no. Vega está a 25 años luz. Deneb, a más de mil.', en: 'Well, no. Vega is 25 light years away. Deneb, more than a thousand.' },
  s1c1yes: { es: '¡Eso es! Estas sí son vecinas, y eso que se ven más separadas.', en: 'That’s it! These two really are neighbours, even though they look farther apart.' },
  s1c1no: { es: 'Pues no: estas sí son vecinas, y eso que se ven más separadas.', en: 'Well, no: these two really are neighbours, even though they look farther apart.' },

  /* ---------- Stage 2 · the 60 degrees ---------- */
  s2h: { es: 'Hasta dónde pueden engañarte', en: 'How far they can fool you' },
  s2p1: {
    es: '¿Mirando no se sabe nada? Algo sí. Tú y dos estrellas formáis un triángulo. Mueve una.',
    en: 'Does looking tell you nothing? It tells you something. You and two stars make a triangle. Move one.',
  },
  s2see: { es: 'El lado grueso es el más corto. Dorado: ellas, entre sí. Lila: tú, de una.', en: 'The thick side is the shortest. Gold: they, to each other. Lilac: you, to one.' },
  s2k: {
    es: 'A más de 60°, siempre estás tú más cerca de una. Siempre.',
    en: 'More than 60° apart, you are always closer to one of them. Always.',
  },
  s2c0: { es: 'Arrastra la estrella hasta que se ponga dorada.', en: 'Drag the star until it turns gold.' },
  s2cGold: { es: '¡Dorado! Ahora sepáralas: ¿hasta cuántos grados sigue dorado?', en: 'Gold! Now pull them apart: up to how many degrees does it stay gold?' },
  s2cGoldBack: { es: '¡Dorado! Ahora sepáralas sin salir del dorado.', en: 'Gold! Now pull them apart while it stays gold.' },
  s2cGoldDone: { es: 'Dorado: ellas están más cerca entre sí.', en: 'Gold: they are closer to each other.' },
  s2cLostDone: { es: 'Lila: tú estás más cerca de una.', en: 'Lilac: you are closer to one of them.' },
  s2cLost: { es: 'Te has pasado. Vuelve al dorado.', en: 'Too far. Go back to the gold.' },
  s2cWide: { es: (a) => `A ${Math.round(a)}° no hay dorado, la pongas donde la pongas.`, en: (a) => `At ${Math.round(a)}° there is no gold, wherever you put it.` },
  s2cWideBack: { es: (a) => `A ${Math.round(a)}° no hay dorado, la pongas donde la pongas. Júntalas.`, en: (a) => `At ${Math.round(a)}° there is no gold, wherever you put it. Bring them closer.` },
  s2cNear: { es: '¡Casi! Aún caben unos grados más.', en: 'Almost! A few more degrees still fit.' },
  s2cDone: { es: '60°: los tres lados iguales. De aquí no pasa nadie.', en: '60°: three equal sides. Nobody gets past this.' },
  s2record: { es: (a) => `tu récord: ${a}°`, en: (a) => `your record: ${a}°` },
  s2show: { es: 'enséñamelo', en: 'show me' },

  /* ---------- Stage 3 · why 60 ----------
     s3cN is what step N asks, s3cNdone what it says once done, s3kN its key idea (on a phone the
     caption says the key idea itself, and s3cNdone is not shown). s3c1lilac: step 1 is done, and the
     reader has taken the stars out of the gold. */
  s3h: { es: '¿Y por qué 60?', en: 'And why 60?' },
  s3p1: {
    es: 'El porqué está en el triángulo. Y se ve sin una sola ecuación.',
    en: 'The reason is in the triangle. And you can see it without a single equation.',
  },
  s3half: { es: 'media vuelta: 180°', en: 'half a turn: 180°' },
  s3here: { es: 'aquí', en: 'here' },
  s3c0: { es: 'Toca las tres esquinas, una a una.', en: 'Touch the three corners, one at a time.' },
  s3c0done: { es: 'Encajan justas: ni sobra ni falta.', en: 'A perfect fit: nothing left over, nothing missing.' },
  s3k0: { es: 'Las tres esquinas de un triángulo llenan siempre media vuelta: 180°.', en: 'The three corners of a triangle always fill half a turn: 180°.' },
  s3c1: { es: 'Mueve las estrellas hasta que el lado grueso, el más corto, sea el que las une.', en: 'Move the stars until the thick side, the shortest, is the one that joins them.' },
  s3c1done: { es: '¡Dorado! Mira qué esquina es la más cerrada: la tuya.', en: 'Gold! Look which corner is the narrowest: yours.' },
  s3c1lilac: { es: 'Lila: la esquina más cerrada no es la tuya.', en: 'Lilac: the narrowest corner is not yours.' },
  s3k1: { es: 'El lado más corto está enfrente de la esquina más cerrada. Si es el de las estrellas, esa esquina es la tuya.', en: 'The shortest side is across from the narrowest corner. If it is the one between the stars, that corner is yours.' },
  s3c2: { es: 'Tu esquina mide 70°. Desliza la estrella: ¿consigues que las otras dos sean, a la vez, más abiertas?', en: 'Your corner is 70°. Slide the star: can you make the other two, both at once, wider?' },
  s3c2done: { es: 'No hay manera: harían falta más de 140°, y solo quedan 110°.', en: 'No way: they would need more than 140°, and only 110° are left.' },
  s3k2: { es: 'Lo que das a una se lo quitas a la otra. Siempre hay una más cerrada que la tuya, y el lado más corto sale de ti.', en: 'What you give to one, you take from the other. One is always narrower than yours, and the shortest side starts at you.' },
  s3c3: { es: 'Cierra tu esquina con la barra hasta que las otras dos sean más abiertas.', en: 'Close your corner with the slider until the other two are wider.' },
  s3c3done: { es: '¡Ahí! Por debajo de 60° las dos son más abiertas, y el lado más corto es el de las estrellas.', en: 'There! Below 60° both are wider, and the shortest side is the one between the stars.' },
  s3k3: { es: 'Con menos de 60° sí pueden estar más cerca entre ellas. 60° es media vuelta entre tres.', en: 'With less than 60° they can be closer to each other. 60° is half a turn shared by three.' },
  s3yours: { es: 'tu esquina', en: 'your corner' },

  /* ---------- Stage 4 · two stars that almost touch ----------
     s4cN is what step N asks, s4cNtold… what it says afterwards, s4kN its key idea. */
  s4h: { es: '¿Y si se ven casi pegadas?', en: 'What if they almost touch?' },
  s4p1: {
    es: 'Muy separadas, siempre estás tú más cerca de una. ¿Y si casi se tocan?',
    en: 'Far apart, you are always closer to one of them. What if they almost touch?',
  },
  s4seePair: { es: 'La misma pareja, dos veces: como la ves tú y de lado.', en: 'The same pair, twice: as you see it, and from the side.' },
  s4seeDots: { es: 'Cien puntos por cada cien parejas.', en: 'A hundred dots for every hundred pairs.' },
  s4seen: { es: 'lo que ves tú', en: 'what you see' },
  s4side: { es: 'visto de lado, a escala', en: 'seen from the side, to scale' },
  s4cFar: { es: 'A ver a qué distancia está cada una…', en: 'Let’s see how far away each one is…' },

  s4c0: { es: 'Estas dos casi se tocan. ¿Qué distancia es más corta?', en: 'These two almost touch. Which distance is shorter?' },
  s4c0told: {
    es: (right) => `${right ? '¡Eso es!' : 'Pues no.'} Una está casi doce veces más lejos que la otra.`,
    en: (right) => `${right ? 'That’s it!' : 'Well, no.'} One is almost twelve times farther away than the other.`,
  },
  s4c1: { es: 'Otras dos, igual de pegadas. ¿Qué distancia es más corta?', en: 'Another two, just as close. Which distance is shorter?' },
  s4c1told: {
    es: (right) => `${right ? '¡Eso es!' : 'Pues no.'} Estas sí están juntas: nacieron en el mismo grupo, las Híades.`,
    en: (right) => `${right ? 'That’s it!' : 'Well, no.'} These two really are together: they were born in the same group, the Hyades.`,
  },
  s4k1: { es: 'Las dos parejas se ven igual de juntas. Mirando, no se sabe.', en: 'Both pairs look just as close. Looking doesn’t tell.' },

  s4c2: { es: 'Aleja la estrella de atrás hasta que cambie el color.', en: 'Pull the star behind away until the colour changes.' },
  s4c2you: { es: '¡Ahí! A más del doble de lejos, ganas tú: estás más cerca de una.', en: 'There! More than twice as far, you win: you are closer to one.' },
  s4c2them: { es: 'A menos del doble, ganan ellas: están más cerca entre sí.', en: 'Less than twice as far, they win: they are closer to each other.' },
  s4k2: { es: 'Y en el cielo no se ha movido.', en: 'And in the sky it hasn’t moved.' },
  s4double: { es: 'el doble de lejos', en: 'twice as far' },

  /* The pairs taken at random: s4c3 before the first, s4cFirst after it, s4cTosses from the second
     on (isEnough: there are enough of them to say that a streak happens with a coin too). */
  s4c3: {
    es: 'Parejas al azar. Todas se ven pegadas en el cielo: a 1° y pico. ¿Quién gana más?',
    en: 'Pairs at random. All of them look glued together in the sky: just over 1° apart. Who wins more?',
  },
  s4toss: { es: 'sacar una pareja', en: 'take a pair' },
  s4tossAgain: { es: '+1', en: '+1' },
  s4ten: { es: '+10', en: '+10' },
  /* cut, not rounded, to the tenth: a pair 1.97 degrees apart is not said to be 2 degrees apart */
  s4inSky: { es: (a) => `a ${es(Math.floor(10 * a) / 10)}° en el cielo`, en: (a) => `${Math.floor(10 * a) / 10}° apart in the sky` },
  s4cTossing: { es: '¿Tú o ellas?', en: 'You or them?' },
  s4cFirst: {
    es: (yours) => `${yours ? 'Ganas tú.' : 'Ganan ellas.'} Saca más.`,
    en: (yours) => `${yours ? 'You win.' : 'They win.'} Take more.`,
  },
  s4cTosses: {
    es: (you, them, isEnough) => {
      if (isEnough && them === 0) return `${you} de ${you}, todas tuyas. Con una moneda también pasa.`;
      if (isEnough && you === 0) return `${them} de ${them}, todas de ellas. Con una moneda también pasa.`;
      return `Tú, ${you}. Ellas, ${them}.`;
    },
    en: (you, them, isEnough) => {
      if (isEnough && them === 0) return `${you} out of ${you}, all yours. It happens with a coin too.`;
      if (isEnough && you === 0) return `${them} out of ${them}, all theirs. It happens with a coin too.`;
      return `You, ${you}. Them, ${them}.`;
    },
  },
  s4k3: { es: 'Como tirar una moneda.', en: 'Like tossing a coin.' },

  s4c4: {
    es: (pairs) => `Las estrellas que se ven a simple vista forman ${pairs} parejas así. ¿Las contamos?`,
    en: (pairs) => `The stars you can see with the naked eye make ${en(pairs)} pairs like these. Shall we count them?`,
  },
  s4count: { es: 'contarlas todas', en: 'count them all' },
  s4cCounting: { es: 'Contando…', en: 'Counting…' },
  s4c4told: {
    es: (each) => `Cada punto, unas ${each} parejas. Mitad y mitad.`,
    en: (each) => `Each dot, about ${each} pairs. Half and half.`,
  },
  s4k4: { es: 'Casi pegadas: una moneda al aire.', en: 'Almost touching: the toss of a coin.' },
  s4youShort: { es: 'tú', en: 'you' },
  s4themShort: { es: 'ellas', en: 'them' },
  s4you: { es: 'tú, más cerca de una', en: 'you, closer to one' },
  s4them: { es: 'ellas, entre sí', en: 'they, to each other' },

  /* s4cTouching and s4cMore ask for more until the reader has been to 60 degrees; from then on, s4cTouchingDone and s4cMoreDone. */
  s4c5: { es: '¿Y más separadas? Mueve la barra.', en: 'And farther apart? Move the slider.' },
  s4cTouching: { es: 'Ganan más ellas: algunas son vecinas de verdad, como Mizar y Alcor. ¿Y más separadas?', en: 'They win more: some are true neighbours, like Mizar and Alcor. And farther apart?' },
  s4cTouchingDone: { es: 'Así de juntas ganan más ellas: algunas son vecinas de verdad, como Mizar y Alcor.', en: 'This close, they win more often: some are true neighbours, like Mizar and Alcor.' },
  s4cMore: { es: 'Más separadas, más puntos tuyos. ¿Cuándo serán todos?', en: 'Farther apart, more dots are yours. When will it be all of them?' },
  s4cMoreDone: { es: 'Más separadas, más puntos tuyos.', en: 'Farther apart, more dots are yours.' },
  s4cAll: { es: '¡Los 100! Son los 60° de antes.', en: 'All 100! It’s the 60° from before.' },
  s4k5: { es: 'Desde 60°, siempre tú: 9 millones de parejas, ni una excepción.', en: 'From 60° on, always you: 9 million pairs, not one exception.' },
  s4close: { es: 'pegadas', en: 'touching' },
  s4apart: { es: 'separadas', en: 'far apart' },
  s4range: { es: (a) => `de ${a}° a ${a + 1}°`, en: (a) => `${a}° to ${a + 1}°` },

  /* ---------- Stage 5 · any two stars ---------- */
  s5h: { es: 'Ahora tú', en: 'Your turn' },
  s5p1: {
    es: 'El cielo entero, con cada estrella a su distancia de verdad. Elige dos y apuesta.',
    en: 'The whole sky, with each star at its true distance. Pick two and place your bet.',
  },
  s5see: { es: 'Arrastra para mirar. Dos dedos o la rueda: zoom.', en: 'Drag to look around. Two fingers or the wheel: zoom.' },
  s5note: { es: 'Distancias del catálogo, redondeadas. Las más largas no se saben bien.', en: 'Catalogue distances, rounded. The longest are not well known.' },
  s5search: { es: 'busca una estrella', en: 'find a star' },
  s5searchLabel: { es: 'busca una estrella o una constelación', en: 'find a star or a constellation' },
  s5full: { es: 'solo el cielo, a pantalla completa', en: 'only the sky, full screen' },
  s5leaveFull: { es: 'salir de la pantalla completa', en: 'leave full screen' },
  s5star: { es: 'estrella', en: 'star' },
  s5constellation: { es: 'constelación', en: 'constellation' },
  s5drop: { es: 'soltarla', en: 'let go of it' },
  s5dropBoth: { es: 'soltarlas', en: 'let go of them' },
  s5searchNone: { es: 'No hay nada que se llame así.', en: 'Nothing has that name.' },
  s5c0: { es: (sky) => `${sky}. Toca una estrella.`, en: (sky) => `${sky}. Touch a star.` },
  s5cAny: { es: 'Toca una estrella.', en: 'Touch a star.' },
  s5c1: { es: (name) => `${name}. Toca otra.`, en: (name) => `${name}. Touch another.` },
  s5c1again: { es: (name) => `${name}. Toca otra.`, en: (name) => `${name}. Touch another.` },
  s5right: { es: '¡Eso es!', en: 'That’s it!' },
  s5wrong: { es: 'Pues no.', en: 'Well, no.' },
  s5cThem: { es: 'Ellas están más cerca entre sí.', en: 'They are closer to each other.' },
  s5cYou: { es: (name) => `Tú estás más cerca de ${name}.`, en: (name) => `You are closer to ${name}.` },
  s5cTie: { es: 'Pero por los pelos: es casi un empate.', en: 'But only just: it’s almost a tie.' },
  s5cSure: { es: 'Era segura: se ven a más de 60°.', en: 'This one was certain: they look more than 60° apart.' },
  s5score: { es: (right, all) => `aciertos: ${right} de ${all}`, en: (right, all) => `right: ${right} out of ${all}` },
  s5home: { es: 'probar otras', en: 'try others' },
  s5other: { es: 'otro cielo', en: 'another sky' },
  s5aimOn: { es: '📱 orientar con el móvil', en: '📱 aim with your phone' },
  s5aimOff: { es: '📱 dejar de orientar', en: '📱 stop aiming' },
  s5aim_on: {
    es: 'Esto hay ahora detrás de tu móvil. Toca una estrella. Si no cuadra, arrastra el cielo.',
    en: 'This is behind your phone right now. Touch a star. If it doesn’t match, drag the sky.',
  },
  s5aim_flat: {
    es: 'Pon el móvil plano un momento, para que encuentre el norte. Luego apunta al cielo.',
    en: 'Hold your phone flat for a moment, so that it finds north. Then point it at the sky.',
  },
  s5aim_noNorth: {
    es: 'Tu móvil no sabe dónde está el norte. Arrastra el cielo a los lados hasta que cuadre.',
    en: 'Your phone doesn’t know where north is. Drag the sky sideways until it matches.',
  },
  s5aimGuessed: {
    es: 'Aún no sé dónde estás: es aproximado.',
    en: 'I don’t know where you are yet: it’s approximate.',
  },
  s5aim_asking: {
    es: 'El navegador te pedirá permiso para saber adónde apuntas y dónde estás. Dile que sí.',
    en: 'The browser will ask to know where you point and where you are. Say yes.',
  },
  s5aim_noSensor: {
    es: 'Aún no sé adónde apunta tu móvil. Muévelo un poco, o toca una estrella.',
    en: 'I don’t know where your phone points yet. Move it a little, or touch a star.',
  },
  s5aim_denied: {
    es: 'Sin permiso no puedo seguir al móvil. Arrastra el cielo con el dedo y toca una estrella.',
    en: 'Without permission I can’t follow your phone. Drag the sky with your finger and touch a star.',
  },
  skyDipper: { es: 'El Carro, en la Osa Mayor', en: 'The Big Dipper, in Ursa Major' },
  skyOrion: { es: 'Orión', en: 'Orion' },
  skyCassiopeia: { es: 'Casiopea', en: 'Cassiopeia' },
  skyGemini: { es: 'Géminis, con Cástor y Pólux', en: 'Gemini, with Castor and Pollux' },
  skyCross: { es: 'La Cruz del Sur, con Alfa y Beta Centauri', en: 'The Southern Cross, Crux, with Alpha and Beta Centauri' },

  /* ---------- Stage 6 · how many fit ----------
     s6cN is what step N asks, s6cN… what it says afterwards, s6kN its key idea. */
  s6h: { es: '¿Y cuántas caben?', en: 'And how many fit?' },
  s6p1: {
    es: '¿Cuántas estrellas pueden tenerte a ti como lo más cercano? Dos así no pueden verse a menos de 60°.',
    en: 'How many stars can have you as their nearest thing? No two of them can look less than 60° apart.',
  },
  s6see0: { es: 'Un papel, contigo en el centro. Cada porción, el hueco de una estrella: 60°.', en: 'A sheet of paper, with you in the centre. Each slice, the room of one star: 60°.' },
  s6see1: { es: 'El cielo entero, contigo dentro. Cada mancha, el hueco de una estrella. Arrastra para girar.', en: 'The whole sky, with you inside. Each patch, the room of one star. Drag to turn.' },
  s6see2: { es: 'Las estrellas de verdad a menos de 30 años luz. Arrastra para girar.', en: 'The real stars less than 30 light years away. Drag to turn.' },
  s6c0: { es: 'Primero, en plano. Pon una estrella.', en: 'First, flat. Add a star.' },
  s6cCount: { es: (n) => `Va${n === 1 ? '' : 'n'} ${n}. Pon otra.`, en: (n) => `That’s ${n}. Add another.` },
  s6c0full: { es: 'Seis: lleno. ¿Cabrá otra?', en: 'Six: full. Will another fit?' },
  s6cPushing: { es: 'A ver si se hacen sitio…', en: 'Let’s see if they make room…' },
  s6c0over: { es: () => 'Pues no: con siete quedan a 51°, menos de 60°.', en: () => 'Well, no: with seven they are 51° apart, less than 60°.' },
  s6k0: { es: 'En plano caben seis: seis veces 60° es la vuelta entera.', en: 'Flat, six fit: six times 60° is the whole turn.' },
  s6cGuess: { es: 'Pero el cielo no es plano. ¿Cuántas caben? Apuesta.', en: 'But the sky isn’t flat. How many fit? Place your bet.' },
  s6c1: { es: 'Pon la primera.', en: 'Add the first one.' },
  s6c1full: { es: 'Doce, y aún queda hueco. ¿Cabrá la trece?', en: 'Twelve, and there’s still room. Will number thirteen fit?' },
  s6c1over: {
    es: (guess) => `${guess === 12 ? '¡Lo clavaste!' : `Dijiste ${guess}: son doce.`} Trece no caben. Newton decía doce; Gregory, trece. Nadie lo demostró hasta 1953.`,
    en: (guess) => `${guess === 12 ? 'You nailed it!' : `You said ${guess}: it’s twelve.`} Thirteen don’t fit. Newton said twelve; Gregory, thirteen. Nobody proved it until 1953.`,
  },
  s6k1: { es: 'En el cielo caben doce. Ni una más.', en: 'In the sky, twelve fit. Not one more.' },
  s6c2: { es: 'Pueden ser doce. ¿Cuántas son de verdad? Une cada estrella con la que tiene más cerca.', en: 'It can be twelve. How many is it really? Join each star to its nearest one.' },
  s6cJoining: { es: '¿Alguna viene hacia ti?', en: 'Is any of them coming to you?' },
  s6c2done: { es: 'Ninguna. De las 4965 que se ven a simple vista, ni una. Sirio tiene más cerca a Proción.', en: 'None. Of the 4965 you can see with the naked eye, not one. Sirius has Procyon nearer.' },
  s6k2: { es: 'Podrían ser doce, y son cero.', en: 'It could be twelve, and it’s zero.' },
  s6add: { es: 'poner una estrella', en: 'add a star' },
  s6again: { es: 'empezar otra vez', en: 'start again' },
  s6join: { es: 'unirlas', en: 'join them' },
  s6around: { es: (d) => `${d} años luz alrededor de ti`, en: (d) => `${d} light years around you` },

  /* ---------- Stage 7 · tonight ---------- */
  s7h: { es: 'Esta noche, túmbate', en: 'Tonight, lie down' },
  s7p1: {
    es: 'A la calle. Tu puño, con el brazo estirado, tapa unos 10° de cielo. Si entre dos estrellas caben ocho, seguro: estás más cerca de una.',
    en: 'Out you go. Your fist, at arm’s length, covers about 10° of sky. If eight fit between two stars, it’s certain: you are closer to one of them.',
  },
  s7see: { es: 'El cielo sobre ti, tumbado. El centro, lo más alto; el borde, el horizonte.', en: 'The sky above you, lying down. The centre, the highest point; the edge, the horizon.' },
  s7c0: { es: (place, time) => `El cielo de ${place}, a las ${time}. Toca una estrella.`, en: (place, time) => `The sky of ${place}, at ${time}. Touch a star.` },
  s7citores: { es: 'Citores', en: 'Citores' },
  s7yours: { es: 'donde estás tú', en: 'where you are' },
  s7c1: { es: (name) => `${name}. En la zona lila, a más de 60°, no hay duda. Toca otra.`, en: (name) => `${name}. In the lilac area, more than 60° away, there is no doubt. Touch another.` },
  s7cFar: { es: (a, b, degrees, fists) => `${a} y ${b}: ${degrees}°, unos ${fists} puños. Seguro: estás más cerca de una.`, en: (a, b, degrees, fists) => `${a} and ${b}: ${degrees}°, about ${fists} fists. Certain: you are closer to one of them.` },
  s7cNear: { es: (a, b, degrees, fists) => `${a} y ${b}: ${degrees}°, ${fists === 1 ? 'un puño' : `unos ${fists} puños`}. Menos de 60°: mirando no se sabe.`, en: (a, b, degrees, fists) => `${a} and ${b}: ${degrees}°, about ${fists} ${fists === 1 ? 'fist' : 'fists'}. Less than 60°: you can’t tell by looking.` },
  s7hour: { es: 'hora', en: 'time' },
  s7here: { es: '📍 mi cielo', en: '📍 my sky' },
  s7noPlace: { es: 'No sé dónde estás: te dejo el cielo de Citores. Toca una estrella.', en: 'I don’t know where you are: here is the sky of Citores. Touch a star.' },
  s7finding: { es: 'El navegador te preguntará si puede decirme dónde estás. No sale de tu aparato.', en: 'The browser will ask whether it can tell me where you are. It doesn’t leave your device.' },
  s7compass: { es: ['N', 'E', 'S', 'O'], en: ['N', 'E', 'S', 'W'] },
  s7wanderers: {
    es: { moon: 'Luna', venus: 'Venus', mars: 'Marte', jupiter: 'Júpiter', saturn: 'Saturno' },
    en: { moon: 'Moon', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn' },
  },
  s7creditsTitle: { es: 'de dónde salen los datos', en: 'where the data come from' },
  s7credits: {
    es: 'Estrellas: catálogo HYG v4.0, de The Astronomy Nexus (astronexus.com), con licencia CC BY-SA 4.0; aquí, las de magnitud 6 o más brillantes con distancia conocida. Quedan fuera 105 estrellas sin distancia. Líneas de las constelaciones: d3-celestial, de Olaf Frohn, con licencia BSD de 3 cláusulas. Planetas: elementos aproximados del JPL. Los porcentajes dependen de qué estrellas se cuentan; los 60°, no.',
    en: 'Stars: HYG catalogue v4.0, by The Astronomy Nexus (astronexus.com), licence CC BY-SA 4.0; here, those of magnitude 6 or brighter with a known distance. 105 stars without a known distance are left out. Constellation lines: d3-celestial, by Olaf Frohn, BSD 3-clause licence. Planets: approximate elements from JPL. The percentages depend on which stars are counted; the 60° do not.',
  },
};
