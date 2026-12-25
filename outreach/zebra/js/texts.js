/* Every word on the page, in Spanish (es) and English (en). To change a sentence, change it here and nowhere else.

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     the scripts ask for the others with t('key').

   Names of the keys of a stage N:  sNh heading · sNp1 first paragraph · sNk… key idea, big in the text column ·
   sNc… and sNsee… what the reader is looking at · sNdo… what to do now. The rest are labels of buttons and
   words on the picture.
   In all of them, "the golden one" is V and "the other one" is U (recipe.js).
   The long sentences are left on one line each: a sentence is easier to edit unbroken.

   Where each fact comes from:
     the model, and its numbers: Ismael's script pattern_formation.py (the Gray–Scott model)
     s1c5same         seen in the model: with the spread of V at 0.11 or more, and that of U at 0.15, nothing
                      golden survives
     sm               the map is measured in the model (tools/make-map.html); that its spots divide:
                      Pearson, Science 261, 189 (1993)
     s1k2             Klausmeier, Science 284, 1826 (1999): the plants in stripes, where they grow,
                      and the model of plants and water that gives the stripes
     s3kzebra         Perales-Graván & Lahoz-Beltra, Int. J. Appl. Math. Comput. Sci. 14, 351 (2004)
     s3kgrown         Kondo & Asai, Nature 376, 765 (1995): juveniles of Pomacanthus semicirculatus;
                      the stripes move apart as the fish grows until it is 4 cm long, then new ones
                      emerge between them and the spacing is that of the 2 cm fish again
     s3k1 to s3k5     Murray, Sci. Am. 258(3), 80 (1988), "How the leopard gets its spots": a narrow
                      region turns spots into stripes; the tails of cheetahs and jaguars have striped
                      parts; and, in his words, "it is possible for a spotted animal to have a
                      striped tail but impossible for a striped animal to have a spotted tail".
                      The numbers of s3c2 and s3c3 are measured on the silhouette (stages/s3-animals.js)
     s3c0, s3k0, s3c1, s3c6, s3k6, s3c7   what the model does with the numbers of ANIMALS in
                      stages/s3-animals.js, seen on the page (Pearson 1993, cited for s2m…, maps
                      which numbers give spots, stripes and holes). The giraffe's numbers were found
                      by trying for this page (no source): see ANIMALS.giraffe. Drawing the gold brown
                      and the ground cream is a choice of the drawing; s3k6 says that the page does
                      not show how a real giraffe's patches form
     s3p1, s3k        Turing, Phil. Trans. R. Soc. B 237, 37 (1952)
     s3k              Lengyel & Epstein, Science 251, 650 (1991): experiments in a chemical gel
     s4               Barkley, Physica D 49, 61 (1991): the model
     s4p1             Farkas, Helbing & Vicsek, Nature 419, 131 (2002): the wave of a stadium as a
                      medium of this kind. In the picture the front is coral, and the cells that have
                      just fired and cannot fire yet are the violet band behind it (worlds/looks.js)
     s4k1, s4k2, s4k2b    Davidenko, Pertsov, Salomonsz, Baxter & Jalife, Nature 355, 349 (1992),
                      "Stationary and drifting spiral waves of excitation in isolated cardiac muscle":
                      spiral waves of excitation filmed in heart muscle, an excitable medium; a turn
                      every 180 ms or so, 3 to 5 times faster than the normal heart rate; the authors
                      suggest that such spirals may cause ventricular tachycardia and fibrillation.
     s4k3             Zipes, Fischer, King, Nicoll & Jolly, Am. J. Cardiol. 36, 37 (1975), "Termination
                      of ventricular fibrillation in dogs by depolarizing a critical amount of myocardium"
     s4c4             the beat at a steady pace from one point is the picture's, not a claim about the heart
     s5               Reiter, Chaos Solitons Fractals 23, 1111 (2005): the model
     s5b              Niemeyer, Pietronero & Wiesmann, Phys. Rev. Lett. 52, 1033 (1984), "Fractal
                      dimension of dielectric breakdown": the model (the spark at 0, the rim at 1,
                      every other cell the mean of its four neighbours; a cell beside the spark joins
                      it with probability φ^η / Σ φ^η), and s5bc5, the comparison with real discharges
                      on a plate (its abstract). s5bc1: the same sum spreads the vapour in Reiter's
                      model of stage 5 (worlds/flake.js)
     s5bc4            η = 0 fills the plane (dimension 2, a round blot), η = 1 gives about 1.7, and the
                      dimension falls towards 1 (lines) as η grows: Hastings, Phys. Rev. Lett. 87,
                      175502 (2001)
     s6               Jones, Artificial Life 16, 127 (2010): the model
     s6k              Tero et al., Science 327, 439 (2010)
     s6tokyo          the cities: a choice made for this page (js/worlds/cities.js)
     s6c3             the maps, their lines and their cities: Natural Earth, see js/worlds/spain.js
                      and js/worlds/netherlands.js
     s6c7…s6c10nl     the relief: ETOPO1 (Amante & Eakins, NOAA Technical Memorandum NESDIS NGDC-24,
                      2009, doi:10.7289/V5C8276M), as the grid of one point every 10 minutes of arc
                      (18.5 km north to south) of Uieda, Zenodo (2022), doi:10.5281/zenodo.5882203,
                      made by ICGEM (Ince et al., Earth Syst. Sci. Data 11, 647, 2019) from a smoothed
                      model of ETOPO1; see js/worlds/spain-relief.js. "60 times": TALLER in
                      js/stages/s6-mould.js. The length of a slope: Pythagoras. s6c10: on the map of
                      Spain, over five runs of the model with oats on its 16 cities, the mean slope
                      under the mould's tubes was 16 % lower with the mountains than without them
                      (a test made for this page). s6c10nl: in the grid of the Netherlands the
                      steepest slope is 1.1 %, times 60 about 0.65, and nine points of ten have
                      less than 0.3 %, times 60 under 0.18, which lengthens a step by less than 1.6 %
                      (√(1 + 0.18²) = 1.016)
     s7p2             the sources above, and Yang & Kim, Chaos Solitons Fractals 169, 113249 (2023)
     s7p1             PhyloPic silhouettes, and those drawn for this page, see js/shapes.js; Natural Earth, see js/worlds/spain.js and netherlands.js;
                      the relief, see js/worlds/spain-relief.js and netherlands-relief.js
     s2m…             the optional maths of stage 2. The two equations as they are written in
                      Pearson, Science 261, 189 (1993), "Complex patterns in a simple system", with
                      the numbers of recipe.js; what each piece adds at every step is the sum of the
                      engines (engine-cpu.js), on one row (js/row.js)
     s2mnote4         Pearson (1993): "Both U and V are removed by the feed process"
     s2mc5split       a drop that splits in two on a row: Reynolds, Pearson & Ponce-Dawson,
                      Phys. Rev. Lett. 72, 2797 (1994); seen in the row of the page itself */
