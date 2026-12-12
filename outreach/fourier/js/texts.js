/* Every word on the page, in Spanish (es) and English (en). To change a sentence, change it here and nowhere else.

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     the scripts ask for the others with t('key').
   A text that contains a number or a name is a function that builds the sentence.

   Names of the keys of a stage N:  sNh heading · sNp1 paragraph · sNk… key idea, big in the text column ·
   sNc3 caption of step 3 · sNc… the other captions. The rest are labels of buttons, axes and figures.
   A caption says one thing and ends with what to do next: its last sentence names the control that leads.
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
  pressnext: { es: 'Pulsa siguiente.', en: 'Press next.' },
  godown: { es: 'Sigue con la flecha ↓.', en: 'Go on with the arrow ↓.' },

  /* ---------- Stage 0 · title ---------- */
  s0h: { es: 'Sonido y ondas', en: 'Sound and waves' },
  s0q: {
    es: '¿No es una locura poder mandar un audio? Imagina mandarle a un colega el olor de tu perfume. ¿Por qué se puede con el oído y no con el olfato?',
    en: 'Isn’t it crazy that you can send a voice message? Imagine sending a friend the smell of your perfume. Why can it be done with hearing and not with smell?',
  },
  s0hint: { es: 'toca la flecha ↓, o desliza', en: 'tap the arrow ↓, or swipe' },

  /* ---------- Stage 1 · the air vibrates ---------- */
  s1h: { es: 'El aire vibra', en: 'Air vibrates' },
  s1p1: {
    es: 'El sonido es aire que vibra. Las cuerdas vocales golpean el aire, y ese aire golpea al de al lado. El aire no viaja: viaja la onda. El oído la convierte en una señal eléctrica.',
    en: 'Sound is vibrating air. The vocal cords hit the air, and that air hits the air next to it. The air does not travel: the wave does. The ear turns it into an electric signal.',
  },
  s1k1: {
    es: 'Derecha en el aire: arriba en la gráfica. Izquierda: abajo.',
    en: 'Right in the air: up on the graph. Left: down.',
  },
  s1k2: {
    es: 'La gráfica de una onda dice cuánto se ha movido el aire en cada sitio.',
    en: 'The graph of a wave tells how far the air has moved at each place.',
  },
  s1k3: {
    es: 'Una nota pura es una onda perfecta: un seno.',
    en: 'A pure note is a perfect wave: a sine.',
  },
  s1c0: {
    es: 'Este movimiento parece complicado. Se describe con una sola curva. Pulsa siguiente.',
    en: 'This motion looks complicated. A single curve describes it. Press next.',
  },
  s1c1: {
    es: 'Mira unas pocas columnas de aire. Las rayas marcan dónde están cuando no suena nada. Pulsa siguiente.',
    en: 'Look at a few columns of air. The dashes mark where they sit when nothing sounds. Press next.',
  },
  s1c2: {
    es: 'Debajo, una gráfica dice cuánto se ha movido cada columna. Aquí, todas 0. Pulsa siguiente.',
    en: 'Below, a graph says how far each column has moved. Here, all 0. Press next.',
  },
  s1c3: {
    es: 'Esta columna se mueve a la derecha: su punto sube. Pulsa siguiente.',
    en: 'This column moves to the right: its point goes up. Press next.',
  },
  s1c4: {
    es: 'Tu turno: arrastra la columna marcada a un lado.',
    en: 'Your turn: drag the marked column to one side.',
  },
  s1c4r: {
    es: 'A la derecha, su punto sube. Ahora llévala a la izquierda.',
    en: 'To the right, its point goes up. Now take it to the left.',
  },
  s1c4l: {
    es: 'A la izquierda, su punto baja. Ahora llévala a la derecha.',
    en: 'To the left, its point goes down. Now take it to the right.',
  },
  s1c4ok: {
    es: 'Cuanto más se aleja la columna, más se aleja su punto. Pulsa siguiente.',
    en: 'The further the column moves, the further its point. Press next.',
  },
  s1c5: {
    es: (missing) => 'Arrastra cada columna hasta que su punto caiga en su círculo. '
      + (missing === 1 ? 'Falta 1.' : `Faltan ${missing}.`),
    en: (missing) => `Drag each column until its point lands in its circle. ${missing} to go.`,
  },
  s1c5up: {
    es: 'Al revés: para que su punto suba, muévela a la derecha.',
    en: 'The other way: to make its point go up, move it right.',
  },
  s1c5down: {
    es: 'Al revés: para que su punto baje, muévela a la izquierda.',
    en: 'The other way: to make its point go down, move it left.',
  },
  s1c5ok: { es: '¡Eso es!', en: 'That’s it!' },
  s1c6: {
    es: 'Así está el aire en un instante de una nota. Con muchas columnas, los puntos forman una curva: la onda. Pulsa siguiente.',
    en: 'This is the air at one instant of a note. With many columns, the points make a curve: the wave. Press next.',
  },
  s1c7: { es: 'Ahora, en movimiento: la onda viaja.', en: 'Now in motion: the wave travels.' },
  again: { es: '↻ otra vez', en: '↻ again' },
  pause: { es: '⏸ pausar', en: '⏸ pause' },
  play: { es: '▶ seguir', en: '▶ play' },
  slow: { es: 'cámara lenta', en: 'slow motion' },
  ear: { es: 'oído', en: 'ear' },

  /* ---------- Stage 2 · a note is a frequency ---------- */
  s2h: { es: 'Una nota es una frecuencia', en: 'A note is a frequency' },
  s2p1: {
    es: 'Una nota es una frecuencia: cuántas veces por segundo vibra el aire. 440 veces es un La.',
    en: 'A note is a frequency: how many times per second the air vibrates. 440 times is an A.',
  },
  s2k: {
    es: 'Cuanto más rápido vibra el aire, más aguda es la nota.',
    en: 'The faster the air vibrates, the higher the note.',
  },
  s2c0: { es: 'Esto es un La. Pulsa ▶ escuchar.', en: 'This is an A. Press ▶ listen.' },
  s2c1: { es: 'Mueve la frecuencia y escucha.', en: 'Move the frequency and listen.' },
  freq: { es: 'frecuencia', en: 'frequency' },
  realspeed: { es: 'velocidad real', en: 'real speed' },
  realon: { es: 'velocidad real: no se ve nada', en: 'real speed: nothing can be seen' },
  slowmo: { es: 'cámara lenta', en: 'slow motion' },

  /* ---------- Stage 3 · a microphone ---------- */
  s3h: { es: 'Un micrófono', en: 'A microphone' },
  s3p1: {
    es: 'Un micrófono mide el desplazamiento del aire en un solo punto, a lo largo del tiempo.',
    en: 'A microphone measures the displacement of the air at one single point, over time.',
  },
  s3k: {
    es: 'Una voz también es aire que va y viene: una onda, mucho menos perfecta que una nota pura.',
    en: 'A voice is also air going back and forth: a wave, far less perfect than a pure note.',
  },
  s3c0: {
    es: 'Un micrófono escucha en un solo punto. Ahí, el aire solo va a la derecha y a la izquierda. Pulsa siguiente.',
    en: 'A microphone listens at one single point. There, the air only goes right and left. Press next.',
  },
  s3c1: {
    es: 'El micrófono apunta cuánto se ha movido el aire en cada instante. El eje horizontal ahora es el tiempo. Pulsa siguiente.',
    en: 'The microphone notes how far the air has moved at each instant. The horizontal axis is now time. Press next.',
  },
  s3c2: {
    es: 'Una nota pura da un seno perfecto. ¿Y tu voz? Pulsa 🎙 grabar mi voz y di «aaa».',
    en: 'A pure note gives a perfect sine. And your voice? Press 🎙 record my voice and say “aaa”.',
  },
  s3c2again: {
    es: 'Para grabar de nuevo, pulsa 🎙 grabar otra vez.',
    en: 'To record anew, press 🎙 record again.',
  },
  s3c2example: { es: 'Pulsa ▶ grabación de ejemplo.', en: 'Press ▶ example recording.' },
  s3crec: {
    es: (secondsLeft) => `Grabando: habla o canta… ${secondsLeft}`,
    en: (secondsLeft) => `Recording: speak or sing… ${secondsLeft}`,
  },
  s3c3playing: {
    es: 'Esta es la grabación entera. Escucha.',
    en: 'This is the whole recording. Listen.',
  },
  s3c3listen: {
    es: 'Esta es la grabación entera. Pulsa ▶ escuchar.',
    en: 'This is the whole recording. Press ▶ listen.',
  },
  s3c3: {
    es: 'El aire va y viene tan rápido que solo se ven las sílabas. Toca la gráfica para verla a cámara lenta.',
    en: 'The air goes back and forth so fast that only the syllables show. Tap the graph to see it in slow motion.',
  },
  s3c4: {
    es: 'A cámara lenta: el aire va y viene como en la nota pura, con una forma menos perfecta. Mueve el control hasta oír la voz.',
    en: 'In slow motion: the air goes back and forth as in the pure note, in a less perfect shape. Move the slider until you hear the voice.',
  },
  s3c4moving: {
    es: 'A velocidad real se oye la voz. Más lenta, suena más grave, hasta que deja de oírse.',
    en: 'At real speed you hear the voice. Slower, it sounds lower, until it can no longer be heard.',
  },
  s3c4box: {
    es: 'Ahora arrastra el recuadro para ver otro momento.',
    en: 'Now drag the box to see another moment.',
  },
  s3tip: {
    es: 'prueba a grabar otra vez diciendo «sss», y compara',
    en: 'try recording again saying “sss”, and compare',
  },
  sound: { es: '🔊 sonido', en: '🔊 sound' },
  realspeed: { es: 'velocidad real', en: 'real speed' },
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
    es: 'pidiendo permiso para el micrófono…',
    en: 'asking for microphone permission…',
  },
  micno: {
    es: 'no hay micrófono, o no hay permiso: usa la grabación de ejemplo',
    en: 'no microphone, or no permission: use the example recording',
  },
  recno: {
    es: 'este navegador no permite grabar: usa la grabación de ejemplo',
    en: 'this browser cannot record: use the example recording',
  },
  exsynth: {
    es: 'de momento, la grabación de ejemplo es una señal sintética',
    en: 'for now, the example recording is a synthetic signal',
  },

  /* ---------- Stage 4 · a guitar string ---------- */
  s4h: { es: 'Una cuerda de guitarra', en: 'A guitar string' },
  s4p1: {
    es: 'Una nota de guitarra tampoco es un seno puro. ¿Por qué?',
    en: 'A guitar note is not a pure sine either. Why?',
  },
  s4k0: {
    es: 'En una cuerda atada solo caben ondas con medias ondas justas: 1, 2, 3, 4…',
    en: 'On a tied string only waves with a whole number of half waves fit: 1, 2, 3, 4…',
  },
  s4k1: {
    es: 'La cuerda = suma de las ondas que caben.',
    en: 'The string = the sum of the waves that fit.',
  },
  s4k3: {
    es: 'Timbre: qué ondas suenan, y con qué fuerza.',
    en: 'Timbre: which waves sound, and how strongly.',
  },
  s4c0: {
    es: 'La cuerda está atada por los dos extremos. Arrastra el botón: ¿consigues que la onda acabe justo en el extremo derecho?',
    en: 'The string is tied at both ends. Drag the knob: can you make the wave end exactly at the right end?',
  },
  s4cno: {
    es: 'No cabe: acaba fuera del extremo derecho, que está atado. Sigue arrastrando.',
    en: 'It does not fit: it ends away from the right end, which is tied. Keep dragging.',
  },
  s4cnear: {
    es: (toTheRight) => `Casi: un poco más a la ${toTheRight ? 'derecha' : 'izquierda'}.`,
    en: (toTheRight) => `Almost: a little more to the ${toTheRight ? 'right' : 'left'}.`,
  },
  s4cmore: { es: 'Busca otra.', en: 'Find another one.' },
  s4cfit: {
    es: (n) => `¡Cabe! n = ${n}: ` + (n === 1 ? 'media onda justa.' : `${n} medias ondas justas.`),
    en: (n) => `It fits! n = ${n}: ` + (n === 1 ? 'exactly half a wave.' : `exactly ${n} half waves.`),
  },
  s4cok: { es: 'Ya has encontrado tres. Pulsa siguiente.', en: 'You have found three. Press next.' },
  s4c1: {
    es: 'Cada onda que cabe es una nota pura. Toca una para oírla.',
    en: 'Each wave that fits is a pure note. Tap one to hear it.',
  },
  s4cpluckall: { es: 'Ahora, todas a la vez: pulsa ▶ pulsar.', en: 'Now, all at once: press ▶ pluck.' },
  s4cpluck: { es: 'Pulsa ▶ pulsar para oírlo.', en: 'Press ▶ pluck to hear it.' },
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
    es: (note) => `Todas a la vez: un ${note} con timbre de guitarra. Pulsa siguiente.`,
    en: (note) => `All at once: an ${note} with the timbre of a guitar. Press next.`,
  },
  s4cfund: {
    es: '¿Y si suena una sola onda? Pulsa solo la fundamental.',
    en: 'What if a single wave sounds? Press fundamental only.',
  },
  s4csix: { es: 'Ahora pulsa marcar las 6.', en: 'Now press tick all 6.' },
  s4cguitar: { es: 'Ahora pulsa ↻ como una guitarra.', en: 'Now press ↻ like a guitar.' },
  s4c2: {
    es: 'Ahora elige tú: las casillas, qué ondas suenan; las barras, con qué fuerza.',
    en: 'Now you choose: the boxes, which waves sound; the sliders, how strongly.',
  },
  s4only: {
    es: 'Solo la fundamental: un seno puro. Suena a pitido, no a guitarra.',
    en: 'The fundamental alone: a pure sine. It sounds like a beep, not a guitar.',
  },
  s4six6: {
    es: 'Las 6 primeras: ya suena a cuerda, pero apagada. Faltan las más agudas.',
    en: 'The first 6: it already sounds like a string, but dull. The highest ones are missing.',
  },
  s4all: {
    es: (note) => `Las 100 primeras: un ${note} con timbre de guitarra.`,
    en: (note) => `The first 100: an ${note} with the timbre of a guitar.`,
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
  pluck: { es: '▶ pulsar', en: '▶ pluck' },
  six: { es: 'marcar las 6', en: 'tick all 6' },
  onlyfund: { es: 'solo la fundamental', en: 'fundamental only' },
  asguitar: { es: '↻ como una guitarra', en: '↻ like a guitar' },

  /* ---------- Stage 5 · timbre ---------- */
  s5h: { es: 'El timbre', en: 'Timbre' },
  s5p1: {
    es: 'Qué frecuencias vibran y con qué fuerza es lo que el cerebro oye como una guitarra, o como la voz de una persona.',
    en: 'Which frequencies vibrate, and how strongly, is what the brain hears as a guitar, or as one person’s voice.',
  },
  s5k: {
    es: 'Todo sonido es una suma de frecuencias puras.',
    en: 'Every sound is a sum of pure frequencies.',
  },
  s5c0: { es: 'Esto es una nota pura. Pulsa ▶ escuchar.', en: 'This is a pure note. Press ▶ listen.' },
  s5c1: { es: 'Arrastra las barras hacia arriba.', en: 'Drag the bars upwards.' },
  s5c2: {
    es: 'La nota es la misma; el sonido, no. Sigue con la flecha ↓.',
    en: 'The note stays the same; the sound does not. Go on with the arrow ↓.',
  },
  pure: { es: 'nota pura', en: 'pure note' },
  likestring: { es: 'como la cuerda', en: 'like the string' },
  amplitude: { es: 'amplitud', en: 'amplitude' },

  /* ---------- Stage 6 · how a voice message travels ---------- */
  s6h: { es: 'Cómo viaja tu audio', en: 'How your voice message travels' },
  s6p1: {
    es: 'Un audio de voz son muchísimos números. El móvil no los manda todos. Manda muy pocos.',
    en: 'A voice message is a huge lot of numbers. The phone does not send them all. It sends very few.',
  },
  s6k: {
    es: 'Con pocas frecuencias ya se entiende.',
    en: 'With a few frequencies it can already be understood.',
  },
  s6k3: {
    es: 'Así viaja un audio: pocos números en vez de muchos.',
    en: 'That is how a voice message travels: a few numbers instead of many.',
  },
  s6c0: {
    es: 'Esto es un trocito de tu voz. Cada punto es un número: unos mil. Pulsa siguiente.',
    en: 'This is a little piece of your voice. Each point is a number: about a thousand. Press next.',
  },
  s6c1: {
    es: 'Como en la guitarra: el trocito es una suma de frecuencias. Aquí hay solo una. Mueve el control para sumar más.',
    en: 'As with the guitar: the piece is a sum of frequencies. Here there is only one. Move the slider to add more.',
  },
  // level: 0 to 3, how alike the sum and the original are
  s6c1n: {
    es: (count, level) => `${count === 1 ? '1 frecuencia' : `${count} frecuencias`}: `
      + ['la suma aún no se parece al original. Suma más.', 'la suma ya se parece. Suma más.',
        'casi igual que el original. Pulsa siguiente.',
        'igual que el original. Pulsa siguiente.'][level],
    en: (count, level) => `${count === 1 ? '1 frequency' : `${count} frequencies`}: `
      + ['the sum does not look like the original yet. Add more.',
        'the sum is starting to look like it. Add more.',
        'almost the same as the original. Press next.',
        'the same as the original. Press next.'][level],
  },
  s6c2: {
    es: 'Ahora, lo mismo con el audio entero. Pulsa ▶ reconstruido.',
    en: 'Now, the same with the whole recording. Press ▶ rebuilt.',
  },
  s6c2again: { es: 'Pulsa ▶ reconstruido otra vez.', en: 'Press ▶ rebuilt again.' },
  s6c2o: { es: 'Ahora pulsa ▶ original.', en: 'Now press ▶ original.' },
  s6c2x: { es: '¿Se parecen? Pulsa siguiente.', en: 'Do they sound alike? Press next.' },
  s6c3: {
    es: 'Cada frecuencia se manda con solo 3 números. Pulsa siguiente.',
    en: 'Each frequency is sent with only 3 numbers. Press next.',
  },
  s6c4: {
    es: (count, numbers) => `${count === 1 ? '1 frecuencia' : `${count} frecuencias`} × 3 números = ${numbers} números. Antes eran mil.`,
    en: (count, numbers) => `${count === 1 ? '1 frequency' : `${count} frequencies`} × 3 numbers = ${numbers} numbers. Before, there were a thousand.`,
  },
  s6c4play: { es: 'Pulsa ▶ reconstruido: así suena.', en: 'Press ▶ rebuilt: this is how it sounds.' },
  s6c4next: { es: 'Pulsa siguiente: ahora juegas tú.', en: 'Press next: now you play.' },
  s6c5: {
    es: 'Las barras son las frecuencias de tu voz: graves a la izquierda, agudas a la derecha. Toca una barra.',
    en: 'The bars are the frequencies of your voice: low at the left, high at the right. Tap a bar.',
  },
  s6c5b: {
    es: 'Ahora arrastra hacia arriba o hacia abajo: la barra elegida sube o baja.',
    en: 'Now drag up or down: the chosen bar goes up or down.',
  },
  s6c5n: {
    es: 'Eso que suena es tu audio con tu cambio. Ahora pulsa elegir agudas.',
    en: 'What you hear is your recording with your change. Now press choose high.',
  },
  s6c5down: {
    es: 'Arrastra hacia abajo: bájalas del todo.',
    en: 'Drag down: take them all the way down.',
  },
  s6tip: {
    es: 'toca una barra, o pasa el dedo de lado para elegir varias',
    en: 'touch a bar, or slide a finger sideways to choose several',
  },
  chooseall: { es: 'elegir todas', en: 'choose all' },
  chooselow: { es: 'elegir graves', en: 'choose low' },
  choosehigh: { es: 'elegir agudas', en: 'choose high' },
  playmix: { es: '▶ mi mezcla', en: '▶ my mix' },
  yourmix: { es: 'tu mezcla', en: 'your mix' },
  asrecorded: { es: 'la rayita: como en el original', en: 'the mark: as in the original' },
  lownotes: { es: 'graves', en: 'low' },
  highnotes: { es: 'agudas', en: 'high' },
  likeoriginal: { es: '↻ como el original', en: '↻ like the original' },
  s6crec: {
    es: 'Grabando. Habla o canta.',
    en: 'Recording. Speak or sing.',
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
    es: 'No se ha oído casi nada: acércate al micrófono y graba otra vez.',
    en: 'Hardly anything was heard: get closer to the microphone and record again.',
  },
  playorig: { es: '▶ original', en: '▶ original' },
  playrecon: { es: '▶ reconstruido', en: '▶ rebuilt' },
  srcvoice: { es: 'Este audio es tu voz.', en: 'This recording is your voice.' },
  srcsample: {
    es: 'Este audio es un ejemplo. Puedes grabar tu voz.',
    en: 'This recording is an example. You can record your voice.',
  },
  original: { es: 'original', en: 'original' },
  sumofwaves: { es: 'suma', en: 'sum' },

  /* ---------- Stage 7 · headphones that remove noise ---------- */
  nch: { es: 'Auriculares que quitan el ruido', en: 'Headphones that remove noise' },
  ncp1: {
    es: 'Un ruido es una onda. ¿Y si le sumas la misma onda, pero al revés?',
    en: 'A noise is a wave. What if you add the same wave to it, but upside down?',
  },
  ncnote: {
    es: 'Aquí las dos ondas se suman dentro de tu móvil u ordenador, antes de sonar. Un auricular de verdad las suma en el aire, y nunca le sale perfecto.',
    en: 'Here the two waves are added inside your phone or computer, before they sound. A real headphone adds them in the air, and never gets it perfect.',
  },
  nck: { es: 'Aire quieto = silencio.', en: 'Still air = silence.' },
  nck3: {
    es: 'El auricular solo le da la vuelta al ruido. Tu audio se queda.',
    en: 'The headphone turns only the noise upside down. Your recording stays.',
  },
  nck6: {
    es: 'Un auricular quita lo grave. Lo agudo, casi nada.',
    en: 'A headphone removes the low sounds. The high ones, hardly at all.',
  },
  nc6: {
    es: 'Ahora, tu audio es el sonido que llega de fuera. Cada barra es una frecuencia: graves a la izquierda, agudas a la derecha. Pulsa ▶ escuchar.',
    en: 'Now, your recording is the sound that comes from outside. Each bar is a frequency: low on the left, high on the right. Press ▶ listen.',
  },
  nc6listening: {
    es: 'Tu audio llega de fuera: así suena sin auricular. Cada barra es una frecuencia. Enciende el auricular.',
    en: 'Your recording comes from outside: this is how it sounds with no headphone. Each bar is a frequency. Switch the headphone on.',
  },
  nc6b: {
    es: 'Lo grave se va: los zumbidos de fondo y el cuerpo de tu voz. Lo agudo se queda: ahí el auricular llega tarde.',
    en: 'The low sounds go: the hums in the background and the body of your voice. The high sounds stay: there the headphone arrives late.',
  },
  nc6tip: {
    es: 'prueba a grabar otra vez con un ventilador o un motor de fondo',
    en: 'try recording again with a fan or an engine in the background',
  },
  ncgraph: {
    es: 'así se mueven los huesecitos de tu oído, con el tiempo',
    en: 'how the little bones of your ear move, over time',
  },
  ncoutside: { es: 'contorno: llega de fuera', en: 'outline: comes from outside' },
  ncyouhear: { es: 'relleno: lo que oyes', en: 'filled: what you hear' },
  ncbass: { es: 'grave', en: 'low' },
  nctreble: { es: 'agudo', en: 'high' },
  nck4: {
    es: 'La onda al revés tiene que ser igual de fuerte y llegar a la vez.',
    en: 'The upside-down wave has to be just as strong and arrive at the same time.',
  },
  ncplay: { es: 'Pulsa ▶ escuchar.', en: 'Press ▶ listen.' },
  nc0: {
    es: 'Esto es un ruido: un zumbido. Empuja el aire a un lado y a otro, hasta tu oído. Pulsa ▶ escuchar.',
    en: 'This is a noise: a hum. It pushes the air to one side and the other, up to your ear. Press ▶ listen.',
  },
  nc0b: {
    es: 'Ese zumbido es este aire moviéndose. Déjalo sonando y pulsa siguiente.',
    en: 'That hum is this air moving. Leave it sounding and press next.',
  },
  nc1: {
    es: 'El auricular hace otra onda, igual que el ruido. Juntas, el aire se mueve el doble y suena más fuerte. Pulsa ⇅ al revés.',
    en: 'The headphone makes another wave, the same as the noise. Together, the air moves twice as far and sounds louder. Press ⇅ upside down.',
  },
  nc1b: {
    es: 'Donde el ruido empuja a un lado, el auricular empuja al otro. El aire no se mueve y no suena nada. Pulsa siguiente.',
    en: 'Where the noise pushes one way, the headphone pushes the other. The air does not move and nothing sounds. Press next.',
  },
  nc2: {
    es: 'Ahora, las dos en el mismo sitio. Cada una llega por un tubo, y se juntan antes de tu oído. Enciende el auricular.',
    en: 'Now, both in the same place. Each comes along its own tube, and they join before your ear. Switch the headphone on.',
  },
  nc2b: {
    es: 'El ruido empuja el aire hacia la sombra roja; el auricular, igual de fuerte, hacia la morada. El aire se queda en medio, quieto: silencio. Pulsa siguiente.',
    en: 'The noise pushes the air towards the red shadow; the headphone, just as hard, towards the purple one. The air stays in the middle, still: silence. Press next.',
  },
  nc3: {
    es: 'Por un tercer tubo llega tu audio. Con el zumbido encima se oye mal. Enciende el auricular.',
    en: 'Along a third tube comes your recording. With the hum on top it is hard to hear. Switch the headphone on.',
  },
  nc3b: {
    es: 'El ruido y la onda del auricular se anulan. Donde se juntan, el aire se mueve solo con tu audio. Pulsa siguiente.',
    en: 'The noise and the headphone\'s wave cancel. Where they join, the air moves only with your recording. Press next.',
  },
  nc4: {
    es: 'El auricular tiene que empujar igual de fuerte que el ruido. Cambia su fuerza y mira las flechas.',
    en: 'The headphone has to push just as hard as the noise. Change its strength and watch the arrows.',
  },
  nc4weak: {
    es: 'Empuja más flojo que el ruido: su flecha es más corta. Gana el ruido, y se oye. Sube la fuerza.',
    en: 'It pushes more weakly than the noise: its arrow is shorter. The noise wins, and is heard. Raise the strength.',
  },
  nc4strong: {
    es: 'Empuja más fuerte que el ruido: su flecha es más larga. Gana el auricular, y se oye. Baja la fuerza.',
    en: 'It pushes harder than the noise: its arrow is longer. The headphone wins, and is heard. Lower the strength.',
  },
  nc4equal: {
    es: 'Igual de fuerte: empate. El aire no se mueve: silencio. Pulsa siguiente.',
    en: 'Just as hard: a tie. The air does not move: silence. Press next.',
  },
  nc5: {
    es: 'Ahora los dos empujan a la vez, cada uno a un lado: empate. Haz que la onda del auricular llegue tarde.',
    en: 'Right now both push at the same time, one each way: a tie. Make the headphone\'s wave arrive late.',
  },
  nc5still: { es: 'Llega a tiempo: silencio.', en: 'It arrives on time: silence.' },
  nc5worse: {
    es: 'Llega tan tarde que empuja hacia el mismo lado que el ruido: suena más que sin auricular.',
    en: 'It arrives so late that it pushes the same way as the noise: it sounds louder than with no headphone.',
  },
  nc5some: {
    es: (percent) => `Llega tarde: ya no hay empate. El aire se mueve, y oyes un ${percent} % del ruido.`,
    en: (percent) => `It arrives late: no tie any more. The air moves, and you hear ${percent} % of the noise.`,
  },
  nc5high: {
    es: (percent) => `Oyes un ${percent} %. Un ruido agudo va y viene más rápido: el mismo retraso lo estropea mucho más.`,
    en: (percent) => `You hear ${percent} %. A high noise goes to and fro faster: the same delay spoils it much more.`,
  },
  nc5dolate: { es: 'Haz que llegue un poquito tarde.', en: 'Make it arrive a tiny bit late.' },
  nc5dopitch: { es: 'Ahora pulsa ruido agudo.', en: 'Now press high noise.' },
  ncrow1: { es: 'el ruido', en: 'the noise' },
  ncrow2: { es: 'la onda del auricular', en: "the headphone's wave" },
  ncrow3: { es: 'las dos juntas: lo que llega a tu oído', en: 'both together: what reaches your ear' },
  ncrowvoice: { es: 'tu audio', en: 'your recording' },
  nctogether: { es: 'juntas: lo que oyes', en: 'together: what you hear' },
  nctogethervoice: { es: 'oyes: tu audio y el zumbido', en: 'you hear: your recording and the hum' },
  nctogethervoiceon: { es: 'oyes: solo tu audio', en: 'you hear: only your recording' },
  ncheard: { es: 'ruido que oyes', en: 'noise you hear' },
  ncsilence: { es: 'silencio', en: 'silence' },
  ncnone: { es: 'igual que sin auricular', en: 'same as no headphone' },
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

  /* ---------- Stage 8 · the video ---------- */
  s8h: { es: 'El vídeo', en: 'The video' },
  soon: { es: 'Vídeo próximamente.', en: 'Video coming soon.' },
};
