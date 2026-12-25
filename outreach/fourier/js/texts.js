/* Every word on the page, in Spanish (es) and English (en). To change a sentence, change it here and nowhere else.

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     one with data-i18n-label="key" has it as its aria-label, which a screen reader says;
     the scripts ask for the others with t('key').
   A text that contains a number or a name is a function that builds the sentence.

   Names of the keys of a stage N:  sNh heading · sNp1 paragraph · sNk… key idea, big in the text column ·
   sNc3 caption of step 3 · sNc… the other captions. The rest are labels of buttons, axes and figures.
   A caption says first what the figure shows and then, after a line break (\n), what to do now:
   that part goes on a line of its own, highlighted, and names the control that leads.
   The long sentences are left on one line each: a sentence is easier to edit unbroken.

   REVIEW: every English text is a translation of the Spanish script, pending the author's review. */
export const TEXTS = {

  /* ---------- The whole page ---------- */
  home: { es: '← mi lienzo científico-artístico', en: '← my scientific-artistic canvas' },
  back: { es: '← volver a divulgación', en: '← back to outreach' },
  notes: {
    es: ['La', 'La♯', 'Si', 'Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯'],
    en: ['A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯'],
  },
  stages: { es: 'Etapas', en: 'Stages' },
  stage: { es: 'etapa', en: 'stage' },
  nextStage: { es: 'siguiente etapa', en: 'next stage' },
  partback: { es: 'parte anterior', en: 'previous part' },
  parton: { es: 'parte siguiente', en: 'next part' },

  /* ---------- Labels that several stages use ---------- */
  dragme: { es: 'arrástrame', en: 'drag me' },
  prev: { es: '← atrás', en: '← back' },
  next: { es: 'siguiente →', en: 'next →' },
  position: { es: 'posición', en: 'position' },
  time: { es: 'tiempo', en: 'time' },
  right: { es: 'derecha', en: 'right' },
  left: { es: 'izquierda', en: 'left' },
  vocal: { es: 'cuerda vocal', en: 'vocal cords' },
  listen: { es: '▶ escuchar', en: '▶ listen' },
  stop: { es: '■ parar', en: '■ stop' },
  tapme: { es: 'tócame', en: 'tap me' },
  sum: { es: 'suma', en: 'sum' },
  pressnext: {
    es: '\nDale a siguiente.',
    en: '\nHit next.',
  },
  godown: {
    es: '\nSigue con la flecha ↓ de abajo.',
    en: '\nTo go on, hit the arrow ↓ below.',
  },

  /* ---------- What each figure is, for a screen reader ---------- */
  c1label: {
    es: 'Partículas de aire oscilando y gráfica de su desplazamiento',
    en: 'Air particles vibrating, and the graph of their displacement',
  },
  c2label: {
    es: 'Fila de partículas de aire vibrando a la frecuencia elegida',
    en: 'Air particles vibrating at the chosen frequency',
  },
  c3label: {
    es: 'Micrófono en un punto del aire y gráfica del desplazamiento frente al tiempo',
    en: 'A microphone at one point of the air, and the graph of the displacement over time',
  },
  c4label: {
    es: 'Cuerda atada por los dos extremos y las ondas que caben en ella',
    en: 'A string tied at both ends, and the waves that fit on it',
  },
  c5label: {
    es: 'Barras de amplitud por frecuencia, y la onda resultante',
    en: 'Bars for the strength of each frequency, and the wave they add up to',
  },
  c6label: {
    es: 'Un trocito de una grabación de voz y las frecuencias puras que, sumadas, lo reconstruyen',
    en: 'A little piece of a voice recording, and the pure frequencies that add up to it',
  },
  c7label: {
    es: 'Tres filas de aire: movido por el ruido, movido por la onda del auricular, y movido por las dos a la vez',
    en: 'Air moved by the noise, by the headphone’s wave, and by both at once',
  },
  c8label: {
    es: 'Un papel que gira debajo de un lápiz que va y viene con el sonido, y el centro de la tinta',
    en: 'A paper that spins under a pencil that goes back and forth with the sound, and the centre of the ink',
  },
  c9label: {
    es: 'Flechas que giran, una en la punta de otra, y el dibujo que hacen',
    en: 'Turning arrows, one at the tip of another, and the drawing they make',
  },
  c10label: {
    es: 'Dos móviles: el audio pasa de uno a otro, el perfume no',
    en: 'Two phones: the recording goes from one to the other, the perfume does not',
  },

  /* ---------- Stage 0 · title ---------- */
  s0h: { es: 'Sonido y ondas', en: 'Sound and waves' },
  s0q: {
    es: '¿No es una locura poder mandar un audio? O sea, imagina mandarle a un colega el olor de tu perfume. ¿Por qué se puede con el oído y no con el olfato?',
    en: 'Isn’t it crazy that you can send a voice message? I mean, imagine sending a friend the smell of your perfume. Why can we do it with hearing and not with smell?',
  },
  s0hint: {
    es: 'dale a la flecha ↓',
    en: 'hit the arrow ↓',
  },

  /* ---------- Stage 1 · the air vibrates ---------- */
  s1h: { es: 'El aire vibra', en: 'Air vibrates' },
  s1p1: {
    es: 'Cuando hablas, tus cuerdas vocales vibran y golpean el aire. Ese aire golpea al de al lado, y así sucesivamente. Si te fijas, el aire no se va a ningún sitio: lo que viaja es la onda.',
    en: 'When you talk, your vocal cords vibrate and hit the air. That air hits the air next to it, and so on. Look closely: the air doesn’t go anywhere. What travels is the wave.',
  },
  s1k1: {
    es: 'Aire a la derecha: el punto sube. Aire a la izquierda: baja.',
    en: 'Air to the right: the point goes up. Air to the left: it goes down.',
  },
  s1k2: {
    es: 'Una onda te dice cuánto se ha movido el aire en cada sitio.',
    en: 'A wave tells you how far the air has moved at each place.',
  },
  s1k3: {
    es: 'Una nota pura es una onda perfecta. En matemáticas la llamamos seno.',
    en: 'A pure note is a perfect wave. In maths we call it a sine.',
  },
  s1c0: {
    es: 'Los puntitos son el aire entre una garganta y un oído. Parece un lío, ¿verdad? Pues todo ese movimiento cabe en una sola curva.\nDale a siguiente y la dibujamos.',
    en: 'The little dots are the air between a throat and an ear. Looks like a mess, right? Well, all that motion fits in a single curve.\nHit next and we’ll draw it.',
  },
  s1c1: {
    es: 'Vamos a parar el aire y a fijarnos solo en unas pocas columnas. Las rayas marcan dónde están cuando no suena nada.\nDale a siguiente.',
    en: 'Let’s stop the air and look at just a few columns. The dashes mark where they sit when nothing sounds.\nHit next.',
  },
  s1c2: {
    es: 'Debajo sale una gráfica con un punto por columna. Dice cuánto se ha movido cada una. Ahora mismo nada: todas a 0.\nDale a siguiente.',
    en: 'Below there’s a graph with one point per column. It tells you how far each one has moved. Right now, nothing: all at 0.\nHit next.',
  },
  s1c3: {
    es: 'Mira la columna rosa: se va a la derecha y su punto, abajo, sube.\nDale a siguiente y pruebas tú.',
    en: 'Look at the pink column: it goes to the right and its point, below, goes up.\nHit next and try it yourself.',
  },
  s1c4: {
    es: 'Te toca. Fíjate en lo que hace el punto de abajo cuando mueves la columna.\nArrastra la columna rosa hacia un lado.',
    en: 'Your turn. Watch what the point below does when you move the column.\nDrag the pink column to one side.',
  },
  s1c4r: {
    es: 'Hacia la derecha, su punto sube.\nAhora llévala a la izquierda.',
    en: 'To the right, its point goes up.\nNow take it to the left.',
  },
  s1c4l: {
    es: 'Hacia la izquierda, su punto baja.\nAhora llévala a la derecha.',
    en: 'To the left, its point goes down.\nNow take it to the right.',
  },
  s1c4ok: {
    es: 'Eso es. Y cuanto más lejos te llevas la columna, más lejos se va su punto.\nDale a siguiente.',
    en: 'That’s it. And the further you take the column, the further its point goes.\nHit next.',
  },
  s1c5: {
    es: (missing) => 'Ahora las colocas tú todas. Cada punto tiene su círculo.\nArrastra las columnas hasta meter cada punto en el suyo. '
      + (missing === 1 ? 'Te falta 1.' : `Te faltan ${missing}.`),
    en: (missing) => 'Now you place them all. Each point has its own circle.\nDrag the columns until every point is in its own. '
      + `${missing} to go.`,
  },
  // once the first one is in place, the instructions have been read
  s1c5more: {
    es: (missing) => `¡Bien!\nSigue, que te ${missing === 1 ? 'falta 1' : `faltan ${missing}`}.`,
    en: (missing) => `Good!\nKeep going, ${missing} to go.`,
  },
  s1c5up: {
    es: 'Al revés: para que ese punto suba,\nmueve la columna a la derecha.',
    en: 'The other way: to make that point go up,\nmove the column to the right.',
  },
  s1c5down: {
    es: 'Al revés: para que ese punto baje,\nmueve la columna a la izquierda.',
    en: 'The other way: to make that point go down,\nmove the column to the left.',
  },
  s1c5ok: {
    es: '¡Toma ya!',
    en: 'Nice!',
  },
  s1c6: {
    es: 'Acabas de colocar el aire como está en un instante de una nota. Une los puntos y ahí la tienes: la onda.\nDale a siguiente y le damos al play.',
    en: 'You’ve just placed the air the way it is at one instant of a note. Join the points and there it is: the wave.\nHit next and we’ll press play.',
  },
  // the reader has gone on without placing the air
  s1c6given: {
    es: 'Así está el aire en un instante de una nota. Une los puntos y ahí la tienes: la onda.\nDale a siguiente y le damos al play.',
    en: 'This is how the air is at one instant of a note. Join the points and there it is: the wave.\nHit next and we’ll press play.',
  },
  s1c7: {
    es: 'Arriba, el aire yendo y viniendo. Abajo, la misma onda viajando hacia el oído.',
    en: 'Above, the air going back and forth. Below, the same wave travelling towards the ear.',
  },
  again: { es: '↻ otra vez', en: '↻ again' },
  pause: { es: '⏸ pausar', en: '⏸ pause' },
  play: { es: '▶ seguir', en: '▶ play' },
  slow: { es: 'cámara lenta', en: 'slow motion' },
  ear: { es: 'oído', en: 'ear' },

  /* ---------- Stage 2 · a note is a frequency ---------- */
  s2h: { es: 'Una nota es una frecuencia', en: 'A note is a frequency' },
  s2p1: {
    es: 'Las notas musicales no son más que aire vibrando más rápido o más despacio. Cuántas veces vibra cada segundo es la frecuencia, y se mide en hercios (Hz).',
    en: 'Musical notes are nothing but air vibrating faster or slower. How many times it vibrates each second is the frequency, and we measure it in hertz (Hz).',
  },
  s2k: {
    es: 'Cuanto más rápido vibra el aire, más aguda es la nota. Ya está, no hay más.',
    en: 'The faster the air vibrates, the higher the note. That’s it, that’s all there is.',
  },
  s2c0: {
    es: 'Arriba, el aire a cámara lenta. Abajo, su onda. Esto es un La: 440 vibraciones por segundo, literalmente.\nDale a ▶ escuchar.',
    en: 'Above, the air in slow motion. Below, its wave. This is an A: literally 440 vibrations per second.\nHit ▶ listen.',
  },
  s2c1: {
    es: 'Tu altavoz está yendo y viniendo 440 veces por segundo, nada más.\nMueve la barra de la frecuencia y escucha.',
    en: 'Your speaker is going back and forth 440 times a second, nothing else.\nMove the frequency slider and listen.',
  },
  toolow: { es: 'demasiado grave para oírse', en: 'too low to be heard' },
  toohigh: { es: 'demasiado agudo para oírse', en: 'too high to be heard' },
  freq: { es: 'frecuencia', en: 'frequency' },
  realspeed: { es: 'velocidad real', en: 'real speed' },
  realon: {
    es: 'a velocidad real, un borrón',
    en: 'at real speed, a blur',
  },
  slowmo: { es: 'cámara lenta', en: 'slow motion' },

  /* ---------- Stage 3 · a microphone ---------- */
  s3h: { es: 'Un micrófono', en: 'A microphone' },
  s3p1: {
    es: 'Un micrófono solo hace una cosa: medir cuánto se mueve el aire en UN punto, a lo largo del tiempo.',
    en: 'A microphone does just one thing: it measures how much the air moves at ONE point, over time.',
  },
  s3k: {
    es: 'Tu voz también es aire yendo y viniendo, solo que en una onda mucho más imperfecta.',
    en: 'Your voice is also air going back and forth, just in a far less perfect wave.',
  },
  s3c0: {
    es: 'El micrófono está quieto en medio del aire. El punto rosa es el aire que tiene justo delante: derecha, izquierda, derecha…\nDale a siguiente.',
    en: 'The microphone sits still in the middle of the air. The pink dot is the air right in front of it: right, left, right…\nHit next.',
  },
  s3c1: {
    es: 'Y eso es lo que va apuntando: cuánto se ha movido ese punto en cada instante. Ojo, que el eje de abajo ahora es el tiempo.\nDale a siguiente.',
    en: 'And that is what it writes down: how far that dot has moved at each instant. Careful, the axis below is now time.\nHit next.',
  },
  s3c2: {
    es: 'Con una nota pura sale un seno perfecto. ¿Y con tu voz?\nDale a 🎙 grabar mi voz y di “aaaa”.',
    en: 'A pure note gives a perfect sine. What about your voice?\nHit 🎙 record my voice and say “aaaa”.',
  },
  s3c2again: {
    es: '¿Quieres probar con otra cosa?\nDale a 🎙 grabar otra vez.',
    en: 'Want to try something else?\nHit 🎙 record again.',
  },
  s3c2example: {
    es: 'Sin micrófono también se puede.\nDale a ▶ grabación de ejemplo.',
    en: 'It works without a microphone too.\nHit ▶ example recording.',
  },
  s3crec: {
    es: (secondsLeft) => `Te estoy grabando.\nHabla o canta… ${secondsLeft}`,
    en: (secondsLeft) => `I’m recording you.\nSpeak or sing… ${secondsLeft}`,
  },
  s3c3playing: {
    es: 'Esta es la grabación entera, tal cual sale del micrófono. Escucha.',
    en: 'This is the whole recording, just as it comes out of the microphone. Listen.',
  },
  s3c3listen: {
    es: 'Esta es la grabación entera, tal cual sale del micrófono.\nDale a ▶ escuchar.',
    en: 'This is the whole recording, just as it comes out of the microphone.\nHit ▶ listen.',
  },
  s3c3: {
    es: 'El aire va y viene tan rápido que aquí solo se ve un borrón. Vamos a frenarlo.\nToca la gráfica donde quieras.',
    en: 'The air goes back and forth so fast that all you see here is a blur. Let’s slow it down.\nTap the graph wherever you like.',
  },
  s3c4: {
    es: '¡Ahí está! A cámara superlenta se ve el aire yendo y viniendo, con una forma mucho menos perfecta que la nota pura.\nMueve la barra de cámara lenta hasta que se oiga la voz.',
    en: 'There it is! In super slow motion you see the air going back and forth, in a shape far less perfect than the pure note.\nMove the slow motion slider until you hear the voice.',
  },
  s3c4moving: {
    es: 'A velocidad real se oye la voz. Si la frenas, se va haciendo más grave… hasta que deja de oírse.',
    en: 'At real speed you hear the voice. Slow it down and it gets lower and lower… until you can’t hear it any more.',
  },
  s3c4box: {
    es: 'La gráfica pequeña es la grabación entera, y el recuadro, el momento que estás viendo.\nArrastra el recuadro a otro momento.',
    en: 'The small graph is the whole recording, and the box is the moment you’re looking at.\nDrag the box to another moment.',
  },
  s3tip: {
    es: 'graba otra vez diciendo “sss” y compara: no se parece en nada',
    en: 'record again saying “sss” and compare: nothing alike',
  },
  sound: { es: '🔊 sonido', en: '🔊 sound' },
  slower: {
    es: (slowdown) => `${slowdown}× más lento`,
    en: (slowdown) => `${slowdown}× slower`,
  },
  period: {
    es: (hertz, note) => `se repite ${hertz} veces por segundo: un ${note}`,
    en: (hertz, note) => `repeats ${hertz} times a second: ${note}`,
  },
  heardat: {
    es: (hertz) => `así de lento, ${hertz} veces por segundo`,
    en: (hertz) => `this slow, ${hertz} times a second`,
  },
  tooslow: { es: 'demasiado lento para oírse', en: 'too slow to be heard' },
  recvoice: { es: '🎙 grabar mi voz', en: '🎙 record my voice' },
  recagain: { es: '🎙 grabar otra vez', en: '🎙 record again' },
  example: { es: '▶ grabación de ejemplo', en: '▶ example recording' },
  micro: { es: 'micrófono', en: 'microphone' },
  micask: {
    es: 'dale permiso al navegador para usar el micrófono…',
    en: 'let the browser use the microphone…',
  },
  micno: {
    es: 'no encuentro el micrófono, o no me has dado permiso: tira de la grabación de ejemplo',
    en: 'I can’t find the microphone, or you haven’t let me use it: go with the example recording',
  },
  recno: {
    es: 'este navegador no deja grabar: tira de la grabación de ejemplo',
    en: 'this browser won’t record: go with the example recording',
  },
  exsynth: {
    es: 'ojo: el ejemplo no es una voz de verdad, la ha hecho el ordenador',
    en: 'careful: the example is not a real voice, the computer made it',
  },

  /* ---------- Stage 4 · a guitar string ---------- */
  s4h: { es: 'Una cuerda de guitarra', en: 'A guitar string' },
  s4p1: {
    es: 'Entonces una nota de guitarra será un seno perfecto, ¿no? Pues no. Y la culpa la tiene la cuerda: está atada por los dos extremos.',
    en: 'So a guitar note must be a perfect sine, right? Well, no. And it’s the string’s fault: it is tied at both ends.',
  },
  s4k0: {
    es: 'En una cuerda atada solo caben las ondas con medias ondas justas: 1, 2, 3, 4…',
    en: 'On a tied string only waves with a whole number of half waves fit: 1, 2, 3, 4…',
  },
  s4k1: {
    es: 'La cuerda es la suma de todas las ondas que caben.',
    en: 'The string is the sum of all the waves that fit.',
  },
  s4k3: {
    es: 'Eso es el timbre: qué ondas suenan, y cómo de fuerte cada una.',
    en: 'That is timbre: which waves sound, and how strongly each one.',
  },
  s4c0: {
    es: 'Esta es la cuerda, atada a izquierda y derecha. Pero la onda se sale por la derecha: así no puede vibrar.\nArrastra el botón hasta que la onda acabe justo en el extremo derecho.',
    en: 'This is the string, tied left and right. But the wave misses the right end: it can’t vibrate like that.\nDrag the knob until the wave ends exactly at the right end.',
  },
  s4cno: {
    es: 'Esta no cabe: no acaba en el extremo derecho, y ahí la cuerda está atada.\nSigue arrastrando.',
    en: 'This one doesn’t fit: it doesn’t end at the right end, and the string is tied there.\nKeep dragging.',
  },
  s4cnear: {
    es: (toTheRight) => `¡Casi!\nUn pelín más a la ${toTheRight ? 'derecha' : 'izquierda'}.`,
    en: (toTheRight) => `Almost!\nA tiny bit more to the ${toTheRight ? 'right' : 'left'}.`,
  },
  s4cmore: {
    es: '\nBusca otra que quepa.',
    en: '\nFind another one that fits.',
  },
  s4cfit: {
    es: (n) => `¡Cabe! n = ${n}: ` + (n === 1 ? 'media onda justa.' : `${n} medias ondas justas.`),
    en: (n) => `It fits! n = ${n}: ` + (n === 1 ? 'exactly half a wave.' : `exactly ${n} half waves.`),
  },
  s4cok: {
    es: 'Ya tienes tres.\nDale a siguiente.',
    en: 'You’ve got three.\nHit next.',
  },
  s4c1: {
    es: 'Arriba, la cuerda. Debajo, las seis primeras ondas que caben. Y fíjate: cada una de estas SÍ es una nota pura.\nToca tres de ellas para oírlas.',
    en: 'On top, the string. Below, the first six waves that fit. And look: each of these IS a pure note.\nTap three of them to hear them.',
  },
  s4ctapmore: { es: '\nToca otra distinta.', en: '\nTap a different one.' },
  s4cpluckall: {
    es: '\nAhora todas a la vez: dale a ▶ tocar la cuerda.',
    en: '\nNow all at once: hit ▶ pluck the string.',
  },
  s4cpluck: {
    es: '\nDale a ▶ tocar la cuerda y escucha.',
    en: '\nHit ▶ pluck the string and listen.',
  },
  s4hear: {
    es: (n, note, stringNote) => [
      `n = 1, la fundamental: ${note}, la nota que tocas.`,
      `n = 2: ${note} otra vez, una octava más aguda.`,
      `n = 3: ¡${note}! Tocas un ${stringNote} y también suena un ${note}.`,
      `n = 4: ${note}, dos octavas más aguda que la fundamental.`,
      `n = 5: ${note}, otra nota más.`,
      `n = 6: ${note} otra vez, una octava más aguda que el de n = 3.`,
    ][n - 1],
    en: (n, note, stringNote) => [
      `n = 1, the fundamental: ${note}, the note you play.`,
      `n = 2: ${note} again, one octave higher.`,
      `n = 3: ${note}! You play an ${stringNote} and a ${note} sounds too.`,
      `n = 4: ${note}, two octaves above the fundamental.`,
      `n = 5: ${note}, yet another note.`,
      `n = 6: ${note} again, one octave above the one at n = 3.`,
    ][n - 1],
  },
  s4c2ok: {
    es: (note) => `Todas a la vez y… ¡suena un ${note} con timbre de guitarra!\nDale a siguiente.`,
    en: (note) => `All at once and… it’s an ${note} that sounds like a guitar!\nHit next.`,
  },
  s4cfund: {
    es: '¿Y si dejo sonar una sola onda?\nDale a solo la fundamental.',
    en: 'What if only one wave sounds?\nHit fundamental only.',
  },
  s4csix: {
    es: '\nAhora dale a marcar las 6.',
    en: '\nNow hit tick all 6.',
  },
  s4cguitar: {
    es: '\nAhora dale a ↻ como una guitarra.',
    en: '\nNow hit ↻ like a guitar.',
  },
  s4c2: {
    es: 'Ahora mandas tú. Las casillas dicen qué ondas suenan; las barras, cómo de fuerte.\nCambia lo que quieras y toca la cuerda.',
    en: 'Now you’re in charge. The boxes say which waves sound; the sliders, how strongly.\nChange whatever you like and pluck the string.',
  },
  s4only: {
    es: 'La fundamental sola es un seno puro. Suena a pitido, no a guitarra.',
    en: 'The fundamental alone is a pure sine. It sounds like a beep, not like a guitar.',
  },
  s4six6: {
    es: 'Con las 6 primeras ya suena a cuerda, pero como apagada: le faltan las más agudas.',
    en: 'With the first 6 it already sounds like a string, but a bit dull: the highest ones are missing.',
  },
  s4all: {
    es: (note) => `Con las 100 primeras: un ${note} con timbre de guitarra.`,
    en: (note) => `With the first 100: an ${note} that sounds like a guitar.`,
  },
  s4mix: {
    es: 'Otra mezcla de ondas, otro sonido.',
    en: 'Another mix of waves, another sound.',
  },
  rest7: {
    es: (last) => `n = 7…${last}: las demás de una guitarra`,
    en: (last) => `n = 7…${last}: the rest of a guitar`,
  },
  nofit: { es: 'no cabe', en: 'does not fit' },
  pluck: {
    es: '▶ tocar la cuerda',
    en: '▶ pluck the string',
  },
  six: { es: 'marcar las 6', en: 'tick all 6' },
  onlyfund: { es: 'solo la fundamental', en: 'fundamental only' },
  asguitar: { es: '↻ como una guitarra', en: '↻ like a guitar' },

  /* ---------- Stage 5 · timbre ---------- */
  s5h: { es: 'El timbre', en: 'Timbre' },
  s5p1: {
    es: 'Lo crucial es cuáles vibran y cómo de fuerte. Esa combinación es lo que tu cerebro oye como una guitarra, o como la voz de tu madre.',
    en: 'What matters is which ones vibrate and how strongly. That combination is what your brain hears as a guitar, or as your mum’s voice.',
  },
  s5k: {
    es: 'Todo sonido es una suma de frecuencias puras.',
    en: 'Every sound is a sum of pure frequencies.',
  },
  s5c0: {
    es: 'Cada barra es una frecuencia. Ahora solo hay una: una nota pura. Abajo, su onda.\nDale a ▶ escuchar.',
    en: 'Each bar is a frequency. Now there’s only one: a pure note. Below, its wave.\nHit ▶ listen.',
  },
  s5c1: {
    es: 'Vamos a meterle más frecuencias a la nota.\nArrastra hacia arriba las barras vacías.',
    en: 'Let’s throw more frequencies into the note.\nDrag the empty bars upwards.',
  },
  // a bar has been raised, and nothing sounds
  s5c1silent: {
    es: 'Cada barra es una frecuencia. Abajo, la onda que sale al sumarlas.\nDale a ▶ escuchar.',
    en: 'Each bar is a frequency. Below, the wave they add up to.\nHit ▶ listen.',
  },
  s5c2: {
    es: 'La nota es la misma, pero suena distinta y su onda tiene otra forma. Sigue jugando con las barras lo que quieras.\nSigue con la flecha ↓ de abajo.',
    en: 'The note is the same, but it sounds different and its wave has another shape. Play with the bars as long as you like.\nTo go on, hit the arrow ↓ below.',
  },
  pure: { es: 'nota pura', en: 'pure note' },
  likestring: { es: 'como la cuerda', en: 'like the string' },
  amplitude: { es: 'amplitud', en: 'amplitude' },

  /* ---------- Stage 6 · how a voice message travels ---------- */
  s6h: { es: 'Cómo viaja tu audio', en: 'How your voice message travels' },
  s6p1: {
    es: 'Tu audio es una lista larguísima de números. ¿Los manda todos el móvil? Qué va. Manda poquísimos, y aun así se entiende.',
    en: 'Your voice message is a ridiculously long list of numbers. Does the phone send them all? No way. It sends very few, and you still understand it.',
  },
  s6k: {
    es: 'Con las frecuencias más fuertes basta para entenderlo.',
    en: 'The strongest frequencies are enough to understand it.',
  },
  s6k3: {
    es: 'Así viaja un audio: con unos pocos números en vez de miles.',
    en: 'That’s how a voice message travels: a few numbers instead of thousands.',
  },
  s6c0: {
    es: 'Arriba, tu audio entero. Debajo, ampliado, un trocito de tu voz. Cada puntito es un número, y aquí hay unos mil.\nDale a siguiente.',
    en: 'On top, your whole recording. Below, enlarged, a little piece of your voice. Each dot is a number, and there are about a thousand here.\nHit next.',
  },
  s6c0ex: {
    es: 'Arriba, un audio entero. Debajo, ampliado, un trocito. Cada puntito es un número, y aquí hay unos mil.\nDale a siguiente, o graba tu voz.',
    en: 'On top, a whole recording. Below, enlarged, a little piece. Each dot is a number, and there are about a thousand here.\nHit next, or record your voice.',
  },
  s6c1: {
    es: 'Como en la guitarra: este trocito es una suma de frecuencias puras. La línea amarilla es la suma, y de momento lleva una.\nMueve la barra para ir sumando más.',
    en: 'Just like the guitar: this little piece is a sum of pure frequencies. The yellow line is the sum, and so far it has one.\nMove the slider to add more.',
  },
  // level: 0 to 3, how alike the sum and the original are
  s6c1n: {
    es: (count, level) => `Con ${count === 1 ? '1 frecuencia' : `${count} frecuencias`}, `
      + ['la suma aún no se parece al original.\nSuma más.', 'la suma ya se va pareciendo.\nSuma más.',
        'la suma es casi igual que el original.\nDale a siguiente.',
        'la suma es clavada al original.\nDale a siguiente.'][level],
    en: (count, level) => `With ${count === 1 ? '1 frequency' : `${count} frequencies`}, `
      + ['the sum doesn’t look like the original yet.\nAdd more.', 'the sum is starting to look like it.\nAdd more.',
        'the sum is almost the same as the original.\nHit next.',
        'the sum is spot on.\nHit next.'][level],
  },
  s6c2: {
    es: 'Lo mismo, pero ahora con el audio entero: arriba, el original; abajo, el reconstruido con unas pocas frecuencias.\nDale a ▶ reconstruido.',
    en: 'Same thing, but now with the whole recording: on top, the original; below, the one rebuilt from a few frequencies.\nHit ▶ rebuilt.',
  },
  s6c2again: {
    es: 'Has cambiado cuántas frecuencias hay.\nDale a ▶ reconstruido otra vez.',
    en: 'You’ve changed how many frequencies there are.\nHit ▶ rebuilt again.',
  },
  s6c2o: {
    es: 'Ahora compáralo con lo que grabó el micrófono.\nDale a ▶ original.',
    en: 'Now compare it with what the microphone recorded.\nHit ▶ original.',
  },
  s6c2x: {
    es: '¿Se parecen? Puedes cambiar cuántas frecuencias hay y volver a escuchar.\nDale a siguiente.',
    en: 'Do they sound alike? You can change how many frequencies there are and listen again.\nHit next.',
  },
  s6c3: {
    es: 'Y aquí está la gracia: para mandar cada frecuencia bastan 3 números. Cuál es, cómo de fuerte suena y dónde empieza.\nDale a siguiente.',
    en: 'And here’s the beauty of it: to send each frequency, 3 numbers are enough. Which one it is, how strong it sounds and where it starts.\nHit next.',
  },
  s6c4: {
    es: (count, numbers) => `${count === 1 ? '1 frecuencia' : `${count} frecuencias`} × 3 números = ${numbers} números. Y antes eran mil.`,
    en: (count, numbers) => `${count === 1 ? '1 frequency' : `${count} frequencies`} × 3 numbers = ${numbers} numbers. It used to be a thousand.`,
  },
  s6c4play: {
    es: '\nDale a ▶ reconstruido y escucha cómo suena.',
    en: '\nHit ▶ rebuilt and hear how it sounds.',
  },
  s6c4next: {
    es: '\nDale a siguiente, que ahora juegas tú.',
    en: '\nHit next, now it’s your turn to play.',
  },
  s6c5: {
    es: 'Cada barra es una frecuencia de la voz: las graves a la izquierda, las agudas a la derecha.\nToca una barra para elegirla.',
    en: 'Each bar is a frequency of the voice: low ones on the left, high ones on the right.\nTap a bar to choose it.',
  },
  s6c5b: {
    es: 'Ya la tienes elegida, en rosa.\nArrastra hacia arriba para que suene más, o hacia abajo para que suene menos.',
    en: 'You’ve got it, in pink.\nDrag up to make it louder, or down to make it quieter.',
  },
  s6c5several: {
    es: 'Ya las tienes elegidas, en rosa.\nArrastra hacia arriba para que suenen más, o hacia abajo para que suenen menos.',
    en: 'You’ve got them, in pink.\nDrag up to make them louder, or down to make them quieter.',
  },
  s6c5n: {
    es: 'Eso que oyes es el audio con tu cambio.\nAhora dale a elegir agudas.',
    en: 'What you hear is the recording with your change.\nNow hit choose high.',
  },
  s6c5down: {
    es: 'Tienes elegidas todas las agudas.\nArrastra hacia abajo, hasta el fondo, a ver qué pasa.',
    en: 'You’ve got all the high ones.\nDrag down, all the way, and see what happens.',
  },
  s6tip: {
    es: 'toca una barra, o pasa el dedo de lado para elegir varias',
    en: 'tap a bar, or slide your finger sideways to choose several',
  },
  chooseall: { es: 'elegir todas', en: 'choose all' },
  chooselow: { es: 'elegir graves', en: 'choose low' },
  choosehigh: { es: 'elegir agudas', en: 'choose high' },
  playmix: { es: '▶ mi mezcla', en: '▶ my mix' },
  yourmix: { es: 'tu mezcla', en: 'your mix' },
  asrecorded: { es: 'la rayita: como estaba', en: 'the mark: as it was' },
  lownotes: { es: 'graves', en: 'low' },
  highnotes: { es: 'agudas', en: 'high' },
  likeoriginal: { es: '↻ como el original', en: '↻ like the original' },
  s6c5end: {
    es: 'Cuanto más bajas las agudas, más apagada suena la voz, como al otro lado de una puerta. Juega con las barras lo que quieras.\nSigue con la flecha ↓ de abajo.',
    en: 'The lower the high ones go, the duller the voice sounds, as if behind a door. Play with the bars as long as you like.\nTo go on, hit the arrow ↓ below.',
  },
  s6crec: {
    es: 'Te estoy grabando.\nHabla o canta.',
    en: 'I’m recording you.\nSpeak or sing.',
  },
  wholeaudio: { es: 'tu audio entero', en: 'your whole recording' },
  wholeaudiotap: {
    es: 'tu audio entero (toca para elegir otro trocito)',
    en: 'your whole recording (touch to choose another piece)',
  },
  thispiece: { es: 'el trocito del recuadro, ampliado', en: 'the piece in the box, enlarged' },
  freqs: { es: 'frecuencias', en: 'frequencies' },
  andmore: {
    es: (count) => `… y ${count} más`,
    en: (count) => `… and ${count} more`,
  },
  threenumbers: {
    es: (frequency, strength, startsAt) => `frecuencia ${frequency} · fuerza ${strength} · inicio ${startsAt}`,
    en: (frequency, strength, startsAt) => `frequency ${frequency} · strength ${strength} · start ${startsAt}`,
  },
  rebuiltwith: {
    es: (count) => `reconstruido con ${count === 1 ? '1 frecuencia' : `${count} frecuencias`} por trocito`,
    en: (count) => `rebuilt with ${count === 1 ? '1 frequency' : `${count} frequencies`} per piece`,
  },
  gridis: {
    es: 'cada cuadrito es un número',
    en: 'each little square is a number',
  },
  ofnumbers: {
    es: (lit) => `se mandan ${lit} de mil`,
    en: (lit) => `${lit} of a thousand are sent`,
  },
  recnow: {
    es: (secondsLeft) => `grabando… ${secondsLeft} s`,
    en: (secondsLeft) => `recording… ${secondsLeft} s`,
  },
  recdone: { es: 'Grabado. Así suena tu voz:', en: 'Recorded. This is how your voice sounds:' },
  recquiet: {
    es: 'Casi no se ha oído nada: acércate al micro y graba otra vez.',
    en: 'I could hardly hear a thing: get closer to the mic and record again.',
  },
  playorig: { es: '▶ original', en: '▶ original' },
  playrecon: { es: '▶ reconstruido', en: '▶ rebuilt' },
  srcvoice: {
    es: 'Este audio es tu voz.',
    en: 'This is your voice.',
  },
  srcsample: {
    es: 'Este audio es un ejemplo hecho por ordenador. Con tu voz mola más.',
    en: 'This recording is an example made by the computer. It’s way cooler with your voice.',
  },
  original: { es: 'original', en: 'original' },
  sumofwaves: { es: 'suma', en: 'sum' },

  /* ---------- Stage 7 · headphones that remove noise ---------- */
  nch: { es: 'Auriculares que quitan el ruido', en: 'Headphones that remove noise' },
  ncp1: {
    es: 'Un ruido es una onda. ¿Y si le sumo exactamente la misma onda, pero al revés?',
    en: 'A noise is a wave. What if I add exactly the same wave to it, but upside down?',
  },
  ncnote: {
    es: 'Un poco de honestidad: aquí las dos ondas se suman dentro de tu móvil u ordenador. Un auricular de verdad las suma en el aire, y nunca le sale perfecto.',
    en: 'A bit of honesty: here the two waves are added inside your phone or computer. A real headphone adds them in the air, and never gets it perfect.',
  },
  nck: {
    es: 'Si el aire no se mueve, no hay sonido. Silencio.',
    en: 'If the air doesn’t move, there’s no sound. Silence.',
  },
  nck3: {
    es: 'El auricular solo le da la vuelta al ruido. Tu audio ni lo toca.',
    en: 'The headphone only flips the noise. It doesn’t touch your recording.',
  },
  nck6: {
    es: 'Un auricular quita lo grave. Con lo agudo no puede casi nada.',
    en: 'A headphone removes the low sounds. Against the high ones it can hardly do a thing.',
  },
  nc6: {
    es: 'Vamos con un auricular más real. El sonido de fuera es ahora tu audio, y cada barra, una frecuencia: graves a la izquierda, agudas a la derecha.\nDale a ▶ escuchar.',
    en: 'Let’s try a more realistic headphone. The sound from outside is now your recording, and each bar is a frequency: low on the left, high on the right.\nHit ▶ listen.',
  },
  nc6listening: {
    es: 'Así suena sin auricular. Lo relleno es lo que oyes, y ahora lo oyes todo.\nEnciende el auricular.',
    en: 'This is how it sounds with no headphone. The filled part is what you hear, and right now you hear it all.\nSwitch the headphone on.',
  },
  nc6b: {
    es: 'Lo grave se ha ido. Lo agudo sigue ahí, porque con eso el auricular siempre llega tarde.',
    en: 'The low sounds are gone. The high ones are still there, because for those the headphone is always late.',
  },
  nc6tip: {
    es: 'graba otra vez con un ventilador o un motor de fondo, y prueba',
    en: 'record again with a fan or an engine in the background, and try it',
  },
  ncgraph: {
    es: 'así se mueven los huesecitos del oído',
    en: 'how the little bones of your ear move',
  },
  ncoutside: { es: 'contorno: fuera', en: 'outline: outside' },
  ncyouhear: { es: 'relleno: lo que oyes', en: 'filled: what you hear' },
  ncbass: { es: 'grave', en: 'low' },
  nctreble: { es: 'agudo', en: 'high' },
  nck4: {
    es: 'La onda al revés tiene que ser igual de fuerte y llegar justo a la vez.',
    en: 'The upside-down wave has to be just as strong and arrive right on time.',
  },
  ncplay: {
    es: 'Para seguir necesitas oírlo.\nDale a ▶ escuchar.',
    en: 'To go on you need to hear it.\nHit ▶ listen.',
  },
  nc0: {
    es: 'Esto es un ruido: un zumbido que empuja el aire a un lado y a otro, hasta tu oído, a la derecha.\nDale a ▶ escuchar.',
    en: 'This is a noise: a hum that pushes the air one way and the other, all the way to your ear, on the right.\nHit ▶ listen.',
  },
  nc0b: {
    es: 'Ese zumbido tan feo es este aire moviéndose. La curva de abajo es lo que nota tu oído.\nDéjalo sonando y dale a siguiente.',
    en: 'That ugly hum is this air moving. The curve below is what your ear feels.\nLeave it on and hit next.',
  },
  nc1: {
    es: 'Arriba, el ruido. En medio, el auricular haciendo la misma onda. Abajo, las dos juntas: el aire se mueve el doble y suena más fuerte. Vaya negocio.\nDale a ⇅ al revés.',
    en: 'On top, the noise. In the middle, the headphone making the same wave. Below, both together: the air moves twice as far and it sounds louder. Great deal.\nHit ⇅ upside down.',
  },
  nc1b: {
    es: 'Cuando uno empuja a un lado, el otro empuja al contrario. Mira la fila de abajo: el aire ni se mueve, y no suena nada.\nDale a siguiente.',
    en: 'When one pushes one way, the other pushes back. Look at the bottom row: the air doesn’t even move, and nothing sounds.\nHit next.',
  },
  nc2: {
    es: 'Ahora las dos en el mismo sitio: cada una viene por su tubo y se juntan justo antes de tu oído.\nEnciende el auricular.',
    en: 'Now both in the same place: each comes along its own tube and they meet right before your ear.\nSwitch the headphone on.',
  },
  nc2b: {
    es: 'El ruido empuja hacia la sombra rosa; el auricular, igual de fuerte, hacia la morada. Y el aire se queda en medio, quieto.\nDale a siguiente.',
    en: 'The noise pushes towards the pink shadow; the headphone, just as hard, towards the purple one. And the air stays in the middle, still.\nHit next.',
  },
  nc3: {
    es: 'Por el tubo verde llega tu audio, pero con el zumbido encima no hay quien lo oiga.\nEnciende el auricular.',
    en: 'Your recording comes along the green tube, but good luck hearing it with that hum on top.\nSwitch the headphone on.',
  },
  nc3b: {
    es: 'El ruido y el auricular se anulan entre ellos, y el aire se mueve solo con tu audio.\nDale a siguiente.',
    en: 'The noise and the headphone cancel each other out, and the air moves only with your recording.\nHit next.',
  },
  nc4: {
    es: '¿Y si el auricular no empuja igual de fuerte? Las flechas dicen cuánto empuja cada uno.\nMueve la barra de la fuerza y mira las flechas.',
    en: 'What if the headphone doesn’t push just as hard? The arrows show how hard each one pushes.\nMove the strength slider and watch the arrows.',
  },
  nc4weak: {
    es: 'El auricular se queda corto: su flecha es más pequeña, gana el ruido, y se oye.\nSube la fuerza hasta que empaten.',
    en: 'The headphone falls short: its arrow is smaller, the noise wins, and you hear it.\nRaise the strength until it’s a tie.',
  },
  nc4strong: {
    es: 'El auricular se pasa: su flecha es más larga, gana él, y se oye.\nBaja la fuerza hasta que empaten.',
    en: 'The headphone overdoes it: its arrow is longer, it wins, and you hear it.\nLower the strength until it’s a tie.',
  },
  nc4equal: {
    es: 'Empate. El aire no se mueve: silencio.\nDale a siguiente.',
    en: 'A tie. The air doesn’t move: silence.\nHit next.',
  },
  nc5: {
    es: 'Ahora empujan igual de fuerte y a la vez: silencio. ¿Y si el auricular llega un pelín tarde?\nMueve la barra hacia “tarde”.',
    en: 'Now they push just as hard and at the same time: silence. What if the headphone is a tiny bit late?\nMove the slider towards “late”.',
  },
  nc5still: {
    es: 'Llega a tiempo: silencio.',
    en: 'It’s on time: silence.',
  },
  nc5worse: {
    es: 'Llega tan tarde que empuja hacia el mismo lado que el ruido. Suena más que sin auricular.',
    en: 'It’s so late that it pushes the same way as the noise. It’s louder than with no headphone at all.',
  },
  nc5some: {
    es: (percent) => `Llega tarde y ya no hay empate: oyes un ${percent} % del ruido.`,
    en: (percent) => `It’s late and it’s no longer a tie: you hear ${percent} % of the noise.`,
  },
  nc5high: {
    es: (percent) => `Oyes un ${percent} %. Un ruido agudo va y viene más rápido, así que el mismo retraso lo fastidia mucho más.`,
    en: (percent) => `You hear ${percent} %. A high noise goes back and forth faster, so the same delay ruins it much more.`,
  },
  nc5dolate: {
    es: '\nMueve la barra un poquito hacia “tarde”.',
    en: '\nMove the slider a little towards “late”.',
  },
  nc5dopitch: {
    es: '\nAhora prueba con uno agudo: dale a ruido agudo.',
    en: '\nNow try a high one: hit high noise.',
  },
  ncrow1: { es: 'el ruido', en: 'the noise' },
  ncrow2: { es: 'la onda del auricular', en: "the headphone's wave" },
  ncrow3: { es: 'las dos juntas: lo que llega a tu oído', en: 'both together: what reaches your ear' },
  ncrowvoice: { es: 'tu audio', en: 'your recording' },
  nctogether: { es: 'lo que oyes', en: 'what you hear' },
  nctogethervoice: { es: 'oyes las dos cosas', en: 'you hear both' },
  nctogethervoiceon: { es: 'solo tu audio', en: 'just your recording' },
  ncheard: { es: 'ruido que oyes', en: 'noise you hear' },
  ncsilence: { es: 'silencio', en: 'silence' },
  ncnone: { es: 'sin auricular', en: 'no headphone' },
  ncdouble: { es: 'el doble', en: 'double' },
  nclisten: { es: '▶ escuchar', en: '▶ listen' },
  ncflip: { es: '⇅ al revés', en: '⇅ upside down' },
  ncheadphoneoff: { es: 'auricular: apagado', en: 'headphone: off' },
  ncheadphoneon: { es: 'auricular: encendido', en: 'headphone: on' },
  ncstrength: { es: 'fuerza de la onda del auricular', en: "strength of the headphone's wave" },
  ncnothing: { es: 'nada', en: 'none' },
  ncarrives: { es: 'la onda del auricular llega', en: "the headphone's wave arrives" },
  ncontime: { es: 'a tiempo', en: 'on time' },
  nclate: { es: 'tarde', en: 'late' },
  nchigh: { es: 'ruido agudo', en: 'high noise' },
  ncperfect: { es: '↻ a tiempo otra vez', en: '↻ on time again' },

  /* ---------- Stage 7 · tides (off the page for now: see js/stages/s7-tides.js) ---------- */
  s7h: { es: 'Las mareas', en: 'Tides' },
  s7p1: {
    es: 'La marea sube y baja; a lo largo de un día dibuja una onda. La mueven fuerzas periódicas: la gravedad de la Luna, la del Sol, y más. Cada una es un seno puro.',
    en: 'The tide goes up and down; over a day it draws a wave. It is driven by periodic forces: the Moon’s gravity, the Sun’s, and more. Each one is a pure sine.',
  },
  s7k: {
    es: 'Sumando unas pocas ondas puras se predice la marea.',
    en: 'Adding a few pure waves predicts the tide.',
  },
  rest: { es: 'resto', en: 'the rest' },
  moon: { es: 'Luna', en: 'Moon' },
  sun: { es: 'Sol', en: 'Sun' },
  today: { es: 'hoy', en: 'today' },
  advance: { es: '▶ avanzar', en: '▶ run' },
  halt: { es: '⏸ parar', en: '⏸ stop' },
  tide: { es: 'marea', en: 'tide' },
  predicted: { es: 'predicción', en: 'prediction' },
  days: { es: 'días', en: 'days' },

  /* ---------- Stage 8 · a paper that spins ---------- */
  s8h: { es: 'Un papel que gira', en: 'A paper that spins' },
  s8p1: {
    es: 'Vale, tu audio es una suma de frecuencias. Pero ¿cómo narices sabe el móvil cuáles? Se me ha ocurrido una forma de enseñártelo: con un lápiz y un papel que gira.',
    en: 'OK, your recording is a sum of frequencies. But how on earth does the phone know which ones? I came up with a way to show you: with a pencil and a paper that spins.',
  },
  s8k1: {
    es: 'Si el papel gira al ritmo de la nota, la tinta se va a un lado.',
    en: 'If the paper turns in time with the note, the ink goes to one side.',
  },
  s8k2: {
    es: 'Cada papel solo ve la nota que gira a su ritmo, y pasa de todo lo demás.',
    en: 'Each paper only sees the note that turns at its pace, and ignores everything else.',
  },
  s8k3: {
    es: 'Un papel por frecuencia. Pues ya está: eso es la transformada de Fourier.',
    en: 'One paper per frequency. And that’s it: that is the Fourier transform.',
  },
  s8c0: {
    es: '¿Te acuerdas del micrófono? Le he pegado un lápiz, y debajo he puesto un papel. Con el papel quieto solo pinta una raya. Nada interesante.\nDale a siguiente y lo hacemos girar.',
    en: 'Remember the microphone? I’ve stuck a pencil to it, and put a paper underneath. With the paper still, it just draws a line. Nothing interesting.\nHit next and we’ll make it spin.',
  },
  s8c1: {
    es: 'La tinta cae por todo el papel y se compensa. Por eso su centro, el punto rosa, se queda en medio.\nMueve la barra de velocidad hasta que el punto rosa se vaya a un lado.',
    en: 'The ink falls all over the paper and evens out. That’s why its centre, the pink dot, stays in the middle.\nMove the speed slider until the pink dot goes to one side.',
  },
  s8c1more: {
    es: 'El punto rosa sigue en medio, o casi. No es esta velocidad.\nSigue moviendo la barra.',
    en: 'The pink dot is still in the middle, or nearly. It’s not this speed.\nKeep moving the slider.',
  },
  s8c1ok: {
    es: '¡Ahí! El papel da una vuelta por cada ida y vuelta del lápiz, y TODA la tinta acaba en la mitad verde.\nDale a siguiente.',
    en: 'There! The paper turns once for each round trip of the pencil, and ALL the ink ends up on the green half.\nHit next.',
  },
  s8c1off: {
    es: 'A otra velocidad la tinta vuelve a repartirse.\nDale a siguiente.',
    en: 'At any other speed the ink spreads out again.\nHit next.',
  },
  s8c2: {
    es: 'Ahora el lápiz lo mueven tres notas a la vez, y por eso va tan raro. ¿Cuáles son? Vas a averiguarlo tú.\nDale a ▶ escuchar.',
    en: 'Now three notes move the pencil at once, that’s why it moves so weirdly. Which ones are they? You’re going to find out.\nHit ▶ listen.',
  },
  s8c2sweep: {
    es: 'La gráfica apunta cuánto se va el punto rosa a un lado. Donde salga una montaña, hay una nota.\nMueve la barra de velocidad de punta a punta.',
    en: 'The graph keeps track of how far the pink dot goes to one side. Where you get a mountain, there’s a note.\nMove the speed slider from end to end.',
  },
  s8c2found: {
    es: (note, hertz) => `¡Un ${note}! Vibra ${hertz} veces por segundo.`,
    en: (note, hertz) => `Got one: ${note}! It vibrates ${hertz} times a second.`,
  },
  s8c2left: {
    es: (missing) => (missing === 1 ? '\nSigue, que te falta 1 nota.' : `\nSigue, que te faltan ${missing} notas.`),
    en: (missing) => (missing === 1 ? '\nKeep going, 1 note left.' : `\nKeep going, ${missing} notes left.`),
  },
  s8c2ok: {
    es: 'Las tenemos las tres. Y cuanto más fuerte suena una nota, más alta es su montaña.\nDale a siguiente.',
    en: 'We’ve got all three. And the louder a note sounds, the taller its mountain.\nHit next.',
  },
  s8c3: {
    es: 'Y esto es lo que hace tu móvil: el mismo trocito de audio en muchos papeles, cada uno girando a su velocidad.\nToca el papel marcado en rosa.',
    en: 'And this is what your phone does: the same little piece of audio on many papers, each spinning at its own speed.\nTap the paper marked in pink.',
  },
  s8c3off: {
    es: (hertz) => `Su punto se ha ido a un lado, así que esta frecuencia SÍ está en el audio: ${hertz} Hz, que suena así.`,
    en: (hertz) => `Its dot has gone to one side, so this frequency IS in the recording: ${hertz} Hz, which sounds like this.`,
  },
  s8c3centred: {
    es: (hertz) => `Su punto está casi en medio: de ${hertz} Hz hay muy poco en el audio.`,
    en: (hertz) => `Its dot is nearly in the middle: there’s very little of ${hertz} Hz in the recording.`,
  },
  s8c3again: {
    es: '\nToca uno que tenga la barra alta.',
    en: '\nTap one with a tall bar.',
  },
  s8speed: { es: 'velocidad del papel', en: 'speed of the paper' },
  s8centre: { es: 'el centro de la tinta', en: 'the centre of the ink' },
  s8sound: { es: 'el sonido', en: 'the sound' },
  s8off: { es: 'cuánto se va el punto', en: 'how far the dot goes' },
  s8bars: { es: 'cuánto se va el punto de cada papel', en: 'how far the dot of each paper goes' },
  turns: {
    es: (count) => `${count} vueltas/s`,
    en: (count) => `${count} turns/s`,
  },

  /* ---------- Stage 9 · a drawing is a sum of turning arrows ---------- */
  s9h: { es: 'Dibuja con flechas', en: 'Draw with arrows' },
  s9p1: {
    es: 'El micrófono solo mueve el lápiz a los lados. ¿Y si el lápiz se mueve por todo el papel? Pues eso es un dibujo.',
    en: 'The microphone only moves the pencil sideways. What if the pencil moves all over the paper? Well, that’s a drawing.',
  },
  s9k1: {
    es: 'Un dibujo también es una suma: de flechas que giran.',
    en: 'A drawing is a sum too: of arrows that spin.',
  },
  s9k2: {
    es: 'Sonidos, dibujos… por debajo son las mismas matemáticas.',
    en: 'Sounds, drawings… underneath, it’s the same maths.',
  },
  s9here: { es: 'dibuja aquí', en: 'draw here' },
  s9c0: {
    es: 'Este es tu papel.\nDibuja lo que quieras sin levantar el lápiz.',
    en: 'This is your paper.\nDraw whatever you like without lifting the pencil.',
  },
  s9c0short: {
    es: 'Eso se ha quedado muy corto.\nDibuja algo más largo, sin levantar el lápiz.',
    en: 'That was very short.\nDraw something longer, without lifting the pencil.',
  },
  s9c1: {
    es: 'Los papeles que giran han sacado las flechas del dibujo. Con una sola sale un círculo.\nMueve la barra para ir sumando flechas.',
    en: 'The spinning papers have worked out the arrows of the drawing. With just one you get a circle.\nMove the slider to add arrows.',
  },
  // level: 0 to 3, how alike the two drawings are
  s9c1n: {
    es: (count, level) => `${count === 1 ? 'Con 1 flecha' : `Con ${count} flechas, una detrás de otra,`} `
      + ['sale un churro.\nSuma más.', 'ya se empieza a reconocer.\nSuma más, o dale a siguiente.',
        'ya sale casi igual.\nDale a siguiente.', 'sale el dibujo entero.\nDale a siguiente.'][level],
    en: (count, level) => `${count === 1 ? 'With 1 arrow' : `With ${count} arrows, one after another,`} `
      + ['you get a squiggle.\nAdd more.', 'you can start to recognise it.\nAdd more, or hit next.',
        'it’s almost the same.\nHit next.', 'you get the whole drawing.\nHit next.'][level],
  },
  s9c2: {
    es: 'Fíjate en el lápiz: va a los lados, y arriba y abajo. O sea, dos ondas. ¿Y qué se hace con una onda? Escucharla.\nDale a ▶ escuchar.',
    en: 'Look at the pencil: it goes sideways, and up and down. That is, two waves. And what do you do with a wave? Listen to it.\nHit ▶ listen.',
  },
  s9c2ok: {
    es: 'Así suena el dibujo, repetido 110 veces por segundo. Si llevas auriculares, cada oído oye una de las dos ondas.',
    en: 'This is how the drawing sounds, repeated 110 times a second. If you’re wearing headphones, each ear hears one of the two waves.',
  },
  s9side: { es: 'a los lados', en: 'sideways' },
  s9up: { es: 'arriba y abajo', en: 'up and down' },
  arrows: { es: 'flechas', en: 'arrows' },
  redraw: { es: '✎ otro dibujo', en: '✎ another drawing' },

  /* ---------- Stage 10 · why hearing and not smell ---------- */
  s10h: { es: '¿Y el olor de tu perfume?', en: 'And the smell of your perfume?' },
  s10p1: {
    es: 'Volvamos al principio. Un sonido es solo aire que va y viene. Un olor es una mezcla de moléculas, y eso ya es otra historia.',
    en: 'Back to the beginning. A sound is just air going back and forth. A smell is a mixture of molecules, and that’s another story.',
  },
  s10k: {
    es: 'Se puede mandar lo que se escribe con números y se vuelve a hacer al otro lado.',
    en: 'You can send whatever can be written in numbers and made again on the other side.',
  },
  s10c0: {
    es: 'A la izquierda, tu móvil. A la derecha, el de tu colega.\nDale a ▶ mandar el audio.',
    en: 'On the left, your phone. On the right, your friend’s.\nHit ▶ send the recording.',
  },
  s10in: {
    es: 'El micrófono de tu móvil mide cómo se mueve el aire.',
    en: 'The microphone in your phone measures how the air moves.',
  },
  s10numbers: {
    es: 'Esto es lo único que viaja: números. Qué frecuencias hay, y cómo de fuerte.',
    en: 'This is all that travels: numbers. Which frequencies there are, and how strong.',
  },
  s10out: {
    es: 'Y el altavoz de tu colega vuelve a mover el aire, casi igual que el original.',
    en: 'And your friend’s speaker moves the air again, almost like the original.',
  },
  s10c1: {
    es: 'Audio entregado. ¿Y tu perfume?\nDale a mandar el perfume.',
    en: 'Voice message delivered. What about your perfume?\nHit send the perfume.',
  },
  s10smelling: {
    es: 'Las moléculas del perfume llegan a tu móvil y…',
    en: 'The molecules of the perfume get to your phone and…',
  },
  s10c2: {
    es: 'Y nada. Tu móvil no mide olores, y el de tu colega no tiene un altavoz que los haga. Para olerlo, las moléculas tienen que llegar a su nariz.\nSigue con la flecha ↓ de abajo.',
    en: 'And nothing. Your phone doesn’t measure smells, and your friend’s has no speaker that makes them. To smell it, the molecules have to reach their nose.\nTo go on, hit the arrow ↓ below.',
  },
  s10yours: { es: 'tu móvil', en: 'your phone' },
  s10friends: { es: 'el de tu colega', en: 'your friend’s' },
  s10few: { es: 'solo números', en: 'only numbers' },
  sendsound: { es: '▶ mandar el audio', en: '▶ send the recording' },
  sendsmell: { es: 'mandar el perfume', en: 'send the perfume' },

  /* ---------- Stage 11 · the video ---------- */
  s11h: { es: 'El vídeo', en: 'The video' },
  soon: { es: 'Vídeo próximamente.', en: 'Video coming soon.' },
};