export const TEXTS = {

  /* ---------- The whole page ---------- */
  home: { es: '← mi lienzo científico-artístico', en: '← my scientific-artistic canvas' },
  back: { es: '← volver al lienzo', en: '← back to the canvas' },
  stages: { es: 'Etapas', en: 'Stages' },
  stage: { es: 'etapa', en: 'stage' },
  nextStage: { es: 'siguiente etapa', en: 'next stage' },
  prev: { es: '← atrás', en: '← back' },
  next: { es: 'siguiente →', en: 'next →' },
  goOn: { es: 'seguir', en: 'go on' },
  doNext: { es: 'Dale a «siguiente».', en: 'Press “next”.' },
  doGoOn: { es: 'Cuando quieras, dale a «seguir ↓».', en: 'Whenever you like, press “go on ↓”.' },
  fullOn: { es: '⛶ pantalla completa', en: '⛶ full screen' },
  fullOff: { es: '✕ salir', en: '✕ exit' },

  /* ---------- Stage 0 · title ---------- */
  s0h: { es: 'Dibujos que se hacen solos', en: 'Patterns that draw themselves' },
  s0kicker: { es: 'manchas, rayas y laberintos', en: 'spots, stripes and mazes' },
  s0q: {
    es: 'Esto no lo está dibujando nadie. Literalmente: cae una gota, y crece sola.',
    en: 'Nobody is drawing this. Literally: one drop falls, and it grows by itself.',
  },
  s0do: { es: 'Toca un hueco vacío y suelta otra gota.', en: 'Tap an empty spot and let another drop fall.' },
  s0do2: {
    es: 'Suelta las que quieras. Para ver por qué pasa, dale a «seguir ↓».',
    en: 'Drop as many as you like. To see why it happens, press “go on ↓”.',
  },
  s0on: { es: 'toca aquí', en: 'tap here' },

  /* ---------- Stage b · spreading and reacting ---------- */
  sbh: { es: 'Extenderse y reaccionar', en: 'Spreading and reacting' },
  sbp1: {
    es: 'Todo lo que vas a ver sale de estas dos cosas, nada más. Primero una, luego la otra, y luego las juntamos.',
    en: 'Everything you are about to see comes from these two things, nothing else. First one, then the other, and then we put them together.',
  },
  sbagain: { es: '↻ vaciar', en: '↻ empty it' },
  sbon: { es: 'toca aquí', en: 'tap here' },
  sbsee0: { es: 'Primero, extenderse. El recuadro está vacío.', en: 'First, spreading. The box is empty.' },
  sbdo0: {
    es: 'Toca el recuadro y suelta un puñado de bolitas.',
    en: 'Tap the box and drop a handful of little balls.',
  },
  sbsee0b: {
    es: 'Fíjate en la que deja rastro: va dando tumbos, sin rumbo. Nadie las empuja, y aun así el montón se abre.',
    en: 'Look at the one that leaves a trail: it stumbles about, going nowhere in particular. Nobody pushes them, and still the pile opens out.',
  },
  sbk0: {
    es: 'Esto es la difusión: cada una va al azar, y entre todas se extienden.',
    en: 'This is diffusion: each one moves at random, and together they spread.',
  },
  sbsee1: {
    es: 'Ahora, reaccionar. Las verdes son otra sustancia, y aquí no se mueve nadie.',
    en: 'Now, reacting. The green ones are another substance, and nobody moves here.',
  },
  sbdo1: {
    es: 'Toca el recuadro y suelta doradas entre las verdes.',
    en: 'Tap the box and drop golden ones among the green.',
  },
  sbsee1b: {
    es: 'Una verde con dos doradas pegadas se vuelve dorada. Pero claro, como nadie se mueve, la cosa se para ahí.',
    en: 'A green one with two golden ones beside it turns golden. But of course, since nobody moves, it all stops there.',
  },
  sbk1: {
    es: 'Esto es la reacción: dos doradas y una verde dan tres doradas.',
    en: 'This is the reaction: two golden ones and a green one make three golden ones.',
  },
  sbsee2: {
    es: 'Y ahora, las dos cosas a la vez: se mueven y reaccionan.',
    en: 'And now both at once: they move and they react.',
  },
  sbdo2: { es: 'Suelta un puñado de doradas en una esquina.', en: 'Drop a handful of golden ones in a corner.' },
  sbsee2b: {
    es: 'Se mueven, encuentran más verdes, se multiplican, y vuelta a empezar. Lo dorado avanza solo.',
    en: 'They move, they find more green ones, they multiply, and round again. The gold advances by itself.',
  },
  sbk2: {
    es: 'Difusión y reacción. Ahora imagínate millones de bolitas, vistas desde muy lejos: es lo que viene.',
    en: 'Diffusion and reaction. Now picture millions of these balls, seen from far away: that comes next.',
  },

  /* ---------- Stage 1 · two substances ---------- */
  s1h: { es: 'Solo dos sustancias', en: 'Just two substances' },
  s1p1: {
    es: 'Las mismas dos, vistas desde lejos. La dorada hace más dorada a su alrededor, y para eso gasta la otra, que aquí no se ve. La otra vuelve sola, poco a poco.',
    en: 'The same two, seen from far away. The golden one makes more gold around itself, and to do so it uses up the other one, which you cannot see here. The other one comes back by itself, little by little.',
  },
  s1c0: { es: 'Ahora tu dedo es una brocha gorda.', en: 'Now your finger is a wide brush.' },
  s1do0: { es: 'Rellena un buen trozo de dorado.', en: 'Fill a good patch with gold.' },
  s1c0done: {
    es: 'Hecho. El dibujo se ha parado y te espera.',
    en: 'Done. The picture has stopped, and it is waiting for you.',
  },
  s1do0done: {
    es: 'Pinta más, o dale a «siguiente» y míralo a cámara lenta.',
    en: 'Paint more, or press “next” and watch it in slow motion.',
  },
  s1dowatch: { es: 'Míralo a cámara lenta.', en: 'Watch it in slow motion.' },
  s1dowait: { es: 'Espera un momento y mira.', en: 'Wait a moment and watch.' },
  s1c1: {
    es: 'Fíjate en el centro, donde está el anillo: ahí la dorada gasta toda la otra, y se apaga.',
    en: 'Look at the middle, where the ring is: there the gold uses up all of the other one, and goes out.',
  },
  s1c2: {
    es: 'Y ahora en el borde, junto a la línea blanca: ahí aguanta, porque de fuera le sigue llegando la otra.',
    en: 'And now at the rim, beside the white line: there it holds, because the other one keeps coming in from outside.',
  },
  s1c3: {
    es: 'Ahora, a velocidad normal. La dorada vuelve al hueco, pero en rayas, con sitio vacío entre ellas.',
    en: 'Now, at the usual speed. The gold comes back into the gap, but in stripes, with empty room between them.',
  },
  s1k1: {
    es: 'La dorada no puede estar en todas partes: vive de lo que le llega por los lados.',
    en: 'The gold cannot be everywhere: it lives on what reaches it from the sides.',
  },
  s1c4: {
    es: 'Ahora tu dedo es una goma. Lo que borres se cura solo, y no queda igual que antes.',
    en: 'Now your finger is an eraser. What you rub out heals by itself, and it does not end up the way it was.',
  },
  s1do4: { es: 'Frota el dibujo y hazle un buen agujero.', en: 'Rub the pattern and make a good hole in it.' },
  s1do4wait: { es: 'Suelta, y mira cómo se cierra.', en: 'Let go, and watch it close.' },
  s1k2: {
    es: 'Pasa de verdad. En zonas secas de África, Australia y México hay plantas que crecen en rayas, con suelo desnudo entre ellas. Un modelo con solo plantas y agua da esas rayas: las plantas hacen de dorada, y el agua, de la otra.',
    en: 'It happens for real. In dry parts of Africa, Australia and Mexico there are plants that grow in stripes, with bare ground between them. A model with only plants and water gives those stripes: the plants play the gold, and the water, the other one.',
  },
  s1c5: {
    es: 'Hasta ahora la otra se ha extendido casi el doble de rápido que la dorada.',
    en: 'So far, the other one has been spreading almost twice as fast as the gold.',
  },
  s1do5: { es: 'Pulsa el botón y quítale esa ventaja.', en: 'Press the button and take that head start away.' },
  s1c5same: {
    es: 'Las dos se extienden igual de rápido. La dorada se desperdiga tanto que se apaga.',
    en: 'Both spread equally fast. The gold scatters so much that it goes out.',
  },
  s1do5back: {
    es: 'Se ha muerto todo. Devuélvele la ventaja a la otra.',
    en: 'It has all died. Give the other one its head start back.',
  },
  s1c5back: { es: 'Y vuelve a dibujar.', en: 'And it is drawing again.' },
  s1k3: {
    es: 'Este es el truco: la otra tiene que extenderse más rápido que la dorada.',
    en: 'This is the trick: the other one has to spread faster than the gold.',
  },
  s1same: { es: 'las dos igual de rápido', en: 'both equally fast' },
  s1ahead: { es: 'la otra, más rápido', en: 'the other one, faster' },
  s1paint: { es: 'pinta aquí', en: 'paint here' },
  s1middle: { es: 'mira aquí', en: 'watch here' },
  s1slow: { es: 'cámara lenta', en: 'slow motion' },
  s1rub: { es: 'frota aquí', en: 'rub here' },

  /* ---------- Stage 2 · one number ---------- */
  s2h: { es: 'Un solo número', en: 'A single number' },
  s2p1: {
    es: 'Las reglas no las tocamos. Vas a cambiar un número, uno: lo rápido que se apaga la dorada.',
    en: 'We leave the rules alone. You are going to change one number, just one: how fast the gold fades.',
  },
  s2k: {
    es: 'Las mismas reglas, otro número, y otro dibujo.',
    en: 'Same rules, another number, and another pattern.',
  },
  s2c0: {
    es: 'La tira enseña qué dibujo sale con cada número.',
    en: 'The strip shows which pattern each number gives.',
  },
  s2do0: {
    es: 'Arrastra el marco por la tira y mira el fondo.',
    en: 'Drag the frame along the strip and watch the background.',
  },
  s2do1: { es: 'Llévalo a las dos puntas de la tira.', en: 'Take it to both ends of the strip.' },
  s2do1b: { es: 'Llévalo a la otra punta de la tira.', en: 'Take it to the other end of the strip.' },
  s2do2: {
    es: '¿Quieres más mandos? Dale a «⛶ pantalla completa».',
    en: 'Want more controls? Press “⛶ full screen”.',
  },
  s2dofull: { es: 'Mueve los mandos y toca el dibujo.', en: 'Move the controls and tap the picture.' },
  s2holes: {
    es: 'Se apaga despacio: lo dorado lo llena casi todo, y quedan agujeros.',
    en: 'It fades slowly: the gold fills almost everything, and holes are left.',
  },
  s2maze: { es: 'Un laberinto.', en: 'A maze.' },
  s2stripes: { es: 'Rayas sueltas, como gusanos.', en: 'Loose stripes, like worms.' },
  s2dots: {
    es: 'Se apaga rápido: las rayas se rompen, y solo aguantan los lunares.',
    en: 'It fades fast: the stripes break up, and only spots survive.',
  },
  s2slow: { es: '← se apaga despacio', en: '← fades slowly' },
  s2fast: { es: 'se apaga rápido →', en: 'fades fast →' },
  s2knob: { es: 'lo rápido que se apaga la dorada', en: 'how fast the gold fades' },
  s2clear: { es: 'borrar todo', en: 'clear all' },
  s2cempty: { es: 'Vacío.', en: 'Empty.' },
  s2doempty: { es: 'Toca donde quieras: de ahí crece el dibujo.', en: 'Tap anywhere: the pattern grows from there.' },
  s2tap: { es: 'toca aquí', en: 'tap here' },
  s2dead: {
    es: 'Se ha apagado todo. Con estos números la dorada no aguanta, y no vuelve sola.',
    en: 'Everything has gone out. With these numbers the gold cannot hold, and it does not come back by itself.',
  },
  s2dodead: { es: 'Cambia un número y toca, para poner gotas.', en: 'Change a number and tap, to add drops.' },
  s2feed: { es: 'lo rápido que vuelve la otra', en: 'how fast the other one comes back' },
  s2ratio: { es: 'cuánto más se extiende la otra', en: 'how much more the other one spreads' },
  s2size: { es: 'tamaño del dibujo', en: 'size of the pattern' },
  s2speed: { es: 'velocidad', en: 'speed' },
  s2rain: { es: 'lluvia de gotas', en: 'rain of drops' },
  s2look: {
    es: (name) => `aspecto: ${name}`,
    en: (name) => `look: ${name}`,
  },
  s2looks: { es: ['dorado', 'pez', 'cebra', 'dedo'], en: ['gold', 'fish', 'zebra', 'finger'] },
  s2reset: { es: '↺ como al principio', en: '↺ as at the start' },

  /* ---------- Stage 2 · the optional maths (only on the whole screen) ----------
     s2mtN is the title of the step N, s2mcN its caption while the row runs, s2mcNdone once its idea
     has happened; in the last step the caption says what the row shows (s2mc5…). */
  mOptional: { es: 'opcional', en: 'optional' },
  mOpen: { es: '∑ las matemáticas de esto', en: '∑ the maths of this' },
  mClose: { es: 'Cerrar las matemáticas', en: 'Close the maths' },
  s2mhead: { es: 'Matemáticas, opcional', en: 'Maths, optional' },
  s2mrow: {
    es: 'Una fila de casillas del dibujo, vista de lado: cuánto queda de la otra y cuánta dorada hay en cada una',
    en: 'One row of cells of the picture, seen from the side: how much of the other is left and how much gold there is in each',
  },
  s2mu: { es: 'u · la otra', en: 'u · the other' },
  s2mv: { es: 'v · la dorada', en: 'v · the gold' },
  s2mcomma: { es: ',', en: '.' },
  s2magain: { es: '↺ empezar de nuevo', en: '↺ start again' },
  s2mwdu: { es: 'lo que cambia la otra', en: 'how the other changes' },
  s2mwdv: { es: 'lo que cambia la dorada', en: 'how the gold changes' },
  s2mwspread: { es: 'se extiende', en: 'spreads' },
  s2mwuse: { es: 'la gasta la dorada', en: 'the gold uses it up' },
  s2mwmake: { es: 'crece gastando la otra', en: 'grows using up the other' },
  s2mwfeed: { es: 'vuelve sola', en: 'comes back by itself' },
  s2mwfade: { es: 'se apaga', en: 'fades' },
  s2meach: { es: 'en cada paso:', en: 'at every step:' },
  s2ml: { es: 'izq', en: 'left' },
  s2mr: { es: 'der', en: 'right' },
  s2mmean: { es: 'la media de sus dos vecinas', en: 'the mean of its two neighbours' },
  s2mcell: { es: 'la casilla', en: 'the cell' },
  s2mmissing: { es: 'lo que le falta a la otra para estar llena', en: 'what the other lacks to be full' },
  s2malso: { es: 'el mismo de la otra', en: 'the same as the other’s' },
  s2mstrip: { es: 'el número de la tira', en: 'the number of the strip' },
  s2mhas: { es: 'lo que hay', en: 'what there is' },
  s2mDv: { es: 'lo que se extiende la dorada', en: 'how far the gold spreads' },
  s2mH: { es: 'lo alta que es la gota', en: 'how tall the drop is' },

  s2mt0: { es: 'Las dos ecuaciones', en: 'The two equations' },
  s2mc0: {
    es: 'Una fila de casillas del dibujo, vista de lado. La línea azul es u, cuánto queda de la otra (1 es llena); la dorada es v, cuánta dorada hay. Debajo, la fila como se ve en el dibujo. En el medio hay una gota: toca la fila para poner más.',
    en: 'One row of cells of the picture, seen from the side. The blue line is u, how much of the other is left (1 is full); the golden one is v, how much gold there is. Below, the row as the picture shows it. There is a drop in the middle: tap the row to put more.',
  },
  s2mnote0: {
    es: '∂u/∂t es lo que sube u en cada casilla por unidad de tiempo; si es negativo, baja. La ∂ avisa de que u depende del sitio y del tiempo. Cada trozo de la derecha la sube o la baja a su manera: pulsa siguiente para verlos uno a uno.',
    en: '∂u/∂t is how much u goes up in each cell per unit of time; if it is negative, u goes down. The ∂ warns that u depends on the place and on the time. Each piece on the right moves it up or down in its own way: press next to see them one by one.',
  },
  s2mnoteSlow: {
    es: 'La fila va a cámara lenta y solo hace este trozo. Su mando solo la mueve a ella.',
    en: 'The row runs in slow motion and does only this piece. Its slider moves only the row.',
  },

  s2mt1: { es: 'Extenderse: D ∇²', en: 'Spreading: D ∇²' },
  s2mc1start: {
    es: 'Las flechas verdes llevan cada casilla hacia la media de sus dos vecinas. Mira el hueco azul y el bulto dorado.',
    en: 'The green arrows take each cell towards the mean of its two neighbours. Watch the blue hollow and the golden bump.',
  },
  s2mc1u: {
    es: (du, dv) => `El hueco azul se aplana más deprisa que el bulto dorado: la otra se extiende más, Dᵤ = ${du} y Dᵥ = ${dv}.`,
    en: (du, dv) => `The blue hollow flattens faster than the golden bump: the other one spreads more, Dᵤ = ${du} and Dᵥ = ${dv}.`,
  },
  s2mc1same: {
    es: (du, dv) => `El hueco azul y el bulto dorado se aplanan casi igual de deprisa: Dᵥ = ${dv} está cerca de Dᵤ = ${du}.`,
    en: (du, dv) => `The blue hollow and the golden bump flatten almost equally fast: Dᵥ = ${dv} is close to Dᵤ = ${du}.`,
  },
  s2mc1done: {
    es: 'Cuanto más plana, más cortas las flechas, y más despacio cambia: sin diferencias con las vecinas, nada se mueve. Mueve Dᵥ y mira otra vez: cuanto mayor, más deprisa se aplana la dorada.',
    en: 'The flatter it gets, the shorter the arrows, and the more slowly it changes: with no difference from the neighbours, nothing moves. Move Dᵥ and watch again: the larger it is, the faster the gold flattens.',
  },

  s2mt2: { es: 'La dorada hace más dorada: u v²', en: 'Gold makes more gold: u v²' },
  s2mc2: {
    es: 'Las flechas rosas suben la dorada y bajan la otra, siempre lo mismo: lo que gana una lo pierde la otra. Hace falta de las dos: donde v = 0 o u = 0, u v² = 0.',
    en: 'The pink arrows raise the gold and lower the other, always by the same amount: what one gains the other loses. It takes both: where v = 0 or u = 0, u v² = 0.',
  },
  s2mc2done: {
    es: 'Se para donde ya no queda otra (u = 0). Baja la gota con el mando: con poca dorada tarda mucho más, porque v² de un número pequeño es mucho más pequeño.',
    en: 'It stops where none of the other is left (u = 0). Lower the drop with the slider: with little gold it takes much longer, because v² of a small number is much smaller.',
  },

  s2mt3: { es: 'La otra vuelve sola: F (1 − u)', en: 'The other comes back by itself: F (1 − u)' },
  s2mc3: {
    es: 'Las flechas azules rellenan el hueco de la otra sin mirar a las vecinas: más deprisa en el fondo, donde más le falta, y cada vez más despacio cerca de 1.',
    en: 'The blue arrows fill the hollow of the other without looking at the neighbours: fastest at the bottom, where it lacks the most, and ever more slowly near 1.',
  },
  s2mc3done: {
    es: 'Llena otra vez: con u = 1 ya no le falta nada, y este trozo vale 0. Mueve F y mira otra vez.',
    en: 'Full again: at u = 1 it lacks nothing, and this piece is 0. Move F and watch again.',
  },

  s2mt4: { es: 'La dorada se apaga: (F + k) v', en: 'The gold fades: (F + k) v' },
  s2mc4: {
    es: 'Las flechas grises bajan la dorada en todas partes, más donde hay más: cada casilla pierde (F + k) veces lo que tiene. Por eso la gota baja sin cambiar de forma.',
    en: 'The grey arrows lower the gold everywhere, more where there is more: each cell loses (F + k) times what it has. That is why the drop shrinks without changing its shape.',
  },
  s2mc4done: {
    es: 'Casi apagada: cuanto menos queda, más despacio baja. Mueve k y mira otra vez.',
    en: 'Nearly gone: the less is left, the more slowly it goes down. Move k and watch again.',
  },
  s2mnote4: {
    es: 'F también está aquí: en el modelo, lo que hace volver a la otra se lleva a la vez un poco de las dos. La fila va a cámara lenta y solo hace este trozo; su mando solo la mueve a ella.',
    en: 'F is here too: in the model, what brings the other back also carries a little of both away. The row runs in slow motion and does only this piece; its slider moves only the row.',
  },

  s2mt5: { es: 'Todo a la vez', en: 'All at once' },
  s2mc5start: {
    es: 'Todos los trozos a la vez, con los números del dibujo de detrás. Mira qué hace la gota.',
    en: 'All the pieces at once, with the numbers of the picture behind. Watch what the drop does.',
  },
  s2mc5split: {
    es: 'La gota se ha partido. Toca la fila para poner otra, o cambia un número: con unos se parte una y otra vez, con otros se apaga.',
    en: 'The drop has split. Tap the row to put another, or change a number: with some it splits again and again, with others it dies out.',
  },
  s2mc5wide: {
    es: 'La mancha dorada se ensancha sin partirse. Cambia un número, o empieza de nuevo.',
    en: 'The golden patch widens without splitting. Change a number, or start again.',
  },
  s2mc5full: {
    es: 'Dorado casi por todas partes. Cambia un número, o empieza de nuevo.',
    en: 'Gold nearly everywhere. Change a number, or start again.',
  },
  s2mc5dead: {
    es: 'Se ha apagado: con estos números, en esta fila la dorada pierde más de lo que gana. Cambia un número y empieza de nuevo.',
    en: 'It has died out: with these numbers, on this row the gold loses more than it gains. Change a number and start again.',
  },
  s2mc5still: {
    es: 'La gota aguanta sin partirse. Toca la fila para poner otra, o cambia un número.',
    en: 'The drop holds on without splitting. Tap the row to put another, or change a number.',
  },
  s2mnote5: {
    es: 'El dibujo de detrás hace estas mismas cuentas en un plano, con ocho vecinas por casilla: estos tres mandos también lo mueven.',
    en: 'The picture behind does these same sums on a plane, with eight neighbours per cell: these three sliders move it too.',
  },

  /* ---------- Stage m · the map ---------- */
  smh: { es: 'El mapa de todos los dibujos', en: 'The map of every pattern' },
  smp1: {
    es: '¿Y si movemos dos números? Hacia la derecha, la dorada se apaga más rápido. Hacia arriba, la otra vuelve más rápido.',
    en: 'What if we move two numbers? To the right, the gold fades faster. Upwards, the other one comes back faster.',
  },
  smsee0: {
    es: 'Cada punto de este mapa es un dibujo distinto, y el fondo enseña el del punto marcado.',
    en: 'Every point of this map is a different pattern, and the background shows the one at the marked point.',
  },
  smdo0: { es: 'Arrastra el punto por el mapa.', en: 'Drag the point over the map.' },
  smdo1: {
    es: 'Busca un sitio donde el dibujo no se esté quieto.',
    en: 'Look for a place where the pattern will not keep still.',
  },
  smdo2: { es: 'Prueba también alguno de los cuatro botones.', en: 'Try any of the four buttons too.' },
  smn: {
    es: 'Aquí no sobrevive nada: la dorada cae y se apaga.',
    en: 'Nothing survives here: the gold falls and goes out.',
  },
  smf: { es: 'Aquí la dorada gana y lo llena todo.', en: 'Here the gold wins and fills everything.' },
  sms: {
    es: 'Aquí sale un dibujo, y acaba por quedarse quieto.',
    en: 'Here a pattern grows, and in the end it settles.',
  },
  smm: { es: 'Aquí el dibujo no se queda quieto nunca.', en: 'Here the pattern never settles.' },
  smseedivide: {
    es: 'Fíjate en un lunar: engorda, se estira y se parte en dos, como una célula.',
    en: 'Look at one spot: it fattens, stretches and splits in two, like a cell.',
  },
  smseebubbles: {
    es: 'Burbujas que crecen hasta chocar, y entre ellas queda una pared.',
    en: 'Bubbles that grow until they bump into each other, and a wall is left between them.',
  },
  smk: {
    es: 'Los dibujos viven en la frontera entre llenarlo todo y desaparecer.',
    en: 'Patterns live on the border between filling everything and vanishing.',
  },
  smleft: { es: '← se apaga despacio', en: '← fades slowly' },
  smright: { es: 'se apaga rápido →', en: 'fades fast →' },
  smpad: { es: 'mapa: las flechas mueven el punto', en: 'map: the arrow keys move the point' },
  smdivide: { es: 'se dividen', en: 'dividing' },
  smmaze: { es: 'laberinto', en: 'maze' },
  smbubbles: { es: 'burbujas', en: 'bubbles' },
  smrestless: { es: 'no para', en: 'restless' },

  /* ---------- Stage 3 · animals ---------- */
  s3h: { es: '¿Y los animales?', en: 'And animals?' },
  s3p1: {
    es: 'En 1952, Alan Turing propuso que dos sustancias que reaccionan y se extienden podrían formar manchas y rayas.',
    en: 'In 1952, Alan Turing proposed that two substances that react and spread could form spots and stripes.',
  },
  s3fish: { es: 'pez ángel', en: 'angelfish' },
  s3zebra: { es: 'cebra', en: 'zebra' },
  s3cheetah: { es: 'guepardo', en: 'cheetah' },
  s3giraffe: { es: 'jirafa', en: 'giraffe' },
  s3finger: { es: 'tu dedo', en: 'your finger' },
  s3again: { es: '↻ otra vez', en: '↻ again' },
  s3grow: { es: 'que crezca', en: 'make it grow' },
  s3dowait: { es: 'Espera a que se llene.', en: 'Wait until it fills up.' },
  s3dowatch: { es: 'Fíjate en los huecos entre las rayas.', en: 'Look at the gaps between the stripes.' },
  s3doother: { es: 'Prueba otro animal, o «seguir ↓».', en: 'Try another animal, or “go on ↓”.' },
  s3seefish: { es: 'Un pez ángel pequeñito, todavía sin rayas.', en: 'A tiny angelfish, still without stripes.' },
  s3dofish: { es: 'Pasa el dedo por la cabeza, de arriba abajo.', en: 'Run your finger down its head.' },
  s3cfish: { es: 'Las rayas se van buscando sitio ellas solas.', en: 'The stripes find their own room.' },
  s3dogrow: { es: 'Dale a «que crezca».', en: 'Press “make it grow”.' },
  s3k: {
    es: 'Ojo, esto es un modelo de juguete. La idea de Turing es una hipótesis, con apoyo experimental en algunos casos.',
    en: 'Careful, this is a toy model. Turing’s idea is a hypothesis, with experimental support in some cases.',
  },
  s3cgrowing: { es: 'El pez crece, y las rayas se separan.', en: 'The fish grows, and the stripes move apart.' },
  s3cgrown: {
    es: 'Mide el doble. Y mira: salen rayas nuevas, hasta que están tan juntas como antes.',
    en: 'It is twice as long. And look: new stripes appear, until they are as close together as before.',
  },
  s3kgrown: {
    es: 'Kondo y Asai lo vieron en 1995 en un pariente de este pez: al crecer de 2 a 4 cm, le salen rayas nuevas entre las viejas.',
    en: 'Kondo and Asai saw it in 1995 in a relative of this fish: growing from 2 to 4 cm, it gets new stripes between the old ones.',
  },
  s3seezebra: { es: 'Una cebra en blanco.', en: 'A blank zebra.' },
  s3dozebra: {
    es: 'Pasa el dedo por el lomo, de la cabeza a la cola.',
    en: 'Run your finger along its back, from head to tail.',
  },
  s3czebra: { es: 'Rayas de cebra, sin que nadie las pinte.', en: 'Zebra stripes, with nobody painting them.' },
  s3kzebra: {
    es: 'En la cebra de verdad, cómo se forman las rayas sigue sin estar claro.',
    en: 'In real zebras, how the stripes form is still unclear.',
  },
  s3seefinger: { es: 'La yema de un dedo, sin huella.', en: 'A fingertip, with no print.' },
  s3dofinger: { es: 'Toca la yema.', en: 'Tap the fingertip.' },
  s3cfinger: { es: 'Una huella que no tiene nadie.', en: 'A fingerprint that nobody has.' },
  s3kfinger: {
    es: 'Es el modelo dibujado sobre una yema, no una simulación de tu piel.',
    en: 'It is the model drawn on a fingertip, not a simulation of your skin.',
  },
  s3seecheetah: { es: 'Un guepardo sin manchas.', en: 'A cheetah with no spots.' },
  s3docheetah: {
    es: 'Tócalo, y le caerán gotitas por todo el cuerpo.',
    en: 'Tap it, and little drops will fall all over its body.',
  },
  s3c0: {
    es: 'Con estos números, cada gota se queda en una mancha redonda.',
    en: 'With these numbers, each drop stays a round spot.',
  },
  s3k0: {
    es: 'Es la misma ecuación de siempre, solo que con otros números.',
    en: 'It is the same equation as ever, only with other numbers.',
  },
  s3c1: {
    es: 'Mira la cola: ahí no hay manchas, hay anillos.',
    en: 'Look at the tail: there are no spots there, but rings.',
  },
  s3k1: {
    es: 'La misma ecuación y los mismos números en todo el guepardo. Lo único que cambia es lo ancha que es cada parte.',
    en: 'The same equation and the same numbers all over the cheetah. The only thing that changes is how wide each part is.',
  },
  s3c2: {
    es: (count) => `Este círculo es, más o menos, el sitio de una mancha. En el pecho caben ${count}, una encima de otra.`,
    en: (count) => `This circle is, more or less, the room of one spot. ${count} fit on the chest, one above another.`,
  },
  s3k2: {
    es: 'Cada mancha necesita su sitio. En el pecho hay de sobra.',
    en: 'Each spot needs its own room. On the chest there is plenty.',
  },
  s3c3: {
    es: (width) => `La cola es más estrecha: mide ${width} círculos de ancho.`,
    en: (width) => `The tail is narrower: it is ${width} circles wide.`,
  },
  s3k3: {
    es: 'Ahí una mancha toca los dos bordes y se estira de lado a lado: queda una banda. Una tras otra, son anillos.',
    en: 'There a spot touches both edges and stretches from side to side: it becomes a band. One after another, they are rings.',
  },
  s3c4: {
    es: 'Los guepardos de verdad también tienen manchas en el cuerpo y rayas en parte de la cola.',
    en: 'Real cheetahs also have spots on the body and stripes on part of the tail.',
  },
  s3k4: {
    es: 'El matemático James Murray propuso en 1988 que es por esto: estas ecuaciones dan manchas donde hay sitio, y rayas donde es estrecho.',
    en: 'In 1988 the mathematician James Murray proposed that this is why: these equations give spots where there is room, and stripes where it is narrow.',
  },
  s3c5: {
    es: 'Lo estrecho vuelve rayas las manchas, nunca al revés. Y la cola nunca es más ancha que el cuerpo.',
    en: 'Narrowness turns spots into stripes, never the other way round. And the tail is never wider than the body.',
  },
  s3k5: {
    es: 'De ahí sacó Murray una predicción: un animal con manchas puede tener la cola con rayas, pero uno con rayas no puede tener la cola con manchas.',
    en: 'From this Murray made a prediction: a spotted animal can have a striped tail, but a striped one cannot have a spotted tail.',
  },
  s3seegiraffe: {
    es: 'Una jirafa en blanco. La misma ecuación, con otros números.',
    en: 'A blank giraffe. The same equation, with other numbers.',
  },
  s3dogiraffe: {
    es: 'Tócala, y le caerán gotitas por todo el cuerpo.',
    en: 'Tap it, and little drops will fall all over its body.',
  },
  s3c6: {
    es: 'Cada gotita se extiende como una mancha de aceite. Cuando dos se encuentran, se paran y dejan una raya fina.',
    en: 'Each little drop spreads out like an oil stain. When two meet, they stop and leave a thin line.',
  },
  s3k6: {
    es: 'Sale una red, con una mancha por gotita. La pintamos como una jirafa, pero esto no dice cómo se forman las de una jirafa de verdad.',
    en: 'A net comes out, with one patch per drop. We paint it like a giraffe, but this does not say how a real giraffe’s patches form.',
  },
  s3c7: {
    es: 'El mando lleva los números del guepardo a los de la jirafa.',
    en: 'The slider takes the numbers of the cheetah to those of the giraffe.',
  },
  s3do7: {
    es: 'Muévelo y suéltalo: el dibujo vuelve a crecer.',
    en: 'Move it and let go: the pattern grows again.',
  },
  s3k7: {
    es: 'Las reglas no cambian nunca. Solo los números.',
    en: 'The rules never change. Only the numbers do.',
  },
  s3knob: {
    es: 'del guepardo a la jirafa: los números del modelo',
    en: 'from the cheetah to the giraffe: the numbers of the model',
  },
  s3look: { es: 'mira aquí', en: 'look here' },
  s3room: { es: 'el sitio de una mancha', en: 'the room of one spot' },
  s3stroke: { es: 'pasa el dedo', en: 'run your finger' },
  s3tap: { es: 'toca aquí', en: 'tap here' },

  /* ---------- Stage n · your name ---------- */
  snh: { es: 'Ahora, tu nombre', en: 'Now, your name' },
  snp1: { es: 'Le vale cualquier silueta. Las letras, también.', en: 'Any outline will do. Letters too.' },
  snfirst: { es: 'hola', en: 'hello' },
  snsee0: {
    es: 'La palabra se rellena sola, desde unas pocas gotas.',
    en: 'The word fills up by itself, from a few drops.',
  },
  sndo0: { es: 'Escribe tu nombre en la casilla.', en: 'Type your name in the box.' },
  snsee1: {
    es: 'Las gotas caen cada vez en un sitio distinto.',
    en: 'The drops fall in a different place every time.',
  },
  sndo1: {
    es: 'Cámbiale el dibujo o el color, y guárdatelo.',
    en: 'Change its pattern or its colour, and keep it.',
  },
  snk: {
    es: 'Puedes escribirlo cien veces, y saldrán cien dibujos distintos.',
    en: 'Write it a hundred times, and you will get a hundred different patterns.',
  },
  snname: { es: 'tu nombre', en: 'your name' },
  snsave: { es: 'guardar', en: 'save' },
  snpattern: { es: 'otro dibujo', en: 'pattern' },
  sncolour: { es: 'otro color', en: 'colour' },

  /* ---------- Stage 4 · waves ---------- */
  s4h: { es: 'Ondas que se enroscan', en: 'Waves that curl up' },
  s4p1: {
    es: 'Otras reglas: las de la ola de un estadio. Cada punto se levanta cuando se levanta el de al lado, y se sienta. El que se acaba de sentar no se levanta enseguida: es la franja violeta que va detrás de la onda.',
    en: 'Other rules: those of the wave in a stadium. Each point stands up when the one beside it stands up, and sits down. One that has just sat down does not stand up at once: that is the violet band behind the wave.',
  },
  s4k: {
    es: 'Hay una mezcla de líquidos que hace ondas como estas: los químicos la llaman reacción de Belousov y Zhabotinski.',
    en: 'There is a mixture of liquids that makes waves like these: chemists call it the Belousov–Zhabotinsky reaction.',
  },
  s4c0: { es: 'Cada toque es una chispa.', en: 'Every tap is a spark.' },
  s4do0: { es: 'Toca el dibujo.', en: 'Tap the picture.' },
  s4c1: {
    es: 'La chispa se hace anillo, y el anillo corre hacia fuera.',
    en: 'The spark becomes a ring, and the ring runs outwards.',
  },
  s4do1: { es: 'Córtalo: cruza un anillo con el dedo.', en: 'Cut it: draw your finger across a ring.' },
  s4c1b: { es: 'Has dejado puntas sueltas.', en: 'You have left loose ends.' },
  s4dowatch: { es: 'Mira lo que hacen.', en: 'Watch what they do.' },
  s4c2: {
    es: 'Una punta suelta se enrosca, y la espiral no para de girar. Cuando dos ondas chocan, se apagan las dos.',
    en: 'A loose end curls up, and the spiral keeps turning. When two waves meet, both go out.',
  },
  s4c3: {
    es: 'Tu corazón es un músculo, y sus células hacen lo mismo que estas casillas.',
    en: 'Your heart is a muscle, and its cells do the same as these.',
  },
  s4k1: {
    es: 'Cada célula se dispara, descansa un momento y dispara a sus vecinas.',
    en: 'Each cell fires, rests for a moment and fires its neighbours.',
  },
  s4c4: {
    es: 'El punto de arriba da una chispa a ritmo fijo. Cada chispa es un latido: un anillo que cruza el corazón y se apaga en el borde.',
    en: 'The point at the top gives a spark at a steady pace. Each spark is a beat: a ring that crosses the heart and goes out at the edge.',
  },
  s4dobeat: { es: 'Mira un par de latidos.', en: 'Watch a couple of beats.' },
  s4c5: { es: 'Ahora algo sale mal.', en: 'Now something goes wrong.' },
  s4c6: {
    es: 'La espiral da vueltas más deprisa que el latido y le quita el sitio. Ahora manda ella, no el punto de arriba.',
    en: 'The spiral turns faster than the beat and takes its place. Now the spiral is in charge, not the point at the top.',
  },
  s4c7: { es: 'Hace falta una espiral para poder pararla.', en: 'It takes a spiral to be able to stop one.' },
  s4c8: {
    es: 'Una descarga hace disparar a la vez todas las células del corazón.',
    en: 'A shock fires every cell of the heart at once.',
  },
  s4doshock: { es: 'Dale a «⚡ desfibrilar».', en: 'Press “⚡ defibrillate”.' },
  s4c9: {
    es: 'Se dispararon todas a la vez, y descansan todas a la vez: la espiral no encuentra a quién disparar, y se apaga. Vuelve el latido.',
    en: 'They all fired at once, and they all rest at once: the spiral finds nobody to fire, and it goes out. The beat comes back.',
  },
  s4k2: {
    es: 'En 1992 se grabaron espirales así en músculo de corazón. Daban una vuelta cada 0,18 segundos, de 3 a 5 veces más deprisa que un latido normal.',
    en: 'In 1992, spirals like this were filmed in heart muscle. They turned once every 0.18 seconds, 3 to 5 times faster than a normal heartbeat.',
  },
  s4k2b: {
    es: 'Quienes las grabaron proponen que pueden causar dos de los fallos del ritmo más peligrosos: la taquicardia y la fibrilación ventriculares.',
    en: 'Those who filmed them suggest they can cause two of the most dangerous faults of the heart’s rhythm: ventricular tachycardia and ventricular fibrillation.',
  },
  s4doleave: { es: 'Dale a «✕ salir» para seguir.', en: 'Press “✕ exit” to go on.' },
  s4k3: {
    es: 'Una descarga eléctrica de verdad hace algo parecido. En 1975 pararon la fibrilación en corazones de perro haciendo disparar a la vez una parte suficientemente grande del músculo.',
    en: 'A real electric shock does something similar. In 1975, fibrillation was stopped in dogs’ hearts by firing a large enough part of the muscle at once.',
  },
  s4tap: { es: 'toca aquí', en: 'tap here' },
  s4oncut: { es: 'corta por aquí', en: 'cut here' },
  s4again: { es: '↻ otra vez', en: '↻ again' },
  s4shock: { es: '⚡ desfibrilar', en: '⚡ defibrillate' },

  /* ---------- Stage 5 · a snow crystal ---------- */
  s5h: { es: 'Un copo, seis brazos', en: 'One snowflake, six arms' },
  s5p1: {
    es: 'Un copo empieza siendo un hielo diminuto. El vapor del aire se extiende, llega al hielo y se queda pegado.',
    en: 'A snowflake starts as a tiny piece of ice. The vapour in the air spreads, reaches the ice and sticks to it.',
  },
  s5k: {
    es: 'Nadie coordina los seis brazos. Salen iguales porque a los seis les pasa lo mismo.',
    en: 'Nobody coordinates the six arms. They come out alike because the same thing happens to all six.',
  },
  s5see0: { es: 'Está creciendo ahora mismo.', en: 'It is growing right now.' },
  s5do0: { es: 'Mueve la barra y cámbiale el aire.', en: 'Move the slider and change its air.' },
  s5see1: {
    es: 'El color dice en qué aire se formó cada parte: azul, seco; violeta, húmedo.',
    en: 'The colour tells which air each part formed in: blue for dry, violet for damp.',
  },
  s5do1: { es: 'Cámbialo otra vez, antes de que acabe de crecer.', en: 'Change it again, before it stops growing.' },
  s5see2: {
    es: 'Este copo es la historia del aire que le has puesto, del centro a las puntas.',
    en: 'This snowflake is the story of the air you gave it, from the middle to the tips.',
  },
  s5do2: { es: 'Haz otro distinto, o dale a «seguir ↓».', en: 'Make a different one, or press “go on ↓”.' },
  s5see3: {
    es: 'Ha crecido entero en el mismo aire.',
    en: 'It has grown all the way in the same air.',
  },
  s5do3: {
    es: 'Haz «otro copo», y mueve la barra mientras crece.',
    en: 'Make “another one”, and move the slider while it grows.',
  },
  s5dry: { es: 'aire seco', en: 'dry air' },
  s5damp: { es: 'húmedo', en: 'damp' },
  s5knob: { es: 'humedad del aire', en: 'dampness of the air' },
  s5again: { es: '↻ otro copo', en: '↻ another one' },

  /* ---------- Stage 5b · from the snowflake to the lightning ---------- */
  s5bh: { es: 'Del copo al rayo', en: 'From snowflake to lightning' },
  s5bp1: {
    es: 'El copo crecía por donde antes le llegaba el vapor: por las puntas. Una chispa eléctrica crece igual, solo que lo que le llega no es vapor, es el tirón de la electricidad.',
    en: 'The snowflake grew where the vapour reached it first: at the tips. An electric spark grows the same way, only that what reaches it is not vapour, it is the pull of electricity.',
  },
  s5bc0: {
    es: 'La chispa crece hasta llegar al borde del círculo.',
    en: 'The spark grows until it reaches the rim of the circle.',
  },
  s5bdo0: { es: 'Toca dentro del círculo.', en: 'Tap inside the circle.' },
  s5bdowatch: { es: 'Mira por dónde crece.', en: 'Watch where it grows.' },
  s5bdo4: { es: 'Mueve la barra.', en: 'Move the slider.' },
  s5bdo4tap: { es: 'Ahora toca el círculo y compara.', en: 'Now tap the circle and compare.' },
  s5bc1: {
    es: 'La chispa vale 0 y el borde vale 1. Cada casilla de en medio vale la media de sus cuatro vecinas, la misma cuenta que repartía el vapor en el copo.',
    en: 'The spark is worth 0 and the rim is worth 1. Every cell in between is worth the average of its four neighbours, the same sum that spread the vapour in the snowflake.',
  },
  s5bk1: { es: 'casilla = (arriba + abajo + izquierda + derecha) ÷ 4', en: 'cell = (up + down + left + right) ÷ 4' },
  s5bc2: {
    es: 'Junto a una punta, que asoma hacia el borde, el número es más alto. Las casillas que brillan en coral son las que más tiran.',
    en: 'Next to a tip, which sticks out towards the rim, the number is higher. The cells that glow coral are the ones pulled hardest.',
  },
  s5bk2: {
    es: 'Como el vapor en el copo: lo que la hace crecer llega antes a las puntas.',
    en: 'Like the vapour in the snowflake: what makes it grow reaches the tips first.',
  },
  s5bc3: {
    es: 'El copo crecía por todo el borde a la vez. La chispa crece casilla a casilla, por sorteo: cada una tiene tantas papeletas como su número. Toca otra vez, y saldrá distinta.',
    en: 'The snowflake grew along its whole edge at once. The spark grows one cell at a time, by lottery: each has as many tickets as its number. Tap again, and it comes out different.',
  },
  s5bc3first: {
    es: 'El copo crecía por todo el borde a la vez. La chispa crece casilla a casilla, por sorteo: cada una tiene tantas papeletas como su número.',
    en: 'The snowflake grew along its whole edge at once. The spark grows one cell at a time, by lottery: each has as many tickets as its number.',
  },
  s5bk3: {
    es: 'Una casilla con el doble de número tiene el doble de papeletas, pero no gana siempre. Por eso salen ramas.',
    en: 'A cell with twice the number has twice the tickets, but it does not always win. That is why branches appear.',
  },
  s5bc4: {
    es: 'La barra cambia cuánto cuenta el número en el sorteo. Con η = 0, nada: una mancha redonda. Con η = 1, ramas. Con más, casi líneas.',
    en: 'The slider changes how much the number counts in the lottery. With η = 0, not at all: a round blot. With η = 1, branches. With more, almost lines.',
  },
  s5bk4: { es: 'papeletas = número elevado a η', en: 'tickets = number to the power η' },
  s5bc5: {
    es: 'Esta regla la propusieron Niemeyer, Pietronero y Wiesmann en 1984, y la compararon con descargas de verdad sobre una placa. Las ramas recuerdan a las de un rayo.',
    en: 'Niemeyer, Pietronero and Wiesmann proposed this rule in 1984, and compared it with real discharges on a plate. The branches recall those of lightning.',
  },
  s5bk5: {
    es: 'Un copo y una chispa no se parecen en nada, pero crecen con la misma regla: por donde antes les llega lo que las alimenta.',
    en: 'A snowflake and a spark have nothing in common, yet they grow by the same rule: where what feeds them arrives first.',
  },
  s5btap: { es: 'toca aquí', en: 'tap here' },
  s5bblot: { es: 'mancha', en: 'blot' },
  s5blines: { es: 'líneas', en: 'lines' },
  s5bknob: { es: 'cuánto cuenta el número en el sorteo (η)', en: 'how much the number counts in the lottery (η)' },

  /* ---------- Stage 6 · a slime mould ---------- */
  s6h: { es: 'Un moho que hace caminos', en: 'A mould that builds roads' },
  s6p1: {
    es: 'Se llama moho mucilaginoso, y es una sola célula, enorme, que se extiende buscando comida. No tiene cerebro.',
    en: 'It is called a slime mould, and it is one single, huge cell that spreads out looking for food. It has no brain.',
  },
  s6k: {
    es: 'En 2010 lo hicieron con un moho de verdad: avena donde están las ciudades de alrededor de Tokio. Las unió con una red comparable a la del tren.',
    en: 'In 2010 it was done with a real mould: oats where the cities around Tokyo are. It joined them with a network comparable to the railway.',
  },
  s6krule: {
    es: 'Esto es un modelo: cada puntito solo sigue el rastro de los otros y el olor de la avena.',
    en: 'This is a model: each little dot only follows the trail of the others and the smell of the oats.',
  },
  s6k2: {
    es: 'El moho no sabe de trenes: solo sigue su propio rastro y el olor de la avena.',
    en: 'The mould knows nothing of trains: it only follows its own trail and the smell of the oats.',
  },
  s6c0: {
    es: 'El moho lo cubre todo con una red, a ver qué encuentra.',
    en: 'The mould covers everything with a web, to see what it finds.',
  },
  s6do0: {
    es: 'Toca en varios sitios y déjale copos de avena.',
    en: 'Tap in several places and leave it oat flakes.',
  },
  s6c1: { es: 'Ya huele la avena.', en: 'It can smell the oats.' },
  s6do1: { es: 'Déjale más, bien repartidos.', en: 'Leave it more, well spread out.' },
  s6dowait: { es: 'Espera, y mira qué caminos se quedan.', en: 'Wait, and see which roads stay.' },
  s6c2: {
    es: 'Los caminos que usa se quedan, y los demás desaparecen.',
    en: 'The roads it uses stay, and the others disappear.',
  },
  s6dotokyo: { es: 'Dale a «Tokio», o a «siguiente» para ir a España.', en: 'Press “Tokyo”, or “next” to go to Spain.' },
  s6tokyo: { es: 'Tokio', en: 'Tokyo' },
  s6ctokyo: {
    es: 'Cada copo está en una ciudad de alrededor de Tokio. El moho las está uniendo.',
    en: 'Each flake is at a city around Tokyo. The mould is joining them up.',
  },
  s6ctokyodone: {
    es: 'Esta es la red que le ha salido a este moho.',
    en: 'This is the network that this mould came up with.',
  },
  s6c3: {
    es: 'Las líneas violeta son las de tren principales.',
    en: 'The violet lines are the main railway lines.',
  },
  s6domap: {
    es: 'Pon avena en el mapa, en las ciudades por ejemplo.',
    en: 'Put oats on the map, on the cities for example.',
  },
  s6c5: {
    es: 'Se queda con los caminos que usa. Puedes poner más avena cuando quieras.',
    en: 'It keeps the roads it uses. You can add more oats whenever you like.',
  },
  s6c6: {
    es: 'Compara sus caminos con las líneas violeta, las del tren.',
    en: 'Compare its roads with the violet lines, the railway.',
  },
  s6do1next: { es: 'Dale a «siguiente»: ahora, con montañas.', en: 'Press “next”: now, with mountains.' },
  s6tap: { es: 'toca aquí', en: 'tap here' },
  s6again: { es: '↻ otra vez', en: '↻ again' },
  s6es: { es: 'España', en: 'Spain' },
  s6nl: { es: 'Países Bajos', en: 'Netherlands' },
  s6compare: { es: 'sin montañas', en: 'without mountains' },
  s6c7: {
    es: 'El mismo mapa, con el relieve: cuanto más claro, más alto.',
    en: 'The same map, with its relief: the lighter, the higher.',
  },
  s6c7g: {
    es: 'El mismo mapa, con el relieve: cuanto más claro, más alto. En verde, la red que hizo antes el moho.',
    en: 'The same map, with its relief: the lighter, the higher. In green, the network the mould made before.',
  },
  s6k4: {
    es: 'Los datos tienen un punto cada 18 km y están suavizados, así que las cumbres salen más bajas de lo que son.',
    en: 'The data have one point every 18 km and are smoothed, so the peaks come out lower than they are.',
  },
  s6c8: {
    es: 'Subir alarga el camino. Si en el mapa avanzas 4 metros y a la vez subes 3, en realidad andas 5: √(4² + 3²) = 5.',
    en: 'Climbing makes the road longer. If on the map you move 4 metres and climb 3 at the same time, you really walk 5: √(4² + 3²) = 5.',
  },
  s6k3: {
    es: 'Lo que alarga el camino es la cuesta, no la altura: por una meseta alta y llana se anda igual que junto al mar.',
    en: 'What makes a road longer is the slope, not the height: on a high, flat plateau you walk just as on the coast.',
  },
  s6c9: {
    es: 'El mismo moho, ahora con montañas: en una cuesta, cada puntito avanza menos en el mapa.',
    en: 'The same mould, now with mountains: on a slope, each little dot moves less on the map.',
  },
  s6k5: {
    es: 'Cada puntito anda lo mismo en cada paso, pero medido sobre el terreno. Para que se note, aquí las montañas son 60 veces más altas.',
    en: 'Each little dot walks the same at every step, but measured over the ground. To make it show, here the mountains are 60 times taller.',
  },
  s6docompare: { es: 'Dale a «sin montañas» y compara.', en: 'Press “without mountains” and compare.' },
  s6c10: {
    es: 'En verde, la red sin montañas. Mira dónde no coinciden: con ellas, el moho tiende a pasar por menos cuestas.',
    en: 'In green, the network without mountains. Look where they differ: with them, the mould tends to go over fewer slopes.',
  },
  s6donl: {
    es: 'Prueba con los Países Bajos, casi llanos.',
    en: 'Try the Netherlands, which are almost flat.',
  },
  s6c10nl: {
    es: 'En verde, la red sin montañas. Lo que cambia es azar: no hay dos mohos iguales.',
    en: 'In green, the network without mountains. What changes is chance: no two moulds are the same.',
  },
  s6k3nl: {
    es: 'Los Países Bajos son casi llanos: aun 60 veces más altas, sus cuestas apenas alargan los caminos.',
    en: 'The Netherlands are almost flat: even 60 times taller, their slopes hardly make the roads longer.',
  },

  /* ---------- Stage 7 · the end ---------- */
  s7h: { es: 'Gracias por mirar', en: 'Thanks for looking' },
  s7last: {
    es: 'Extenderse y reaccionar, nada más. Nadie lleva el lápiz, y aun así sale un dibujo.',
    en: 'Spreading and reacting, nothing else. Nobody holds the pencil, and still a drawing comes out.',
  },
  s7more: { es: 'De dónde sale todo esto', en: 'Where all this comes from' },
  s7p1: {
    es: 'El modelo de los dibujos es el de Gray y Scott, y las bolitas son una versión para verlo de cerca; el de las ondas, el de Barkley; el del copo, el de Reiter; el de la chispa, el de Niemeyer, Pietronero y Wiesmann; y el del moho parte del de Jones. Las siluetas son de PhyloPic, con licencia CC0 1.0: la del pez ángel, subida por perevolotsky; la de la cebra, subida por Lisa Nicvert. La yema del dedo, el guepardo y la jirafa están dibujados para esta página. Los mapas de España y de los Países Bajos, sus líneas de tren y sus ciudades son de Natural Earth, de dominio público. El relieve es de ETOPO1 (NOAA), de dominio público, en la versión de Fatiando a Terra (L. Uieda), con licencia CC BY 4.0.',
    en: 'The model of the patterns is the one by Gray and Scott, and the little balls are a version for seeing it up close; the waves, Barkley’s; the snow crystal, Reiter’s; the spark, that of Niemeyer, Pietronero and Wiesmann; and the slime mould starts from Jones’s. The silhouettes are from PhyloPic, licence CC0 1.0: the angelfish, uploaded by perevolotsky; the zebra, uploaded by Lisa Nicvert. The fingertip, the cheetah and the giraffe are drawn for this page. The maps of Spain and of the Netherlands, their railway lines and their cities are from Natural Earth, in the public domain. The relief is from ETOPO1 (NOAA), in the public domain, in the version of Fatiando a Terra (L. Uieda), licence CC BY 4.0.',
  },
  s7p2: {
    es: 'Para saber más: Turing (1952) · Lengyel y Epstein (1991) · Pearson (1993) · Klausmeier (1999) · Perales-Graván y Lahoz-Beltra (2004) · Murray (1988) · Kondo y Asai (1995) · Yang y Kim (2023) · Barkley (1991) · Davidenko y otros (1992) · Zipes y otros (1975) · Reiter (2005) · Niemeyer, Pietronero y Wiesmann (1984) · Hastings (2001) · Jones (2010) · Tero y otros (2010) · Amante y Eakins (2009).',
    en: 'To know more: Turing (1952) · Lengyel & Epstein (1991) · Pearson (1993) · Klausmeier (1999) · Perales-Graván & Lahoz-Beltra (2004) · Murray (1988) · Kondo & Asai (1995) · Yang & Kim (2023) · Barkley (1991) · Davidenko et al. (1992) · Zipes et al. (1975) · Reiter (2005) · Niemeyer, Pietronero & Wiesmann (1984) · Hastings (2001) · Jones (2010) · Tero et al. (2010) · Amante & Eakins (2009).',
  },
};
