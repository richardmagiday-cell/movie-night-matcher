export type SwipeDecision = 'like' | 'pass' | null;

// A card counts as swiped when dragged past this share of its width,
// or flicked quickly (px per ms) after moving at least MIN_FLICK_PX.
const DISTANCE_RATIO = 0.3;
const FLICK_VELOCITY = 0.5;
const MIN_FLICK_PX = 40;

/** Decide what a drag gesture means once the pointer is released. Right = like, left = pass. */
export function decideSwipe(dx: number, velocity: number, cardWidth: number): SwipeDecision {
  const far = Math.abs(dx) >= cardWidth * DISTANCE_RATIO;
  const flicked = Math.abs(velocity) >= FLICK_VELOCITY && Math.abs(dx) >= MIN_FLICK_PX && Math.sign(velocity) === Math.sign(dx);
  if (!far && !flicked) return null;
  return dx > 0 ? 'like' : 'pass';
}

/** Card tilt while dragging, capped at ±15°. */
export function dragRotation(dx: number, cardWidth: number): number {
  const deg = (dx / Math.max(cardWidth, 1)) * 20;
  return Math.max(-15, Math.min(15, deg));
}
