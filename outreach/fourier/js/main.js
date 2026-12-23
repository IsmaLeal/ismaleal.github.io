/* fourier · Sonido y ondas: where the page starts. Plain ES modules, no build step.

   A map of the project:
     ../index.html     the structure of the page: one <section class="stage" id="sN"> per stage
     ../fourier.css    the styles of this page only
     texts.js          every word on the page, in Spanish and English
     stages/sN-….js    the figure and the controls of stage N
     deck.js           moving between stages, and the animation loop
     draw.js           drawing on a canvas: palette, pen, pencil, arrows, labels
     dom.js            the page's elements, and the back / next steps of a stage
     audio.js          sound
     i18n.js           the language shown
     math.js           small numeric helpers and the Fourier transform
     physics.js        the air particles and the guitar string, shared by several stages
     recording.js      the voice recording that stages 3 and 6 make and use, and the microphone
     slices.js         a recording cut into short pieces, each a sum of pure waves (stage 6)
     ear.js            the drawing of the middle ear (stages 1 and 7)
     arrows.js         a drawing as a sum of turning arrows (stage 9)

   Each stage file exports one function that sets the stage up and returns a stage object
   (see the top of deck.js for what a stage object is).

   The tides (stages/s7-tides.js) are off the page for now; the top of that file says how to
   put them back. */
import { startDeck } from './deck.js';
import setupTitle from './stages/s0-title.js';
import setupAir from './stages/s1-air.js';
import setupNote from './stages/s2-note.js';
import setupMicrophone from './stages/s3-microphone.js';
import setupString from './stages/s4-string.js';
import setupTimbre from './stages/s5-timbre.js';
import setupCompression from './stages/s6-compression.js';
import setupCancelling from './stages/s7-cancelling.js';
import setupPapers from './stages/s8-papers.js';
import setupArrows from './stages/s9-arrows.js';
import setupSmell from './stages/s10-smell.js';
import setupVideo from './stages/s11-video.js';

startDeck({
  s0: setupTitle(),
  s1: setupAir(),
  s2: setupNote(),
  s3: setupMicrophone(),
  s4: setupString(),
  s5: setupTimbre(),
  s6: setupCompression(),
  s7: setupCancelling(),
  s8: setupPapers(),
  s9: setupArrows(),
  s10: setupSmell(),
  s11: setupVideo(),
});
