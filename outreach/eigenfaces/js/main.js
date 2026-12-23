/* eigenfaces · ¿A qué famoso te pareces?: where the page starts. Plain ES modules, no build step.

   A map of the project:
     ../index.html       the structure of the page: one <section class="stage" id="sN"> per stage
     ../eigenfaces.css   the styles of this page only (../../outreach.css has the shared ones)
     texts.js            every word on the page, in Spanish and English (one file per stage in texts/)
     stages/sN-….js      the figure and the controls of stage N
     faces.js            the faces: mean face, eigenfaces, the coordinates of every person (data/)
     align.js            finding the eyes in a photo and cutting the face out like the data's faces
     cloud.js            the cloud of faces in 3D: every person at their point (title, stages 5 and 9)
     cloud-view.js       turning the cloud and going into it: camera, fingers, zoom (stages 5 and 9)
     you.js              the reader's face, handed from stage 8 to stage 9
     deck.js             moving between stages, and the animation loop
     draw.js             drawing on a canvas: palette, pen, pencil, arrows, labels
     dom.js              the page's elements, and the back / next steps of a stage
     i18n.js             the language shown
     math.js             small numeric helpers
     ../tools/           the script that builds data/ from the Labeled Faces in the Wild photos

   deck.js, dom.js, draw.js, i18n.js and math.js started as copies of those of ../../fourier/js.

   Each stage file exports one function that sets the stage up and returns a stage object
   (see the top of deck.js for what a stage object is). */
import { startDeck } from './deck.js';
import setupTitle from './stages/s0-title.js';
import setupColors from './stages/s1-colors.js';
import setupPixels from './stages/s2-pixels.js';
import setupSpace from './stages/s3-space.js';
import setupDirections from './stages/s4-directions.js';
import setupCloud from './stages/s5-cloud.js';
import setupEigenfaces from './stages/s6-eigenfaces.js';
import setupRebuild from './stages/s7-rebuild.js';
import setupYou from './stages/s8-you.js';
import setupYouInCloud from './stages/s9-cloud.js';
import setupEnd from './stages/s10-end.js';

startDeck({
  s0: setupTitle(),
  s1: setupColors(),
  s2: setupPixels(),
  s3: setupSpace(),
  s4: setupDirections(),
  s5: setupCloud(),
  s6: setupEigenfaces(),
  s7: setupRebuild(),
  s8: setupYou(),
  s9: setupYouInCloud(),
  s10: setupEnd(),
});
