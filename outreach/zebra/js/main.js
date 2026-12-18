/* zebra · Dibujos que se hacen solos: where the page starts. Plain ES modules, no build step.

   A map of the project:
     ../index.html       the structure of the page: one <section class="stage" id="sN"> per stage
     ../zebra.css        the styles of this page only (../../outreach.css has the shared ones)
     texts.js            every word on the page, in Spanish and English, and where each fact comes from
     stages/sN-….js      what the reader does in stage N (s3b-shell.js: a stage put in after stage 3; s5b: a stage put between 5 and 6;
                         the number the reader sees is the place in the page, in index.html: s3b is 4, s4 is 5 … s6 is 8)
     skin.js             the living picture behind the whole page, the finger on it, the marks over it
     recipe.js           the numbers of the model
     row.js              one row of the model, seen from the side: the optional maths of stage 2
     engine-gpu.js       the model on the graphics card
     engine-cpu.js       the same model on the processor, where the first cannot work
     shapes.js           the silhouettes the pattern can grow on
     worlds/             the pictures of stages 3b to 6 (and 5b), which have other rules:
       shell.js            the pattern on a sea shell
       waves.js            waves that curl into spirals
       flake.js            a snow crystal
       lightning.js        an electric spark that branches
       mould.js            a slime mould looking for food
       country-map.js      the map under it in the last part of stage 6 (data: spain.js, netherlands.js)
       view.js, looks.js   the canvas that shows them, and their colours
       open-world.js       a picture over the whole screen, and the finger on it
     deck.js             moving between stages, and the animation loop
     dom.js              the page's elements, and the back / next steps of a stage
     i18n.js             the language shown
     math.js             small numeric helpers

   deck.js, dom.js and i18n.js started as copies of those of ../../eigenfaces/js.

   Each stage file exports one function that sets the stage up and returns a stage object
   (see the top of deck.js for what a stage object is). */
import { startDeck } from './deck.js';
import { createSkin } from './skin.js';
import setupTitle from './stages/s0-title.js';
import setupSubstances from './stages/s1-substances.js';
import setupNumber from './stages/s2-number.js';
import setupAnimals from './stages/s3-animals.js';
import setupShell from './stages/s3b-shell.js';
import setupWaves from './stages/s4-waves.js';
import setupFlake from './stages/s5-flake.js';
import setupLightning from './stages/s5b-lightning.js';
import setupMould from './stages/s6-mould.js';
import setupEnd from './stages/s7-end.js';
import { createWorldView } from './worlds/view.js';
import { byId } from './dom.js';

const skin = createSkin();
const view = createWorldView(byId('world'));

startDeck({
  s0: setupTitle(skin),
  s1: setupSubstances(skin),
  s2: setupNumber(skin),
  s3: setupAnimals(skin),
  s3b: setupShell(skin, view),
  s4: setupWaves(skin, view),
  s5: setupFlake(skin, view),
  s5b: setupLightning(skin, view),
  s6: setupMould(skin, view),
  s7: setupEnd(skin),
}, skin.frame);
