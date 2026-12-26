/* Every word on the page, in Spanish (es) and English (en). To change a sentence, change it here
   and nowhere else.

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     the scripts ask for the others with t('key').
   A text that contains a number is a function that builds the sentence.

   Names of the keys of a stage N:  sNh its title · the rest, the words of each moment.

   The words of a moment have up to three parts, separated by " | " (tell() in dom.js):
     what you see | what to do now
     what you see | the idea | what to do now
   What you see is white, the idea is gold, and what to do now is red, with a finger that taps. A
   part may be empty: "what you see | the idea | " has nothing to do now, and " | what to do now"
   only that. Where the only thing to do is to press the button that leads (gold, and beating),
   there is no red part. */

/* A distance given in km, in the unit in which it reads best: "60 km", "1.7 km", "71 m", "2 cm". */
function distance(km) {
  if (km >= 10) return `${Math.round(km)} km`;
  if (km >= 1) return `${Math.round(10 * km) / 10} km`;
  if (km >= 0.001) return `${Math.round(1000 * km)} m`;
  return `${Math.round(100000 * km)} cm`;
}
const withComma = (text) => text.replace('.', ',');

export const TEXTS = {

  /* ---------- The whole page ---------- */
  title: { es: 'Derivadas', en: 'Derivatives' },
  home: { es: '← mi lienzo científico-artístico', en: '← my scientific-artistic canvas' },
  stages: { es: 'Etapas', en: 'Stages' },
  stage: { es: 'etapa', en: 'stage' },
  nextStage: { es: 'siguiente etapa', en: 'next stage' },
  partBack: { es: 'parte anterior', en: 'previous part' },
  partOn: { es: 'parte siguiente', en: 'next part' },
  arrowNext: { es: '↓ siguiente', en: '↓ next' },

  /* ---------- What several stages use ---------- */
  go: { es: '▶', en: '▶' },
  now: { es: 'ahora', en: 'now' },
  distance: { es: (km) => withComma(distance(km)), en: distance },
  percent: { es: (value) => withComma(`${value.toFixed(1)} %`), en: (value) => `${value.toFixed(1)} %` },
  // numbers as written on the figures; the minus sign is the long one
  whole: { es: (value) => `${value}`.replace('-', '−'), en: (value) => `${value}`.replace('-', '−') },
  degrees: {
    es: (value) => withComma(`${value.toFixed(1)} °C`).replace('-', '−'),
    en: (value) => `${value.toFixed(1)} °C`.replace('-', '−'),
  },
  change: {
    es: (value) => withComma(`${value > 0 ? '+' : ''}${value.toFixed(1)} °C`).replace('-', '−'),
    en: (value) => `${value > 0 ? '+' : ''}${value.toFixed(1)} °C`.replace('-', '−'),
  },
  amount: { es: (value, unit) => withComma(`${value.toFixed(1)} ${unit}`), en: (value, unit) => `${value.toFixed(1)} ${unit}` },
  clock: {
    es: (hour) => `${Math.floor(hour + 1 / 120)}:${String(Math.floor(60 * hour + 0.5) % 60).padStart(2, '0')}`,
    en: (hour) => `${Math.floor(hour + 1 / 120)}:${String(Math.floor(60 * hour + 0.5) % 60).padStart(2, '0')}`,
  },
  metres: { es: (m) => withComma(`${m.toFixed(1)} m`), en: (m) => `${m.toFixed(1)} m` },
  measure: {
    es: (value, decimals, unit) => withComma(`${value.toFixed(decimals)} ${unit}`),
    en: (value, decimals, unit) => `${value.toFixed(decimals)} ${unit}`,
  },

  /* ---------- 0 · The title ---------- */
  s0line: {
    es: 'Entender una derivada es entender el mundo.',
    en: 'To understand a derivative is to understand the world.',
  },
  // the button of each scene under the title
  planets: { es: 'planetas', en: 'planets' },
  pendulum: { es: 'péndulo', en: 'pendulum' },
  waves: { es: 'ondas', en: 'waves' },
  butterfly: { es: 'clima', en: 'weather' },
  epidemic: { es: 'epidemia', en: 'epidemic' },
  quantum: { es: 'cuántica', en: 'quantum' },
  gravity: { es: 'astrofísica', en: 'astrophysics' },

  /* ---------- 1 · Rule of three ---------- */
  s1h: { es: 'Regla de tres', en: 'Rule of three' },
  s1parked: {
    es: 'Este coche va siempre igual de rápido. | Pulsa ▶ y míralo durante 1 hora.',
    en: 'This car always goes equally fast. | Press ▶ and watch it for 1 hour.',
  },
  s1watching: { es: 'Este coche va siempre igual de rápido.', en: 'This car always goes equally fast.' },
  s1ask: {
    es: (time) => `En 1 hora ha hecho 100 km. | Arrastra el coche hasta donde estará a las ${time}.`,
    en: (time) => `In 1 hour it has gone 100 km. | Drag the car to where it will be at ${time}.`,
  },
  s1check: {
    es: (time) => `En 1 hora ha hecho 100 km. | Pulsa ▶ y mira dónde está a las ${time}.`,
    en: (time) => `In 1 hour it has gone 100 km. | Press ▶ and see where it is at ${time}.`,
  },
  s1driving: { es: 'En 1 hora ha hecho 100 km.', en: 'In 1 hour it has gone 100 km.' },
  s1hit: {
    es: 'Justo ahí. | Predecir es alargar la recta. | ',
    en: 'Right there. | To predict is to extend the line. | ',
  },
  s1miss: {
    es: (km) => `Has fallado por ${km} km. Cada hora el coche hace 100 km más. | Pulsa “otra vez”.`,
    en: (km) => `You missed by ${km} km. Every hour the car goes 100 km more. | Press "again".`,
  },
  again: { es: 'otra vez', en: 'again' },

  /* ---------- 2 · The rule fails ---------- */
  s2h: { es: 'La regla falla', en: 'The rule fails' },
  s2start: {
    es: 'En el mundo real nada va siempre igual de rápido. | Pulsa ▶ y mira el velocímetro.',
    en: 'In the real world nothing always goes equally fast. | Press ▶ and watch the speedometer.',
  },
  s2arriving: {
    es: 'En el mundo real nada va siempre igual de rápido.',
    en: 'In the real world nothing always goes equally fast.',
  },
  s2now: {
    es: (speed) => `Ahora mismo voy a ${speed} km/h. | Como antes: arrastra el coche hasta donde estaré en 1 hora.`,
    en: (speed) => `Right now I am going at ${speed} km/h. | As before: drag the car to where I will be in 1 hour.`,
  },
  // the ghost has been let go away from where the rule of three says
  s2astray: {
    es: (speed) => `A ${speed} km/h, en 1 hora se hacen ${speed} km. | Lleva el coche hasta la marca de ${speed} km.`,
    en: (speed) => `At ${speed} km/h, in 1 hour one goes ${speed} km. | Take the car to the mark of ${speed} km.`,
  },
  hour: { es: '1 hora', en: '1 hour' },
  minute: { es: '1 minuto', en: '1 minute' },
  second: { es: '1 segundo', en: '1 second' },
  // a prediction: its rule, before the drive and during it
  s2hour: {
    es: (speed, time, km) => `Regla de tres: a ${speed} km/h, en ${time} haré ${withComma(distance(km))}. | Pulsa ▶ y compruébalo.`,
    en: (speed, time, km) => `Rule of three: at ${speed} km/h, in ${time} I will go ${distance(km)}. | Press ▶ and check it.`,
  },
  s2hourRun: {
    es: (speed, time, km) => `Regla de tres: a ${speed} km/h, en ${time} haré ${withComma(distance(km))}.`,
    en: (speed, time, km) => `Rule of three: at ${speed} km/h, in ${time} I will go ${distance(km)}.`,
  },
  s2rule: {
    es: (speed, time, km) => `La misma regla, para ${time}: a ${speed} km/h, ${withComma(distance(km))}. | Pulsa ▶.`,
    en: (speed, time, km) => `The same rule, for ${time}: at ${speed} km/h, ${distance(km)}. | Press ▶.`,
  },
  s2ruleRun: {
    es: (speed, time, km) => `La misma regla, para ${time}: a ${speed} km/h, ${withComma(distance(km))}.`,
    en: (speed, time, km) => `The same rule, for ${time}: at ${speed} km/h, ${distance(km)}.`,
  },
  // what is left of each prediction once the car has driven it
  s2brake: {
    es: (km, shorter) => `He frenado, y la regla de tres ha fallado por ${withComma(distance(km))}. | Prueba con menos tiempo: toca “${shorter}”.`,
    en: (km, shorter) => `I have braked, and the rule of three has missed by ${distance(km)}. | Try a shorter time: tap "${shorter}".`,
  },
  s2miss: {
    es: (km, shorter) => `Ahora falla solo por ${withComma(distance(km))}. | Menos tiempo todavía: toca “${shorter}”.`,
    en: (km, shorter) => `Now it misses by only ${distance(km)}. | A shorter time still: tap "${shorter}".`,
  },
  s2last: {
    es: (km) => `Ahora falla solo por ${withComma(distance(km))}. | Cuanto menos tiempo, menos falla la regla de tres. | `,
    en: (km) => `Now it misses by only ${distance(km)}. | The shorter the time, the less the rule of three misses. | `,
  },
  s2missed: {
    es: (time, km) => `En ${time}, la regla falla por ${withComma(distance(km))}.`,
    en: (time, km) => `In ${time}, the rule misses by ${distance(km)}.`,
  },

  /* ---------- 3 · From rule to rule ---------- */
  s3h: { es: 'De regla en regla', en: 'From rule to rule' },
  s3parked: {
    es: 'El mismo coche, y su viaje entero: dos horas. | Pulsa ▶.',
    en: 'The same car, and its whole trip: two hours. | Press ▶.',
  },
  s3driving: {
    es: 'El mismo coche, y su viaje entero: dos horas.',
    en: 'The same car, and its whole trip: two hours.',
  },
  s3driven: {
    es: 'Quiero predecir ese viaje mirando solo el velocímetro. | Pulsa “Usar 1 regla de tres”.',
    en: 'I want to predict that trip by looking only at the speedometer. | Press "Use 1 rule of three".',
  },
  s3one: { es: 'Usar 1 regla de tres', en: 'Use 1 rule of three' },
  s3first: {
    es: (speed) => `Una sola regla para las dos horas: salgo a ${speed} km/h y sigo así. | Usa más reglas: mueve el control de abajo.`,
    en: (speed) => `One rule for the two hours: I set off at ${speed} km/h and keep to it. | Use more rules: move the slider below.`,
  },
  s3more: {
    es: (count) => `${count} reglas seguidas: cada una mira el velocímetro al empezar. | Usa todavía más.`,
    en: (count) => `${count} rules in a row: each one reads the speedometer as it begins. | Use still more.`,
  },
  s3smooth: {
    es: (count) => `${count} reglas seguidas. | Solo con el velocímetro, muchas reglas pequeñas dan mi viaje entero. | `,
    en: (count) => `${count} rules in a row. | With the speedometer alone, many small rules give my whole trip. | `,
  },
  s3ask: {
    es: (count) => `¿Cuántas reglas de tres? ${count}`,
    en: (count) => `How many rules of three? ${count}`,
  },
  // on the figure, at the end of the chain: how far it is from the car
  s3miss: {
    es: (km) => `falla por ${withComma(distance(km))}`,
    en: (km) => `misses by ${distance(km)}`,
  },

  /* ---------- 4 · No speedometer ---------- */
  s4h: { es: 'Sin velocímetro', en: 'No speedometer' },
  s4start: {
    es: 'Se me ha roto el velocímetro. Solo tengo la curva de mi viaje. | Arrastra el punto rojo y busca el momento en que voy más rápido.',
    en: 'My speedometer has broken. All I have is the curve of my trip. | Drag the red point and look for the moment at which I go fastest.',
  },
  s4found: {
    es: 'Se me ha roto el velocímetro. Solo tengo la curva de mi viaje. | Cuando lo tengas, pulsa “Aquí voy más rápido”.',
    en: 'My speedometer has broken. All I have is the curve of my trip. | When you have it, press "Here I go fastest".',
  },
  s4here: { es: 'Aquí voy más rápido', en: 'Here I go fastest' },
  s4miss: {
    es: (speed) => `Aquí voy a ${speed} km/h. En otro momento voy más rápido. | Sigue buscando con el punto rojo.`,
    en: (speed) => `Here I go at ${speed} km/h. At another moment I go faster. | Keep looking with the red point.`,
  },
  // the ending: the reader looks through the lens, and then moves the red point again
  s4hit: {
    es: 'Aquí es. | Cuanto más inclinada está la curva, más rápido voy. | Toca la lupa y mira de cerca.',
    en: 'Here it is. | The steeper the curve, the faster I go. | Tap the lens and look closer.',
  },
  s4close0: {
    es: 'De cerca, la curva es una recta. | Mi velocidad es lo que avanzo dividido entre el tiempo que tardo. | Toca la lupa otra vez: más cerca.',
    en: 'From close, the curve is a straight line. | My speed is how far I go divided by the time it takes me. | Tap the lens again: closer.',
  },
  s4close1: {
    es: 'Un trozo cien veces más pequeño, y la división da lo mismo. | Toca la lupa una vez más.',
    en: 'A piece a hundred times smaller, and the division comes to the same. | Tap the lens once more.',
  },
  s4tiny: {
    es: 'dx es un trocito de camino y dt, un trocito de tiempo. | Esto es una derivada. | Ahora mueve el punto rojo.',
    en: 'dx is a small piece of road and dt a small piece of time. | This is a derivative. | Now move the red point.',
  },
  s4axis: {
    es: 'Abajo está el tiempo, t: es la derivada temporal. | La derivada es mi velocímetro. | ',
    en: 'Time, t, is along the bottom: it is the derivative in time. | The derivative is my speedometer. | ',
  },

  /* ---------- 5 · The curve as a road ---------- */
  s5h: { es: 'Cuesta arriba', en: 'Uphill' },
  s5intro: {
    es: 'Esta es la curva de mi viaje. ¿Y si fuera una carretera de montaña? | Pulsa ▶.',
    en: 'This is the curve of my trip. What if it were a mountain road? | Press ▶.',
  },
  s5introRun: {
    es: 'Esta es la curva de mi viaje. ¿Y si fuera una carretera de montaña?',
    en: 'This is the curve of my trip. What if it were a mountain road?',
  },
  s5start: {
    es: 'La misma curva es ahora una carretera de montaña, vista de lado. | Arrastra el punto rojo y busca dónde me cuesta más subir.',
    en: 'The same curve is now a mountain road, seen from the side. | Drag the red point and look for where the climb is hardest.',
  },
  s5found: {
    es: 'La misma curva es ahora una carretera de montaña, vista de lado. | Cuando lo tengas, pulsa “Aquí me cuesta más”.',
    en: 'The same curve is now a mountain road, seen from the side. | When you have it, press "Here it is hardest".',
  },
  s5here: { es: 'Aquí me cuesta más', en: 'Here it is hardest' },
  s5miss: {
    es: (slope) => `Aquí la pendiente es del ${slope}. En otro sitio me cuesta más. | Sigue buscando con el punto rojo.`,
    en: (slope) => `Here the slope is ${slope}. Somewhere else it is harder. | Keep looking with the red point.`,
  },
  s5hit: {
    es: 'Aquí es: el mismo punto donde antes iba más rápido. | Toca la lupa y mira de cerca.',
    en: 'Here it is: the same point where I went fastest before. | Tap the lens and look closer.',
  },
  s5close0: {
    es: 'De cerca, la carretera es una recta. | La pendiente es lo que subo dividido entre lo que avanzo. | Toca la lupa otra vez.',
    en: 'From close, the road is a straight line. | The slope is how much I climb divided by how far I go. | Tap the lens again.',
  },
  s5tiny: {
    es: 'dh es un trocito de altura y dx, un trocito de camino. | Es otra derivada. | Ahora mueve el punto rojo.',
    en: 'dh is a small piece of height and dx a small piece of road. | It is another derivative. | Now move the red point.',
  },
  s5axis: {
    es: 'Abajo, el espacio: derivada espacial. | Una derivada dice cuánto cambia lo de arriba por cada trocito de lo de abajo. | ',
    en: 'Space below: a derivative in space. | A derivative says how much the top changes for each small piece of the bottom. | ',
  },

  /* ---------- 6 · What a derivative is, exactly ---------- */
  s6h: { es: 'Al límite', en: 'To the limit' },
  s6curve: {
    es: (v) => `¿Qué es exactamente una derivada? Una curva cualquiera, y un punto: ${v}₀. | Da un paso: arrastra el punto rojo hacia la derecha.`,
    en: (v) => `What exactly is a derivative? Any curve, and a point: ${v}₀. | Take a step: drag the red point to the right.`,
  },
  // a step too short has been let go
  s6small: {
    es: (v) => `¿Qué es exactamente una derivada? Una curva cualquiera, y un punto: ${v}₀. | Un paso más largo: arrastra más hacia la derecha.`,
    en: (v) => `What exactly is a derivative? Any curve, and a point: ${v}₀. | A longer step: drag further to the right.`,
  },
  s6slope: {
    es: (v) => `La pendiente de la recta verde: lo que sube la curva, entre el paso Δ${v}. | Ahora haz el paso muy pequeño: arrastra hacia la izquierda.`,
    en: (v) => `The slope of the green line: how much the curve goes up, over the step Δ${v}. | Now make the step very small: drag to the left.`,
  },
  s6limit: {
    es: 'Con un paso minúsculo, la recta y la curva son la misma. Eso se escribe “lim”. | Esto es la derivada. | Toca “f(t)”: pon el tiempo abajo.',
    en: 'With a tiny step, line and curve are the same. That is written "lim". | This is the derivative. | Tap "f(t)": time goes below.',
  },
  s6time: {
    es: ' | Con el tiempo abajo, la cuenta es la misma: es la derivada temporal. | ',
    en: ' | With time along the bottom, the calculation is the same: it is the derivative in time. | ',
  },
  s6space: {
    es: ' | Con el espacio abajo, la cuenta es la misma: es la derivada espacial. | ',
    en: ' | With space along the bottom, the calculation is the same: it is the derivative in space. | ',
  },
  decimals: { es: (value) => withComma(value.toFixed(2)), en: (value) => value.toFixed(2) },

  /* ---------- 7 · Two things at once ---------- */
  // each part: what it says and asks for. The next part comes when the reader has done it and let
  // go, so its words begin with what the one before has shown
  s7h: { es: 'Dos cosas a la vez', en: 'Two things at once' },
  s7drive: {
    es: 'Subo un puerto, y mientras conduzco pasan las horas. | Arrastra el coche cuesta arriba y mira mi termómetro.',
    en: 'I drive up a mountain pass, and as I drive the hours go by. | Drag the car uphill and watch my thermometer.',
  },
  s7hour: {
    es: 'Mi termómetro se ha movido. ¿Por la hora, o por el lugar? | Yo me quedo quieto: arrastra solo el sol.',
    en: 'My thermometer has moved. Because of the hour, or of the place? | I stay where I am: drag only the sun.',
  },
  s7place: {
    es: 'Esa curva es mi temperatura a cada hora, sin moverme de aquí. | Ahora la hora se queda quieta: arrastra el coche.',
    en: 'That curve is my temperature at each hour, without moving from here. | Now the hour stays: drag the car.',
  },
  s7names: {
    es: 'Cada curva tiene su propia pendiente: su propia derivada. | La ∂ dice: la otra cosa está quieta. | Mueve el punto de cada curva.',
    en: 'Each curve has its own slope: its own derivative. | The ∂ says: the other thing is still. | Move the point of each curve.',
  },
  s7namesDone: {
    es: 'Cada curva tiene su propia pendiente: su propia derivada. | La ∂ dice: la otra cosa está quieta. | ',
    en: 'Each curve has its own slope: its own derivative. | The ∂ says: the other thing is still. | ',
  },
  s7task: {
    es: 'Ahora la hora y el lugar son libres. | Muévelos sin que mi termómetro se salga de la marca.',
    en: 'Now the hour and the place are free. | Move them and keep my thermometer on the mark.',
  },
  s7kept: {
    es: 'El termómetro sigue en la marca. | Un cambio ha deshecho el otro. | ',
    en: 'The thermometer is still on the mark. | One change has undone the other. | ',
  },
  // the button of a part that does not go on by itself: what a press brings
  s7gonames: { es: 'un reto', en: 'a dare' },
  s7gotask: { es: 'junta las dos curvas', en: 'join the two curves' },
  s7hillhour: {
    es: 'Mi temperatura es una colina. | Mueve solo la hora: recorro la colina hacia un lado.',
    en: 'My temperature is a hill. | Move only the hour: I cross the hill one way.',
  },
  s7hillplace: {
    es: 'Con el lugar quieto, la he recorrido hacia un lado. | Ahora mueve solo el lugar: la recorro hacia el otro.',
    en: 'With the place held still, I have crossed it one way. | Now move only the place: I cross it the other way.',
  },
  s7hillboth: {
    es: ' | Mis dos curvas son dos cortes de la colina. | Ahora las dos a la vez: arrástrame por la colina.',
    en: ' | My two curves are two cuts of the hill. | Now both at once: drag me over the hill.',
  },
  s7hillbothDone: {
    es: ' | Mis dos curvas son dos cortes de la colina. | ',
    en: ' | My two curves are two cuts of the hill. | ',
  },

  /* ---------- 8 · A hill ---------- */
  s8h: { es: 'Dos pendientes', en: 'Two slopes' },
  // a part with something to try: its words while it asks for it (…0), and once it has been tried
  s8hill0: {
    es: (touch) => `Ahora estoy en una colina de verdad. | Muéveme con ${touch ? 'la palanca' : 'las flechas del teclado'}. Arrastra para girar la colina.`,
    en: (touch) => `Now I am on a real hill. | Move me with the ${touch ? 'stick' : 'arrow keys'}. Drag to turn the hill.`,
  },
  s8hill: {
    es: 'Mi altura cambia si voy hacia x, y también si voy hacia y.',
    en: 'My height changes if I go along x, and also if I go along y.',
  },
  s8close: { es: 'De muy cerca, la colina es como una hoja plana.', en: 'From very close, the hill is like a flat sheet.' },
  s8plane0: {
    es: ' | De cerca, una curva es una recta. De cerca, una colina es una hoja plana. | Muéveme: la hoja me sigue.',
    en: ' | From close, a curve is a straight line. From close, a hill is a flat sheet. | Move me: the sheet follows me.',
  },
  s8plane: {
    es: ' | De cerca, una curva es una recta. De cerca, una colina es una hoja plana. | ',
    en: ' | From close, a curve is a straight line. From close, a hill is a flat sheet. | ',
  },
  s8cutX: {
    es: 'La colina, cortada por donde estoy a lo largo de x: una cuesta, con su pendiente.',
    en: 'The hill, cut where I am along x: a climb, with its slope.',
  },
  s8lineX: {
    es: ' | La y está quieta: esta es la derivada parcial en x. | ',
    en: ' | The y is held still: this is the partial derivative in x. | ',
  },
  s8cutY: {
    es: 'Ahora cortada a lo largo de y: otra cuesta, con otra pendiente.',
    en: 'Now cut along y: another climb, with another slope.',
  },
  s8slopes: {
    es: ' | La hoja tiene dos pendientes: dos derivadas parciales. | ',
    en: ' | The sheet has two slopes: two partial derivatives. | ',
  },
  s8arrow0: {
    es: ' | Juntas dan una flecha: señala hacia donde más se sube. | Muéveme y mira la flecha.',
    en: ' | Together they give an arrow: it points to where the climb is steepest. | Move me and watch the arrow.',
  },
  s8arrow: {
    es: ' | Juntas dan una flecha: señala hacia donde más se sube. | ',
    en: ' | Together they give an arrow: it points to where the climb is steepest. | ',
  },
  s8flat: {
    es: 'Aquí la hoja está plana, y no hay flecha. | Muéveme un poco.',
    en: 'Here the sheet is flat, and there is no arrow. | Move me a little.',
  },
  s8fog: {
    es: 'Otra colina, con niebla. | Sigue la flecha hasta la cima.',
    en: 'Another hill, in fog. | Follow the arrow to the top.',
  },
  s8top: {
    es: ' | En la cima la hoja está plana: las dos derivadas valen cero. | ',
    en: ' | At the top the sheet is flat: both derivatives are zero. | ',
  },
  // the button of each part: what a press does
  s8gohill: { es: 'acércate mucho', en: 'go very close' },
  s8goclose: { es: 'aléjate', en: 'go back' },
  s8goplane: { es: 'corta por x', en: 'cut along x' },
  s8gocutX: { es: 'vuelve', en: 'come back' },
  s8golineX: { es: 'corta por y', en: 'cut along y' },
  s8gocutY: { es: 'vuelve', en: 'come back' },
  s8goslopes: { es: 'junta las dos', en: 'join the two' },
  s8goarrow: { es: 'ahora, con niebla', en: 'now, in fog' },

  /* ---------- 9 · An arrow at every place ---------- */
  s9h: { es: 'A dónde va el mundo', en: 'Where the world goes' },
  s9stamp0: {
    es: 'La flecha roja son las dos derivadas juntas: dice hacia dónde sube la colina. | Arrastra el punto por la colina.',
    en: 'The red arrow is the two derivatives together: it says which way the hill goes up. | Drag the point over the hill.',
  },
  s9stamp: {
    es: 'En cada lugar la flecha es otra. La dejo marcada en el suelo. | Sigue moviendo el punto.',
    en: 'At each place the arrow is another. I leave it marked on the ground. | Keep moving the point.',
  },
  s9stampDone: {
    es: 'En cada lugar la flecha es otra. La dejo marcada en el suelo.',
    en: 'At each place the arrow is another. I leave it marked on the ground.',
  },
  // the camera goes over the hill, and the car has no place yet
  s9above: {
    es: ' | Un mapa de flechas: hacia dónde cambia todo en cada lugar, y cómo de rápido. | Toca el mapa para ponerme ahí.',
    en: ' | A map of arrows: which way everything changes at each place, and how fast. | Tap the map to put me there.',
  },
  s9hill: {
    es: 'Mi flecha son dos velocidades: una hacia x, otra hacia y. Juntas dicen hacia dónde voy, y cómo de rápido. | Pulsa “un paso”.',
    en: 'My arrow is two speeds: one along x, one along y. Together they say where I go, and how fast. | Press "one step".',
  },
  // three steps taken: more cars; and once there are several, a step of them all
  s9many0: {
    es: ' | Cada paso es una regla de tres: sigo mi flecha, y miro la nueva. | Pon más coches: toca más lugares.',
    en: ' | Each step is a rule of three: I follow my arrow, and look at the new one. | Put more cars: tap more places.',
  },
  s9many: {
    es: ' | Cada paso es una regla de tres: sigo mi flecha, y miro la nueva. | Pulsa “un paso”.',
    en: ' | Each step is a rule of three: I follow my arrow, and look at the new one. | Press "one step".',
  },
  s9flow: {
    es: 'Cada coche sigue la flecha del lugar donde está. | Ahora, pasos muy pequeños: pulsa ▶.',
    en: 'Each car follows the arrow of the place where it is. | Now, very small steps: press ▶.',
  },
  s9flowDone: {
    es: ' | Con pasos muy pequeños, el camino fluye. | ',
    en: ' | With very small steps, the way flows. | ',
  },
  // the flow is stopped and no car has where to go
  s9nobody: { es: ' | Toca el mapa para poner un coche.', en: ' | Tap the map to put a car.' },
  s9bare: {
    es: 'La colina se va. | Las flechas se quedan, y bastan para moverse. | ',
    en: 'The hill goes. | The arrows stay, and they are enough to move. | ',
  },
  s9comb0: {
    es: 'Ahora las flechas las pones tú. | Péinalas con el dedo, también en círculo. Toca para soltar bolas, y pulsa ▶.',
    en: 'Now the arrows are yours. | Comb them with your finger, in a circle too. Tap to drop balls, and press ▶.',
  },
  s9comb: {
    es: 'Ahora las flechas las pones tú. | Péinalas con el dedo, también en círculo, y toca para soltar bolas.',
    en: 'Now the arrows are yours. | Comb them with your finger, in a circle too, and tap to drop balls.',
  },
  s9combDone: {
    es: ' | Las bolas van por donde tú peinas las flechas. | ',
    en: ' | The balls go the way you comb the arrows. | ',
  },
  // the button that changes the picture: what a press does
  s9gostamp: { es: 'míralo desde arriba', en: 'look from above' },
  s9goflow: { es: 'quita la colina', en: 'take the hill away' },
  s9gobare: { es: 'pon tú las flechas', en: 'set the arrows yourself' },
  s9gocomb: { es: 'ahora, el mundo', en: 'now, the world' },
  s9goworld: { es: '¿qué tienen en común?', en: 'what do they share?' },
  // in a step of a thing of the world, in red: what the reader has not done yet
  s9tap: { es: 'Toca el mapa: pon ahí la bola.', en: 'Tap the map: put the ball there.' },
  s9move: { es: 'Mueve la bola.', en: 'Move the ball.' },
  s9moveArrow: { es: 'Mueve la bola y mira su flecha.', en: 'Move the ball and watch its arrow.' },
  s9press: { es: 'Pulsa ▶.', en: 'Press ▶.' },
  s9ring: { es: 'Suelta la bola en el aro.', en: 'Let the ball go in the ring.' },
  s9ringNext: { es: 'Ahora suelta la bola en el otro aro.', en: 'Now let the ball go in the other ring.' },
  s9other: {
    es: (thing) => `Ahora otra cosa del mundo: toca “${thing}”.`,
    en: (thing) => `Now another thing of the world: tap "${thing}".`,
  },
  s9parts: {
    es: (x, y) => `Sin colina, la flecha se hace igual: a la derecha, lo rápido que cambia “${x}”; arriba, “${y}”.`,
    en: (x, y) => `No hill, but the same arrow: to the right, how fast "${x}" changes; upwards, "${y}".`,
  },
  // each thing of the world in three steps: what it is and its two numbers; the ball; the arrows
  s9pendulum1: {
    es: 'Un péndulo. En cada instante tiene un ángulo y una velocidad.',
    en: 'A pendulum. At each instant it has an angle and a speed.',
  },
  s9pendulum2: {
    es: 'La bola es el péndulo: más a la derecha, más ángulo; más arriba, más velocidad.',
    en: 'The ball is the pendulum: further right, more angle; further up, more speed.',
  },
  s9pendulum3: {
    es: 'La velocidad cambia el ángulo, y el peso cambia la velocidad.',
    en: 'The speed changes the angle, and the weight changes the speed.',
  },
  s9planets1: {
    es: 'Un planeta gira alrededor de su sol. Tiene una distancia al sol y una velocidad con la que se aleja.',
    en: 'A planet turns around its sun. It has a distance to the sun and a speed at which it moves away.',
  },
  s9planets2: {
    es: 'La bola es el planeta: más a la derecha, más lejos del sol; más arriba, se aleja más deprisa.',
    en: 'The ball is the planet: further right, farther from the sun; further up, moving away faster.',
  },
  s9planets3: {
    es: 'Las flechas son su regla: el sol tira del planeta, y el giro lo empuja hacia fuera.',
    en: 'The arrows are its rule: the sun pulls the planet, and the turning pushes it outwards.',
  },
  s9epidemic1: {
    es: 'Una epidemia. En cada instante hay una parte de sanos y una parte de enfermos.',
    en: 'An epidemic. At each instant a part of the people is healthy and a part is ill.',
  },
  s9epidemic2: {
    es: 'La bola es la gente: más a la derecha, más sanos; más arriba, más enfermos.',
    en: 'The ball is the people: further right, more healthy; further up, more ill.',
  },
  s9epidemic3: {
    es: 'Los enfermos contagian a los sanos, y luego se curan.',
    en: 'The ill infect the healthy, and then get well.',
  },
  s9spring1: {
    es: 'Un peso en un muelle. Tiene una posición y una velocidad.',
    en: 'A weight on a spring. It has a position and a speed.',
  },
  s9spring2: {
    es: 'La bola es el peso: más a la derecha, muelle más estirado; más arriba, más velocidad.',
    en: 'The ball is the weight: further right, the spring more stretched; further up, more speed.',
  },
  s9spring3: {
    es: 'El muelle tira del peso hacia el centro, y el roce lo frena.',
    en: 'The spring pulls the weight to the middle, and friction slows it.',
  },
  s9skydiver1: {
    es: 'Alguien cae del cielo. Tiene una altura y una velocidad de caída.',
    en: 'Somebody falls from the sky. They have a height and a falling speed.',
  },
  s9skydiver2: {
    es: 'La bola es quien cae: más arriba, más altura; más a la derecha, cae más deprisa.',
    en: 'The ball is the one who falls: further up, more height; further right, falling faster.',
  },
  s9skydiver3: {
    es: 'El peso acelera la caída, y el aire la frena más cuanto más deprisa es.',
    en: 'The weight speeds the fall up, and the air slows it more the faster it is.',
  },
  s9hares1: {
    es: 'Liebres y zorros en un campo. En cada instante hay un número de liebres y otro de zorros.',
    en: 'Hares and foxes in a field. At each instant there is a number of hares and a number of foxes.',
  },
  s9hares2: {
    es: 'La bola es el campo: más a la derecha, más liebres; más arriba, más zorros.',
    en: 'The ball is the field: further right, more hares; further up, more foxes.',
  },
  s9hares3: {
    es: 'Las liebres crían si son bastantes, los zorros se las comen, y sin liebres los zorros mueren.',
    en: 'Hares breed if there are enough of them, foxes eat them, and without hares the foxes die.',
  },
  s9heart1: {
    es: 'Un corazón. En cada instante tiene una tensión y un cansancio.',
    en: 'A heart. At each instant it has a tension and a tiredness.',
  },
  s9heart2: {
    es: 'La bola es el corazón: más a la derecha, más tensión; más arriba, más cansancio.',
    en: 'The ball is the heart: further right, more tension; further up, more tiredness.',
  },
  s9heart3: {
    es: 'La tensión se dispara sola, el cansancio la apaga, y el corazón descansa.',
    en: 'The tension shoots up by itself, the tiredness puts it out, and the heart rests.',
  },
  s9pendulum4: {
    es: 'Poco ángulo, y el péndulo quieto.',
    en: 'A small angle, and the pendulum still.',
  },
  s9pendulum5: {
    es: 'Misma altura: sigue quieto. Solo hay más ángulo.',
    en: 'Same height: still not moving. Only the angle is larger.',
  },
  s9pendulum6: {
    es: 'El ángulo del principio, pero con velocidad.',
    en: 'The angle of the beginning, but with speed.',
  },
  s9pendulum7: {
    es: 'Mucha velocidad.',
    en: 'A lot of speed.',
  },
  s9planets4: {
    es: 'El planeta está cerca del sol, y no se aleja.',
    en: 'The planet is near the sun, and not moving away.',
  },
  s9planets5: {
    es: 'Misma altura: no se aleja. Solo está más lejos del sol.',
    en: 'Same height: not moving away. It is only farther from the sun.',
  },
  s9planets6: {
    es: 'Igual de lejos que antes, pero se aleja despacio.',
    en: 'As far as before, but moving away slowly.',
  },
  s9planets7: {
    es: 'Más arriba todavía: se aleja deprisa.',
    en: 'Higher still: moving away fast.',
  },
  s9epidemic4: {
    es: 'Hay pocos sanos y pocos enfermos.',
    en: 'Few are healthy and few are ill.',
  },
  s9epidemic5: {
    es: 'Misma altura: pocos enfermos. Solo hay más sanos.',
    en: 'Same height: few are ill. Only more are healthy.',
  },
  s9epidemic6: {
    es: 'Los sanos del principio, pero más enfermos.',
    en: 'The healthy of the beginning, but more are ill.',
  },
  s9epidemic7: {
    es: 'Muchos enfermos.',
    en: 'Many are ill.',
  },
  s9spring4: {
    es: 'El muelle está poco estirado, y el peso quieto.',
    en: 'The spring is stretched a little, and the weight is still.',
  },
  s9spring5: {
    es: 'Misma altura: el peso quieto. Solo está más estirado.',
    en: 'Same height: the weight still. Only the spring is stretched more.',
  },
  s9spring6: {
    es: 'Estirado como al principio, pero el peso va deprisa.',
    en: 'Stretched as at the beginning, but the weight moves fast.',
  },
  s9spring7: {
    es: 'El peso va muy deprisa.',
    en: 'The weight moves very fast.',
  },
  s9skydiver4: {
    es: 'Estoy muy alto, y todavía no caigo.',
    en: 'I am very high, and not falling yet.',
  },
  s9skydiver5: {
    es: 'Misma altura. Solo cambia la velocidad: caigo muy deprisa.',
    en: 'Same height. Only the speed changes: I fall very fast.',
  },
  s9skydiver6: {
    es: 'Todavía no caigo, como al principio, pero estoy menos alto.',
    en: 'Not falling yet, as at the beginning, but I am less high.',
  },
  s9skydiver7: {
    es: 'Estoy casi en el suelo.',
    en: 'I am almost on the ground.',
  },
  s9hares4: {
    es: 'Hay muy pocas liebres y pocos zorros.',
    en: 'There are very few hares and few foxes.',
  },
  s9hares5: {
    es: 'Misma altura: pocos zorros. Solo hay más liebres.',
    en: 'Same height: few foxes. There are only more hares.',
  },
  s9hares6: {
    es: 'Las mismas liebres, pero más zorros.',
    en: 'As many hares, but more foxes.',
  },
  s9hares7: {
    es: 'Muchos zorros.',
    en: 'Many foxes.',
  },
  s9heart4: {
    es: 'Poca tensión y poco cansancio.',
    en: 'Little tension and little tiredness.',
  },
  s9heart5: {
    es: 'Misma altura: poco cansancio. Solo hay más tensión.',
    en: 'Same height: little tiredness. There is only more tension.',
  },
  s9heart6: {
    es: 'La misma tensión, pero más cansancio.',
    en: 'The same tension, but more tiredness.',
  },
  s9heart7: {
    es: 'Mucho cansancio.',
    en: 'A lot of tiredness.',
  },
  s9waves1: {
    es: 'Una cuerda tensa. Cada trozo de la cuerda tiene una altura y una velocidad.',
    en: 'A tight string. Each bit of the string has a height and a speed.',
  },
  s9waves2: {
    es: 'La bola es el trozo del medio: más a la derecha, más alto; más arriba, sube más deprisa.',
    en: 'The ball is the bit in the middle: further right, higher; further up, rising faster.',
  },
  s9waves3: {
    es: 'Los trozos de al lado tiran de él. Por eso las flechas cambian.',
    en: 'The bits beside it pull it. That is why the arrows change.',
  },
  s9waves4: {
    es: 'El medio de la cuerda está un poco levantado, y quieto.',
    en: 'The middle of the string is lifted a little, and still.',
  },
  s9waves5: {
    es: 'La bola no sube: el medio sigue quieto. Solo está más levantado.',
    en: 'The ball is no higher: the middle is still not moving. It is only lifted more.',
  },
  s9waves6: {
    es: 'Levantado como al principio, pero el medio ya sube.',
    en: 'Lifted as at the beginning, but the middle is already rising.',
  },
  s9waves7: {
    es: 'El medio sube muy deprisa.',
    en: 'The middle rises very fast.',
  },
  s9butterfly1: {
    es: 'El clima, en pequeño: aire que gira porque abajo hace calor. Tiene tres números; el mapa enseña dos.',
    en: 'The weather, made small: air that turns because it is warm below. It has three numbers; the map shows two.',
  },
  s9butterfly2: {
    es: 'La bola es el aire: más a la derecha, gira más deprisa hacia un lado; más arriba, más calor ha subido.',
    en: 'The ball is the air: further right, it turns faster one way; further up, more heat has risen.',
  },
  s9butterfly3: {
    es: 'Las flechas cambian con el tercer número, que el mapa no enseña.',
    en: 'The arrows change with the third number, which the map does not show.',
  },
  s9butterfly4: {
    es: 'Mira el camino.',
    en: 'Watch the way.',
  },
  s9butterfly5: {
    es: 'Casi el mismo lugar. ¿El camino es el mismo?',
    en: 'Almost the same place. Is the way the same?',
  },
  s9butterfly6: {
    es: 'Más calor ha subido.',
    en: 'More heat has risen.',
  },
  s9butterfly7: {
    es: 'Más calor todavía.',
    en: 'Still more heat.',
  },
  s9quantum1: {
    es: 'Una partícula cuántica en una caja. No está en un lugar: es una onda, más alta donde es más fácil encontrarla.',
    en: 'A quantum particle in a box. It is not at one place: it is a wave, higher where the particle is more likely to be found.',
  },
  s9quantum2: {
    es: 'En cada lugar, la onda tiene dos números. La bola son los dos números en el medio de la caja.',
    en: 'At each place the wave has two numbers. The ball is the two numbers at the middle of the box.',
  },
  s9quantum3: {
    es: 'La onda de al lado manda. Por eso las flechas cambian.',
    en: 'The wave beside it decides. That is why the arrows change.',
  },
  s9quantum4: {
    es: 'La onda es baja en el medio.',
    en: 'The wave is low at the middle.',
  },
  s9quantum5: {
    es: 'Solo cambia el primer número: la onda es más alta.',
    en: 'Only the first number changes: the wave is higher.',
  },
  s9quantum6: {
    es: 'Cambia el segundo número.',
    en: 'The second number changes.',
  },
  s9quantum7: {
    es: 'El segundo número es grande.',
    en: 'The second number is large.',
  },
  s9gravity1: {
    es: 'Una estrella junto a un agujero negro. Tiene una distancia al agujero y una velocidad con la que se aleja.',
    en: 'A star beside a black hole. It has a distance to the hole and a speed at which it moves away.',
  },
  s9gravity2: {
    es: 'La bola es la estrella: más a la derecha, más lejos del agujero; más arriba, se aleja más deprisa.',
    en: 'The ball is the star: further right, farther from the hole; further up, moving away faster.',
  },
  s9gravity3: {
    es: 'El agujero curva el espacio, y muy cerca nada frena la caída.',
    en: 'The hole bends space, and very near it nothing stops the fall.',
  },
  s9gravity4: {
    es: 'La estrella está lejos del agujero, y no se aleja.',
    en: 'The star is far from the hole, and not moving away.',
  },
  s9gravity5: {
    es: 'Misma altura: no se aleja. Solo está muy cerca del agujero.',
    en: 'Same height: not moving away. It is only very near the hole.',
  },
  s9gravity6: {
    es: 'Lejos como al principio, pero se aleja despacio.',
    en: 'As far as at the beginning, but moving away slowly.',
  },
  s9gravity7: {
    es: 'Se aleja deprisa.',
    en: 'Moving away fast.',
  },
  s9end: {
    es: ' | El mundo no sabe a dónde va. Solo sabe cómo cambia a corto plazo. A infinitamente corto plazo. Eso es una ecuación diferencial. | ',
    en: ' | The world does not know where it is going. It only knows how it changes in the short run. In the infinitely short run. That is a differential equation. | ',
  },
  s9step: { es: 'un paso', en: 'one step' },
  s9high: { es: 'altura del medio', en: 'height of the middle' },
  s9rise: { es: 'velocidad del medio', en: 'speed of the middle' },
  s9spin: { es: 'giro del aire', en: 'turning of the air' },
  s9warm: { es: 'calor que ha subido', en: 'heat that has risen' },
  s9first: { es: 'primer número', en: 'first number' },
  s9second: { es: 'segundo número', en: 'second number' },
  s9hole: { es: 'distancia al agujero', en: 'distance to the hole' },
  s9flat: { es: 'cuerda en calma', en: 'string at rest' },
  s9never: { es: 'nunca repite el camino', en: 'it never repeats its way' },
  s9none: { es: 'aquí no hay onda', en: 'no wave here' },
  s9orbits: { es: 'da vueltas', en: 'goes round' },
  s9falls: { es: 'cae al agujero', en: 'falls into the hole' },
  s9swings: { es: 'va y vuelve', en: 'back and forth' },
  s9turnsRight: { es: 'da vueltas hacia un lado', en: 'round and round one way' },
  s9turnsLeft: { es: 'da vueltas hacia el otro', en: 'round and round the other way' },
  s9calm: { es: 'en calma: un toque, y late', en: 'at rest: one push, and it beats' },
  s9returns: { es: 'vuelve', en: 'comes back' },
  s9escapes: { es: 'se escapa', en: 'escapes' },
  s9fades: { es: 'se apaga', en: 'dies out' },
  s9grows: { es: 'crece', en: 'grows' },
  s9faster: { es: 'acelera', en: 'speeds up' },
  s9slower: { es: 'frena', en: 'slows down' },
  s9rests: { es: 'aquí se para', en: 'it stops here' },
  s9breaks: { es: 'el muelle se rompe', en: 'the spring breaks' },
  s9die: { es: 'todos mueren', en: 'all die' },
  s9live: { es: 'viven juntos', en: 'they live together' },
  s9loop: { es: 'siempre acaba en este lazo', en: 'it always ends on this loop' },
  s9angle: { es: 'ángulo', en: 'angle' },
  s9speed: { es: 'velocidad', en: 'speed' },
  s9far: { es: 'distancia al sol', en: 'distance to the sun' },
  s9healthy: { es: 'sanos', en: 'healthy' },
  s9ill: { es: 'enfermos', en: 'ill' },
  s9stretch: { es: 'posición', en: 'position' },
  s9fall: { es: 'velocidad de caída', en: 'falling speed' },
  s9height: { es: 'altura', en: 'height' },
  s9hares: { es: 'liebres', en: 'hares' },
  s9foxes: { es: 'zorros', en: 'foxes' },
  s9tension: { es: 'tensión', en: 'tension' },
  s9tired: { es: 'cansancio', en: 'tiredness' },
  spring: { es: 'muelle', en: 'spring' },
  skydiver: { es: 'caída', en: 'fall' },
  hares: { es: 'liebres y zorros', en: 'hares and foxes' },
  heart: { es: 'corazón', en: 'heart' },
};
