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
    es: (a) => `Se ven a ${es(angle(a))}° una de otra. ¿Qué distancia es más corta? Apuesta.`,
    en: (a) => `They look ${angle(a)}° apart. Which distance is shorter? Place your bet.`,
  },
  nowTouch: { es: (name) => `Muy bien. Ahora toca ${name}.`, en: (name) => `Good. Now touch ${name}.` },
  yourTurn: { es: 'Te toca', en: 'Your turn' },
  seeSpace: { es: 'Las mismas estrellas, pero vistas desde fuera: tú y ellas, a escala. El lado grueso es el más corto.', en: 'The same stars, but seen from outside: you and them, to scale. The thick side is the shortest.' },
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
    es: 'Te tumbas en el suelo a mirar el cielo. Hay dos estrellas que se ven muy juntas. Pero… ¿están cerca de verdad la una de la otra?',
    en: 'You lie on the ground and look at the sky. There are two stars that look really close together. But… are they really near each other?',
  },
  s0hint: { es: 'toca la flecha ↓ y lo vemos', en: 'tap the arrow ↓ and let’s find out' },

  /* ---------- Stage 1 · the Summer Triangle ---------- */
  s1h: { es: 'El cielo no es plano', en: 'The sky is not flat' },
  s1p1: {
    es: 'Cuando miras arriba, las estrellas parecen puntitos pintados en un techo, ¿no? Pues no hay techo. Unas están muchísimo más lejos que otras, solo que desde aquí no se nota.',
    en: 'When you look up, stars look like little dots painted on a ceiling, right? Well, there is no ceiling. Some are much, much farther than others. You just can’t tell from here.',
  },
  s1see: { es: 'El cielo de verano, tal y como lo ves desde el suelo.', en: 'The summer sky, just as you see it from the ground.' },
  s1k0: { es: 'En el cielo parecen vecinas. En el espacio, ni de lejos.', en: 'In the sky they look like neighbours. In space, not even close.' },
  s1k1: { es: 'Lo que ves en el cielo es la dirección de cada estrella. Lo lejos que está, no lo ves.', en: 'What you see in the sky is the direction of each star. How far it is, you don’t see.' },
  s1c0: { es: 'Este es el Triángulo de Verano. Toca Vega, y luego Deneb.', en: 'This is the Summer Triangle. Touch Vega, and then Deneb.' },
  s1c1: { es: 'Ahora otras dos, que se ven más separadas: toca Vega y Altair.', en: 'Now another two, that look farther apart: touch Vega and Altair.' },
  s1c0yes: { es: '¡Eso es! Vega está a 25 años luz de ti. Deneb, a más de mil (cuántos exactamente, no se sabe muy bien).', en: 'That’s it! Vega is 25 light years from you. Deneb, more than a thousand (exactly how many, nobody knows very well).' },
  s1c0no: { es: 'Pues no. Vega está a 25 años luz de ti, y Deneb, a más de mil (cuántos exactamente, no se sabe muy bien).', en: 'Well, no. Vega is 25 light years from you, and Deneb, more than a thousand (exactly how many, nobody knows very well).' },
  s1c1yes: { es: '¡Eso es! Estas dos sí que son vecinas. Y eso que se ven más separadas que las de antes.', en: 'That’s it! These two really are neighbours. Even though they look farther apart than the ones before.' },
  s1c1no: { es: 'Pues esta vez son ellas. Son vecinas de verdad, y eso que se ven más separadas que las de antes.', en: 'Well, this time it’s them. They really are neighbours, even though they look farther apart than the ones before.' },

  /* ---------- Stage 2 · the 60 degrees ---------- */
  s2h: { es: 'Hasta dónde pueden engañarte', en: 'How far they can fool you' },
  s2p1: {
    es: 'Entonces, ¿mirando no se puede saber nada? Pues algo sí. Fíjate: tú y dos estrellas siempre formáis un triángulo. Mueve una y verás.',
    en: 'So looking tells you nothing? Well, it does tell you something. Look: you and two stars always make a triangle. Move one and you will see.',
  },
  s2see: { es: 'Tú, tumbado, y dos estrellas. El lado grueso es el más corto. Dorado: están más cerca entre ellas. Lila: tú estás más cerca de una.', en: 'You, lying down, and two stars. The thick side is the shortest. Gold: they are closer to each other. Lilac: you are closer to one.' },
  s2k: {
    es: 'Si las ves separadas más de 60°, siempre estás tú más cerca de una de ellas. Siempre.',
    en: 'If you see them more than 60° apart, you are always closer to one of them. Always.',
  },
  s2c0: { es: 'Arrastra la estrella hasta que se ponga dorada, que es cuando ellas están más cerca entre sí.', en: 'Drag the star until it turns gold, which is when they are closer to each other.' },
  s2cGold: { es: '¡Dorado! Y ahora ábrelas: ¿cuántos grados las puedes separar sin perder el dorado?', en: 'Gold! Now open them up: how many degrees apart can you get them without losing the gold?' },
  s2cGoldDone: { es: 'Dorado: están más cerca entre ellas que tú de cualquiera.', en: 'Gold: they are closer to each other than you are to either.' },
  s2cLostDone: { es: 'Lila: tú estás más cerca de una de ellas.', en: 'Lilac: you are closer to one of them.' },
  s2cLost: { es: 'Uy, te has pasado: aquí ya estás tú más cerca de una. Vuelve al dorado.', en: 'Oops, too far: here you are already closer to one of them. Go back to the gold.' },
  s2cWide: { es: (a) => `A ${Math.round(a)}° no hay dorado que valga, la pongas donde la pongas.`, en: (a) => `At ${Math.round(a)}° there is no gold, wherever you put it.` },
  s2cNear: { es: '¡Casi! Todavía puedes rascar unos grados más.', en: 'Almost! You can still squeeze out a few more degrees.' },
  s2cDone: { es: '60°, con los tres lados iguales. Y de aquí no pasa nadie: prueba si quieres.', en: '60°, with the three sides equal. And nobody gets past this: try if you want.' },
  s2record: { es: (a) => `tu récord: ${a}°`, en: (a) => `your record: ${a}°` },
  s2show: { es: 'enséñamelo', en: 'show me' },

  /* ---------- Stage 3 · why 60 ----------
     s3cN is what step N asks, s3cN… what it says afterwards, s3kN its key idea. */
  s3h: { es: '¿Y por qué 60?', en: 'And why 60?' },
  s3p1: {
    es: 'Porque sí no vale. El porqué está en el propio triángulo, y se puede ver sin una sola ecuación. Vamos con ello.',
    en: '“Just because” won’t do. The reason is in the triangle itself, and you can see it without a single equation. Let’s go.',
  },
  s3see: { es: 'Tú y dos estrellas. En la media vuelta vacía vamos a ir poniendo las esquinas.', en: 'You and two stars. We are going to put the corners in the empty half turn.' },
  s3seeBoth: { es: 'El triángulo y, en la media vuelta, sus tres esquinas. La tuya es la lila.', en: 'The triangle and, in the half turn, its three corners. Yours is the lilac one.' },
  s3c0: { es: 'Vamos a arrancarle las esquinas, como si fuera de papel. Toca la que parpadea.', en: 'Let’s tear its corners off, as if it were made of paper. Touch the one that blinks.' },
  s3c0some: { es: (n) => (n === 0 ? 'A ver si encajan…' : `Mira dónde ha ido a parar. ${n === 1 ? 'Te queda una' : `Te quedan ${n}`}.`), en: (n) => (n === 0 ? 'Let’s see if they fit…' : `Look where it has gone. ${n === 1 ? 'One' : n} to go.`) },
  s3c0done: { es: 'Encajan justas: media vuelta, 180°. Y no es casualidad: mueve las estrellas y verás.', en: 'A perfect fit: half a turn, 180°. And it’s no coincidence: move the stars and you’ll see.' },
  s3k0: { es: 'Las tres esquinas de un triángulo siempre suman 180°.', en: 'The three corners of a triangle always add up to 180°.' },
  s3c1: { es: 'Mira la esquina más abierta: justo enfrente tiene el lado más largo. Arrastra una estrella hasta que la más abierta sea otra.', en: 'Look at the widest corner: right across from it is the longest side. Drag a star until another corner is the widest.' },
  s3c1done: { es: '¿Ves? Cambia la esquina, y el lado más largo se cambia con ella.', en: 'See? The corner changes, and the longest side changes with it.' },
  s3k1: { es: 'El lado más largo siempre está enfrente de la esquina más abierta. Y el más corto, enfrente de la más cerrada.', en: 'The longest side is always across from the widest corner. And the shortest, across from the narrowest.' },
  s3c2: { es: 'Ahora tu esquina mide 75°, así que quedan 105° para las otras dos. Arrastra una estrella: ¿puedes hacer que las dos sean más abiertas que la tuya?', en: 'Now your corner is 75°, so 105° are left for the other two. Drag a star: can you make both of them wider than yours?' },
  s3c2some: { es: (n) => `Así, una se queda en ${n}°, menos que la tuya. Prueba para el otro lado.`, en: (n) => `Like this, one of them is left with ${n}°, less than yours. Try the other way.` },
  s3c2done: { es: 'No hay manera, ¿verdad? Harían falta más de 75 + 75 = 150°, y solo quedan 105°.', en: 'No way, right? They would need more than 75 + 75 = 150°, and only 105° are left.' },
  s3k2: { es: 'Alguna es más cerrada que la tuya. Y enfrente tiene un lado que sale de ti, así que ese es más corto que el que hay entre ellas.', en: 'One of them is narrower than yours. And across from it is a side that starts at you, so that side is shorter than the one between them.' },
  s3c3: { es: (each, yours) => `Con ${yours}°, a cada una le tocan ${es(each)}°, y ganas tú. Mueve la barra y cierra tu esquina hasta que ganen ellas.`, en: (each, yours) => `With ${yours}°, each of them gets ${each}°, and you win. Move the slider and close your corner until they win.` },
  s3cYou: { es: (each, yours) => `Tú, ${yours}°. Ellas, ${es(each)}° cada una. Sigues ganando tú.`, en: (each, yours) => `You, ${yours}°. They, ${each}° each. You still win.` },
  s3cTie: { es: '¡Empate! 60° cada esquina, y los tres lados iguales. Un poquito más…', en: 'A tie! 60° each corner, and the three sides equal. A little bit more…' },
  s3cThem: { es: (each) => `¡Ahí! Les tocan ${es(each)}° a cada una, más que a ti. Ahora sí pueden estar más cerca entre ellas.`, en: (each) => `There! Each of them gets ${each}°, more than you. Now they can be closer to each other.` },
  s3k3: { es: '60° es media vuelta repartida entre tres. No tiene más misterio.', en: '60° is half a turn shared by three. That’s all there is to it.' },
  s3yours: { es: 'tu esquina', en: 'your corner' },

  /* ---------- Stage 4 · two stars that almost touch ----------
     s4cN is what step N asks, s4cNtold… what it says afterwards, s4kN its key idea. */
  s4h: { es: '¿Y si se ven casi pegadas?', en: 'What if they almost touch?' },
  s4p1: {
    es: 'Muy separadas ya sabes lo que pasa: siempre estás tú más cerca de una. ¿Y si casi se tocan? Vamos poco a poco.',
    en: 'Far apart, you already know what happens: you are always closer to one of them. What if they almost touch? Let’s take it slowly.',
  },
  s4seePair: { es: 'La misma pareja dos veces: en el cielo, como la ves tú, y vista de lado.', en: 'The same pair twice: in the sky, as you see it, and seen from the side.' },
  s4seeDots: { es: 'Cien puntos, por cada cien parejas de estrellas. Lila: tú estás más cerca de una. Dorado: lo están ellas entre sí.', en: 'A hundred dots, for every hundred pairs of stars. Lilac: you are closer to one. Gold: they are closer to each other.' },
  s4seen: { es: 'lo que ves tú', en: 'what you see' },
  s4side: { es: 'visto de lado, a escala', en: 'seen from the side, to scale' },
  s4cFar: { es: 'A ver a qué distancia está cada una…', en: 'Let’s see how far away each one is…' },

  s4c0: { es: 'Mira estas dos: casi se tocan, y encima se llaman casi igual. ¿Qué distancia es más corta?', en: 'Look at these two: they almost touch, and they even have almost the same name. Which distance is shorter?' },
  s4c0told: {
    es: (right) => `${right ? '¡Eso es!' : 'Pues no.'} Una está casi doce veces más lejos que la otra. Solo parecían juntas.`,
    en: (right) => `${right ? 'That’s it!' : 'Well, no.'} One is almost twelve times farther away than the other. They only looked close.`,
  },
  s4c1: { es: 'Otras dos, igual de pegadas. ¿Y ahora? ¿Qué distancia es más corta?', en: 'Another two, just as close. And now? Which distance is shorter?' },
  s4c1told: {
    es: (right) => `${right ? '¡Eso es!' : 'Pues esta vez son ellas.'} Estas sí están juntas. De hecho son hermanas: nacieron en el mismo grupo, las Híades.`,
    en: (right) => `${right ? 'That’s it!' : 'Well, this time it’s them.'} These two really are together. In fact they are sisters: they were born in the same group, the Hyades.`,
  },
  s4k1: { es: 'En el cielo, las dos parejas se ven igual de juntas. Mirando no hay manera de saberlo.', en: 'In the sky, both pairs look just as close. There is no way to tell by looking.' },

  s4c2: { es: 'Imagina que pudieras mover la de atrás. Llévatela lejos, hasta que cambie el color.', en: 'Imagine you could move the one behind. Take it far away, until the colour changes.' },
  s4c2you: { es: '¡Ahí! En cuanto está a más del doble de lejos que la de delante, ganas tú.', en: 'There! As soon as it is more than twice as far as the one in front, you win.' },
  s4c2them: { es: 'Aquí, a menos del doble, ganan ellas: están más cerca entre sí.', en: 'Here, at less than twice as far, they win: they are closer to each other.' },
  s4k2: { es: 'Y fíjate en el cielo: allí no se ha movido del sitio.', en: 'And look at the sky: up there it hasn’t moved at all.' },
  s4double: { es: 'el doble de lejos', en: 'twice as far' },

  s4c3: { es: 'Vamos a sacar parejas al azar, todas así de pegadas. ¿Quién ganará más veces, tú o ellas? Saca unas cuantas.', en: 'Let’s take pairs at random, all as close as these. Who will win more often, you or them? Take a few.' },
  s4toss: { es: 'sacar una pareja', en: 'take a pair' },
  s4tossAgain: { es: 'otra pareja', en: 'another pair' },
  s4cTossing: { es: '¿Tú, o ellas?', en: 'You, or them?' },
  s4cTossYou: { es: 'Esta la ganas tú. Saca otra.', en: 'You win this one. Take another.' },
  s4cTossThem: { es: 'Esta la ganan ellas. Saca otra.', en: 'They win this one. Take another.' },
  s4cTosses: {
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
  s4k3: { es: 'Se parece mucho a tirar una moneda al aire.', en: 'It’s a lot like tossing a coin.' },

  s4c4: {
    es: (pairs) => `Con las estrellas que se ven a simple vista salen ${pairs} parejas así de pegadas. ¿Y si las contamos todas?`,
    en: (pairs) => `The stars you can see with the naked eye make ${en(pairs)} pairs as close as these. What if we count them all?`,
  },
  s4count: { es: 'contarlas todas', en: 'count them all' },
  s4cCounting: { es: 'Contando…', en: 'Counting…' },
  s4c4told: {
    es: (each) => `Cada punto son unas ${each} parejas. Y mira: mitad y mitad.`,
    en: (each) => `Each dot is about ${each} pairs. And look: half and half.`,
  },
  s4k4: { es: 'Casi pegadas: una moneda al aire.', en: 'Almost touching: the toss of a coin.' },
  s4youShort: { es: 'tú', en: 'you' },
  s4themShort: { es: 'ellas', en: 'them' },
  s4you: { es: 'tú, más cerca de una', en: 'you, closer to one' },
  s4them: { es: 'ellas, entre sí', en: 'they, to each other' },

  s4c5: { es: 'Y si se ven cada vez más separadas, ¿sigue siendo una moneda? Mueve la barra hacia la derecha.', en: 'And if they look farther and farther apart, is it still a coin toss? Move the slider to the right.' },
  s4cTouching: { es: 'Así de juntas ganan más veces ellas. Y es que algunas son vecinas de verdad, como Mizar y Alcor.', en: 'This close, they win more often. That’s because some are true neighbours, like Mizar and Alcor.' },
  s4cMore: { es: 'Cuanto más separadas, más puntos tuyos. Sigue: ¿cuándo serán todos?', en: 'The farther apart, the more dots are yours. Go on: when will it be all of them?' },
  s4cAll: { es: '¡Los 100! Son los 60° de antes: aquí se acabó la suerte.', en: 'All 100! It’s the 60° from before: here luck runs out.' },
  s4k5: { es: 'Desde 60°, siempre tú. Hay 9 millones de parejas así, y ni una sola excepción.', en: 'From 60° on, always you. There are 9 million pairs like that, and not a single exception.' },
  s4close: { es: 'pegadas', en: 'touching' },
  s4apart: { es: 'separadas', en: 'far apart' },
  s4range: { es: (a) => `de ${a}° a ${a + 1}°`, en: (a) => `${a}° to ${a + 1}°` },

  /* ---------- Stage 5 · any two stars ---------- */
  s5h: { es: 'Ahora tú', en: 'Your turn' },
  s5p1: {
    es: 'Aquí tienes el cielo entero, con cada estrella a su distancia de verdad. Elige dos, las que quieras, apuesta, y vamos a verlas desde fuera.',
    en: 'Here is the whole sky, with each star at its true distance. Pick any two, place your bet, and we’ll go and see them from outside.',
  },
  s5see: { es: 'Arrastra para mirar alrededor. Con dos dedos, o con la rueda del ratón, te acercas.', en: 'Drag to look around. Zoom in with two fingers or with the mouse wheel.' },
  s5note: { es: 'Las distancias son las del catálogo, redondeadas. Las más largas no se saben muy bien.', en: 'The distances are those of the catalogue, rounded. The longest ones are not known very well.' },
  s5search: { es: 'busca una estrella', en: 'find a star' },
  s5searchLabel: { es: 'busca una estrella o una constelación', en: 'find a star or a constellation' },
  s5full: { es: 'solo el cielo, a pantalla completa', en: 'only the sky, full screen' },
  s5leaveFull: { es: 'salir de la pantalla completa', en: 'leave full screen' },
  s5star: { es: 'estrella', en: 'star' },
  s5constellation: { es: 'constelación', en: 'constellation' },
  s5drop: { es: 'soltarla', en: 'let go of it' },
  s5dropBoth: { es: 'soltarlas', en: 'let go of them' },
  s5searchNone: { es: 'No hay nada que se llame así.', en: 'Nothing has that name.' },
  s5c0: { es: (sky) => `${sky}. Toca la primera estrella, la que quieras.`, en: (sky) => `${sky}. Touch the first star, any one you like.` },
  s5cAny: { es: 'Toca la primera estrella, la que quieras.', en: 'Touch the first star, any one you like.' },
  s5c1: { es: (name) => `${name}. Ahora toca otra. Si te arrepientes, tócala otra vez y la sueltas.`, en: (name) => `${name}. Now touch another. If you change your mind, touch it again to let go of it.` },
  s5right: { es: '¡Eso es!', en: 'That’s it!' },
  s5wrong: { es: 'Pues no.', en: 'Well, no.' },
  s5cThem: { es: 'Están más cerca entre ellas que tú de cualquiera de las dos.', en: 'They are closer to each other than you are to either.' },
  s5cYou: { es: (name) => `Tú estás más cerca de ${name} que ellas entre sí.`, en: (name) => `You are closer to ${name} than they are to each other.` },
  s5cTie: { es: 'Pero por los pelos: con lo que sabemos de sus distancias, es casi un empate.', en: 'But only just: with what we know of their distances, it’s almost a tie.' },
  s5cSure: { es: 'Y esta era segura: se ven a más de 60°.', en: 'And this one was certain: they look more than 60° apart.' },
  s5score: { es: (right, all) => `aciertos: ${right} de ${all}`, en: (right, all) => `right: ${right} out of ${all}` },
  s5home: { es: 'volver al suelo y probar otras', en: 'back to the ground, try others' },
  s5other: { es: 'otro cielo', en: 'another sky' },
  s5aimOn: { es: '📱 orientar con el móvil', en: '📱 aim with your phone' },
  s5aimOff: { es: '📱 dejar de orientar', en: '📱 stop aiming' },
  s5aim_on: {
    es: 'Esto es lo que hay ahora mismo detrás de tu móvil. Toca una estrella. Si no cuadra con lo que ves, arrastra el cielo.',
    en: 'This is what is behind your phone right now. Touch a star. If it doesn’t match what you see, drag the sky.',
  },
  s5aim_flat: {
    es: 'Pon el móvil plano un momento, como encima de una mesa, para que encuentre el norte. Luego apunta al cielo.',
    en: 'Hold your phone flat for a moment, as if on a table, so that it finds north. Then point it at the sky.',
  },
  s5aim_noNorth: {
    es: 'Tu móvil no me dice dónde está el norte. Arrastra el cielo hacia los lados hasta que cuadre con el de verdad.',
    en: 'Your phone won’t tell me where north is. Drag the sky sideways until it matches the real one.',
  },
  s5aimGuessed: {
    es: 'Ojo: aún no sé dónde estás, así que es aproximado.',
    en: 'Careful: I don’t know where you are yet, so it’s approximate.',
  },
  s5aim_asking: {
    es: 'El navegador te va a pedir permiso para saber hacia dónde apuntas y dónde estás. Dile que sí.',
    en: 'The browser is going to ask to know where you point and where you are. Say yes.',
  },
  s5aim_noSensor: {
    es: 'Tu móvil todavía no me dice hacia dónde apunta. Muévelo un poco.',
    en: 'Your phone isn’t telling me where it points yet. Move it a little.',
  },
  s5aim_denied: {
    es: 'Sin permiso para el sensor no puedo seguir al móvil. Pero puedes arrastrar el cielo con el dedo.',
    en: 'Without permission for the sensor I can’t follow your phone. But you can drag the sky with your finger.',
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
    es: 'Imagina estrellas que no tengan nada más cerca que a ti. ¿Cuántas podría haber? Dos así no pueden verse a menos de 60°: una tendría a la otra más cerca que a ti. Así que hay que repartir el sitio.',
    en: 'Imagine stars that have nothing nearer than you. How many could there be? No two of them can look less than 60° apart: one would have the other nearer than you. So the room has to be shared.',
  },
  s6see0: { es: 'Un papel, contigo en el centro. Cada porción es el hueco que se guarda una estrella: 60°.', en: 'A sheet of paper, with you in the centre. Each slice is the room one star keeps for itself: 60°.' },
  s6see1: { es: 'El cielo entero, como una bola de cristal contigo dentro. Cada mancha es el hueco de una estrella. Arrastra para girarla.', en: 'The whole sky, like a crystal ball with you inside. Each patch is the room of one star. Drag to turn it.' },
  s6see2: { es: 'Las estrellas de verdad que tienes a menos de 30 años luz. Arrastra para girarlas.', en: 'The real stars less than 30 light years from you. Drag to turn them.' },
  s6c0: { es: 'Empezamos en plano, que es más fácil. Pon una estrella.', en: 'Let’s start flat, which is easier. Add a star.' },
  s6cCount: { es: (n) => `Va${n === 1 ? '' : 'n'} ${n}. Ellas solas se hacen sitio. Pon otra.`, en: (n) => `That’s ${n}. They make room by themselves. Add another.` },
  s6c0full: { es: 'Seis, y el papel está lleno. ¿Cabrá otra? Prueba.', en: 'Six, and the paper is full. Will another one fit? Try.' },
  s6cPushing: { es: 'A ver si se hacen sitio…', en: 'Let’s see if they make room…' },
  s6c0over: { es: () => 'Pues no. Con siete, se quedan a 51° unas de otras, y ya se tienen más cerca entre ellas que a ti.', en: () => 'Well, no. With seven, they are left 51° apart, and they are now nearer to each other than to you.' },
  s6k0: { es: 'En plano caben seis: seis veces 60° es la vuelta entera.', en: 'Flat, six fit: six times 60° is the whole turn.' },
  s6cGuess: { es: 'Pero el cielo no es plano: hay arriba, abajo y a los lados. ¿Cuántas dirías que caben? Apuesta.', en: 'But the sky isn’t flat: there’s up, down and all around. How many would you say fit? Place your bet.' },
  s6c1: { es: 'Vamos a comprobarlo. Pon la primera.', en: 'Let’s check. Add the first one.' },
  s6c1full: { es: 'Doce, y todavía queda un poquito de hueco entre ellas. ¿Cabrá la trece? Prueba.', en: 'Twelve, and there’s still a bit of space between them. Will number thirteen fit? Try.' },
  s6c1over: {
    es: (guess) => `${guess === 12 ? '¡Lo clavaste!' : `Dijiste ${guess}, y son doce.`} Trece no caben, y mira que hay hueco. Newton decía doce y su colega Gregory, trece. Hasta 1953 nadie lo demostró.`,
    en: (guess) => `${guess === 12 ? 'You nailed it!' : `You said ${guess}, and it’s twelve.`} Thirteen don’t fit, even with that spare room. Newton said twelve and his colleague Gregory, thirteen. Nobody proved it until 1953.`,
  },
  s6k1: { es: 'En el cielo caben doce. Ni una más.', en: 'In the sky, twelve fit. Not one more.' },
  s6c2: { es: 'Vale, pueden ser doce. ¿Y cuántas son de verdad? Vamos a unir cada estrella con la que tiene más cerca.', en: 'OK, it can be twelve. And how many is it really? Let’s join each star to its nearest one.' },
  s6cJoining: { es: '¿Alguna viene hacia ti?', en: 'Is any of them coming to you?' },
  s6c2done: { es: 'Ninguna. De las 4965 que se ven a simple vista, ni una te tiene a ti como lo más cercano. Sirio, por ejemplo, tiene más cerca a Proción.', en: 'None. Of the 4965 you can see with the naked eye, not one has you as its nearest. Sirius, for example, has Procyon nearer.' },
  s6k2: { es: 'Podrían ser doce, y son cero.', en: 'It could be twelve, and it’s zero.' },
  s6add: { es: 'poner una estrella', en: 'add a star' },
  s6again: { es: 'empezar otra vez', en: 'start again' },
  s6join: { es: 'unirlas', en: 'join them' },
  s6around: { es: (d) => `${d} años luz alrededor de ti`, en: (d) => `${d} light years around you` },

  /* ---------- Stage 7 · tonight ---------- */
  s7h: { es: 'Esta noche, túmbate', en: 'Tonight, lie down' },
  s7p1: {
    es: 'Y ahora, a la calle. Estira el brazo y cierra el puño: tapa unos 10° de cielo. Si entre dos estrellas te caben ocho puños, seguro que estás más cerca de una de ellas que ellas entre sí.',
    en: 'And now, out you go. Stretch your arm and make a fist: it covers about 10° of sky. If eight fists fit between two stars, you are surely closer to one of them than they are to each other.',
  },
  s7see: { es: 'El cielo que tienes encima, tumbado boca arriba. El centro es lo más alto; el borde, el horizonte.', en: 'The sky above you, lying on your back. The centre is the highest point; the edge, the horizon.' },
  s7c0: { es: (place, time) => `El cielo de ${place}, a las ${time}. Toca una estrella y medimos.`, en: (place, time) => `The sky of ${place}, at ${time}. Touch a star and let’s measure.` },
  s7citores: { es: 'Citores', en: 'Citores' },
  s7yours: { es: 'donde estás tú', en: 'where you are' },
  s7c1: { es: (name) => `${name}. En la zona lila, a más de 60°, no hay duda posible. Toca otra estrella.`, en: (name) => `${name}. In the lilac area, more than 60° away, there is no doubt. Touch another star.` },
  s7cFar: { es: (a, b, degrees, fists) => `${a} y ${b}: ${degrees}°, unos ${fists} puños. Seguro: estás más cerca de una de ellas que ellas entre sí.`, en: (a, b, degrees, fists) => `${a} and ${b}: ${degrees}°, about ${fists} fists. Certain: you are closer to one of them than they are to each other.` },
  s7cNear: { es: (a, b, degrees, fists) => `${a} y ${b}: ${degrees}°, ${fists === 1 ? 'un puño' : `unos ${fists} puños`}. No llegan a 60°, así que mirando no se puede saber.`, en: (a, b, degrees, fists) => `${a} and ${b}: ${degrees}°, about ${fists} ${fists === 1 ? 'fist' : 'fists'}. Less than 60°, so you can’t tell by looking.` },
  s7hour: { es: 'hora', en: 'time' },
  s7here: { es: '📍 mi cielo', en: '📍 my sky' },
  s7noPlace: { es: 'No me ha llegado dónde estás, así que te dejo el cielo de Citores. Toca una estrella.', en: 'I couldn’t find out where you are, so here is the sky of Citores. Touch a star.' },
  s7finding: { es: 'El navegador te va a preguntar si puede decirme dónde estás. No sale de tu aparato.', en: 'The browser will ask whether it can tell me where you are. It doesn’t leave your device.' },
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
