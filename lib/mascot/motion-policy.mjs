/** A scene may render on demand while paused, but never run an idle loop. */
export function shouldAnimate({ playing, reducedMotion, documentVisible, inViewport }) {
  return playing && !reducedMotion && documentVisible && inViewport;
}
