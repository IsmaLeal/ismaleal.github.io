/* What the reader does in a stage can be taken back: ‹ (createParts in dom.js) first takes back the last thing that
   the reader has done, one at a time, and only when nothing is left goes to the part before.
   It works as ../../undo.js, but these figures are moved by drags and by holds (a stick, the arrows of the keyboard),
   which that file does not see: so here a stage says itself what of it is the reader's doing.

   A stage gives `own`:
     sign()          what the reader has done, as one string: two of them are different only if the reader has changed
                     something in between, and not if something has moved by itself
     keep()          everything that is to be put back, as an object; it is copied here
     restore(kept)   puts it back and shows it; `kept` is the stage's from then on
   words(): what is told now. onChange(): there is something to take back now, or nothing any more.

   A touch, with its drag, or a key held, is one thing. Touches in a row that leave the words as they were are one
   thing too: ‹ goes to before the first of them. */
export function createUndo(stage, own, { words, onChange }) {
  const kept = [];
  let before = null;               // { words, sign, state }: everything just before the last press, until it changes something

  /* Has the last press changed something by now? */
  function look() {
    if (!before || own.sign() === before.sign) return;
    if (kept.length === 0 || kept[kept.length - 1].words !== before.words) kept.push(before);
    before = null;
    onChange();
  }
  function press(event) {
    look();                        // what a hold that goes on has done until now
    const { target } = event;
    const isKey = event.type === 'keydown';
    const here = stage.contains(target) || (isKey && stage.classList.contains('here'));
    // the buttons ‹ and › are not to be taken back; with the focus on them, the arrows of the keyboard are
    const onParts = target.closest?.('.parts') && (!isKey || event.key === 'Enter' || event.key === ' ');
    before = here && !onParts ? { words: words(), sign: own.sign(), state: structuredClone(own.keep()) } : null;
  }
  window.addEventListener('pointerdown', press, true);
  window.addEventListener('keydown', (event) => {
    if (!event.repeat) press(event);
  }, true);
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'input', 'keyup']) {
    window.addEventListener(type, look);
  }

  return {
    any: () => kept.length > 0,
    /* Another part: what was done before it is not taken back from here. */
    clear() {
      kept.length = 0;
      before = null;
    },
    /* Takes the last thing back. */
    back() {
      before = null;
      own.restore(kept.pop().state);
    },
  };
}
