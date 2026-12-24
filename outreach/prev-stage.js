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

  /* Beside the arrow to the next stage, at its left; at its right if there is no room. While that
     arrow is hidden, on the last stage, this one stays where it was. */
  function place() {
    const onFirst = current(stagesShown()) <= 0;
    previous.style.display = onFirst ? "none" : "";
    const box = next.getBoundingClientRect();
    if (box.width === 0 || onFirst) return;
    const width = previous.getBoundingClientRect().width;
    const left = box.left - width - 4 >= 4 ? box.left - width - 4 : box.right + 4;
    previous.style.left = `${left}px`;
    previous.style.top = `${box.top}px`;
    previous.style.height = `${box.height}px`;
  }
  deck.addEventListener("scroll", place, { passive: true });
  new ResizeObserver(place).observe(next);
  new ResizeObserver(place).observe(document.documentElement);
  place();
})();
