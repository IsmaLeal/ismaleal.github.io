/* The texts of stage 8 · your face (see ../texts.js). */
export default {
  s8h: { es: 'Tu cara', en: 'Your face' },
  s8p1: {
    es: 'Te toca. Tu cara también es un punto de este espacio. El ordenador la recorta como las de los famosos, le saca sus números y mira a quién tienes más cerca.',
    en: 'Your turn. Your face is a point of this space too. The computer cuts it out like the celebrities’, works out its numbers and checks who is nearest to you.',
  },
  s8honest: {
    es: '¿Te acuerdas de quién salía en las fotos, en la etapa 3? Si te pareces poco a esa gente, tus parecidos serán peores. No es cosa tuya: en la nube hay pocas caras como la tuya.',
    en: 'Remember who was in the photos, in stage 3? If you don’t look much like those people, your look-alikes will be worse. It isn’t you: the cloud has few faces like yours.',
  },

  /* key ideas */
  s8k0: {
    es: 'Tu cara ya es un punto más del espacio.',
    en: 'Your face is now one more point of the space.',
  },
  s8k1: {
    es: 'Cuanto más cerca, más se parece.',
    en: 'The nearer, the more alike.',
  },
  s8k3: {
    es: 'Las caras propias solo saben hacer caras.',
    en: 'Eigenfaces only know how to make faces.',
  },
  s8k4: {
    es: 'Parecerse, aquí, es estar cerca en un espacio de luces y formas. Nada más.',
    en: 'Looking alike, here, means being near in a space of light and shapes. Nothing more.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s8c0: {
    es: 'Aquí va tu foto. No sale de tu dispositivo: todo se calcula aquí mismo. | Dale a 📷 cámara, sube una foto o usa una cara de ejemplo.',
    en: 'Your photo goes here. It never leaves your device: everything is worked out right here. | Press 📷 camera, upload a photo or use an example face.',
  },
  s8c0live: {
    es: 'Así te ve la cámara. La foto no sale de tu dispositivo. | Pon la cara dentro del óvalo y dale a 📸 hacer foto.',
    en: 'This is what the camera sees. The photo never leaves your device. | Put your face inside the oval and press 📸 take photo.',
  },
  s8c0prepare: {
    es: 'Preparando el buscador de caras… | Un segundo.',
    en: 'Getting the face finder ready… | One second.',
  },
  s8c0find: {
    es: 'Buscando tus ojos… | Un segundo.',
    en: 'Looking for your eyes… | One second.',
  },
  s8c0none: {
    es: 'No encuentro tu cara, ayúdame. | Arrastra los dos círculos hasta tus ojos.',
    en: 'I can’t find your face, give me a hand. | Drag the two circles onto your eyes.',
  },
  s8c0ok: {
    es: 'Así te ve el ordenador: en gris, con la misma luz que todos y los ojos en el mismo sitio. | Dale a siguiente y busco tus parecidos.',
    en: 'This is how the computer sees you: in grey, with the same light as everyone and the eyes in the same place. | Press next and I’ll look for your look-alikes.',
  },
  s8c0example: {
    es: 'Una cara de ejemplo, como la ve el ordenador: en gris, con la misma luz que todas y los ojos en el mismo sitio. | Dale a siguiente.',
    en: 'An example face, as the computer sees it: in grey, with the same light as all of them and the eyes in the same place. | Press next.',
  },
  s8c1: {
    es: 'Arriba, los 5 famosos más cercanos. Abajo, todos los demás: cada puntito es una persona, y cuanto más a la izquierda, más parecida. | Toca un puntito a ver quién es.',
    en: 'Above, the 5 nearest celebrities. Below, everyone else: each dot is a person, and the further left, the more alike. | Tap a dot to see who it is.',
  },
  s8c1b: {
    es: 'Los de la derecha del todo son los que menos se parecen. | Toca más puntitos, o dale a siguiente.',
    en: 'The ones on the far right look the least alike. | Tap more dots, or press next.',
  },
  s8c3: {
    es: '¿Y si le doy algo que no es una cara? Intenta rehacer la taza con caras propias, y sale… eso. | Prueba con tu mano o tu gato (📷 cámara o sube una foto), dale a otro ejemplo, o pasa a la siguiente etapa.',
    en: 'What if I give it something that isn’t a face? It tries to rebuild the mug with eigenfaces and gets… that. | Try your hand or your cat (📷 camera or upload a photo), press another example, or go to the next stage.',
  },
  s8c3upside: {
    es: '¿Y una cara del revés? Intenta rehacerla con caras propias, y sale… eso. | Prueba con tu mano o tu gato (📷 cámara o sube una foto), o pasa a la siguiente etapa.',
    en: 'And a face upside down? It tries to rebuild it with eigenfaces and gets… that. | Try your hand or your cat (📷 camera or upload a photo), or go to the next stage.',
  },
  s8c3live: {
    es: 'Lo que quieras, mientras no sea una cara. | Ponlo dentro del recuadro y dale a 📸 hacer foto.',
    en: 'Whatever you like, as long as it’s not a face. | Put it inside the frame and press 📸 take photo.',
  },
  s8c3yes: {
    es: 'Pues parece una cara: las caras propias la rehacen bien. | Prueba con otra cosa, o pasa a la siguiente etapa.',
    en: 'Well, it looks like a face: the eigenfaces rebuild it well. | Try something else, or go to the next stage.',
  },
  s8c3no: {
    es: 'No cuela: con caras propias solo sale una cara fantasma, y así sabe el ordenador que no era una cara. | Prueba con otra cosa, o pasa a la siguiente etapa.',
    en: 'Nice try: eigenfaces can only give you a ghost of a face, and that’s how the computer knows it wasn’t one. | Try something else, or go to the next stage.',
  },
  s8c3plain: {
    es: 'Demasiado liso para ser una cara: no hay nada que rehacer. | Prueba con otra cosa, o pasa a la siguiente etapa.',
    en: 'Too plain to be a face: there’s nothing to rebuild. | Try something else, or go to the next stage.',
  },

  /* the face with sliders */
  s8cedit: {
    es: 'Al principio era un dibujito con barras. Pues ahora tu cara también las tiene. | Mueve la barba, a ver qué tal.',
    en: 'At the start it was a doodle with sliders. Well, now your face has them too. | Move the beard and see how it suits you.',
  },
  // name: who the changed face looks most like now
  s8cedit2: {
    es: (name) => `Has movido tu punto por el espacio, y ahora a quien más cerca tienes es a ${name}. | Prueba las demás barras, o dale a siguiente.`,
    en: (name) => `You’ve moved your point through the space, and now the nearest to you is ${name}. | Try the other sliders, or press next.`,
  },
  s8ceditnobody: {
    es: 'Sin nada de lo tuyo, te quedas en la cara media: nadie. | Ahora llévala al otro lado, hasta súper-tú.',
    en: 'With nothing of yours left, you end up at the mean face: nobody. | Now take it the other way, to super-you.',
  },
  s8kedit: {
    es: 'Tu cara también es una cara con barras.',
    en: 'Your face is a face with sliders too.',
  },
  s8self: { es: 'caricatura', en: 'caricature' },
  s8nobody: { es: 'nadie', en: 'nobody' },
  s8super: { es: 'súper-tú', en: 'super-you' },
  s8less: { es: 'menos', en: 'less' },
  s8more: { es: 'más', en: 'more' },
  s8asis: { es: '↻ como estaba', en: '↻ as it was' },
  s8edited: { es: 'con las barras', en: 'with the sliders' },
  s8closest: { es: 'a quien más se parece', en: 'who it looks most like' },

  /* the picture to keep */
  s8save: { es: '⬇ guardar mi resultado', en: '⬇ save my result' },
  s8cardtitle: { es: '¿A qué famoso me parezco?', en: 'Which celebrity do I look like?' },
  s8cardnumbers: { es: 'mi cara, en 100 números', en: 'my face, in 100 numbers' },

  /* buttons */
  s8camera: { es: '📷 cámara', en: '📷 camera' },
  s8shoot: { es: '📸 hacer foto', en: '📸 take photo' },
  s8upload: { es: '⬆ subir una foto', en: '⬆ upload a photo' },
  s8example: { es: 'cara de ejemplo', en: 'example face' },
  s8exampleobject: { es: 'otro ejemplo', en: 'another example' },

  /* the status line */
  s8camask: { es: 'pidiendo permiso para la cámara…', en: 'asking for camera permission…' },
  s8camno: {
    es: 'no hay cámara, o no hay permiso: sube una foto',
    en: 'no camera, or no permission: upload a photo',
  },
  s8fileno: {
    es: 'eso no parece una imagen: prueba con otra',
    en: 'that does not seem to be an image: try another one',
  },
  s8nofinder: {
    es: 'no se ha podido cargar el buscador de caras: coloca tú los ojos',
    en: 'the face finder could not be loaded: place the eyes yourself',
  },
  s8nodata: {
    es: 'No se han podido cargar las caras.',
    en: 'The faces could not be loaded.',
  },
  s8examplename: {
    es: (name) => `Cara de ejemplo: ${name}.`,
    en: (name) => `Example face: ${name}.`,
  },

  /* labels of the figure */
  s8nophoto: { es: 'aquí irá tu foto', en: 'your photo will go here' },
  s8facehere: { es: 'tu cara aquí', en: 'your face here' },
  s8objecthere: { es: 'el objeto, aquí dentro', en: 'the object, in here' },
  s8photo: { es: 'la foto', en: 'the photo' },
  s8seen: {
    es: 'así te ve el ordenador',
    en: 'how the computer sees you',
  },
  s8dragi: {
    es: 'arrastra los círculos',
    en: 'drag the circles',
  },
  s8you: { es: 'tú', en: 'you' },
  s8ruler: {
    es: 'distancia: cada puntito, un famoso',
    en: 'distance: each dot, a celebrity',
  },
  s8near: { es: 'más parecido', en: 'more alike' },
  s8far: { es: 'menos parecido', en: 'less alike' },
  s8mug: { es: 'una taza dibujada', en: 'a drawn mug' },
  s8upside: { es: 'tu cara, del revés', en: 'your face, upside down' },
  s8yours: { es: 'tu foto', en: 'your photo' },
  s8cut: { es: 'recortada', en: 'cut out' },
  s8remade: {
    es: 'con caras propias',
    en: 'with eigenfaces',
  },
  s8meter: {
    es: 'lo que no saben rehacer',
    en: 'what they can’t rebuild',
  },
  s8little: { es: 'poco', en: 'little' },
  s8much: { es: 'mucho', en: 'a lot' },
  s8realfaces: { es: 'caras de verdad', en: 'real faces' },
  s8looks: { es: 'parece una cara', en: 'looks like a face' },
  s8notlooks: { es: 'no parece una cara', en: 'does not look like a face' },
  s8plain: { es: 'demasiado lisa para ser una cara', en: 'too plain to be a face' },
  s8this: { es: 'esto', en: 'this' },
  s8yourface: { es: 'tu cara', en: 'your face' },
};
