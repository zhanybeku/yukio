import { dedupe } from './dedupe';
import type { Clickable, DetectionSource } from './types';
import { isVisible } from './visibility';

const NATIVE_SELECTOR = [
  'a[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  '[contenteditable=""]',
  '[contenteditable="true"]',
].join(',');

const INTERACTIVE_ROLES = [
  'button',
  'link',
  'checkbox',
  'radio',
  'switch',
  'tab',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'treeitem',
  'row',
  'combobox',
  'textbox',
  'searchbox',
];
const ROLE_SELECTOR = INTERACTIVE_ROLES.map((role) => `[role="${role}"]`).join(',');

const TABINDEX_SELECTOR = '[tabindex]:not([tabindex^="-"])';

/** Gmail declares handlers as e.g. jsaction="click:cOuCgd; mousedown:..." */
const JSACTION_SELECTOR = '[jsaction*="click"], [onclick]';

const DISABLED_SELECTOR = ':disabled, [aria-disabled="true"]';

export interface DetectOptions {
  /**
   * Also report elements where `cursor: pointer` begins (the parent isn't a pointer).
   * Catches click handlers added via addEventListener, which a content script can't
   * see directly. Slower: reads the computed style of every element. Default true.
   */
  pointerHeuristic?: boolean;
  /** Drop elements covered by something else at their centre. Default true. */
  checkOcclusion?: boolean;
}

/** Finds every element the user could currently click, in document order. */
export function findClickables(root: ParentNode = document, options: DetectOptions = {}): Clickable[] {
  const { pointerHeuristic = true, checkOcclusion = true } = options;
  const sources = new Map<Element, DetectionSource>();

  // First rule to match wins, so run the strongest rules first.
  const collect = (selector: string, source: DetectionSource) => {
    for (const el of root.querySelectorAll(selector)) {
      if (!sources.has(el)) sources.set(el, source);
    }
  };
  collect(NATIVE_SELECTOR, 'native');
  collect(ROLE_SELECTOR, 'role');
  collect(TABINDEX_SELECTOR, 'tabindex');
  collect(JSACTION_SELECTOR, 'jsaction');
  if (pointerHeuristic) {
    for (const el of root.querySelectorAll('*')) {
      if (!sources.has(el) && startsPointer(el)) sources.set(el, 'pointer');
    }
  }

  const candidates: Clickable[] = [];
  for (const [element, source] of sources) {
    if (element.matches(DISABLED_SELECTOR)) continue;
    const rect = element.getBoundingClientRect();
    if (!isVisible(element, rect, checkOcclusion)) continue;
    candidates.push({ element, source, role: roleOf(element), rect });
  }

  candidates.sort((a, b) => compareDocumentOrder(a.element, b.element));
  return dedupe(candidates);
}

/** `cursor` is inherited, so only the element where `pointer` starts is the likely target. */
function startsPointer(el: Element): boolean {
  if (getComputedStyle(el).cursor !== 'pointer') return false;
  const parent = el.parentElement;
  return parent === null || getComputedStyle(parent).cursor !== 'pointer';
}

function roleOf(el: Element): string {
  return el.getAttribute('role') ?? el.tagName.toLowerCase();
}

function compareDocumentOrder(a: Element, b: Element): number {
  if (a === b) return 0;
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}
