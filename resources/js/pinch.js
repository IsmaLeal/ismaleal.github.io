/* Two fingers do not enlarge the page, in the browsers that do not obey the viewport and touch-action rules:
   Safari tells of a pinch with events of its own (gesturestart...), on a phone and on a trackpad. The drawings
   with a zoom of their own (they listen to pointer events) still get their two fingers. */
(() => {
  const stop = (event) => { if (event.cancelable) event.preventDefault(); };
  const now = { passive: false, capture: true };
  for (const name of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(name, stop, now);
  for (const name of ["touchstart", "touchmove"]) {
    document.addEventListener(name, (event) => { if (event.touches.length > 1) stop(event); }, now);
  }
})();
