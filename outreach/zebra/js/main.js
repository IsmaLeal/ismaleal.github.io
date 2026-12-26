/* zebra · Dibujos que se hacen solos: where the page starts. Plain ES modules, no build step.

   A map of the project:
     ../index.html       the structure of the page: one <section class="stage" id="sN"> per stage
     ../zebra.css        the styles of this page only (../../outreach.css has the shared ones)
     texts.js            every word on the page, in Spanish and English, and where each fact comes from
     stages/sN-….js      what the reader does in stage N (sb, sm, sn, s5b: stages put between others)
     skin.js             the living picture behind the whole page, the finger on it, the marks over it
     recipe.js           the numbers of the model
     row.js              one row of the model, seen from the side: the optional maths of stage 2
     engine-gpu.js       the model on the graphics card
     engine-cpu.js       the same model on the processor, where the first cannot work
     shapes.js           the silhouettes the pattern can grow on, a word among them
     worlds/             the pictures of the stages that have one of their own:
       balls.js            the two substances of stage b, seen up close
       waves.js            waves that curl into spirals
       flake.js            a snow crystal
       lightning.js        an electric spark that branches
       mould.js            a slime mould looking for food
       cities.js           the cities around Tokyo
       country-map.js      the map under it in the last part of stage 6 (data: spain.js, netherlands.js)
                           and its relief (data: spain-relief.js, netherlands-relief.js)
       view.js, looks.js   the canvas that shows them, and their colours
       open-world.js       a picture over the whole screen, and the finger on it
     deck.js             moving between stages, and the animation loop
     dom.js              the page's elements, and the back / next steps of a stage
     undo.js             what the reader does in a step can be taken back
     i18n.js             the language shown
     read.js             which words have been read already: on a computer they are grey
     math.js             small numeric helpers
     ../data/            the strip of stage 2 and the map of stage m; ../tools/make-map.html made the map

   deck.js, dom.js and i18n.js started as copies of those of ../../eigenfaces/js.

   Each stage file exports one function that sets the stage up and returns a stage object
   (see the top of deck.js for what a stage object is). */
import { startDeck } from './deck.js';
import { createSkin } from './skin.js';
import setupTitle from './stages/s0-title.js';
import setupBalls from './stages/sb-balls.js';
import setupSubstances from './stages/s1-substances.js';
import setupNumber from './stages/s2-number.js';
import setupMap from './stages/sm-map.js';
import setupAnimals from './stages/s3-animals.js';
import setupName from './stages/sn-name.js';
import setupWaves from './stages/s4-waves.js';
import setupFlake from './stages/s5-flake.js';
import setupLightning from './stages/s5b-lightning.js';
import setupMould from './stages/s6-mould.js';
import setupEnd from './stages/s7-end.js';
import { createWorldView } from './worlds/view.js';
import { byId } from './dom.js';
import { markWhatIsRead } from './read.js';

const skin = createSkin();
const view = createWorldView(byId('world'));

startDeck({
  s0: setupTitle(skin),
  sb: setupBalls(skin),
  s1: setupSubstances(skin),
  s2: setupNumber(skin),
  sm: setupMap(skin),
  s3: setupAnimals(skin),
  sn: setupName(skin),
  s4: setupWaves(skin, view),
  s5: setupFlake(skin, view),
  s5b: setupLightning(skin, view),
  s6: setupMould(skin, view),
  s7: setupEnd(skin),
}, skin.frame);
markWhatIsRead();
