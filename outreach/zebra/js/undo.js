/* What the reader does can be taken back: the back button of a stage first undoes what has been done in the step on
   the screen, one thing at a time, and only then goes to the step before.

   ../../undo.js does the same on the other pages by comparing everything before and after each event. Here the
   pictures are large and live on the graphics card, and a finger that drags changes them between one event and the
   next: so each stage says itself when the reader is about to change something, with mark(), and only then is
   everything kept.

   Touches in a row that leave the words as they were are one thing, and so is everything that one press does until
   the finger lifts: back goes to before the first of them. */
import { byId, ideasOf, putIdeasBack } from './dom.js';
import { isDone, setDone } from './deck.js';
import { onLanguageChange, t } from './i18n.js';

const MOST = 24;             // things kept for a stage: past that, one of the middle is forgotten, never the first

let press = 0;               // goes up with every press of a finger, of the mouse or of a key
let foldsAtPress = {};       // { stageId: [begun, reread] } when it began: the first touch folds the words before a click comes
const FOLDS = ['begun', 'reread'];
const newPress = (event) => {
  if (event.repeat) return;
  press += 1;
  // the end of a touch, or what is typed after touching a field: what it was before, it was when the touch began
  if (event.type === 'click' ? event.detail > 0 : event.type === 'keydown' && event.target.type === 'text') return;
  foldsAtPress = Object.fromEntries([...document.querySelectorAll('.stage')]
    .map((stage) => [stage.id, FOLDS.map((name) => stage.classList.contains(name))]));
};
for (const type of ['pointerdown', 'keydown', 'click']) window.addEventListener(type, newPress, true);

/* The button of a stage that has no back of its own: a small one (.parts in ../../outreach.css, placed in
   ../zebra.css), there only while there is something to undo. */
function createButton(stageId, onPress) {
  const holder = document.createElement('div');
  holder.className = 'parts solid';
  holder.hidden = true;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'part-back';
  button.textContent = '‹';
  button.addEventListener('click', onPress);
  onLanguageChange(() => button.setAttribute('aria-label', t('prev').replace('← ', '')));
  holder.append(button);
  byId(stageId).append(holder);
  return holder;
}

/* stageId: the stage.
   take(): everything that the stage has now, in an object. put(kept): puts that back, and shows it.
   drop(kept): it will not be needed any more, or only without what is heavy in it.
   steps: those of the stage (createSteps in dom.js), whose back button is then the one used.
   onChange(): there is something to undo now, or nothing any more; without `steps` and without this, the stage gets a
   small button of its own.
   words(): what is told now. */
export function createUndo(stageId, { take, put, drop = () => {}, steps = null, onChange = null, words = null }) {
  const stage = byId(stageId);
  const list = [];                 // the oldest first
  let floor = 0;                   // those under this place belong to a step before, and are not undone from here
  let chosen = 0;                  // those under this place outlive the step (mark, choice)
  const fences = [];
  let marked = -1;                 // the press for which everything has been kept already
  const told = words ?? (() => ['cap', 'do', 'key'].map((name) => byId(stageId + name)?.textContent ?? '').join('|'));

  const holder = steps || onChange ? null : createButton(stageId, () => undo.back());
  const changed = onChange ?? (steps ? () => steps.showBack() : () => { holder.hidden = !undo.any; });

  function cutTo(length) {
    for (const { state } of list.splice(length)) drop(state);
  }

  const undo = {
    get any() { return list.length > floor; },
    get count() { return list.length; },

    /* The reader is about to change something: called just before the change.
       choice: what comes is another story told step by step: at its first step, back still leads out of it.
       run: a name; things in a row with the same name are one, whatever the words do. */
    mark({ choice = false, run = '' } = {}) {
      if (marked === press) return;
      marked = press;
      const now = told();
      const last = list.length > floor ? list[list.length - 1] : null;
      if (last && !choice && (last.words === now || (run && last.run === run))) return;
      const [begun, reread] = foldsAtPress[stageId] ?? FOLDS.map((name) => stage.classList.contains(name));
      list.push({ words: now, run, floor, chosen, folds: [begun, reread], done: isDone(stageId), ideas: ideasOf(stageId), state: take() });
      if (choice) chosen = list.length;
      if (list.length > MOST) {
        const middle = Math.max(floor, chosen) + 1;
        if (middle < list.length - 1) drop(list.splice(middle, 1)[0].state);
        else drop(list[list.length - MOST].state);
      }
      changed();
    },

    /* Takes the last thing back. Whether there was one. */
    back() {
      if (!undo.any) return false;
      const last = list.pop();
      ({ floor, chosen } = last);
      marked = press;
      FOLDS.forEach((name, i) => stage.classList.toggle(name, last.folds[i]));
      changed();                   // the button first: the figure is what the controls leave
      put(last.state);
      drop(last.state);
      putIdeasBack(stageId, last.ideas);
      if (!last.done) setDone(stageId, false);
      return true;
    },

    /* Another step, or the stage as at first: what was done before is not undone from here. */
    clear() {
      cutTo(chosen);
      floor = chosen;
      changed();
    },
    /* The first step of a story that the reader chose: back leads out of it again. */
    reopen() {
      floor = list[list.length - 1]?.floor ?? 0;
      changed();
    },
    /* Forgets the last things kept while test(kept) is true: the stage has become like that by itself. */
    trim(test) {
      while (undo.any && test(list[list.length - 1].state)) {
        ({ floor, chosen } = list[list.length - 1]);
        cutTo(list.length - 1);
      }
      changed();
    },
    /* Forgets what was kept after there were `count`. */
    cutTo(count) {
      if (count < list.length) cutTo(count);
      changed();
    },
    /* The whole screen is a place apart: what is done there is undone there, and forgotten on the way out. */
    enter() {
      fences.push([floor, chosen]);
      floor = list.length;
      chosen = floor;
      changed();
    },
    leave() {
      if (!fences.length) return;
      cutTo(floor);
      [floor, chosen] = fences.pop();
      changed();
    },
  };
  if (steps) steps.undo = undo;
  return undo;
}
