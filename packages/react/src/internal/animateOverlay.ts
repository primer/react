import type {AnchorSide} from '@primer/behaviors'

function getSlideAnimationStartingVector(anchorSide?: AnchorSide): {x: number; y: number} {
  if (anchorSide?.endsWith('bottom')) {
    return {x: 0, y: -1}
  } else if (anchorSide?.endsWith('top')) {
    return {x: 0, y: 1}
  } else if (anchorSide?.endsWith('right')) {
    return {x: -1, y: 0}
  } else if (anchorSide?.endsWith('left')) {
    return {x: 1, y: 0}
  }

  return {x: 0, y: 0}
}

export function animateOverlay(overlay: HTMLElement, anchorSide?: AnchorSide): Animation | undefined {
  const {x, y} = getSlideAnimationStartingVector(anchorSide)
  if (
    (!x && !y) ||
    typeof overlay.animate !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return
  }

  // JS animation is required because Safari does not allow CSS animations to start paused and then run.
  return overlay.animate(
    {transform: [`translate(${8 * x}px, ${8 * y}px)`, 'translate(0, 0)']},
    {duration: 200, easing: 'cubic-bezier(0.33, 1, 0.68, 1)'},
  )
}
