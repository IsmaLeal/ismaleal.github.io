/* Every word on the page, in Spanish (es) and English (en). To change a sentence, change it here and nowhere else.

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     the scripts ask for the others with t('key').

   Names of the keys of a stage N:  sNh heading · sNp1 paragraph · sNk… key idea, big in the text column ·
   sNc… captions. The rest are labels of buttons and of the picture.
   The long sentences are left on one line each: a sentence is easier to edit unbroken.

   Where each fact comes from:
     the model, and its numbers: Ismael's script pattern_formation.py (the Gray–Scott model)
     s1k2, s3czebra   Perales-Graván & Lahoz-Beltra, Int. J. Appl. Math. Comput. Sci. 14, 351 (2004)
     s3p1, s3k        Turing, Phil. Trans. R. Soc. B 237, 37 (1952)
     s3k              Lengyel & Epstein, Science 251, 650 (1991): experiments in a chemical gel
     s4p2             the four sources above, and Yang & Kim, Chaos Solitons Fractals 169, 113249 (2023)
     s4p1             PhyloPic silhouettes, see js/shapes.js */
export const TEXTS = {

  /* ---------- The whole page ---------- */
  home: { es: '← mi lienzo científico-artístico', en: '← my scientific-artistic canvas' },
  back: { es: '← volver al lienzo', en: '← back to the canvas' },
  stages: { es: 'Etapas', en: 'Stages' },
  stage: { es: 'etapa', en: 'stage' },
  nextStage: { es: 'siguiente etapa', en: 'next stage' },
  prev: { es: '← atrás', en: '← back' },
  next: { es: 'siguiente →', en: 'next →' },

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
    es: 'Aquí solo hay dos sustancias, y las dos se extienden. Una es comida, y al principio está por todas partes. La otra, la dorada, se la come y se multiplica.',
    en: 'There are only two substances here, and both spread. One is food, and at first it is everywhere. The other, the golden one, eats it and multiplies.',
  },
  s1k1: {
    es: 'Donde la dorada come, la comida se acaba.',
    en: 'Where the gold eats, the food runs out.',
  },
  s1k2: {
    es: 'Cómo se forman las rayas de una cebra de verdad sigue sin estar claro.',
    en: 'How a real zebra’s stripes form is still unclear.',
  },
  s1c0: {
    es: 'Arrastra la lupa por el dibujo. Dentro solo se ve la comida: cuanto más verde, más queda.',
    en: 'Drag the magnifying glass over the pattern. Inside, only the food shows: the greener, the more is left.',
  },
  s1c0b: {
    es: 'Donde hay dorado queda poca comida: por eso lo dorado no lo llena todo. Pulsa siguiente.',
    en: 'Where the gold is, little food is left: that is why the gold does not fill everything. Press next.',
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
  s1drag: { es: 'arrástrame', en: 'drag me' },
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

  /* ---------- Stage 4 · the end ---------- */
  s4h: { es: 'Gracias por mirar', en: 'Thanks for looking' },
  s4p1: {
    es: 'El modelo es el de Gray y Scott. Las siluetas son de PhyloPic, con licencia CC0 1.0: la del pez ángel, subida por perevolotsky; la de la cebra, subida por Lisa Nicvert. La yema del dedo está dibujada para esta página.',
    en: 'The model is the one by Gray and Scott. The silhouettes are from PhyloPic, licence CC0 1.0: the angelfish, uploaded by perevolotsky; the zebra, uploaded by Lisa Nicvert. The fingertip is drawn for this page.',
  },
  s4p2: {
    es: 'Para saber más: Turing (1952) · Lengyel y Epstein (1991) · Perales-Graván y Lahoz-Beltra (2004) · Yang y Kim (2023).',
    en: 'To know more: Turing (1952) · Lengyel & Epstein (1991) · Perales-Graván & Lahoz-Beltra (2004) · Yang & Kim (2023).',
  },
};
