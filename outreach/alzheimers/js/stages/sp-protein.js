/* Between the first brain and the one that the reader seeds · what the model takes for granted: a protein
   folds the wrong way, and the ones it touches do the same. Few words, and a film that repeats (misfold.js). */
import { byId, lessMotion } from "../dom.js";
import { Misfold } from "../misfold.js";

export default function setup() {
  const film = new Misfold(byId("cpfilm"));
  return {
    brain: null,
    enter() { if (lessMotion()) film.draw(); else film.play(); },
    leave() { film.pause(); },
    translate() { film.draw(); },
    redraw() { film.draw(); },
  };
}
