/* The texts of stage 7 · your face (see ../texts.js). */
export default {
  s7h: { es: 'Tu cara', en: 'Your face' },
  s7p1: {
    es: 'Te toca. Tu cara también es un punto de este espacio. El ordenador la recorta como las de los famosos, le saca sus números y mira a quién tienes más cerca.',
    en: 'Your turn. Your face is a point of this space too. The computer cuts it out like the celebrities’, works out its numbers and checks who is nearest to you.',
  },
  s7honest: {
    es: '¿Te acuerdas de quién salía en las fotos, en la etapa 3? Si te pareces poco a esa gente, tus parecidos serán peores. No es cosa tuya: en la nube hay pocas caras como la tuya.',
    en: 'Remember who was in the photos, in stage 3? If you don’t look much like those people, your look-alikes will be worse. It isn’t you: the cloud has few faces like yours.',
  },

  /* key ideas */
  s7k0: {
    es: 'Tu cara ya es un punto más del espacio.',
    en: 'Your face is now one more point of the space.',
  },
  s7k1: {
    es: 'Cuanto más cerca, más se parece.',
    en: 'The nearer, the more alike.',
  },
  s7k2: {
    es: 'De ti a cualquier famoso, en unos pocos saltos.',
    en: 'From you to any celebrity, in a few hops.',
  },
  s7k3: {
    es: 'Las caras propias solo saben hacer caras.',
    en: 'Eigenfaces only know how to make faces.',
  },
  s7k4: {
    es: 'Parecerse, aquí, es estar cerca en un espacio de luces y formas. Nada más.',
    en: 'Looking alike, here, means being near in a space of light and shapes. Nothing more.',
  },

  /* captions: one per step, and within a step one per thing to do next */
  s7c0: {
    es: 'Aquí va tu foto. No sale de tu dispositivo: todo se calcula aquí mismo. | Dale a 📷 cámara, sube una foto o usa una cara de ejemplo.',
    en: 'Your photo goes here. It never leaves your device: everything is worked out right here. | Press 📷 camera, upload a photo or use an example face.',
  },
  s7c0live: {
    es: 'Así te ve la cámara. La foto no sale de tu dispositivo. | Pon la cara dentro del óvalo y dale a 📸 hacer foto.',
    en: 'This is what the camera sees. The photo never leaves your device. | Put your face inside the oval and press 📸 take photo.',
  },
  s7c0prepare: {
    es: 'Preparando el buscador de caras… | Un segundo.',
    en: 'Getting the face finder ready… | One second.',
  },
  s7c0find: {
    es: 'Buscando tus ojos… | Un segundo.',
    en: 'Looking for your eyes… | One second.',
  },
  s7c0none: {
    es: 'No encuentro tu cara, ayúdame. | Arrastra los dos círculos hasta tus ojos.',
    en: 'I can’t find your face, give me a hand. | Drag the two circles onto your eyes.',
  },
  s7c0ok: {
    es: 'Así te ve el ordenador: en gris, con la misma luz que todos y los ojos en el mismo sitio. | Dale a siguiente y busco tus parecidos.',
    en: 'This is how the computer sees you: in grey, with the same light as everyone and the eyes in the same place. | Press next and I’ll look for your look-alikes.',
  },
  s7c0example: {
    es: 'Una cara de ejemplo, como la ve el ordenador: en gris, con la misma luz que todas y los ojos en el mismo sitio. | Dale a siguiente.',
    en: 'An example face, as the computer sees it: in grey, with the same light as all of them and the eyes in the same place. | Press next.',
  },
  s7c1: {
    es: 'Arriba, los 5 famosos más cercanos. Abajo, todos los demás: cada puntito es una persona, y cuanto más a la izquierda, más parecida. | Toca un puntito a ver quién es.',
    en: 'Above, the 5 nearest celebrities. Below, everyone else: each dot is a person, and the further left, the more alike. | Tap a dot to see who it is.',
  },
  s7c1b: {
    es: 'Los de la derecha del todo son los que menos se parecen. | Toca más puntitos, o dale a siguiente.',
    en: 'The ones on the far right look the least alike. | Tap more dots, or press next.',
  },
  s7c2: {
    es: (hops, name) => `Una cadena de gente real hasta ${name}: ${hops} saltos, siempre entre dos caras parecidas. | Dale a ▶ saltar.`,
    en: (hops, name) => `A chain of real people to ${name}: ${hops} hops, always between two faces that look alike. | Press ▶ hop.`,
  },
  s7c2hop: {
    es: 'Dos caras vecinas. ¿Tú también las ves parecidas? | Dale a ▶ saltar.',
    en: 'Two neighbouring faces. Do they look alike to you too? | Press ▶ hop.',
  },
  s7c2done: {
    es: 'Y ya has llegado. | Escribe otro famoso, pide uno al azar, o dale a siguiente.',
    en: 'And you’re there. | Type another celebrity, ask for one at random, or press next.',
  },
  s7c2none: {
    es: (name) => `No encuentro ningún camino hasta ${name}. | Elige otro famoso.`,
    en: (name) => `I can’t find any path to ${name}. | Pick another celebrity.`,
  },
  s7c3: {
    es: '¿Y si le doy algo que no es una cara? Intenta rehacer la taza con caras propias, y sale… eso. | Prueba con tu mano o tu gato: 📷 cámara o sube una foto.',
    en: 'What if I give it something that isn’t a face? It tries to rebuild the mug with eigenfaces and gets… that. | Try your hand or your cat: 📷 camera or upload a photo.',
  },
  s7c3live: {
    es: 'Lo que quieras, mientras no sea una cara. | Ponlo dentro del recuadro y dale a 📸 hacer foto.',
    en: 'Whatever you like, as long as it’s not a face. | Put it inside the frame and press 📸 take photo.',
  },
  s7c3yes: {
    es: 'Pues parece una cara: las caras propias la rehacen bien. | Prueba con otra cosa, o dale a siguiente.',
    en: 'Well, it looks like a face: the eigenfaces rebuild it well. | Try something else, or press next.',
  },
  s7c3no: {
    es: 'No cuela: con caras propias solo sale una cara fantasma, y así sabe el ordenador que no era una cara. | Prueba con otra cosa, o dale a siguiente.',
    en: 'Nice try: eigenfaces can only give you a ghost of a face, and that’s how the computer knows it wasn’t one. | Try something else, or press next.',
  },
  s7c3plain: {
    es: 'Demasiado liso para ser una cara: no hay nada que rehacer. | Prueba con otra cosa, o dale a siguiente.',
    en: 'Too plain to be a face: there’s nothing to rebuild. | Try something else, or press next.',
  },
  s7c4: {
    es: 'Tus parecidos de ahora. ¿Y si cambia la luz? ¿Y si pones otra cara? | Hazte otra foto y compara.',
    en: 'Your look-alikes right now. What if the light changes? What if you pull a face? | Take another photo and compare.',
  },
  // same: how many look-alikes the two photos share, of all: how many each has
  s7c4b: {
    es: (same, all) => `Arriba, la foto de antes; abajo, la nueva. Repiten ${same} de ${all}. | Prueba con otra luz, o pasa a la siguiente etapa.`,
    en: (same, all) => `Above, the photo from before; below, the new one. ${same} of ${all} are the same. | Try other light, or go to the next stage.`,
  },

  /* the face with sliders */
  s7cedit: {
    es: 'Al principio era un dibujito con barras. Pues ahora tu cara también las tiene. | Mueve la barba, a ver qué tal.',
    en: 'At the start it was a doodle with sliders. Well, now your face has them too. | Move the beard and see how it suits you.',
  },
  // name: who the changed face looks most like now
  s7cedit2: {
    es: (name) => `Has movido tu punto por el espacio, y ahora a quien más cerca tienes es a ${name}. | Prueba las demás barras, o dale a siguiente.`,
    en: (name) => `You’ve moved your point through the space, and now the nearest to you is ${name}. | Try the other sliders, or press next.`,
  },
  s7ceditnobody: {
    es: 'Sin nada de lo tuyo, te quedas en la cara media: nadie. | Ahora llévala al otro lado, hasta súper-tú.',
    en: 'With nothing of yours left, you end up at the mean face: nobody. | Now take it the other way, to super-you.',
  },
  s7kedit: {
    es: 'Tu cara también es una cara con barras.',
    en: 'Your face is a face with sliders too.',
  },
  s7self: { es: 'caricatura', en: 'caricature' },
  s7nobody: { es: 'nadie', en: 'nobody' },
  s7super: { es: 'súper-tú', en: 'super-you' },
  s7less: { es: 'menos', en: 'less' },
  s7more: { es: 'más', en: 'more' },
  s7asis: { es: '↻ como estaba', en: '↻ as it was' },
  s7edited: { es: 'con las barras', en: 'with the sliders' },
  s7closest: { es: 'a quien más se parece', en: 'who it looks most like' },

  /* the picture to keep */
  s7save: { es: '⬇ guardar mi resultado', en: '⬇ save my result' },
  s7cardtitle: { es: '¿A qué famoso me parezco?', en: 'Which celebrity do I look like?' },
  s7cardnumbers: { es: 'mi cara, en 100 números', en: 'my face, in 100 numbers' },

  /* buttons */
  s7camera: { es: '📷 cámara', en: '📷 camera' },
  s7shoot: { es: '📸 hacer foto', en: '📸 take photo' },
  s7upload: { es: '⬆ subir una foto', en: '⬆ upload a photo' },
  s7example: { es: 'cara de ejemplo', en: 'example face' },
  s7exampleobject: { es: 'otro ejemplo', en: 'another example' },
  s7to: { es: 'hasta', en: 'to' },
  s7typeone: { es: 'escribe un famoso', en: 'type a celebrity' },
  s7random: { es: '🎲 al azar', en: '🎲 at random' },
  s7hop: { es: '▶ saltar', en: '▶ hop' },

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
  s7nodata: {
    es: 'No se han podido cargar las caras.',
    en: 'The faces could not be loaded.',
  },
  s7examplename: {
    es: (name) => `Cara de ejemplo: ${name}.`,
    en: (name) => `Example face: ${name}.`,
  },

  /* labels of the figure */
  s7nophoto: { es: 'aquí irá tu foto', en: 'your photo will go here' },
  s7facehere: { es: 'tu cara aquí', en: 'your face here' },
  s7objecthere: { es: 'el objeto, aquí dentro', en: 'the object, in here' },
  s7photo: { es: 'la foto', en: 'the photo' },
  s7seen: {
    es: 'así te ve el ordenador',
    en: 'how the computer sees you',
  },
  s7dragi: {
    es: 'arrastra los círculos',
    en: 'drag the circles',
  },
  s7you: { es: 'tú', en: 'you' },
  s7ruler: {
    es: 'distancia: cada puntito, un famoso',
    en: 'distance: each dot, a celebrity',
  },
  s7near: { es: 'más parecido', en: 'more alike' },
  s7far: { es: 'menos parecido', en: 'less alike' },
  s7hopof: {
    es: (hop, hops) => `salto ${hop} de ${hops}`,
    en: (hop, hops) => `hop ${hop} of ${hops}`,
  },
  s7mug: { es: 'una taza dibujada', en: 'a drawn mug' },
  s7upside: { es: 'tu cara, del revés', en: 'your face, upside down' },
  s7yours: { es: 'tu foto', en: 'your photo' },
  s7cut: { es: 'recortada', en: 'cut out' },
  s7remade: {
    es: 'con caras propias',
    en: 'with eigenfaces',
  },
  s7meter: {
    es: 'lo que no saben rehacer',
    en: 'what they can’t rebuild',
  },
  s7little: { es: 'poco', en: 'little' },
  s7much: { es: 'mucho', en: 'a lot' },
  s7realfaces: { es: 'caras de verdad', en: 'real faces' },
  s7looks: { es: 'parece una cara', en: 'looks like a face' },
  s7notlooks: { es: 'no parece una cara', en: 'does not look like a face' },
  s7plain: { es: 'demasiado lisa para ser una cara', en: 'too plain to be a face' },
  s7this: { es: 'esto', en: 'this' },
  s7yourface: { es: 'tu cara', en: 'your face' },
  s7before: { es: 'foto anterior', en: 'previous photo' },
  s7now: { es: 'esta foto', en: 'this photo' },
  s7nextphoto: {
    es: 'aquí, los de tu próxima foto',
    en: 'here, those of your next photo',
  },
  s7inboth: { es: 'en las dos fotos', en: 'in both photos' },
};
