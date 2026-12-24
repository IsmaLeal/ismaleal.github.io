/* Which texts are of now, for a computer, where those already read stay on the screen but in grey
   ("what has been read" in ../citores.css): the key idea of a stage and the line over its figure are new
   (class "fresh") from when they come until the caption says something else.
   An observer, so that no stage has to say it. A change of language changes the words, not the key of a
   text, and makes nothing new or old. */
export function watchTexts() {
  for (const stage of document.querySelectorAll('.stage:not(.title)')) {
    const caption = stage.querySelector('.caption');
    const texts = [...stage.querySelectorAll('.key, .seeing')];
    new MutationObserver((changes) => {
      const changed = new Set(changes.map(({ target }) => target));
      const isNew = (text) => changes.some(({ target, type }) => target === text && type === 'attributes');
      const isTranslated = texts.some((text) => changed.has(text) && !isNew(text));
      for (const text of texts) {
        if (isNew(text)) text.classList.add('fresh');
        else if (changed.has(caption) && !isTranslated) text.classList.remove('fresh');
      }
    }).observe(stage, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-i18n'] });
  }
}
