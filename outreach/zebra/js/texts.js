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
     s4               Barkley, Physica D 49, 61 (1991): the model
     s4p1             Farkas, Helbing & Vicsek, Nature 419, 131 (2002): the wave of a stadium as a
                      medium of this kind. In the picture the front is coral, and the cells that have
                      just fired and cannot fire yet are the violet band behind it (worlds/looks.js)
     s5               Reiter, Chaos Solitons Fractals 23, 1111 (2005): the model
     s6               Jones, Artificial Life 16, 127 (2010): the model
     s6k              Tero et al., Science 327, 439 (2010)
     s6c3             the maps, their lines and their cities: Natural Earth, see js/worlds/spain.js
                      and js/worlds/netherlands.js
     s7p2             the sources above, and Yang & Kim, Chaos Solitons Fractals 169, 113249 (2023)
     s7p1             PhyloPic silhouettes, see js/shapes.js; Natural Earth, see js/worlds/spain.js and netherlands.js */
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
  s1c0a: {
    es: 'A cámara lenta. En el medio, la dorada gasta toda la otra sustancia y se apaga. En el borde aguanta: de fuera le sigue llegando.',
    en: 'In slow motion. In the middle, the gold uses up all of the other substance and goes out. At the rim it holds: more keeps coming in from outside.',
  },
  s1c0b: {
    es: 'No se deja rellenar: la dorada vuelve al hueco, pero en rayas, con sitio vacío entre ellas. Pulsa siguiente.',
    en: 'It will not be filled: the gold comes back into the gap, but in stripes, with empty room between them. Press next.',
  },
  s1c1: {
    es: 'Ahora tu dedo borra. Frota sobre el dibujo.',
    en: 'Now your finger erases. Rub the pattern.',
  },
  s1c1b: { es: 'Suelta y mira cómo vuelve.', en: 'Let go and watch it come back.' },
  s1c1c: {
    es: 'Se ha curado sola, y no ha quedado igual que antes. Borra más, o sigue con la flecha ↓.',
    en: 'It has healed by itself, and not the way it was. Erase more, or go on with the arrow ↓.',
  },
  s1paint: { es: 'pinta aquí', en: 'paint here' },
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
  s4tap: { es: 'toca aquí', en: 'tap here' },
  s4again: { es: '↻ otra vez', en: '↻ again' },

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
    es: 'El modelo de las etapas 0 a 3 es el de Gray y Scott; el de las ondas, el de Barkley; el del copo, el de Reiter; y el del moho parte del de Jones. Las siluetas son de PhyloPic, con licencia CC0 1.0: la del pez ángel, subida por perevolotsky; la de la cebra, subida por Lisa Nicvert. La yema del dedo está dibujada para esta página. Los mapas de España y de los Países Bajos, sus líneas de tren y sus ciudades son de Natural Earth, de dominio público.',
    en: 'The model of stages 0 to 3 is the one by Gray and Scott; the waves, Barkley’s; the snow crystal, Reiter’s; and the slime mould starts from Jones’s. The silhouettes are from PhyloPic, licence CC0 1.0: the angelfish, uploaded by perevolotsky; the zebra, uploaded by Lisa Nicvert. The fingertip is drawn for this page. The maps of Spain and of the Netherlands, their railway lines and their cities are from Natural Earth, in the public domain.',
  },
  s7p2: {
    es: 'Para saber más: Turing (1952) · Lengyel y Epstein (1991) · Klausmeier (1999) · Perales-Graván y Lahoz-Beltra (2004) · Yang y Kim (2023) · Barkley (1991) · Reiter (2005) · Jones (2010) · Tero y otros (2010).',
    en: 'To know more: Turing (1952) · Lengyel & Epstein (1991) · Klausmeier (1999) · Perales-Graván & Lahoz-Beltra (2004) · Yang & Kim (2023) · Barkley (1991) · Reiter (2005) · Jones (2010) · Tero et al. (2010).',
  },
};
