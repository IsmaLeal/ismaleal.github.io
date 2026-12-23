/* The texts of stage 1 · a face with sliders (see ../texts.js). */
export default {
  s1h: { es: 'Una cara con barras', en: 'A face with sliders' },
  s1p1: {
    es: '¿Te has hecho alguna vez un personaje en un videojuego? Mueves una barra y cambian los ojos, mueves otra y cambia la sonrisa… Pues fíjate: cada barra es un número. O sea, que con unos pocos números ya tienes una cara.',
    en: 'Ever made your own character in a video game? You move one slider and the eyes change, you move another and the smile changes… Well, look: each slider is a number. So a few numbers already give you a face.',
  },

  /* key ideas */
  s1k1: {
    es: 'Cada barra que puedes mover por separado es una dimensión. Nada más.',
    en: 'Each slider you can move on its own is a dimension. That’s all it is.',
  },
  s1k2: {
    es: 'Una cara es un punto de esta caja.',
    en: 'A face is a point in this box.',
  },
  s1k3: {
    es: 'Un color son 3 números.',
    en: 'A colour is 3 numbers.',
  },
  s1k4: {
    es: 'Pinches donde pinches de la caja, sale una cara.',
    en: 'Pick any point in the box and you get a face.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s1c0: {
    es: 'Una cara de videojuego, con una sola barra. | Mueve la barra de los ojos.',
    en: 'A video game face, with a single slider. | Move the slider for the eyes.',
  },
  s1c0b: {
    es: 'Cambian los ojos y nada más. | Dale a siguiente.',
    en: 'The eyes change and nothing else does. | Press next.',
  },
  s1c1: {
    es: 'Segunda barra: la sonrisa. Y un mapa con las dos. | Mueve la sonrisa.',
    en: 'Second slider: the smile. And a map of the two. | Move the smile.',
  },
  s1c1b: {
    es: '¿Ves el punto del mapa? Los ojos lo llevan de lado; la sonrisa, arriba y abajo. | Ahora al revés: arrastra tú el punto.',
    en: 'See the point on the map? The eyes take it sideways, the smile up and down. | Now the other way round: drag the point yourself.',
  },
  s1c1c: {
    es: 'Dos barras, dos dimensiones. Cada punto del mapa es una cara distinta. | Dale a siguiente.',
    en: 'Two sliders, two dimensions. Each point on the map is a different face. | Press next.',
  },
  s1c2: {
    es: 'Tercera barra, la nariz, y el mapa ya no cabe en un plano: es una caja. | Mueve la nariz.',
    en: 'Third slider, the nose, and the map no longer fits on a flat square: it’s a box. | Move the nose.',
  },
  s1c2b: {
    es: 'La nariz lleva el punto hacia el fondo de la caja. | Arrastra la caja para girarla y verlo bien.',
    en: 'The nose takes the point towards the back of the box. | Drag the box to turn it and see for yourself.',
  },
  s1c2c: {
    es: 'En las esquinas viven las caras más exageradas: todas las barras a tope o a cero. | Dale a siguiente.',
    en: 'The corners are where the most extreme faces live: every slider all the way up or down. | Press next.',
  },
  s1c3: {
    es: 'Tu pantalla hace justo esto con los colores: tres barras. | Mueve el rojo.',
    en: 'Your screen does exactly this with colours: three sliders. | Move the red.',
  },
  s1c3g: {
    es: 'Más rojo o menos rojo, y el punto se mueve por el cubo. | Ahora el verde.',
    en: 'More red or less red, and the point moves through the cube. | Now the green.',
  },
  s1c3b: {
    es: 'Cada color, en su propia dirección. | Te falta el azul.',
    en: 'Each colour, in its own direction. | Only the blue is left.',
  },
  s1c3d: {
    es: 'Tres barras, tres dimensiones: cada color es un punto de este cubo. | Dale a siguiente.',
    en: 'Three sliders, three dimensions: each colour is a point in this cube. | Press next.',
  },
  s1c4: {
    es: '¿Habrá algún punto del cubo que no sea un color? | Pruébalo: dale a 🎲 color al azar.',
    en: 'Could there be a point in the cube that isn’t a colour? | Try it: press 🎲 random colour.',
  },
  s1c4b: {
    es: 'Otro punto, otro color. | Dale otra vez.',
    en: 'Another point, another colour. | Press again.',
  },
  s1c4c: {
    es: 'Siempre sale un color. ¿Y en la caja de las caras? | Dale a 🎲 cara al azar.',
    en: 'You always get a colour. And in the box of faces? | Press 🎲 random face.',
  },
  s1c4d: {
    es: 'Otro punto, otra cara. | Dale otra vez.',
    en: 'Another point, another face. | Press again.',
  },
  s1c4e: {
    es: 'Siempre sale una cara. Quédate con esto, que luego se rompe. | Juega un rato o pasa a la siguiente etapa.',
    en: 'You always get a face. Remember that, because it’s about to break. | Play for a while, or go to the next stage.',
  },

  /* the sliders: the name of each, and of its two ends */
  s1eyes: { es: 'ojos', en: 'eyes' },
  s1close: { es: 'juntos', en: 'close' },
  s1apart: { es: 'separados', en: 'apart' },
  s1smile: { es: 'sonrisa', en: 'smile' },
  s1sad: { es: 'triste', en: 'sad' },
  s1happy: { es: 'alegre', en: 'happy' },
  s1nose: { es: 'nariz', en: 'nose' },
  s1short: { es: 'corta', en: 'short' },
  s1long: { es: 'larga', en: 'long' },
  s1red: { es: 'rojo', en: 'red' },
  s1green: { es: 'verde', en: 'green' },
  s1blue: { es: 'azul', en: 'blue' },

  /* buttons */
  s1randomface: { es: '🎲 cara al azar', en: '🎲 random face' },
  s1randomcolor: { es: '🎲 color al azar', en: '🎲 random colour' },

  /* labels of the figure */
  s1thisface: { es: 'esta cara', en: 'this face' },
  s1thiscolor: { es: 'este color', en: 'this colour' },
  s1black: { es: 'negro', en: 'black' },
  s1white: { es: 'blanco', en: 'white' },
  s1dragme: { es: 'arrástrame', en: 'drag me' },
  s1turnme: { es: 'arrastra para girar', en: 'drag to turn' },
};
