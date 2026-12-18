/* Every word on the page, in Spanish (es) and English (en). To change a sentence, change it here and nowhere else.

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     the scripts ask for the others with t('key').

   Names of the keys of a stage N:  sNh heading · sNp1 paragraph · sNk… key idea, big in the text column ·
   sNc… captions. The rest are labels of buttons and of the picture.
   The long sentences are left on one line each: a sentence is easier to edit unbroken.

   Where each fact comes from:
     the model, and its numbers: Ismael's script pattern_formation.py (the Gray–Scott model)
     s1k2             Klausmeier, Science 284, 1826 (1999): the plants in stripes, where they grow,
                      and the model of plants and water that gives the stripes
     s3czebra         Perales-Graván & Lahoz-Beltra, Int. J. Appl. Math. Comput. Sci. 14, 351 (2004)
     s3p1, s3k        Turing, Phil. Trans. R. Soc. B 237, 37 (1952)
     s3k              Lengyel & Epstein, Science 251, 650 (1991): experiments in a chemical gel
     s3b              Meinhardt & Klingler, J. Theor. Biol. 126, 63 (1987): the model of the shell, and
                      Meinhardt's own program for it, with its numbers: "A simple Basic program to
                      simulate the patterns on Oliva porphyria", Max Planck Institute for Biology,
                      Tübingen, https://www.bio.mpg.de/270405/a-simple-basic-program-to-simulate-the-patterns-on-oliva-porphyria
                      (see js/worlds/shell.js). That the shell grows only at its edge, and its pattern
                      is the record in time of that edge: Meinhardt, The Algorithmic Beauty of Sea
                      Shells, 4th ed., Springer (2009), the introduction
     s3bc2            "the same kind as the zebra's": in both models a substance makes more of itself
                      (a² here, u v² in Gray–Scott) and spreads to its neighbours
     s3bc3, s3bc4     the sums of one step of that program, for small a (the saturation 1 + 0.25 a²
                      left out): a loses RA a = 0.1 a, gains z a² / (SB + b) with z ≈ RA = 0.1 and
                      SB = 0.1, and passes DA a = 0.015 a to each neighbour; b gains z a² ≈ 0.1 a²
     s3bc5            "when active cells become too few, backwards waves are triggered": a comment
                      of that program
     s3bk6            that Oliva porphyria is a tropical sea snail: the page of that program
     s4               Barkley, Physica D 49, 61 (1991): the model
     s4p1             Farkas, Helbing & Vicsek, Nature 419, 131 (2002): the wave of a stadium as a
                      medium of this kind. In the picture the front is coral, and the cells that have
                      just fired and cannot fire yet are the violet band behind it (worlds/looks.js)
     s4c3, s4k2       Davidenko, Pertsov, Salomonsz, Baxter & Jalife, Nature 355, 349 (1992),
                      "Stationary and drifting spiral waves of excitation in isolated cardiac muscle":
                      spiral waves of excitation filmed in heart muscle, an excitable medium; a turn
                      every 180 ms or so, 3 to 5 times faster than the normal heart rate; the authors
                      suggest that such spirals may cause ventricular tachycardia and fibrillation.
                      1 / 0.18 s ≈ 5.6 turns per second is the page's own sum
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
     s6c3             the maps, their lines and their cities: Natural Earth, see js/worlds/spain.js
                      and js/worlds/netherlands.js
     s7p2             the sources above, and Yang & Kim, Chaos Solitons Fractals 169, 113249 (2023)
     s7p1             PhyloPic silhouettes, see js/shapes.js; Natural Earth, see js/worlds/spain.js and netherlands.js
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
  fullOn: { es: '⛶ pantalla completa', en: '⛶ full screen' },
  fullOff: { es: '✕ salir', en: '✕ exit' },

  /* ---------- Stage 0 · title ---------- */
  s0h: { es: 'Dibujos que se hacen solos', en: 'Patterns that draw themselves' },
  s0kicker: { es: 'manchas, rayas y laberintos', en: 'spots, stripes and mazes' },
  s0q: {
    es: 'Esto no lo dibuja nadie: crece solo. Toca donde quieras.',
    en: 'Nobody is drawing this: it grows by itself. Tap anywhere.',
  },
  s0hint: {
    es: '↓ desliza o usa las flechas del teclado',
    en: '↓ scroll, swipe or use the arrow keys',
  },
  s0tap: { es: 'toca aquí', en: 'tap here' },

  /* ---------- Stage 1 · two substances ---------- */
  s1h: { es: 'Solo dos sustancias', en: 'Just two substances' },
  s1p1: {
    es: 'Aquí solo hay dos sustancias. La dorada hace más dorada a su alrededor, pero para eso gasta la otra, que no se ve. La otra vuelve sola, poco a poco.',
    en: 'There are only two substances here. The golden one makes more gold around itself, but to do so it uses up the other one, which you cannot see. The other one comes back by itself, little by little.',
  },
  s1k1: {
    es: 'La dorada no puede estar en todas partes: vive de lo que le llega por los lados.',
    en: 'The gold cannot be everywhere: it lives on what reaches it from the sides.',
  },
  s1k2: {
    es: 'Pasa de verdad: en zonas secas de África, Australia y México hay plantas que crecen en rayas, con suelo desnudo entre ellas. Un modelo con solo plantas y agua da esas rayas: las plantas hacen de dorada, y el agua, de la otra sustancia.',
    en: 'It happens for real: in dry parts of Africa, Australia and Mexico there are plants that grow in stripes, with bare ground between them. A model with only plants and water gives those stripes: the plants play the gold, and the water, the other substance.',
  },
  s1c0: {
    es: 'Intenta rellenar un trozo de dorado: pinta con el dedo.',
    en: 'Try to fill a patch with gold: paint with your finger.',
  },
  s1c0done: {
    es: 'Hecho: el dibujo se ha parado. Pinta más si quieres; cuando estés, pulsa «siguiente» y lo verás moverse a cámara lenta.',
    en: 'Done: the picture has stopped. Paint more if you like; when you are ready, press «next» and you will see it move in slow motion.',
  },
  s1c1: {
    es: 'Mira el centro de lo que has pintado, donde está el anillo: ahí la dorada gasta toda la otra sustancia y se apaga.',
    en: 'Watch the middle of what you painted, where the ring is: there the gold uses up all of the other substance and goes out.',
  },
  s1c2: {
    es: 'Ahora mira el borde, por dentro de la línea blanca: ahí la dorada aguanta, porque de fuera le sigue llegando la otra.',
    en: 'Now watch the rim, just inside the white line: there the gold holds, because the other one keeps coming in from outside.',
  },
  s1c3: {
    es: 'Ahora a velocidad normal. Mira en qué acaba: la dorada vuelve al hueco, pero en rayas, con sitio vacío entre ellas.',
    en: 'Now at the usual speed. Watch how it ends: the gold comes back into the gap, but in stripes, with empty room between them.',
  },
  s1c4: {
    es: 'Ahora tu dedo borra. Frota sobre el dibujo, suelta, y mira cómo se cura solo, distinto de como era.',
    en: 'Now your finger erases. Rub the pattern, let go, and watch it heal by itself, different from how it was.',
  },
  s1paint: { es: 'pinta aquí', en: 'paint here' },
  s1middle: { es: 'mira aquí', en: 'watch here' },
  s1slow: { es: 'cámara lenta', en: 'slow motion' },
  s1rub: { es: 'frota aquí', en: 'rub here' },

  /* ---------- Stage 2 · one number ---------- */
  s2h: { es: 'Un solo número', en: 'A single number' },
  s2p1: {
    es: 'Las reglas no cambian. Este mando cambia un solo número: lo rápido que se apaga la sustancia dorada.',
    en: 'The rules stay the same. This slider changes one number only: how fast the golden substance fades.',
  },
  s2k: {
    es: 'Las mismas reglas, otro número, otro dibujo.',
    en: 'Same rules, another number, another pattern.',
  },
  s2c0: { es: 'Mueve el mando por la tira.', en: 'Move the knob along the strip.' },
  s2holes: { es: 'Se apaga despacio: lo dorado lo llena casi todo y quedan agujeros.', en: 'It fades slowly: the gold fills almost everything and holes are left.' },
  s2maze: { es: 'Un laberinto.', en: 'A maze.' },
  s2stripes: { es: 'Rayas sueltas, como gusanos.', en: 'Loose stripes, like worms.' },
  s2dots: {
    es: 'Se apaga rápido: las rayas se rompen y solo aguantan lunares.',
    en: 'It fades fast: the stripes break up and only spots survive.',
  },
  s2knob: { es: 'lo rápido que se apaga la sustancia dorada', en: 'how fast the golden substance fades' },
  s2clear: { es: 'borrar todo', en: 'clear all' },
  s2cempty: {
    es: 'Vacío. Toca donde quieras: de ahí crece el dibujo.',
    en: 'Empty. Tap anywhere: the pattern grows from there.',
  },
  s2tap: { es: 'toca aquí', en: 'tap here' },
  s2dead: {
    es: 'Se ha apagado todo: con estos números la dorada no aguanta, y no vuelve sola aunque cambies los mandos. Toca para poner gotas.',
    en: 'Everything has gone out: with these numbers the gold cannot hold, and it does not come back by itself even if you move the controls. Tap to add drops.',
  },
  s2more: {
    es: 'Pulsa «⛶ pantalla completa»: allí salen más mandos para probar combinaciones.',
    en: 'Press «⛶ full screen»: there you get more controls to try combinations.',
  },
  s2feed: { es: 'lo rápido que vuelve la otra', en: 'how fast the other one comes back' },
  s2ratio: { es: 'cuánto más se extiende la otra que la dorada', en: 'how much more the other one spreads than the gold' },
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

  /* ---------- Stage 3 · animals ---------- */
  s3h: { es: '¿Y los animales?', en: 'And animals?' },
  s3p1: {
    es: 'En 1952, Alan Turing propuso que dos sustancias que reaccionan y se extienden podrían formar manchas y rayas.',
    en: 'In 1952, Alan Turing proposed that two substances that react and spread could form spots and stripes.',
  },
  s3k: {
    es: 'Esto es un modelo de juguete. La idea de Turing es una hipótesis: tiene apoyo experimental en algunos casos, y cómo se forman las rayas de un animal de verdad sigue sin resolverse.',
    en: 'This is a toy model. Turing’s idea is a hypothesis: it has experimental support in some cases, and how a real animal’s stripes form is still unresolved.',
  },
  s3fish: { es: 'pez ángel', en: 'angelfish' },
  s3zebra: { es: 'cebra', en: 'zebra' },
  s3finger: { es: 'tu dedo', en: 'your finger' },
  s3again: { es: '↻ otra vez', en: '↻ again' },
  s3dofish: {
    es: 'Pasa el dedo por la cabeza del pez, de arriba abajo.',
    en: 'Run a finger down the head of the fish.',
  },
  s3dozebra: {
    es: 'Pasa el dedo por el lomo de la cebra.',
    en: 'Run a finger along the back of the zebra.',
  },
  s3dofinger: { es: 'Toca la yema del dedo.', en: 'Tap the fingertip.' },
  s3cfish: {
    es: 'Pez ángel emperador. Es el modelo dibujado sobre su silueta, no una simulación de su piel.',
    en: 'Emperor angelfish. This is the model drawn on its silhouette, not a simulation of its skin.',
  },
  s3czebra: {
    es: 'Cebra. En la cebra real, cómo se forman las rayas sigue sin estar claro.',
    en: 'Zebra. In real zebras, how the stripes form is still unclear.',
  },
  s3cfinger: {
    es: 'Tu huella. Es el modelo dibujado sobre una yema de dedo, no una simulación de tu piel.',
    en: 'Your fingerprint. This is the model drawn on a fingertip, not a simulation of your skin.',
  },
  s3stroke: { es: 'pasa el dedo', en: 'run a finger' },
  s3tap: { es: 'toca aquí', en: 'tap here' },

  /* ---------- Stage 3b · a sea shell ---------- */
  s3bh: { es: 'El dibujo de una concha', en: 'The pattern on a shell' },
  s3bp1: {
    es: 'Una concha solo crece por el borde. El animal va añadiendo borde nuevo y lo pinta, y lo que ya está pintado no cambia. Así que el dibujo de una concha es como una película: cada línea es un momento.',
    en: 'A shell only grows at its edge. The animal keeps adding new edge and paints it, and what is already painted never changes. So the pattern on a shell is like a film: each line is a moment.',
  },
  s3bc0: {
    es: 'La línea de color coral es el borde, donde crece la concha. Toca la línea para encender un punto. Puedes encender varios.',
    en: 'The coral line is the edge, where the shell grows. Tap the line to light up a spot. You can light up several.',
  },
  s3bc0lit: {
    es: 'Ya hay un punto encendido en el borde. Cuando quieras, pulsa «siguiente».',
    en: 'There is a lit spot on the edge now. When you are ready, press «next».',
  },
  s3bc1: {
    es: 'Mantén pulsado «crecer». Cada vez que crece, el borde se queda pintado tal como está y sale uno nuevo justo debajo. Arriba queda el pasado; la línea coral es el ahora.',
    en: 'Hold down «grow». Each time it grows, the edge stays painted just as it is and a new one appears right below. The past stays above; the coral line is now.',
  },
  s3bk1: {
    es: 'Lo encendido se extiende por el borde hacia los dos lados. Como el borde baja a la vez, queda pintado un triángulo: sus lados inclinados son ese avance.',
    en: 'The lit part spreads along the edge to both sides. As the edge moves down at the same time, a triangle is painted: its slanted sides are that spreading.',
  },
  s3bc2: {
    es: 'Las reglas son del mismo tipo que las de la cebra, pero en una sola línea. Hay una sustancia que se fabrica a sí misma y se pasa a las casillas de al lado. Mientras está encendida, deja un freno que tarda mucho en irse. Sigue creciendo y mira el medio.',
    en: 'The rules are the same kind as the zebra’s, but on a single line. There is a substance that makes more of itself and passes into the cells next to it. While it is lit, it leaves behind a brake that takes a long time to go away. Keep growing and watch the middle.',
  },
  s3bk2: {
    es: 'El freno se ha ido juntando, y el medio se apaga casi a la vez: por eso el triángulo acaba en una base recta.',
    en: 'The brake has built up, and the middle goes out almost all at once: that is why the triangle ends in a straight base.',
  },
  s3bc3: {
    es: 'Las cuentas, en fácil. Pongamos que a es lo encendida que está una casilla, y f, su freno. En cada paso, a pierde 0,1 × a y gana más o menos 0,1 × a × a ÷ (f + 0,1). Si a se duplica, lo que gana se multiplica casi por cuatro: por eso se enciende de golpe.',
    en: 'The sums, made easy. Say a is how lit a cell is, and b is its brake. At every step, a loses 0.1 × a and gains roughly 0.1 × a × a ÷ (b + 0.1). If a doubles, what it gains is multiplied by almost four: that is why it lights up all at once.',
  },
  s3bc4: {
    es: 'Además, cada casilla le pasa 0,015 × a a cada vecina: así se extiende. Y el freno f gana más o menos 0,1 × a × a en cada paso, pero se va despacio. Cuando se junta mucho, a pierde más de lo que gana, y se apaga.',
    en: 'Also, each cell passes 0.015 × a to each neighbour: that is how it spreads. And the brake b gains roughly 0.1 × a × a at every step, but goes away slowly. Once a lot has built up, a loses more than it gains, and goes out.',
  },
  s3bc5: {
    es: 'Hay una tercera sustancia, repartida igual por todo el borde, que cuenta cuánto hay encendido. Cuando queda poco, el freno se va antes y nacen ondas nuevas, que vuelven hacia atrás. Sigue creciendo y mira qué pasa cuando dos ondas se encuentran.',
    en: 'There is a third substance, spread evenly along the whole edge, which counts how much is lit. When little is lit, the brake goes away sooner and new waves are born, which head back the other way. Keep growing and watch what happens when two waves meet.',
  },
  s3bk5: {
    es: 'Al encontrarse, las dos ondas se apagan: cada una llega a casillas que la otra acaba de dejar frenadas. Ahí se cierra un triángulo.',
    en: 'When they meet, both waves go out: each one reaches cells that the other has just left braked. That is where a triangle closes.',
  },
  s3bc6: {
    es: 'Ahora la concha es tuya: toca el borde para encender más puntos, y mantén «crecer» todo lo que quieras.',
    en: 'Now the shell is yours: tap the edge to light up more spots, and hold «grow» as long as you like.',
  },
  s3bk6: {
    es: 'Hans Meinhardt hizo este modelo para pintar la concha de Oliva porphyria, un caracol de mar tropical. Es un modelo: da el dibujo, pero no dice qué sustancias hay en el animal.',
    en: 'Hans Meinhardt made this model to paint the shell of Oliva porphyria, a tropical sea snail. It is a model: it gives the pattern, but it does not say which substances are in the animal.',
  },
  s3btap: { es: 'toca el borde', en: 'tap the edge' },
  s3bgrow: { es: 'crecer ▼', en: 'grow ▼' },
  s3bagain: { es: '↻ otra concha', en: '↻ another shell' },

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
  s4c0: { es: 'Toca el dibujo: cada toque es una chispa.', en: 'Tap the picture: every tap is a spark.' },
  s4c1: { es: 'La chispa se hace anillo. Ahora córtalo: cruza el anillo con el dedo.', en: 'The spark becomes a ring. Now cut it: draw your finger across the ring.' },
  s4c1b: { es: 'Mira las puntas sueltas…', en: 'Watch the loose ends…' },
  s4c2: {
    es: 'Una punta suelta se enrosca, y la espiral no para de girar. Cuando dos ondas chocan, se apagan las dos.',
    en: 'A loose end curls up, and the spiral keeps turning. When two waves meet, both go out.',
  },
  s4c3: {
    es: 'Tu corazón es un músculo, y sus células hacen lo mismo que estas casillas: cada una se dispara, descansa un momento y dispara a sus vecinas.',
    en: 'Your heart is a muscle, and its cells do the same as these: each one fires, rests for a moment and fires its neighbours.',
  },
  s4c4: {
    es: 'En este dibujo, el punto de arriba da una chispa a ritmo fijo. Cada chispa es un latido: un anillo que cruza el corazón y se apaga en el borde. Luego viene el siguiente.',
    en: 'In this picture, the point at the top gives a spark at a steady pace. Each spark is a beat: a ring that crosses the heart and goes out at the edge. Then the next one comes.',
  },
  s4c5: {
    es: 'Ahora algo sale mal: corta un anillo con el dedo, como antes.',
    en: 'Now something goes wrong: cut a ring with your finger, as before.',
  },
  s4c6: {
    es: 'La punta suelta se ha enroscado. La espiral da vueltas más deprisa que el latido y le quita el sitio: ahora manda ella, no el punto de arriba.',
    en: 'The loose end has curled up. The spiral turns faster than the beat and takes its place: now the spiral is in charge, not the point at the top.',
  },
  s4c7: {
    es: 'Primero corta un anillo con el dedo, para que salga una espiral.',
    en: 'First cut a ring with your finger, so that a spiral appears.',
  },
  s4c8: {
    es: 'Pulsa «⚡ desfibrilar»: es una descarga que hace disparar a la vez todas las células del corazón.',
    en: 'Press «⚡ defibrillate»: it is a shock that fires every cell of the heart at once.',
  },
  s4c9: {
    es: 'Todas se han disparado a la vez, y ahora descansan todas a la vez: la espiral no encuentra ninguna célula lista para dispararse, y se apaga. Mira el punto de arriba: vuelve el latido.',
    en: 'They all fired at once, and now they all rest at once: the spiral finds no cell ready to fire, and it goes out. Watch the point at the top: the beat comes back.',
  },
  s4k2: {
    es: 'En 1992 se grabaron espirales así en músculo de corazón. Daban una vuelta cada 0,18 segundos: 1 ÷ 0,18 ≈ 5,6 vueltas por segundo, de 3 a 5 veces más deprisa que un latido normal. Sus autores proponen que pueden causar dos de los fallos del ritmo más peligrosos: la taquicardia y la fibrilación ventriculares.',
    en: 'In 1992, spirals like this were filmed in heart muscle. They turned once every 0.18 seconds: 1 ÷ 0.18 ≈ 5.6 turns per second, 3 to 5 times faster than a normal heartbeat. The authors suggest they can cause two of the most dangerous faults of the heart’s rhythm: ventricular tachycardia and ventricular fibrillation.',
  },
  s4k3: {
    es: 'Una descarga eléctrica de verdad hace algo parecido. En 1975 pararon la fibrilación en corazones de perro haciendo disparar a la vez una parte suficientemente grande del músculo.',
    en: 'A real electric shock does something similar. In 1975, fibrillation was stopped in dogs’ hearts by firing a large enough part of the muscle at once.',
  },
  s4tap: { es: 'toca aquí', en: 'tap here' },
  s4again: { es: '↻ otra vez', en: '↻ again' },
  s4shock: { es: '⚡ desfibrilar', en: '⚡ defibrillate' },

  /* ---------- Stage 5 · a snow crystal ---------- */
  s5h: { es: 'Un copo, seis brazos', en: 'One snowflake, six arms' },
  s5p1: {
    es: 'Un copo empieza siendo un hielo diminuto. El vapor de agua del aire se le va pegando, y crece desde el centro.',
    en: 'A snowflake starts as a tiny piece of ice. Water vapour from the air sticks to it, and it grows from the middle.',
  },
  s5k: {
    es: 'Nadie coordina los seis brazos: crecen iguales porque a los seis les pasa lo mismo.',
    en: 'Nobody coordinates the six arms: they grow alike because the same thing happens to all six.',
  },
  s5c0: { es: 'Está creciendo. Cambia el aire con la barra.', en: 'It is growing. Change the air with the slider.' },
  s5c1: { es: 'Cambia el aire otra vez: los seis brazos responden a la vez.', en: 'Change the air again: the six arms answer at once.' },
  s5c2: { es: 'Este copo es la historia del aire que le has puesto. Haz otro distinto.', en: 'This snowflake is the story of the air you gave it. Make a different one.' },
  s5dry: { es: 'aire seco', en: 'dry air' },
  s5damp: { es: 'aire húmedo', en: 'damp air' },
  s5knob: { es: 'humedad del aire', en: 'dampness of the air' },
  s5again: { es: '↻ otro copo', en: '↻ another one' },

  /* ---------- Stage 5b · from the snowflake to the lightning ---------- */
  s5bh: { es: 'Del copo al rayo', en: 'From snowflake to lightning' },
  s5bp1: {
    es: 'El copo crecía por donde antes le llegaba el vapor: por las puntas. Una chispa eléctrica crece igual, solo que lo que le llega no es vapor, sino el tirón de la electricidad.',
    en: 'The snowflake grew where the vapour reached it first: at the tips. An electric spark grows the same way, except that what reaches it is not vapour but the pull of electricity.',
  },
  s5bc0: {
    es: 'Toca dentro del círculo: ahí salta una chispa, que crece hasta llegar al borde.',
    en: 'Tap inside the circle: a spark starts there and grows until it reaches the rim.',
  },
  s5bc1: {
    es: 'Así lo calcula el ordenador. La chispa vale 0 y el borde vale 1. Cada casilla de en medio vale la media de sus cuatro vecinas. Es la misma cuenta que repartía el vapor en el copo.',
    en: 'This is how the computer works it out. The spark is worth 0 and the rim is worth 1. Every cell in between is worth the average of its four neighbours. It is the same sum that spread the vapour in the snowflake.',
  },
  s5bc2: {
    es: 'El número de una casilla dice cuánto tira de ella la electricidad. Junto a una punta, que asoma hacia el borde, el número es más alto. Las casillas que brillan en coral son las que más tiran.',
    en: 'The number of a cell says how hard the electricity pulls on it. Next to a tip, which sticks out towards the rim, the number is higher. The cells that glow coral are the ones pulled hardest.',
  },
  s5bc3: {
    es: 'Lo que cambia: el copo crecía por todo su borde a la vez, y sus seis brazos salían iguales. La chispa crece casilla a casilla, por sorteo: cada casilla de al lado tiene tantas papeletas como su número. Toca otra vez: cada chispa sale distinta.',
    en: 'What changes: the snowflake grew along its whole edge at once, and its six arms came out alike. The spark grows one cell at a time, by lottery: each cell beside it has as many tickets as its number. Tap again: every spark comes out different.',
  },
  s5bc4: {
    es: 'Este mando cambia cuánto cuenta el número en el sorteo. Muévelo y toca otra vez. Con η = 0 no cuenta nada, y sale una mancha redonda; con η = 1, ramas como las de antes; con η más alto, ramas finas, casi líneas.',
    en: 'This slider changes how much the number counts in the lottery. Move it and tap again. With η = 0 it does not count at all, and you get a round blot; with η = 1, branches like before; with a higher η, thin branches, almost lines.',
  },
  s5bc5: {
    es: 'Esta regla la propusieron Niemeyer, Pietronero y Wiesmann en 1984 para las descargas eléctricas, y la compararon con descargas de verdad sobre una placa. Las ramas que salen recuerdan a las de un rayo.',
    en: 'Niemeyer, Pietronero and Wiesmann proposed this rule in 1984 for electric discharges, and compared it with real discharges on a plate. The branches it makes recall those of lightning.',
  },
  s5bk1: { es: 'casilla = (arriba + abajo + izquierda + derecha) ÷ 4', en: 'cell = (up + down + left + right) ÷ 4' },
  s5bk2: {
    es: 'Como el vapor en el copo: lo que la hace crecer llega antes a las puntas.',
    en: 'Like the vapour in the snowflake: what makes it grow reaches the tips first.',
  },
  s5bk3: {
    es: 'Una casilla con el doble de número tiene el doble de papeletas, pero no gana siempre. Por eso salen ramas.',
    en: 'A cell with twice the number has twice the tickets, but it does not always win. That is why branches appear.',
  },
  s5bk4: { es: 'papeletas = número elevado a η', en: 'tickets = number to the power η' },
  s5bk: {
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
    es: 'Se llama moho mucilaginoso: una sola célula, enorme, que se extiende buscando comida. No tiene cerebro.',
    en: 'It is called a slime mould: a single, huge cell that spreads out looking for food. It has no brain.',
  },
  s6k: {
    es: 'En 2010 pusieron avena donde están las ciudades de alrededor de Tokio. El moho las unió con una red comparable a la del tren.',
    en: 'In 2010, researchers put oats where the cities around Tokyo are. The mould joined them with a network comparable to the railway.',
  },
  s6k2: {
    es: 'El moho no sabe de trenes: solo sigue su propio rastro y el olor de la avena.',
    en: 'The mould knows nothing of trains: it only follows its own trail and the smell of the oats.',
  },
  s6c0: { es: 'Toca para dejarle un copo de avena.', en: 'Tap to leave it an oat flake.' },
  s6c1: { es: 'Déjale más, repartidos por ahí.', en: 'Leave it more, here and there.' },
  s6c2: {
    es: 'Se queda con los caminos que usa; los demás desaparecen. Esto es un modelo: cada puntito solo sigue el rastro de los otros y el olor de la avena.',
    en: 'It keeps the roads it uses; the others disappear. This is a model: each little dot only follows the trail of the others and the smell of the oats.',
  },
  s6c3: {
    es: 'Las líneas violeta son las de tren principales. Pon avena donde quieras, toda la que quieras: en las ciudades, por ejemplo.',
    en: 'The violet lines are the main railway lines. Put oats wherever you like, as many as you like: on the cities, for example.',
  },
  s6c4: { es: 'Pon más avena, repartida por el mapa.', en: 'Put more oats, here and there on the map.' },
  s6c5: {
    es: 'Ahora espera: el moho se queda con los caminos que usa. Puedes poner más cuando quieras.',
    en: 'Now wait: the mould keeps the roads it uses. You can add more whenever you like.',
  },
  s6c6: {
    es: 'Compara sus caminos con las líneas violeta, las del tren. Para empezar de cero: «↻ otra vez».',
    en: 'Compare its roads with the violet lines, the railway. To start from scratch: «↻ again».',
  },
  s6tap: { es: 'toca aquí', en: 'tap here' },
  s6again: { es: '↻ otra vez', en: '↻ again' },
  s6es: { es: 'España', en: 'Spain' },
  s6nl: { es: 'Países Bajos', en: 'Netherlands' },

  /* ---------- Stage 7 · the end ---------- */
  s7h: { es: 'Gracias por mirar', en: 'Thanks for looking' },
  s7p1: {
    es: 'El modelo de las etapas 0 a 3 es el de Gray y Scott; el de la concha, el de Meinhardt; el de las ondas, el de Barkley; el del copo, el de Reiter; el de la chispa, el de Niemeyer, Pietronero y Wiesmann; y el del moho parte del de Jones. Las siluetas son de PhyloPic, con licencia CC0 1.0: la del pez ángel, subida por perevolotsky; la de la cebra, subida por Lisa Nicvert. La yema del dedo está dibujada para esta página. Los mapas de España y de los Países Bajos, sus líneas de tren y sus ciudades son de Natural Earth, de dominio público.',
    en: 'The model of stages 0 to 3 is the one by Gray and Scott; the shell, Meinhardt’s; the waves, Barkley’s; the snow crystal, Reiter’s; the spark, that of Niemeyer, Pietronero and Wiesmann; and the slime mould starts from Jones’s. The silhouettes are from PhyloPic, licence CC0 1.0: the angelfish, uploaded by perevolotsky; the zebra, uploaded by Lisa Nicvert. The fingertip is drawn for this page. The maps of Spain and of the Netherlands, their railway lines and their cities are from Natural Earth, in the public domain.',
  },
  s7p2: {
    es: 'Para saber más: Turing (1952) · Lengyel y Epstein (1991) · Klausmeier (1999) · Perales-Graván y Lahoz-Beltra (2004) · Yang y Kim (2023) · Meinhardt y Klingler (1987) · Meinhardt (2009) · Barkley (1991) · Davidenko y otros (1992) · Zipes y otros (1975) · Reiter (2005) · Niemeyer, Pietronero y Wiesmann (1984) · Hastings (2001) · Jones (2010) · Tero y otros (2010).',
    en: 'To know more: Turing (1952) · Lengyel & Epstein (1991) · Klausmeier (1999) · Perales-Graván & Lahoz-Beltra (2004) · Yang & Kim (2023) · Meinhardt & Klingler (1987) · Meinhardt (2009) · Barkley (1991) · Davidenko et al. (1992) · Zipes et al. (1975) · Reiter (2005) · Niemeyer, Pietronero & Wiesmann (1984) · Hastings (2001) · Jones (2010) · Tero et al. (2010).',
  },
};
