/* On a touch screen a finger does not scroll from one stage to another (see "touch screens" in
   outreach.css): every touch on a drawing belongs to the drawing. The reader changes stage with
   the arrow to the next stage, which each page has, with the dots, and with the arrow to the
   previous stage, which this file adds beside the other one. */
(() => {
  const deck = document.querySelector(".deck");
  const next = document.querySelector(".next-stage");
  if (!deck || !next || !window.matchMedia("(pointer: coarse)").matches) return;

  const previous = document.createElement("button");
  previous.type = "button";
  previous.className = "next-stage prev-stage";      // the look of the arrow to the next stage
  previous.textContent = "↑";
  previous.setAttribute("aria-label", "↑");
  // where it is, this file says: nothing of what a page says of the place of the other arrow holds for it
  Object.assign(previous.style, { right: "auto", bottom: "auto", transform: "none", margin: "0" });
  next.after(previous);                              // after it: the page's own scripts find theirs first

  const stagesShown = () => [...deck.querySelectorAll(".stage")].filter((stage) => stage.offsetParent !== null);
  /* The index, among the stages shown, of the one that fills the screen. */
  const current = (stages) => stages.findLastIndex((stage) => stage.offsetTop <= deck.scrollTop + deck.clientHeight / 2);

  previous.addEventListener("click", () => {
    const stages = stagesShown();
    stages[Math.max(0, current(stages) - 1)].scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* Beside the arrow to the next stage, at its left; at its right if there is no room; over it if
     that arrow is in the corner of an upright screen, where the buttons of the stage are at its left. A page moves
     its arrow from one stage to another without saying so: the place is looked at on every frame.
     On the last stage that arrow is hidden, and this one stays where it was. On another stage where
     the page hides it, the room at the bottom is taken by something else: this one hides too, and
     the dots are the way back. */
  let placed = "";
  function place() {
    requestAnimationFrame(place);
    const stages = stagesShown();
    const index = current(stages);
    const box = next.getBoundingClientRect();
    const shown = index > 0 && (box.width > 0 || index === stages.length - 1);
    const width = previous.getBoundingClientRect().width || 48;
    const inCorner = box.right > window.innerWidth - 12 && window.innerHeight > window.innerWidth;
    const left = inCorner ? box.left : box.left - width - 6 >= 4 ? box.left - width - 6 : box.right + 6;
    const top = inCorner ? box.top - box.height - 6 : box.top;
    const state = `${shown}|${box.width > 0 ? [left, top, box.height] : ""}`;
    if (state === placed) return;
    placed = state;
    previous.style.display = shown ? "" : "none";
    if (box.width === 0) return;
    previous.style.left = `${left}px`;
    previous.style.top = `${top}px`;
    previous.style.height = `${box.height}px`;
  }
  place();
})();
