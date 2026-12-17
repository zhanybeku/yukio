/** Elements smaller than this (in px, either side) are treated as invisible. */
const MIN_SIZE = 2;

/**
 * Whether the user can currently see - and therefore click - the element:
 * it has a real size, is inside the viewport, isn't hidden by CSS or ARIA,
 * and (optionally) isn't covered by something else at its centre.
 */
export function isVisible(el: Element, rect: DOMRect, checkOcclusion = true): boolean {
  if (rect.width < MIN_SIZE || rect.height < MIN_SIZE) return false;
  if (rect.bottom <= 0 || rect.right <= 0) return false;
  if (rect.top >= window.innerHeight || rect.left >= window.innerWidth) return false;

  if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
  if (el.closest('[aria-hidden="true"], [inert]')) return false;

  return !checkOcclusion || isOnTop(el, rect);
}

/**
 * Hit-tests the center of the element's on-screen part. If the topmost element
 * there is the element itself or one of its descendants, nothing covers it
 * (e.g. a dialog, a menu, or a scroll container clipping it).
 */
function isOnTop(el: Element, rect: DOMRect): boolean {
  const left = Math.max(rect.left, 0);
  const right = Math.min(rect.right, window.innerWidth);
  const top = Math.max(rect.top, 0);
  const bottom = Math.min(rect.bottom, window.innerHeight);

  const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
  return hit !== null && el.contains(hit);
}
