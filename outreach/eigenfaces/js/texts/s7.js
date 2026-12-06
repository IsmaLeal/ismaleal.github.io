/* The texts of stage 7 · your face (see ../texts.js). */
export default {
  s7h: { es: 'Tu cara', en: 'Your face' },
  s7p1: {
    es: 'Ahora te toca a ti. Tu cara también es un punto de este espacio: el ordenador la recorta como las de los famosos, calcula sus números y busca a quién tienes más cerca.',
    en: 'Now it is your turn. Your face is a point of this space too: the computer cuts it out like the faces of the celebrities, works out its numbers and looks for who is nearest to you.',
  },
  s7honest: {
    es: (men, white) => `De cada 10 fotos de famosos de esta página, unas ${men} son de hombres y unas ${white}, de personas blancas. Si te pareces poco a ellos, tus parecidos serán peores.`,
    en: (men, white) => `Of every 10 photos of celebrities on this page, about ${men} are of men and about ${white} of white people. If you look little like them, your look-alikes will be worse.`,
  },

  /* key ideas */
  s7k0: {
    es: 'Tu cara, recortada como las de los famosos: un punto más del espacio.',
    en: 'Your face, cut out like those of the celebrities: one more point of the space.',
  },
  s7k1: {
    es: 'Tú ≈ la cara media + un poco de cada cara propia. Esos números son tu carné.',
    en: 'You ≈ the mean face + a bit of each eigenface. Those numbers are your ID card.',
  },
  s7k2: { es: 'Cuanto más cerca, más se parece.', en: 'The nearer, the more alike.' },
  s7k3: {
    es: 'De ti a cualquier famoso: unos pocos saltos entre caras parecidas.',
    en: 'From you to any celebrity: a few hops between faces that look alike.',
  },
  s7k4: {
    es: 'Al otro lado de la cara media está tu opuesto.',
    en: 'On the other side of the mean face lies your opposite.',
  },
  s7k5: {
    es: 'Con caras propias solo se pueden hacer caras.',
    en: 'Eigenfaces can only make faces.',
  },
  s7k6: {
    es: 'Parecerse, aquí, es estar cerca en este espacio de luces y formas. Nada más.',
    en: 'Looking alike, here, means being near in this space of light and shapes. Nothing more.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s7c0: {
    es: 'Hazte una foto con 📷 cámara, o sube una. Tu foto no sale de tu dispositivo: todo se calcula aquí.',
    en: 'Take a photo with 📷 camera, or upload one. Your photo never leaves your device: everything is worked out here.',
  },
  s7c0live: {
    es: 'Mira a la cámara, con la cara dentro del óvalo, y pulsa 📸 hacer foto. La foto no sale de tu dispositivo.',
    en: 'Look at the camera, with your face inside the oval, and press 📸 take photo. The photo never leaves your device.',
  },
  s7c0prepare: {
    es: 'Preparando el buscador de caras…',
    en: 'Getting the face finder ready…',
  },
  s7c0find: { es: 'Buscando tus ojos…', en: 'Looking for your eyes…' },
  s7c0none: {
    es: 'No encuentro tu cara. Arrastra los dos círculos hasta tus ojos.',
    en: 'I cannot find your face. Drag the two circles onto your eyes.',
  },
  s7c0ok: {
    es: 'A la derecha, así te ve el ordenador: en gris, con la misma luz y los ojos en el mismo sitio que los famosos. Pulsa siguiente.',
    en: 'On the right, this is how the computer sees you: in grey, with the same light and the eyes in the same place as the celebrities. Press next.',
  },
  s7c0example: {
    es: 'Una cara de ejemplo. A la derecha, así la ve el ordenador: en gris, con la misma luz y los ojos en el mismo sitio que los demás famosos. Pulsa siguiente.',
    en: 'An example face. On the right, this is how the computer sees it: in grey, with the same light and the eyes in the same place as the other celebrities. Press next.',
  },
  s7c1: {
    es: 'Como en la etapa 6: tu cara, rehecha con la cara media y una sola cara propia. Mueve el control para sumar más.',
    en: 'As in stage 6: your face, rebuilt from the mean face and a single eigenface. Move the slider to add more.',
  },
  // level: 0 to 3, how alike the rebuilt face and the face are
  s7c1n: {
    es: (count, level) => `${count === 1 ? '1 cara propia' : `${count} caras propias`}: `
      + ['aún no se parece a ti. Suma más.', 'ya se te parece. Suma más.',
        'casi igual que tú. Pulsa siguiente.', 'igual que tú. Pulsa siguiente.'][level],
    en: (count, level) => `${count === 1 ? '1 eigenface' : `${count} eigenfaces`}: `
      + ['it does not look like you yet. Add more.', 'it is starting to look like you. Add more.',
        'almost the same as you. Press next.', 'the same as you. Press next.'][level],
  },
  s7c1all: {
    es: (count) => `${count} caras propias, todas las que hay: ya se te parece, pero no del todo. Pulsa siguiente.`,
    en: (count) => `${count} eigenfaces, all there are: it looks like you, but not quite. Press next.`,
  },
  s7c2: {
    es: 'Tus 5 famosos más cercanos. Abajo, cada puntito es un famoso: cuanto más a la izquierda, más se te parece. Toca un puntito.',
    en: 'Your 5 nearest celebrities. Below, each dot is a celebrity: the further left, the more they look like you. Tap a dot.',
  },
  s7c2b: {
    es: 'Toca otros puntitos, o pulsa siguiente.',
    en: 'Tap other dots, or press next.',
  },
  s7c3: {
    es: (hops, name) => `De ti a ${name}: ${hops} saltos, cada uno entre dos caras parecidas. Pulsa ▶ volar.`,
    en: (hops, name) => `From you to ${name}: ${hops} hops, each between two faces that look alike. Press ▶ fly.`,
  },
  s7c3flying: { es: 'Cada parada es una persona de verdad.', en: 'Every stop is a real person.' },
  s7c3done: {
    es: 'Escribe otro famoso, o pide uno al azar. O pulsa siguiente.',
    en: 'Type another celebrity, or ask for one at random. Or press next.',
  },
  s7c3none: {
    es: (name) => `No encuentro ninguna cadena hasta ${name}. Elige otro.`,
    en: (name) => `I cannot find a chain to ${name}. Pick another one.`,
  },
  s7c4: {
    es: 'Mueve el control: de ti a la cara media, y más allá.',
    en: 'Move the slider: from you to the mean face, and beyond.',
  },
  s7c4nobody: {
    es: 'Nadie: la cara media. Sigue hacia la izquierda.',
    en: 'Nobody: the mean face. Keep going left.',
  },
  s7c4super: {
    es: 'Súper-tú: lo que te distingue, el doble. Ahora ve hacia el otro lado.',
    en: 'Super-you: what sets you apart, twice over. Now go the other way.',
  },
  s7c4anti: {
    es: (name) => `Tu anti-tú: lo que te aparta de la cara media, al revés. El famoso más cerca de tu anti-tú: ${name}. Pulsa siguiente.`,
    en: (name) => `Your anti-you: what sets you apart from the mean face, reversed. The celebrity nearest your anti-you: ${name}. Press next.`,
  },
  s7c5: {
    es: 'Enséñale algo que no sea una cara: tu mano, una taza, tu gato. Pulsa 📷 cámara o sube una foto.',
    en: 'Show it something that is not a face: your hand, a mug, your cat. Press 📷 camera or upload a photo.',
  },
  s7c5live: {
    es: 'Pon el objeto dentro del recuadro y pulsa 📸 hacer foto. La foto no sale de tu dispositivo.',
    en: 'Put the object inside the frame and press 📸 take photo. The photo never leaves your device.',
  },
  s7c5yes: {
    es: 'Parece una cara: las caras propias la rehacen bien. Prueba con otra cosa, o pulsa siguiente.',
    en: 'It looks like a face: the eigenfaces rebuild it well. Try something else, or press next.',
  },
  s7c5no: {
    es: 'No parece una cara: las caras propias solo saben hacer caras, y sale una cara fantasma. Prueba con otra cosa, o pulsa siguiente.',
    en: 'It does not look like a face: the eigenfaces can only make faces, and out comes a ghost of a face. Try something else, or press next.',
  },
  s7c5plain: {
    es: 'No parece una cara: es demasiado lisa, no tiene nada que rehacer. Prueba con otra cosa, o pulsa siguiente.',
    en: 'It does not look like a face: it is too plain, with nothing to rebuild. Try something else, or press next.',
  },
  s7c6: {
    es: 'Hazte otra foto, con otra luz o poniendo otra cara, y mira cómo cambian tus parecidos.',
    en: 'Take another photo, with other light or pulling another face, and watch your look-alikes change.',
  },

  /* buttons and sliders */
  s7camera: { es: '📷 cámara', en: '📷 camera' },
  s7shoot: { es: '📸 hacer foto', en: '📸 take photo' },
  s7upload: { es: '⬆ subir una foto', en: '⬆ upload a photo' },
  s7example: { es: 'cara de ejemplo', en: 'example face' },
  s7exampleobject: { es: 'otro ejemplo', en: 'another example' },
  s7used: { es: 'caras propias', en: 'eigenfaces' },
  s7to: { es: 'hasta', en: 'to' },
  s7typeone: { es: 'escribe un famoso', en: 'type a celebrity' },
  s7random: { es: '🎲 al azar', en: '🎲 at random' },
  s7fly: { es: '▶ volar', en: '▶ fly' },
  s7anti: { es: 'anti-tú', en: 'anti-you' },
  s7super: { es: 'súper-tú', en: 'super-you' },

  /* the status line */
  s7camask: { es: 'pidiendo permiso para la cámara…', en: 'asking for camera permission…' },
  s7camno: {
    es: 'no hay cámara, o no hay permiso: sube una foto',
    en: 'no camera, or no permission: upload a photo',
  },
  s7fileno: {
    es: 'eso no parece una imagen: prueba con otra',
    en: 'that does not seem to be an image: try another one',
  },
  s7nofinder: {
    es: 'no se ha podido cargar el buscador de caras: coloca tú los ojos',
    en: 'the face finder could not be loaded: place the eyes yourself',
  },
  s7nodata: { es: 'no se han podido cargar las caras', en: 'the faces could not be loaded' },
  s7examplename: {
    es: (name) => `Cara de ejemplo: ${name}.`,
    en: (name) => `Example face: ${name}.`,
  },

  /* labels of the figure */
  s7nophoto: { es: 'aquí irá tu foto', en: 'your photo will go here' },
  s7facehere: { es: 'tu cara aquí', en: 'your face here' },
  s7objecthere: { es: 'el objeto, aquí dentro', en: 'the object, in here' },
  s7photo: { es: 'la foto', en: 'the photo' },
  s7seen: { es: 'así te ve el ordenador', en: 'how the computer sees you' },
  s7dragi: { es: 'arrastra los círculos a los ojos', en: 'drag the circles onto the eyes' },
  s7you: { es: 'tú', en: 'you' },
  s7rebuilt: {
    es: (count) => `con ${count === 1 ? '1 cara propia' : `${count} caras propias`}`,
    en: (count) => `with ${count === 1 ? '1 eigenface' : `${count} eigenfaces`}`,
  },
  s7card: {
    es: 'tu carné: cuánto llevas de cada cara propia',
    en: 'your ID card: how much of each eigenface you take',
  },
  s7first: { es: 'cara propia 1', en: 'eigenface 1' },
  s7ruler: {
    es: 'distancia a tu cara: cada puntito, un famoso',
    en: 'distance from your face: each dot, a celebrity',
  },
  s7near: { es: 'más parecido', en: 'more alike' },
  s7far: { es: 'menos parecido', en: 'less alike' },
  s7nobody: { es: 'nadie', en: 'nobody' },
  s7opposite: { es: 'el más cerca de tu anti-tú', en: 'nearest your anti-you' },
  s7mug: { es: 'una taza dibujada', en: 'a drawn mug' },
  s7static: { es: 'estática de televisión', en: 'TV static' },
  s7upside: { es: 'tu cara, del revés', en: 'your face, upside down' },
  s7yours: { es: 'tu foto', en: 'your photo' },
  s7cut: { es: 'recortada', en: 'cut out' },
  s7remade: { es: 'rehecha con caras propias', en: 'rebuilt with eigenfaces' },
  s7meter: {
    es: 'lo que las caras propias no saben rehacer',
    en: 'what the eigenfaces cannot rebuild',
  },
  s7little: { es: 'poco', en: 'little' },
  s7much: { es: 'mucho', en: 'a lot' },
  s7realfaces: { es: 'caras de verdad', en: 'real faces' },
  s7looks: { es: 'parece una cara', en: 'looks like a face' },
  s7notlooks: { es: 'no parece una cara', en: 'does not look like a face' },
  s7plain: { es: 'demasiado lisa para ser una cara', en: 'too plain to be a face' },
  s7this: { es: 'esto', en: 'this' },
  s7yourface: { es: 'tu cara', en: 'your face' },
};
