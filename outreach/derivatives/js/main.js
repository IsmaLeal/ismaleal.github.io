/* derivatives · where the page starts. Plain ES modules, no build step.

   A map of the project:
     ../index.html      the structure of the page: one <section class="stage" id="sN"> per stage
     ../derivatives.css the styles of this page only (../../outreach.css has the shared ones)
     texts.js           every word on the page, in Spanish and English
     stages/sN-….js     the figure and the controls of stage N
     scenes/            the living scenes under the title (stage 0), one differential equation each
     plot.js            the road and, beside it, the graph of the car's position against t
     steepest.js        what stages 4 and 5 share: finding where the curve is steepest, and naming the derivative
     car.js             the car: how it moves when its speed changes, its drawing, its speedometer
     deck.js            moving between stages, and the animation loop
     draw.js            drawing on a canvas: palette, strokes, labels
     dom.js             the page's elements, and which control leads
     undo.js            taking back what the reader has done in a stage
     i18n.js            the language shown
     math.js            small numeric helpers

   deck.js, dom.js, draw.js, i18n.js and math.js started as copies of those of ../../citores/js.

   Each stage file exports one function that sets the stage up and returns a stage object
   (see the top of deck.js for what a stage object is). A new stage is a section in index.html,
   a file in stages/ and a line here. */
import { startDeck } from './deck.js';
import setupTitle from './stages/s0-title.js';
import setupRule from './stages/s1-rule.js';
import setupFails from './stages/s2-fails.js';
import setupSteps from './stages/s3-steps.js';
import setupSpeed from './stages/s4-speed.js';
import setupSlope from './stages/s5-slope.js';
import setupLimit from './stages/s6-limit.js';
import setupHeat from './stages/s7-heat.js';
import setupHill from './stages/s8-hill.js';
import setupArrows from './stages/s9-arrows.js';

startDeck({
  s0: setupTitle(),
  s1: setupRule(),
  s2: setupFails(),
  s3: setupSteps(),
  s4: setupSpeed(),
  s5: setupSlope(),
  s6: setupLimit(),
  s7: setupHeat(),
  s8: setupHill(),
  s9: setupArrows(),
});
