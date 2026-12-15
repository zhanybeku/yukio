/**
 * Which rule identified an element as clickable.
 * Listed strongest (most trustworthy) first; see `SOURCE_STRENGTH`.
 */
export type DetectionSource =
  | 'native' // <a href>, <button>, <input>, ...
  | 'role' // an interactive ARIA role, e.g. role="button"
  | 'tabindex' // in the Tab order via tabindex >= 0
  | 'jsaction' // Gmail/Closure click handler declared in a jsaction attribute
  | 'pointer'; // `cursor: pointer` starts on this element (heuristic)

export const SOURCE_STRENGTH: Record<DetectionSource, number> = {
  native: 4,
  role: 3,
  tabindex: 2,
  jsaction: 1,
  pointer: 0,
};

export interface Clickable {
  element: Element;
  source: DetectionSource;
  /** The ARIA role if present, otherwise the lowercase tag name. */
  role: string;
  /** Viewport-relative bounding box at detection time. */
  rect: DOMRect;
}
