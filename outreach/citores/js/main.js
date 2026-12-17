/* citores · El teorema de Citores: where the page starts. Plain ES modules, no build step.

   A map of the project:
     ../index.html      the structure of the page: one <section class="stage" id="sN"> per stage
     ../citores.css     the styles of this page only (../../outreach.css has the shared ones)
     ../data/           the stars, built from the HYG catalogue v4.0, and the lines of the
                        constellations, from d3-celestial (both credited on stage 5)
     texts.js           every word on the page, in Spanish and English
     stages/sN-….js     the figure and the controls of stage N
     voyage.js          touching two stars and leaving the Earth to see their triangle (stages 1 and 4)
     space.js           the camera among the stars, and drawing the sky it sees
     constellations.js  the lines and the names of the constellations, as the sky moves (stage 4)
     fullsky.js         the sky alone on the screen (stage 4)
     search.js          finding a constellation by its name (stage 4)
     pairview.js        two stars that almost touch: as they are seen, and from the side (stage 3)
     hundred.js         the 100 dots, and you with two stars that open like scissors (stage 3)
     stars.js           the stars: where they are, their names, the counts over every pair
     deck.js            moving between stages, and the animation loop
     draw.js            drawing on a canvas: palette, pen, pencil, labels
     dom.js             the page's elements, and the back / next steps of a stage
     i18n.js            the language shown
     math.js            small numeric helpers

   dom.js, draw.js, i18n.js and math.js started as copies of those of ../../fourier/js.
   deck.js is ../../eigenfaces/js/deck.js with the SEEN_FRACTION rule added (see it).

   Each stage file exports one function that sets the stage up and returns a stage object
   (see the top of deck.js for what a stage object is). */
import { startDeck } from './deck.js';
import setupTitle from './stages/s0-title.js';
import setupTriangle from './stages/s1-triangle.js';
import setupSixty from './stages/s2-sixty.js';
import setupCoin from './stages/s3-coin.js';
import setupYours from './stages/s4-yours.js';

startDeck({
  s0: setupTitle(),
  s1: setupTriangle(),
  s2: setupSixty(),
  s3: setupCoin(),
  s4: setupYours(),
  s5: {},
});
