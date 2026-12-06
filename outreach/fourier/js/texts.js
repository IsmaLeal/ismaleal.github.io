/* Every word on the page, in Spanish (es) and English (en). To change a sentence, change it here and nowhere else.

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     the scripts ask for the others with t('key').
   A text that contains a number or a name is a function that builds the sentence.

   Names of the keys of a stage N:  sNh heading · sNp1 paragraph · sNk… key idea, big in the text column ·
   sNc3 caption of step 3 · sNc… the other captions. The rest are labels of buttons, axes and figures.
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

  /* ---------- Stage 0 · title ---------- */
  s0h: { es: 'Sonido y ondas', en: 'Sound and waves' },
  s0q: {
    es: '¿No te parece una locura el mero hecho de mandar un audio? Imagina por un momento mandarle a tu colega el olor de tu perfume. ¿Por qué podemos hacerlo con el oído pero no con el olfato?',
    en: 'Isn’t the mere fact of sending a voice message crazy? Imagine for a moment sending your friend the smell of your perfume. Why can we do it with hearing but not with smell?',
  },
  s0hint: {
    es: '↓ desliza o usa las flechas del teclado',
    en: '↓ scroll, swipe or use the arrow keys',
  },

  /* ---------- Stage 1 · the air vibrates ---------- */
  s1h: { es: 'El aire vibra', en: 'Air vibrates' },
  s1p1: {
    es: 'El sonido es aire que vibra. Las cuerdas vocales vibran y golpean las moléculas de aire, que golpean a sus vecinas. El aire oscila en su sitio; lo que viaja es la onda. Llega al oído, que la convierte en una señal eléctrica.',
    en: 'Sound is vibrating air. The vocal cords vibrate and hit the air molecules, which hit their neighbours. The air oscillates in place; what travels is the wave. It reaches the ear, which turns it into an electric signal.',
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
  s1c0: { es: 'Pese a ser un movimiento altamente complejo, podemos describirlo con una sola curva muy chula', en: 'In spite of being a complex group movement, we can describe it with a single pretty curve' },
  s1c1: {
    es: 'Fíjate en unas pocas columnas de aire. Las rayas marcan sus posiciones de equilibrio: donde están cuando no suena nada.',
    en: 'Look at a few columns of air. The dashes mark their equilibrium positions: where they sit in the absence of sound.',
  },
  s1c2: {
    es: 'Para describir la onda, necesito decir cuánto se ha movido cada una. Lo apunto justo debajo, en una gráfica. Aquí todas se han movido 0.',
    en: 'To describe the wave, I need to say how far each one has moved. I note it right below, on a graph. Here they have all moved 0.',
  },
  s1c3: {
    es: 'Si desplazo esta columna hacia su derecha, la gráfica queda así: su punto sube.',
    en: 'If I move this column to its right, the graph looks like this: its point goes up.',
  },
  s1c4: {
    es: 'Ahora tú: arrastra la columna marcada hacia los lados, con el ratón o con el dedo.',
    en: 'Your turn: drag the marked column sideways, with the mouse or your finger.',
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
    es: 'Eso es: derecha, arriba; izquierda, abajo. Y cuanto más se aleja la columna de su sitio, más se aleja su punto de la línea.',
    en: 'That’s it: right is up, left is down. And the further the column moves from its place, the further its point from the line.',
  },
  s1c5: {
    es: (missing) => 'Ahora coloca tú cada columna para que su punto caiga en su círculo. '
      + (missing === 1 ? 'Falta 1.' : `Faltan ${missing}.`),
    en: (missing) => `Now place each column so its point lands in its circle. ${missing} to go.`,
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
    es: 'Así está el aire en un instante mientras suena una nota. Con muchas columnas, los puntos forman una curva: la onda.',
    en: 'This is the air at one instant while a note sounds. With many columns, the points make a curve: the wave.',
  },
  s1c7: {
    es: 'Ahora en movimiento: la onda viaja. Ondas así de perfectas son notas puras: senos o cosenos.',
    en: 'Now in motion: the wave travels. Waves this perfect are pure notes: sines or cosines.',
  },
  again: { es: '↻ otra vez', en: '↻ again' },
  pause: { es: '⏸ pausar', en: '⏸ pause' },
  play: { es: '▶ seguir', en: '▶ play' },
  slow: { es: 'cámara lenta', en: 'slow motion' },
  ear: { es: 'oído', en: 'ear' },

  /* ---------- Stage 2 · a note is a frequency ---------- */
  s2h: { es: 'Una nota es una frecuencia', en: 'A note is a frequency' },
  s2p1: {
    es: 'Una nota musical se define por su frecuencia: cuántas veces por segundo vibra el aire. 440 veces es un La.',
    en: 'A musical note is defined by its frequency: how many times per second the air vibrates. 440 times is an A.',
  },
  s2k: {
    es: 'Cuanto más rápido vibra el aire, más aguda es la nota.',
    en: 'The faster the air vibrates, the higher the note.',
  },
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
    es: 'Un micrófono escucha en un solo punto del aire. Ahí, la partícula que tiene delante va a la derecha y a la izquierda, y nada más.',
    en: 'A microphone listens at one single point of the air. There, the particle in front of it goes right and left, and that is all.',
  },
  s3c1: {
    es: 'El micrófono apunta cuánto se ha movido a cada instante: derecha arriba, izquierda abajo. El eje horizontal ya no es la posición: es el tiempo.',
    en: 'The microphone notes how far it has moved at each instant: right up, left down. The horizontal axis is no longer position: it is time.',
  },
  s3c2: {
    es: 'Una nota pura da un seno perfecto. ¿Y una voz de verdad? Graba la tuya, primero una vocal y luego una "s". Mira ambas a cámara lenta y compáralas.',
    en: 'A pure note gives a perfect sine. And a real voice? Record yours, first with a vowel and then saying an "s". Look at both at slow motion and compare them.',
  },
  s3crec: {
    es: (secondsLeft) => `Grabando: habla o canta… ${secondsLeft}`,
    en: (secondsLeft) => `Recording: speak or sing… ${secondsLeft}`,
  },
  s3c3: {
    es: 'Así se ve la grabación entera: el aire va y viene tan rápido que solo se distinguen las sílabas. Toca la gráfica donde quieras para verla a cámara lenta.',
    en: 'This is the whole recording: the air goes back and forth so fast that only the syllables show. Tap the graph anywhere to see it in slow motion.',
  },
  s3c4: {
    es: 'A cámara lenta: el aire va y viene como con la nota pura, pero con una forma mucho menos perfecta. Mueve el control: a velocidad real se oye la voz; cuanto más lenta, más grave, hasta que deja de oírse.',
    en: 'In slow motion: the air goes back and forth as with the pure note, but in a far less perfect shape. Move the control: at real speed you hear the voice; the slower, the lower, until it can no longer be heard.',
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
  recok: {
    es: 'grabado: la etapa 6 usará tu voz',
    en: 'recorded: stage 6 will use your voice',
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
    es: 'La cuerda está atada por los dos extremos. Arrastra el botón para estirar o encoger la onda: ¿consigues que acabe justo en el extremo derecho?',
    en: 'The string is tied at both ends. Drag the knob to stretch or squeeze the wave: can you make it end exactly at the right end?',
  },
  s4cno: {
    es: 'No cabe: acaba fuera del extremo derecho, y ese extremo está atado.',
    en: 'It does not fit: it ends away from the right end, and that end is tied.',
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
  s4cok: {
    es: 'Solo caben las ondas con un número entero de medias ondas: 1, 2, 3, 4…',
    en: 'Only waves with a whole number of half waves fit: 1, 2, 3, 4…',
  },
  s4c1: {
    es: 'Cada onda que cabe es una nota pura. Toca cada una para escucharla, o pulsa la cuerda: suenan todas a la vez.',
    en: 'Each wave that fits is a pure note. Tap each one to hear it, or pluck the string: they all sound at once.',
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
    es: (note) => `Todas a la vez: un ${note} con timbre de guitarra.`,
    en: (note) => `All at once: an ${note} with the timbre of a guitar.`,
  },
  s4c2: {
    es: 'Elige con las casillas qué ondas suenan y, con las barras, con qué fuerza: su amplitud. Pulsa otra vez. Qué ondas suenan y con qué fuerza: eso es el timbre.',
    en: 'Choose with the boxes which waves sound and, with the sliders, how strongly: their amplitude. Pluck again. Which waves sound, and how strongly: that is timbre.',
  },
  s4only: {
    es: 'Solo la fundamental: un seno puro. Suena a pitido, no a guitarra.',
    en: 'The fundamental alone: a pure sine. It sounds like a beep, not a guitar.',
  },
  s4six6: {
    es: 'Las 6 primeras: ya suena a cuerda, pero más apagada: le faltan las más agudas.',
    en: 'The first 6: it already sounds like a string, but duller: the highest ones are missing.',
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
  s5p2: {
    es: 'Arrastra las barras: la nota es la misma, el sonido no.',
    en: 'Drag the bars: the note stays the same, the sound does not.',
  },
  s5k: {
    es: 'Todo sonido es una suma de frecuencias puras.',
    en: 'Every sound is a sum of pure frequencies.',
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
  s6c2o: {
    es: 'Ahora pulsa ▶ original. ¿Se parecen?',
    en: 'Now press ▶ original. Do they sound alike?',
  },
  s6c2x: {
    es: 'Prueba con más o con menos frecuencias. O pulsa siguiente.',
    en: 'Try with more or with fewer frequencies. Or press next.',
  },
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
    es: 'Ahora juega. Las barras son las frecuencias de tu voz: graves a la izquierda, agudas a la derecha. Toca una barra, o pasa el dedo de lado para elegir varias.',
    en: 'Now play. The bars are the frequencies of your voice: low notes at the left, high notes at the right. Touch a bar, or slide a finger sideways to choose several.',
  },
  s6c5b: {
    es: 'Ahora arrastra hacia arriba o hacia abajo: las barras elegidas suben o bajan.',
    en: 'Now drag up or down: the chosen bars go up or down.',
  },
  s6c5n: {
    es: 'Eso que suena es tu audio con tu cambio. Prueba: pulsa elegir agudas y bájalas del todo.',
    en: 'What you hear is your recording with your change. Try this: press choose high and take them all the way down.',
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
  wholeaudio: {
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
    es: 'Aquí las dos ondas se suman dentro de tu móvil u ordenador, antes de sonar. Un auricular de verdad las suma en el aire, junto a tu oído, y nunca le sale perfecto.',
    en: 'Here the two waves are added inside your phone or computer, before they sound. A real headphone adds them in the air, next to your ear, and never gets it perfect.',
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
    es: 'Y ahora con tu audio: es el sonido que llega de fuera. Cada barra es una frecuencia: graves a la izquierda, agudas a la derecha. Pulsa ▶ escuchar.',
    en: 'And now with your recording: it is the sound that comes from outside. Each bar is a frequency: low on the left, high on the right. Press ▶ listen.',
  },
  nc6listening: {
    es: 'Así suena sin auricular. Enciende el auricular.',
    en: 'This is how it sounds with no headphone. Switch the headphone on.',
  },
  nc6b: {
    es: 'Lo grave se va: los zumbidos de fondo y el cuerpo de tu voz. Lo agudo se queda: para lo agudo, el auricular llega tarde. Graba otra vez con un ventilador o un motor de fondo y prueba.',
    en: 'The low sounds go: the hums in the background and the body of your voice. The high sounds stay: for those, the headphone arrives late. Record again with a fan or an engine in the background and try.',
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
  nc0: {
    es: 'Esto es un ruido: un zumbido. Empuja el aire a un lado y a otro, hasta tu oído. Pulsa ▶ escuchar.',
    en: 'This is a noise: a hum. It pushes the air to one side and the other, up to your ear. Press ▶ listen.',
  },
  nc0b: {
    es: 'Ese zumbido es este aire moviéndose. Déjalo sonando y pulsa siguiente.',
    en: 'That hum is this air moving. Leave it sounding and press next.',
  },
  nc1: {
    es: 'El auricular hace otra onda. Ahora es igual que el ruido: juntas, el aire se mueve el doble y suena más fuerte. Pulsa ⇅ al revés.',
    en: 'The headphone makes another wave. Right now it is the same as the noise: together, the air moves twice as far and sounds louder. Press ⇅ upside down.',
  },
  nc1b: {
    es: 'Donde el ruido empuja a un lado, el auricular empuja al otro. Juntas: el aire no se mueve y no suena nada. Pulsa siguiente.',
    en: 'Where the noise pushes one way, the headphone pushes the other. Together: the air does not move and nothing sounds. Press next.',
  },
  nc2: {
    es: 'Ahora las dos en el mismo sitio. El ruido llega por un tubo y la onda del auricular por otro, y se juntan antes de tu oído. Enciende el auricular.',
    en: "Now both in the same place. The noise comes along one tube and the headphone's wave along another, and they join before your ear. Switch the headphone on.",
  },
  nc2b: {
    es: 'Donde se juntan: el ruido empuja el aire hacia la sombra roja y el auricular, igual de fuerte, hacia la sombra morada. El aire se queda en medio, quieto: silencio. Pulsa siguiente.',
    en: 'Where they join: the noise pushes the air towards the red shadow and the headphone, just as hard, towards the purple shadow. The air stays in the middle, still: silence. Press next.',
  },
  nc3: {
    es: 'Por un tercer tubo llega tu audio. Con el zumbido encima se oye mal. Enciende el auricular.',
    en: 'Along a third tube comes your recording. With the hum on top it is hard to hear. Switch the headphone on.',
  },
  nc3b: {
    es: 'El ruido y la onda del auricular se anulan, como antes. Donde se juntan, el aire se mueve solo con tu audio. Pulsa siguiente.',
    en: "The noise and the headphone's wave cancel, as before. Where they join, the air moves only with your recording. Press next.",
  },
  nc4: {
    es: 'El auricular tiene que empujar igual de fuerte que el ruido. Cambia su fuerza y mira las flechas.',
    en: 'The headphone has to push just as hard as the noise. Change its strength and watch the arrows.',
  },
  nc4weak: {
    es: 'Empuja más flojo que el ruido: su flecha es más corta. Gana el ruido: el aire se mueve, y se oye.',
    en: 'It pushes more weakly than the noise: its arrow is shorter. The noise wins: the air moves, and is heard.',
  },
  nc4strong: {
    es: 'Empuja más fuerte que el ruido: su flecha es más larga. Gana el auricular: el aire se mueve, y se oye.',
    en: 'It pushes harder than the noise: its arrow is longer. The headphone wins: the air moves, and is heard.',
  },
  nc4equal: {
    es: 'Igual de fuerte: empate. El aire no se mueve: silencio. Pulsa siguiente.',
    en: 'Just as hard: a tie. The air does not move: silence. Press next.',
  },
  nc5: {
    es: 'Ahora los dos empujan a la vez, cada uno a un lado: empate. Haz que la onda del auricular llegue tarde y mira las flechas.',
    en: "Right now both push at the same time, one each way: a tie. Make the headphone's wave arrive late and watch the arrows.",
  },
  nc5still: {
    es: 'Llega a tiempo: silencio. Prueba ahora con el ruido agudo.',
    en: 'It arrives on time: silence. Now try the high noise.',
  },
  nc5stillhigh: {
    es: 'Llega a tiempo: silencio. Ahora haz que llegue solo un poquito tarde.',
    en: 'It arrives on time: silence. Now make it arrive just a tiny bit late.',
  },
  nc5worse: {
    es: 'Llega tan tarde que ya empuja hacia el mismo lado que el ruido: suena más que sin auricular.',
    en: 'It arrives so late that it now pushes the same way as the noise: it sounds louder than with no headphone.',
  },
  nc5some: {
    es: (percent) => `Llega tarde: ya no empuja igual de fuerte que el ruido en el mismo momento. No hay empate: el aire se mueve, y oyes un ${percent} % del ruido.`,
    en: (percent) => `It arrives late: it no longer pushes as hard as the noise at the same moment. No tie: the air moves, and you hear ${percent} % of the noise.`,
  },
  nc5high: {
    es: (percent) => `Oyes un ${percent} %. Un ruido agudo va y viene más rápido: el mismo retraso lo estropea mucho más. Por eso los auriculares quitan mejor un zumbido que una voz.`,
    en: (percent) => `You hear ${percent} %. A high noise goes to and fro faster: the same delay spoils it much more. That is why headphones remove a hum better than a voice.`,
  },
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
