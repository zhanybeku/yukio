import { SOURCE_STRENGTH, type Clickable } from './types';

/** Two boxes overlapping by at least this share of the larger one count as "the same target". */
const SAME_TARGET_OVERLAP = 0.9;

/**
 * Removes nested duplicates: when one clickable contains another and both cover
 * (almost) the same area, they are one target to the user — e.g. a jsaction
 * wrapper around a real <button>. The stronger detection source is kept; on a
 * tie, the outer element is kept.
 *
 * Nested clickables with clearly different areas (a star button inside an
 * email row) are separate targets and are both kept.
 *
 * Expects `items` in document order (ancestors before descendants).
 */
export function dedupe(items: Clickable[]): Clickable[] {
  const removed = new Set<Clickable>();

  for (let i = 0; i < items.length; i++) {
    const outer = items[i]!;
    if (removed.has(outer)) continue;

    for (let j = i + 1; j < items.length; j++) {
      const inner = items[j]!;
      // Document order: once we leave outer's subtree, no later item is inside it.
      if (!outer.element.contains(inner.element)) break;
      if (removed.has(inner) || !isSameTarget(outer.rect, inner.rect)) continue;

      if (SOURCE_STRENGTH[inner.source] > SOURCE_STRENGTH[outer.source]) {
        removed.add(outer);
        break;
      }
      removed.add(inner);
    }
  }

  return items.filter((item) => !removed.has(item));
}

function isSameTarget(a: DOMRect, b: DOMRect): boolean {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  if (width <= 0 || height <= 0) return false;

  const larger = Math.max(a.width * a.height, b.width * b.height);
  return (width * height) / larger >= SAME_TARGET_OVERLAP;
}
