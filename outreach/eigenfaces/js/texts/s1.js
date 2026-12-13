/* The texts of stage 1 · a face with sliders (see ../texts.js). */
export default {
  s1h: { es: 'Una cara con barras', en: 'A face with sliders' },
  s1p1: {
    es: 'En muchos videojuegos te creas un personaje moviendo barras: una para los ojos, otra para la sonrisa, otra para la nariz… Cada barra es un número, y unos pocos números hacen una cara.',
    en: 'In many video games you make your character by moving sliders: one for the eyes, one for the smile, one for the nose… Each slider is a number, and a few numbers make a face.',
  },

  /* key ideas */
  s1k1: {
    es: 'Cada barra que puedes mover por separado es una dimensión.',
    en: 'Each slider you can move on its own is a dimension.',
  },
  s1k2: { es: 'Una cara = un punto de esta caja.', en: 'A face = a point in this box.' },
  s1k3: { es: 'Un color = 3 números.', en: 'A colour = 3 numbers.' },
  s1k4: { es: 'Cualquier punto de la caja es una cara.', en: 'Any point in the box is a face.' },

  /* captions: one per step, and within a step one per thing to do next */
  s1c0: {
    es: 'Como en un videojuego, esta cara se ajusta con barras. Mueve la de los ojos.',
    en: 'As in a video game, this face is set with sliders. Move the one for the eyes.',
  },
  s1c0b: {
    es: 'Esa barra cambia los ojos y nada más. Pulsa siguiente.',
    en: 'That slider changes the eyes and nothing else. Press next.',
  },
  s1c1: { es: 'Otra barra: la sonrisa. Muévela.', en: 'Another slider: the smile. Move it.' },
  s1c1b: {
    es: 'En el mapa, los ojos mueven el punto de lado y la sonrisa, arriba y abajo. Arrastra tú el punto.',
    en: 'On the map, the eyes move the point sideways and the smile moves it up and down. Drag the point yourself.',
  },
  s1c1c: {
    es: 'Dos barras, dos dimensiones: cada punto del mapa es una cara. Pulsa siguiente.',
    en: 'Two sliders, two dimensions: each point on the map is a face. Press next.',
  },
  s1c2: {
    es: 'Una tercera barra, la nariz, y el mapa se hace caja: tres dimensiones. Mueve la nariz.',
    en: 'A third slider, the nose, and the map becomes a box: three dimensions. Move the nose.',
  },
  s1c2b: {
    es: 'La nariz lleva el punto hacia el fondo de la caja. Arrastra la caja para girarla.',
    en: 'The nose takes the point towards the back of the box. Drag the box to turn it.',
  },
  s1c2c: {
    es: 'En cada esquina, una cara extrema: cada barra a tope o a cero. Pulsa siguiente.',
    en: 'At each corner, a face at the extremes: every slider at one end or the other. Press next.',
  },
  s1c3: {
    es: 'Tu pantalla hace lo mismo con los colores: tres barras, rojo, verde y azul. Mueve el rojo.',
    en: 'Your screen does the same with colours: three sliders, red, green and blue. Move the red.',
  },
  s1c3g: { es: 'Ahora el verde.', en: 'Now the green.' },
  s1c3b: { es: 'Y ahora el azul.', en: 'And now the blue.' },
  s1c3d: {
    es: 'Tres barras, tres dimensiones: cada color es un punto de este cubo. Pulsa siguiente.',
    en: 'Three sliders, three dimensions: each colour is a point in this cube. Press next.',
  },
  s1c4: {
    es: '¿Hay algún punto del cubo que no sea un color? Pruébalo: pulsa 🎲 color al azar.',
    en: 'Is there a point in the cube that is not a colour? Try it: press 🎲 random colour.',
  },
  s1c4b: {
    es: 'Otro punto, otro color. Pulsa otra vez.',
    en: 'Another point, another colour. Press again.',
  },
  s1c4c: {
    es: 'Siempre sale un color. ¿Y en la caja de las caras? Pulsa 🎲 cara al azar.',
    en: 'A colour every time. And in the box of faces? Press 🎲 random face.',
  },
  s1c4d: {
    es: 'Otro punto, otra cara. Pulsa otra vez.',
    en: 'Another point, another face. Press again.',
  },
  s1c4e: {
    es: 'Siempre una cara, siempre un color. Ahora juega: pide más, mueve las barras, gira las cajas.',
    en: 'Always a face, always a colour. Now play: ask for more, move the sliders, turn the boxes.',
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
