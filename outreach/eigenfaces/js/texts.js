/* Every word on the page, in Spanish (es) and English (en), gathered from the files of texts/.
   To change a sentence, change it in its file and nowhere else:
     texts/common.js   the whole page, and labels that several stages use
     texts/sN.js       stage N

   Where a text appears:
     an element of index.html with data-i18n="key" shows the text with that key;
     the scripts ask for the others with t('key').
   A text that contains a number or a name is a function that builds the sentence.

   Names of the keys of a stage N start with sN: sNh heading · sNp1 paragraph · sNk… key idea,
   big in the text column · sNc… captions · the rest, labels of buttons and figures.
   Two files must never use the same key: a later file would silently win. */
import COMMON from './texts/common.js';
import S0 from './texts/s0.js';
import S1 from './texts/s1.js';
import S2 from './texts/s2.js';
import S3 from './texts/s3.js';
import S4 from './texts/s4.js';
import S5 from './texts/s5.js';
import S6 from './texts/s6.js';
import S7 from './texts/s7.js';
import S8 from './texts/s8.js';
import S9 from './texts/s9.js';
import S10 from './texts/s10.js';

export const TEXTS = {
  ...COMMON, ...S0, ...S1, ...S2, ...S3, ...S4, ...S5, ...S6, ...S7, ...S8, ...S9, ...S10,
};
