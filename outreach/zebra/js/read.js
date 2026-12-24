/* On a computer, what has been read is grey and the words of now have the priority (the block "a computer" of
   ../zebra.css; on a phone these classes change nothing). Two marks, by the keys of the texts, so that a change of
   language is no change:
     .stage.spoken   the guide no longer says what it said at first: the first words have been read
     .key.old        the key idea was already there when a new caption came
   This file only looks at what showGuide (dom.js) writes. */
const saysOf = (element) => element?.dataset.i18n ?? '…';     // a text with numbers in it has no key

export function markWhatIsRead() {
  for (const stage of document.querySelectorAll('.stage')) {
    const [caption, todo, idea] = ['cap', 'do', 'key'].map((name) => document.getElementById(stage.id + name));
    if (!todo) continue;
    const first = [saysOf(caption), saysOf(todo)].join();
    let shownIdea = saysOf(idea);
    let withCaption = saysOf(caption);      // the caption that came with the key idea

    const look = () => {
      stage.classList.toggle('spoken', [saysOf(caption), saysOf(todo)].join() !== first);
      if (!idea) return;
      if (saysOf(idea) !== shownIdea) {
        shownIdea = saysOf(idea);
        withCaption = saysOf(caption);
        idea.classList.remove('old');
      } else if (saysOf(caption) !== withCaption) {
        idea.classList.add('old');
      }
    };
    // one call for everything that showGuide writes at once
    const observer = new MutationObserver(look);
    for (const element of [caption, todo, idea]) {
      if (element) observer.observe(element, { attributes: true, attributeFilter: ['data-i18n'], childList: true });
    }
  }
}
