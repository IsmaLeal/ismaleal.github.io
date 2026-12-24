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
    // in the corner of a screen held sideways, what is at its left is the button of the stage: while the arrow on is
    // not there (class guided), this one takes its place
    const instead = box.right > window.innerWidth - 12 && window.innerWidth > window.innerHeight && next.classList.contains("guided");
    const left = inCorner || instead ? box.left : box.left - width - 6 >= 4 ? box.left - width - 6 : box.right + 6;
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

/* The dots at the edge, on every page: a finger (or the mouse) can slide along them, not only tap one. While it
   slides, the dots near it grow, and the name of the stage where it is stands beside them; the page goes there when
   the finger is lifted. The looks are in outreach.css (.dots.sliding, .dots-label). */
(() => {
  const list = document.querySelector(".dots");
  const deck = document.querySelector(".deck");
  if (!list || !deck) return;
  const SLIDE = 6;             // px: a finger that has moved less is a tap
  const GROWTH = 1.5;          // the dot under the finger is this much larger than it was
  const ASIDE = 16;            // px: and comes out from under the finger, towards the page
  list.style.touchAction = "none";

  const label = document.createElement("p");
  label.className = "dots-label";
  label.setAttribute("aria-hidden", "true");
  label.hidden = true;
  document.body.append(label);

  let down = null;             // where the finger went down: { id, x, y }
  let dots = null;             // while it slides: { item, x, y } of each dot, before it grows
  let across = false;          // the dots are in a row, not in a column
  let chosen = -1;
  let slid = false;            // the click that may follow a slide is not a tap

  function nameOf(index) {
    const stages = deck.querySelectorAll(".stage");
    const title = stages.length === dots.length ? stages[index].querySelector("h1, h2") : null;
    if (!title) return list.querySelectorAll("button")[index].getAttribute("aria-label") || String(index);
    const words = title.cloneNode(true);
    words.querySelectorAll(".num, .tag, [hidden]").forEach((extra) => extra.remove());
    return words.textContent.trim();
  }

  function begin() {
    const box = list.getBoundingClientRect();
    across = box.width > box.height;
    dots = [...list.children].map((item) => {
      const b = item.getBoundingClientRect();
      return { item, x: b.left + b.width / 2, y: b.top + b.height / 2 };
    });
    list.setPointerCapture(down.id);
    list.classList.add("sliding");
    slid = true;
  }

  function slide(x, y) {
    const gap = dots.length > 1 ? Math.hypot(dots[1].x - dots[0].x, dots[1].y - dots[0].y) : 20;
    const reach = Math.max(18, gap * 1.4);
    // only the way along the dots counts, unless there are two columns of them
    const columns = new Set(dots.map((dot) => Math.round(across ? dot.y : dot.x))).size > 1;
    const far = dots.map((dot) => Math.hypot(across || columns ? dot.x - x : 0, across && !columns ? 0 : dot.y - y));
    const nearest = far.indexOf(Math.min(...far));
    dots.forEach(({ item }, i) => {
      const near = Math.exp(-((far[i] / reach) ** 2));
      item.style.transform = `translate(${across ? 0 : -ASIDE * near}px, ${across ? ASIDE * near : 0}px) scale(${1 + GROWTH * near})`;
      item.classList.toggle("to", i === nearest);
    });
    if (nearest === chosen) return;
    chosen = nearest;
    label.textContent = nameOf(chosen);
    label.hidden = false;
    const box = list.getBoundingClientRect();
    const [w, h] = [label.offsetWidth, label.offsetHeight];
    const edge = Math.min(...dots.map((dot) => dot.x));
    const left = across ? dots[chosen].x - w / 2 : edge - ASIDE - 24 - w;
    const top = across ? box.bottom + ASIDE + 10 : dots[chosen].y - h / 2;
    label.style.left = `${Math.max(6, Math.min(window.innerWidth - w - 6, left))}px`;
    label.style.top = `${Math.max(6, Math.min(window.innerHeight - h - 6, top))}px`;
  }

  function end(go) {
    const index = chosen;
    if (dots) {
      list.classList.remove("sliding");
      for (const { item } of dots) { item.style.transform = ""; item.classList.remove("to"); }
      label.hidden = true;
      if (go && index >= 0) list.querySelectorAll("button")[index].click();
    }
    down = null;
    dots = null;
    chosen = -1;
  }

  list.addEventListener("pointerdown", (event) => {
    if (down || event.button !== 0) return;
    slid = false;
    down = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  window.addEventListener("pointermove", (event) => {
    if (!down || event.pointerId !== down.id) return;
    if (!dots) {
      if (Math.hypot(event.clientX - down.x, event.clientY - down.y) < SLIDE) return;
      begin();
    }
    slide(event.clientX, event.clientY);
  });
  window.addEventListener("pointerup", (event) => { if (down && event.pointerId === down.id) end(true); });
  window.addEventListener("pointercancel", (event) => { if (down && event.pointerId === down.id) end(false); });
  list.addEventListener("click", (event) => {
    if (slid && event.isTrusted) { event.stopPropagation(); event.preventDefault(); }
  }, true);
})();
