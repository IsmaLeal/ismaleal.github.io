/* Every word on the page, in Spanish (es) and English (en). To change a sentence, change it here
   and nowhere else.

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     the scripts ask for the others with t('key').
   A text that contains a number is a function that builds the sentence.

   Names of the keys of a stage N:  sNh its title · the rest, the one sentence of each moment. */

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
  next: { es: 'sigue →', en: 'go on →' },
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
  s1parked: { es: 'Este coche va siempre igual de rápido.', en: 'This car always goes equally fast.' },
  s1ask: {
    es: (time) => `Arrastra el coche hasta donde estará a las ${time}.`,
    en: (time) => `Drag the car to where it will be at ${time}.`,
  },
  s1hit: { es: 'Predecir es alargar la recta.', en: 'To predict is to extend the line.' },
  s1miss: { es: 'La recta sigue recta.', en: 'The line stays straight.' },
  again: { es: 'otra vez', en: 'again' },

  /* ---------- 2 · The rule fails ---------- */
  s2h: { es: 'La regla falla', en: 'The rule fails' },
  s2start: {
    es: 'En el mundo real, las cosas cambian continuamente. ¿Y si piso el acelerador?',
    en: 'In the real world, things change continuously. What if I step on the accelerator?',
  },
  s2now: {
    es: (speed) => `Por ejemplo, ahora mismo vamos a ${speed} km/h. Puedo intentar hacerlo como antes, y hacer una regla de tres: extender la recta. A ${speed} km/h, ¿cuánto habrá avanzado el coche en 1 h?`,
    en: (speed) => `For example, right now we are going at ${speed} km/h. I can try to do as before, and make a rule of three: extend the line. At ${speed} km/h, how far will the car have gone in 1 h?`,
  },
  hour: { es: '1 hora', en: '1 hour' },
  minute: { es: '1 minuto', en: '1 minute' },
  second: { es: '1 segundo', en: '1 second' },
  s2brake: {
    es: (km) => `¿Pero y si piso el freno? Mi predicción falla por ${withComma(distance(km))}.`,
    en: (km) => `But what if I step on the brake? My prediction misses by ${distance(km)}.`,
  },
  s2shorter: { es: 'Puedo hacer mi regla de 3 a más corto plazo.', en: 'I can make my rule of 3 over a shorter time.' },
  s2rule: {
    es: (speed, time, km) => `A ${speed} km/h, en ${time}: ${withComma(distance(km))}.`,
    en: (speed, time, km) => `At ${speed} km/h, in ${time}: ${distance(km)}.`,
  },
  s2miss: {
    es: (km) => `Ahora fallo solo por ${withComma(distance(km))}.`,
    en: (km) => `Now I miss by only ${distance(km)}.`,
  },

  /* ---------- 3 · Small steps ---------- */
  s3h: { es: 'De regla de 3 en regla de 3...', en: 'From rule of 3 to rule of 3...' },
  s3line: {
    es: '¿Y si parto el tiempo cada vez más, concatenando muchas reglas de 3?',
    en: 'What if I split the time more and more, chaining many rules of 3?',
  },
  s3one: { es: 'Usar 1 regla de 3', en: 'Use 1 rule of 3' },
  s3ask: {
    es: (count) => `¿Cuántas reglas de 3 quieres usar? ${count}`,
    en: (count) => `How many rules of 3 do you want to use? ${count}`,
  },
  s3smooth: { es: 'Muchas reglas de tres pequeñas siguen la curva.', en: 'Many small rules of three follow the curve.' },

  /* ---------- 4 · No speedometer ---------- */
  s4h: { es: '¿Y si no tengo velocímetro?', en: 'What if I have no speedometer?' },
  s4start: { es: '¿En qué momento voy más rápido?', en: 'At what moment do I go fastest?' },
  s4here: { es: 'Aquí voy más rápido', en: 'Here I go fastest' },
  s4miss: {
    es: (speed) => `Aquí voy a ${speed} km/h. En otro momento voy más rápido.`,
    en: (speed) => `Here I go at ${speed} km/h. At another moment I go faster.`,
  },
  // the ending, step by step
  s4hit: { es: 'Cuanto más inclinada está la curva, más rápido voy.', en: 'The steeper the curve, the faster I go.' },
  s4ratio: {
    es: 'Mi velocidad es lo que avanzo dividido entre el tiempo que tardo.',
    en: 'My speed is how far I go divided by the time it takes me.',
  },
  s4tiny: {
    es: 'Con trocitos muy pequeños se escribe así: dx es un trocito de camino y dt es un trocito de tiempo.',
    en: 'With very small pieces it is written like this: dx is a small piece of road and dt is a small piece of time.',
  },
  s4axis: {
    es: 'Abajo está el tiempo, t. Por eso esta derivada se llama derivada temporal.',
    en: 'Time, t, is along the bottom. That is why this derivative is called a derivative in time.',
  },

  /* ---------- 5 · The curve as a road ---------- */
  s5h: { es: '¿Y si la curva fuera una carretera?', en: 'What if the curve were a road?' },
  s5intro: { es: 'Esta es la curva de mi viaje. Ahora la miro como una montaña.', en: 'This is the curve of my trip. Now I look at it as a mountain.' },
  s5start: { es: '¿Dónde me cuesta más subir?', en: 'Where is it hardest for me to climb?' },
  s5here: { es: 'Aquí me cuesta más', en: 'Here it is hardest' },
  s5miss: {
    es: (slope) => `Aquí la pendiente es del ${slope}. En otro sitio me cuesta más.`,
    en: (slope) => `Here the slope is ${slope}. Somewhere else it is harder.`,
  },
  s5hit: {
    es: 'Cuanto más inclinada está la carretera, más me cuesta subir.',
    en: 'The steeper the road, the harder it is for me to climb.',
  },
  s5ratio: {
    es: 'La pendiente es lo que subo dividido entre lo que avanzo.',
    en: 'The slope is how much I climb divided by how far I go.',
  },
  s5tiny: {
    es: 'Con trocitos muy pequeños se escribe así: dh es un trocito de altura y dx es un trocito de camino.',
    en: 'With very small pieces it is written like this: dh is a small piece of height and dx is a small piece of road.',
  },
  s5axis: {
    es: 'Abajo está el espacio, x. Por eso esta derivada se llama derivada espacial.',
    en: 'Space, x, is along the bottom. That is why this derivative is called a derivative in space.',
  },
  s5both: {
    es: 'Las dos son derivadas: dicen cuánto cambia lo de arriba por cada trocito de lo de abajo.',
    en: 'Both are derivatives: they say how much the top changes for each small piece of the bottom.',
  },

  /* ---------- 6 · Two things at once ---------- */
  s6h: { es: '¿Y si cambian dos cosas a la vez?', en: 'What if two things change at once?' },
  s6time0: { es: 'Llevo un termómetro. Estoy quieto: mueve el sol.', en: 'I carry a thermometer. I stand still: move the sun.' },
  s6time: { es: 'Estoy quieto y pasa el tiempo. Mi termómetro sube.', en: 'I stand still and time goes by. My thermometer goes up.' },
  s6space0: { es: 'Ahora el tiempo está parado: muéveme a mí.', en: 'Now time stands still: move me.' },
  s6space: { es: 'El tiempo está parado y yo subo. Mi termómetro baja.', en: 'Time stands still and I climb. My thermometer goes down.' },
  s6partial: {
    es: 'La temperatura depende de dos cosas. Cuando muevo solo una y dejo la otra quieta, la d se escribe ∂: es una derivada parcial, una parte del cambio.',
    en: 'The temperature depends on two things. When I move only one and keep the other still, the d is written ∂: a partial derivative, one part of the change.',
  },
  s6both: {
    es: 'Ahora mueve los dos. Cada barra es una parte; mi termómetro marca la suma.',
    en: 'Now move both. Each bar is one part; my thermometer shows their sum.',
  },
  s6total: {
    es: 'Un trocito de temperatura es la suma de sus dos partes. Aquí las pendientes nunca cambian, así que el viaje entero se suma igual.',
    en: 'A small piece of temperature is the sum of its two parts. Here the slopes never change, so the whole trip adds up the same way.',
  },
  s6trip: { es: 'este viaje:', en: 'this trip:' },
  s6start: { es: 'inicio', en: 'start' },
  s6surface: {
    es: 'Esta es mi temperatura en cada sitio y a cada hora. Cada derivada parcial es su pendiente en una dirección.',
    en: 'This is my temperature at every place and every hour. Each partial derivative is its slope in one direction.',
  },

  /* ---------- 7 · What a derivative is, exactly ---------- */
  s7h: { es: '¿Qué es exactamente una derivada?', en: 'What exactly is a derivative?' },
  s7curve: { es: (v) => `Esta es una curva cualquiera, f(${v}). Elijo un punto: ${v}₀.`, en: (v) => `This is any curve, f(${v}). I pick a point: ${v}₀.` },
  s7step: { es: (v) => `Doy un paso a la derecha: Δ${v}.`, en: (v) => `I take a step to the right: Δ${v}.` },
  s7triangle: { es: 'En ese paso la curva sube. Ya tengo un triángulo.', en: 'Over that step the curve goes up. Now I have a triangle.' },
  s7division: { es: 'La pendiente es lo que sube dividido entre el paso.', en: 'The slope is how much it goes up divided by the step.' },
  s7shrink0: {
    es: 'Pero la recta no sigue a la curva. Haz el paso muy pequeño.',
    en: 'But the straight line does not follow the curve. Make the step very small.',
  },
  s7shrink: {
    es: 'Con un paso minúsculo, la recta y la curva son la misma.',
    en: 'With a tiny step, the straight line and the curve are the same.',
  },
  s7limit: {
    es: 'Hacer el paso minúsculo se escribe «lim». Esto es la derivada.',
    en: 'Making the step tiny is written "lim". This is the derivative.',
  },
  s7time: {
    es: 'Si abajo pongo el tiempo, t, la cuenta es la misma: es la derivada temporal.',
    en: 'If I put time, t, along the bottom, the calculation is the same: it is the derivative in time.',
  },
  s7space: {
    es: 'Si abajo pongo el espacio, x, la cuenta es la misma: es la derivada espacial.',
    en: 'If I put space, x, along the bottom, the calculation is the same: it is the derivative in space.',
  },
  decimals: { es: (value) => withComma(value.toFixed(2)), en: (value) => value.toFixed(2) },

  /* ---------- 8 · A hill ---------- */
  s8h: { es: '¿Y si el suelo cambia en dos direcciones?', en: 'What if the ground changes in two directions?' },
  s8hill0: {
    es: (touch) => `Estoy en una colina. Muéveme con ${touch ? 'la palanca' : 'las flechas del teclado'}. Arrastra para girar la colina.`,
    en: (touch) => `I am on a hill. Move me with the ${touch ? 'stick' : 'arrow keys'}. Drag to turn the hill.`,
  },
  s8hill: {
    es: 'Mi altura cambia si voy hacia x, y también si voy hacia y.',
    en: 'My height changes if I go along x, and also if I go along y.',
  },
  s8close: { es: 'Justo donde estoy, la colina es como una hoja plana.', en: 'Right where I am, the hill is like a flat sheet.' },
  s8plane: {
    es: 'La pendiente en 3 dimensiones es un plano, no una recta.',
    en: 'The slope in 3 dimensions is a plane, not a line.',
  },
  s8cutX: {
    es: 'Corto la colina por donde estoy, a lo largo de x. El corte es una cuesta, con su pendiente.',
    en: 'I cut the hill where I am, along x. The cut is a climb, with its slope.',
  },
  s8lineX: {
    es: 'Esa pendiente es una línea de la hoja: la derivada parcial en x.',
    en: 'That slope is one line of the sheet: the partial derivative along x.',
  },
  s8cutY: {
    es: 'Ahora corto a lo largo de y. Sale otra cuesta, con otra pendiente.',
    en: 'Now I cut along y. Another climb comes out, with another slope.',
  },
  s8slopes: {
    es: 'La hoja tiene dos pendientes: dos derivadas parciales.',
    en: 'The sheet has two slopes: two partial derivatives.',
  },
  s8arrow: {
    es: 'Juntas dan una flecha: señala hacia donde más se sube.',
    en: 'Together they give an arrow: it points to where the climb is steepest.',
  },
  s8fog: { es: 'Otra colina, con niebla. Sigue la flecha hasta la cima.', en: 'Another hill, in fog. Follow the arrow to the top.' },
  s8top: {
    es: 'En la cima la hoja está plana: las dos derivadas valen cero.',
    en: 'At the top the sheet is flat: both derivatives are zero.',
  },

  /* ---------- 9 · An arrow at every place ---------- */
  s9h: { es: '¿Y si en cada lugar hay una flecha?', en: 'What if there is an arrow at every place?' },
  s9stamp0: {
    es: 'La colina y su flecha roja. Arrastra para mover el punto.',
    en: 'The hill and its red arrow. Drag to move the point.',
  },
  s9stamp: {
    es: 'La flecha roja cae al suelo, y ahí se queda. Sigue moviendo el punto.',
    en: 'The red arrow falls to the ground, and stays there. Keep moving the point.',
  },
  s9above: {
    es: 'Desde arriba, la colina es un mapa de flechas: en cada lugar, su flecha roja.',
    en: 'From above, the hill is a map of arrows: at every place, its red arrow.',
  },
  s9hill0: {
    es: 'Toca un lugar para ponerme ahí.',
    en: 'Tap a place to put me there.',
  },
  s9hill: {
    es: 'Mi flecha son dos velocidades: una hacia x, otra hacia y. Juntas dicen hacia dónde voy, y cómo de rápido. Pulsa «un paso».',
    en: 'My arrow is two speeds: one along x, one along y. Together they say where I go, and how fast. Press "one step".',
  },
  s9parts: {
    es: (x, y) => `Aquí no hay colina, pero la flecha se hace igual, con dos velocidades: hacia la derecha, lo rápido que cambia «${x}»; hacia arriba, lo rápido que cambia «${y}». Mueve la bola.`,
    en: (x, y) => `There is no hill here, but the arrow is made the same way, from two speeds: to the right, how fast "${x}" changes; upwards, how fast "${y}" changes. Move the ball.`,
  },
  s9many: {
    es: 'Ahora pon más coches. Toca más lugares, y pulsa «un paso».',
    en: 'Now put more cars. Tap more places, and press "one step".',
  },
  s9flow: { es: 'Con pasos muy pequeños, el camino fluye. Pulsa ▶.', en: 'With very small steps, the way flows. Press ▶.' },
  s9bare: { es: 'La colina se va. Las flechas se quedan, y bastan para moverse.', en: 'The hill goes. The arrows stay, and they are enough to move.' },
  s9comb: {
    es: 'Ahora las flechas las pones tú. Péinalas con el dedo, también en círculo, y toca para soltar bolas.',
    en: 'Now the arrows are yours. Comb them with your finger, in a circle too, and tap to drop balls.',
  },
  // each thing of the world in three steps: what it is and its two numbers; the ball; the arrows
  s9pendulum1: {
    es: 'Un péndulo. En cada instante tiene un ángulo y una velocidad.',
    en: 'A pendulum. At each instant it has an angle and a speed.',
  },
  s9pendulum2: {
    es: 'La bola es el péndulo: más a la derecha, más ángulo; más arriba, más velocidad. Muévela.',
    en: 'The ball is the pendulum: further right, more angle; further up, more speed. Move it.',
  },
  s9pendulum3: {
    es: 'Las flechas son su regla: la velocidad cambia el ángulo, y el peso cambia la velocidad. Pulsa ▶.',
    en: 'The arrows are its rule: the speed changes the angle, and the weight changes the speed. Press ▶.',
  },
  s9planets1: {
    es: 'Un planeta gira alrededor de su sol. Tiene una distancia al sol y una velocidad con la que se aleja.',
    en: 'A planet turns around its sun. It has a distance to the sun and a speed at which it moves away.',
  },
  s9planets2: {
    es: 'La bola es el planeta: más a la derecha, más lejos del sol; más arriba, se aleja más deprisa. Muévela.',
    en: 'The ball is the planet: further right, farther from the sun; further up, moving away faster. Move it.',
  },
  s9planets3: {
    es: 'Las flechas son su regla: el sol tira del planeta, y el giro lo empuja hacia fuera. Pulsa ▶.',
    en: 'The arrows are its rule: the sun pulls the planet, and the turning pushes it outwards. Press ▶.',
  },
  s9epidemic1: {
    es: 'Una epidemia. En cada instante hay una parte de sanos y una parte de enfermos.',
    en: 'An epidemic. At each instant a part of the people is healthy and a part is ill.',
  },
  s9epidemic2: {
    es: 'La bola es la gente: más a la derecha, más sanos; más arriba, más enfermos. Muévela.',
    en: 'The ball is the people: further right, more healthy; further up, more ill. Move it.',
  },
  s9epidemic3: {
    es: 'Las flechas son su regla: los enfermos contagian a los sanos, y luego se curan. Pulsa ▶.',
    en: 'The arrows are its rule: the ill infect the healthy, and then get well. Press ▶.',
  },
  s9spring1: {
    es: 'Un peso en un muelle. Tiene una posición y una velocidad.',
    en: 'A weight on a spring. It has a position and a speed.',
  },
  s9spring2: {
    es: 'La bola es el peso: más a la derecha, muelle más estirado; más arriba, más velocidad. Muévela.',
    en: 'The ball is the weight: further right, the spring more stretched; further up, more speed. Move it.',
  },
  s9spring3: {
    es: 'Las flechas son su regla: el muelle tira del peso hacia el centro, y el roce lo frena. Pulsa ▶.',
    en: 'The arrows are its rule: the spring pulls the weight to the middle, and friction slows it. Press ▶.',
  },
  s9skydiver1: {
    es: 'Alguien cae del cielo. Tiene una altura y una velocidad de caída.',
    en: 'Somebody falls from the sky. They have a height and a falling speed.',
  },
  s9skydiver2: {
    es: 'La bola es quien cae: más arriba, más altura; más a la derecha, cae más deprisa. Muévela.',
    en: 'The ball is the one who falls: further up, more height; further right, falling faster. Move it.',
  },
  s9skydiver3: {
    es: 'Las flechas son su regla: el peso acelera la caída, y el aire la frena más cuanto más deprisa es. Pulsa ▶.',
    en: 'The arrows are its rule: the weight speeds the fall up, and the air slows it more the faster it is. Press ▶.',
  },
  s9hares1: {
    es: 'Liebres y zorros en un campo. En cada instante hay un número de liebres y otro de zorros.',
    en: 'Hares and foxes in a field. At each instant there is a number of hares and a number of foxes.',
  },
  s9hares2: {
    es: 'La bola es el campo: más a la derecha, más liebres; más arriba, más zorros. Muévela.',
    en: 'The ball is the field: further right, more hares; further up, more foxes. Move it.',
  },
  s9hares3: {
    es: 'Las flechas son su regla: las liebres crían si son bastantes, los zorros se las comen, y sin liebres los zorros mueren. Pulsa ▶.',
    en: 'The arrows are its rule: hares breed if there are enough of them, foxes eat them, and without hares the foxes die. Press ▶.',
  },
  s9heart1: {
    es: 'Un corazón. En cada instante tiene una tensión y un cansancio.',
    en: 'A heart. At each instant it has a tension and a tiredness.',
  },
  s9heart2: {
    es: 'La bola es el corazón: más a la derecha, más tensión; más arriba, más cansancio. Muévela.',
    en: 'The ball is the heart: further right, more tension; further up, more tiredness. Move it.',
  },
  s9heart3: {
    es: 'Las flechas son su regla: la tensión se dispara sola, el cansancio la apaga, y el corazón descansa. Pulsa ▶.',
    en: 'The arrows are its rule: the tension shoots up by itself, the tiredness puts it out, and the heart rests. Press ▶.',
  },
  s9pendulum4: {
    es: 'Suelta la bola en el aro. Poco ángulo, y el péndulo quieto. Pulsa ▶.',
    en: 'Let the ball go in the ring. A small angle, and the pendulum still. Press ▶.',
  },
  s9pendulum5: {
    es: 'Ahora más a la derecha. Misma altura: sigue quieto. Solo hay más ángulo. Pulsa ▶.',
    en: 'Now further right. Same height: still not moving. Only the angle is larger. Press ▶.',
  },
  s9pendulum6: {
    es: 'Ahora hacia arriba. El ángulo del principio, pero con velocidad. Pulsa ▶.',
    en: 'Now upwards. The angle of the beginning, but with speed. Press ▶.',
  },
  s9pendulum7: {
    es: 'Más arriba todavía: mucha velocidad. Pulsa ▶.',
    en: 'Higher still: a lot of speed. Press ▶.',
  },
  s9planets4: {
    es: 'Suelta la bola en el aro. El planeta está cerca del sol, y no se aleja. Pulsa ▶.',
    en: 'Let the ball go in the ring. The planet is near the sun, and not moving away. Press ▶.',
  },
  s9planets5: {
    es: 'Ahora más a la derecha. Misma altura: no se aleja. Solo está más lejos. Pulsa ▶.',
    en: 'Now further right. Same height: not moving away. It is only farther. Press ▶.',
  },
  s9planets6: {
    es: 'Ahora hacia arriba. Igual de lejos, pero se aleja despacio. Pulsa ▶.',
    en: 'Now upwards. As far, but moving away slowly. Press ▶.',
  },
  s9planets7: {
    es: 'Más arriba todavía: se aleja deprisa. Pulsa ▶.',
    en: 'Higher still: moving away fast. Press ▶.',
  },
  s9epidemic4: {
    es: 'Suelta la bola en el aro. Hay pocos sanos y pocos enfermos. Pulsa ▶.',
    en: 'Let the ball go in the ring. Few are healthy and few are ill. Press ▶.',
  },
  s9epidemic5: {
    es: 'Ahora más a la derecha. Misma altura: pocos enfermos. Solo hay más sanos. Pulsa ▶.',
    en: 'Now further right. Same height: few are ill. Only more are healthy. Press ▶.',
  },
  s9epidemic6: {
    es: 'Ahora hacia arriba. Los sanos del principio, pero más enfermos. Pulsa ▶.',
    en: 'Now upwards. The healthy of the beginning, but more are ill. Press ▶.',
  },
  s9epidemic7: {
    es: 'Más arriba todavía: muchos enfermos. Pulsa ▶.',
    en: 'Higher still: many are ill. Press ▶.',
  },
  s9spring4: {
    es: 'Suelta la bola en el aro. El muelle está poco estirado, y el peso quieto. Pulsa ▶.',
    en: 'Let the ball go in the ring. The spring is stretched a little, and the weight is still. Press ▶.',
  },
  s9spring5: {
    es: 'Ahora más a la derecha. Misma altura: el peso quieto. Solo está más estirado. Pulsa ▶.',
    en: 'Now further right. Same height: the weight still. Only the spring is stretched more. Press ▶.',
  },
  s9spring6: {
    es: 'Ahora hacia arriba. Estirado como al principio, pero el peso va deprisa. Pulsa ▶.',
    en: 'Now upwards. Stretched as at the beginning, but the weight moves fast. Press ▶.',
  },
  s9spring7: {
    es: 'Más arriba todavía: el peso va muy deprisa. Pulsa ▶.',
    en: 'Higher still: the weight moves very fast. Press ▶.',
  },
  s9skydiver4: {
    es: 'Suelta la bola en el aro. Estoy muy alto, y todavía no caigo. Pulsa ▶.',
    en: 'Let the ball go in the ring. I am very high, and not falling yet. Press ▶.',
  },
  s9skydiver5: {
    es: 'Ahora más a la derecha. Misma altura. Solo cambia la velocidad: caigo muy deprisa. Pulsa ▶.',
    en: 'Now further right. Same height. Only the speed changes: I fall very fast. Press ▶.',
  },
  s9skydiver6: {
    es: 'Ahora hacia abajo. Todavía no caigo, como al principio, pero estoy menos alto. Pulsa ▶.',
    en: 'Now downwards. Not falling yet, as at the beginning, but I am less high. Press ▶.',
  },
  s9skydiver7: {
    es: 'Más abajo todavía: estoy casi en el suelo. Pulsa ▶.',
    en: 'Lower still: I am almost on the ground. Press ▶.',
  },
  s9hares4: {
    es: 'Suelta la bola en el aro. Hay muy pocas liebres y pocos zorros. Pulsa ▶.',
    en: 'Let the ball go in the ring. There are very few hares and few foxes. Press ▶.',
  },
  s9hares5: {
    es: 'Ahora más a la derecha. Misma altura: pocos zorros. Solo hay más liebres. Pulsa ▶.',
    en: 'Now further right. Same height: few foxes. There are only more hares. Press ▶.',
  },
  s9hares6: {
    es: 'Ahora hacia arriba. Las mismas liebres, pero más zorros. Pulsa ▶.',
    en: 'Now upwards. As many hares, but more foxes. Press ▶.',
  },
  s9hares7: {
    es: 'Más arriba todavía: muchos zorros. Pulsa ▶.',
    en: 'Higher still: many foxes. Press ▶.',
  },
  s9heart4: {
    es: 'Suelta la bola en el aro. Poca tensión y poco cansancio. Pulsa ▶.',
    en: 'Let the ball go in the ring. Little tension and little tiredness. Press ▶.',
  },
  s9heart5: {
    es: 'Ahora más a la derecha. Misma altura: poco cansancio. Solo hay más tensión. Pulsa ▶.',
    en: 'Now further right. Same height: little tiredness. There is only more tension. Press ▶.',
  },
  s9heart6: {
    es: 'Ahora hacia arriba. La misma tensión, pero más cansancio. Pulsa ▶.',
    en: 'Now upwards. The same tension, but more tiredness. Press ▶.',
  },
  s9heart7: {
    es: 'Más arriba todavía: mucho cansancio. Pulsa ▶.',
    en: 'Higher still: a lot of tiredness. Press ▶.',
  },
  s9waves1: {
    es: 'Una cuerda tensa. Cada trozo de la cuerda tiene una altura y una velocidad.',
    en: 'A tight string. Each bit of the string has a height and a speed.',
  },
  s9waves2: {
    es: 'La bola es el trozo del medio: más a la derecha, más alto; más arriba, sube más deprisa. Muévela.',
    en: 'The ball is the bit in the middle: further right, higher; further up, rising faster. Move it.',
  },
  s9waves3: {
    es: 'Las flechas son su regla: los trozos de al lado tiran de él. Por eso las flechas cambian. Pulsa ▶.',
    en: 'The arrows are its rule: the bits beside it pull it. That is why the arrows change. Press ▶.',
  },
  s9waves4: {
    es: 'Suelta la bola en el aro. El medio de la cuerda está un poco levantado, y quieto. Pulsa ▶.',
    en: 'Let the ball go in the ring. The middle of the string is lifted a little, and still. Press ▶.',
  },
  s9waves5: {
    es: 'Ahora más a la derecha. La bola no sube: el medio sigue quieto. Solo está más levantado. Pulsa ▶.',
    en: 'Now further right. The ball is no higher: the middle is still not moving. It is only lifted more. Press ▶.',
  },
  s9waves6: {
    es: 'Ahora hacia arriba. Levantado como al principio, pero el medio ya sube. Pulsa ▶.',
    en: 'Now upwards. Lifted as at the beginning, but the middle is already rising. Press ▶.',
  },
  s9waves7: {
    es: 'Más arriba todavía: el medio sube muy deprisa. Pulsa ▶.',
    en: 'Higher still: the middle rises very fast. Press ▶.',
  },
  s9butterfly1: {
    es: 'El clima, en pequeño: aire que gira porque abajo hace calor. Tiene tres números; la hoja enseña dos.',
    en: 'The weather, made small: air that turns because it is warm below. It has three numbers; the sheet shows two.',
  },
  s9butterfly2: {
    es: 'La bola es el aire: más a la derecha, gira más deprisa hacia un lado; más arriba, más calor ha subido. Muévela.',
    en: 'The ball is the air: further right, it turns faster one way; further up, more heat has risen. Move it.',
  },
  s9butterfly3: {
    es: 'Las flechas son su regla. Cambian con el tercer número, que la hoja no enseña. Pulsa ▶.',
    en: 'The arrows are its rule. They change with the third number, which the sheet does not show. Press ▶.',
  },
  s9butterfly4: {
    es: 'Suelta la bola en el aro. Pulsa ▶, y mira el camino.',
    en: 'Let the ball go in the ring. Press ▶, and watch the way.',
  },
  s9butterfly5: {
    es: 'Ahora un pelo más a la derecha: casi el mismo lugar. Pulsa ▶. ¿El camino es el mismo?',
    en: 'Now a hair further right: almost the same place. Press ▶. Is the way the same?',
  },
  s9butterfly6: {
    es: 'Ahora hacia arriba: más calor ha subido. Pulsa ▶.',
    en: 'Now upwards: more heat has risen. Press ▶.',
  },
  s9butterfly7: {
    es: 'Más arriba todavía. Pulsa ▶.',
    en: 'Higher still. Press ▶.',
  },
  s9quantum1: {
    es: 'Una partícula cuántica en una caja. No está en un lugar: es una onda, más alta donde es más fácil encontrarla.',
    en: 'A quantum particle in a box. It is not at one place: it is a wave, higher where the particle is more likely to be found.',
  },
  s9quantum2: {
    es: 'En cada lugar, la onda tiene dos números. La bola son los dos números en el medio de la caja. Muévela.',
    en: 'At each place the wave has two numbers. The ball is the two numbers at the middle of the box. Move it.',
  },
  s9quantum3: {
    es: 'Las flechas son su regla: la onda de al lado manda. Por eso las flechas cambian. Pulsa ▶.',
    en: 'The arrows are its rule: the wave beside it decides. That is why the arrows change. Press ▶.',
  },
  s9quantum4: {
    es: 'Suelta la bola en el aro. La onda es baja en el medio. Pulsa ▶.',
    en: 'Let the ball go in the ring. The wave is low at the middle. Press ▶.',
  },
  s9quantum5: {
    es: 'Ahora más a la derecha. Solo cambia el primer número: la onda es más alta. Pulsa ▶.',
    en: 'Now further right. Only the first number changes: the wave is higher. Press ▶.',
  },
  s9quantum6: {
    es: 'Ahora hacia arriba. Cambia el segundo número. Pulsa ▶.',
    en: 'Now upwards. The second number changes. Press ▶.',
  },
  s9quantum7: {
    es: 'Más arriba todavía: el segundo número es grande. Pulsa ▶.',
    en: 'Higher still: the second number is large. Press ▶.',
  },
  s9gravity1: {
    es: 'Una estrella junto a un agujero negro. Tiene una distancia al agujero y una velocidad con la que se aleja.',
    en: 'A star beside a black hole. It has a distance to the hole and a speed at which it moves away.',
  },
  s9gravity2: {
    es: 'La bola es la estrella: más a la derecha, más lejos del agujero; más arriba, se aleja más deprisa. Muévela.',
    en: 'The ball is the star: further right, farther from the hole; further up, moving away faster. Move it.',
  },
  s9gravity3: {
    es: 'Las flechas son su regla: el agujero curva el espacio, y muy cerca nada frena la caída. Pulsa ▶.',
    en: 'The arrows are its rule: the hole bends space, and very near it nothing stops the fall. Press ▶.',
  },
  s9gravity4: {
    es: 'Suelta la bola en el aro. La estrella está lejos del agujero, y no se aleja. Pulsa ▶.',
    en: 'Let the ball go in the ring. The star is far from the hole, and not moving away. Press ▶.',
  },
  s9gravity5: {
    es: 'Ahora muy a la izquierda. Misma altura: no se aleja. Solo está muy cerca del agujero. Pulsa ▶.',
    en: 'Now far to the left. Same height: not moving away. It is only very near the hole. Press ▶.',
  },
  s9gravity6: {
    es: 'Ahora hacia arriba. Lejos como al principio, pero se aleja despacio. Pulsa ▶.',
    en: 'Now upwards. As far as at the beginning, but moving away slowly. Press ▶.',
  },
  s9gravity7: {
    es: 'Más arriba todavía: se aleja deprisa. Pulsa ▶.',
    en: 'Higher still: moving away fast. Press ▶.',
  },
  s9end: {
    es: 'El mundo no sabe a dónde va. Solo sabe cómo cambia a corto plazo. A infinitamente corto plazo. Eso es una ecuación diferencial.',
    en: 'The world does not know where it is going. It only knows how it changes in the short run. In the infinitely short run. That is a differential equation.',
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
