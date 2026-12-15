import { findClickables } from '@/lib/detection/clickables';
import type { Clickable, DetectionSource } from '@/lib/detection/types';

/**
 * Development tool: outlines every element `findClickables` reports, coloured by
 * the rule that detected it, with a counter panel. It never intercepts the mouse
 * and lives in its own shadow root, so Gmail behaves normally underneath.
 *
 * Built with createElement + inline styles only (no innerHTML, no <style>), so
 * Gmail's Trusted Types and CSP rules can't block it.
 */

export const SOURCE_COLORS: Record<DetectionSource, string> = {
  native: '#16a34a', // green
  role: '#2563eb', // blue
  tabindex: '#9333ea', // purple
  jsaction: '#ea580c', // orange
  pointer: '#db2777', // pink
};

/** How long to wait after DOM changes before rescanning (Gmail mutates constantly). */
const MUTATION_DELAY_MS = 200;
/** How long to wait after scroll/resize before redrawing. */
const SCROLL_DELAY_MS = 16;

export interface DebugOverlay {
  readonly visible: boolean;
  show(): void;
  hide(): void;
  toggle(): void;
}

export function createDebugOverlay(): DebugOverlay {
  let host: HTMLElement | null = null;
  let layer: HTMLElement | null = null;
  let observer: MutationObserver | null = null;
  let pending: number | undefined;

  const schedule = (delay: number) => {
    if (pending !== undefined) return; // the queued render will see the latest DOM
    pending = window.setTimeout(() => {
      pending = undefined;
      render();
    }, delay);
  };
  const onViewportChange = () => schedule(SCROLL_DELAY_MS);

  function render() {
    if (!layer) return;
    const start = performance.now();
    const items = findClickables(document);
    const ms = performance.now() - start;

    const fragment = document.createDocumentFragment();
    items.forEach((item, index) => fragment.append(makeBox(item, index)));
    fragment.append(makePanel(items, ms));
    layer.replaceChildren(fragment);
  }

  function show() {
    if (host) return;
    host = document.createElement('yukio-debug-overlay');
    host.style.cssText = 'all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: none;';
    const shadow = host.attachShadow({ mode: 'open' });
    layer = document.createElement('div');
    shadow.append(layer);
    // Outside <body>, so our own redraws don't trigger the MutationObserver below.
    document.documentElement.append(host);

    // Capture phase: Gmail scrolls inner containers, and scroll events don't bubble.
    window.addEventListener('scroll', onViewportChange, { capture: true, passive: true });
    window.addEventListener('resize', onViewportChange);
    observer = new MutationObserver(() => schedule(MUTATION_DELAY_MS));
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'role', 'tabindex', 'disabled', 'aria-hidden', 'aria-disabled'],
    });

    render();
  }

  function hide() {
    if (!host) return;
    window.removeEventListener('scroll', onViewportChange, { capture: true });
    window.removeEventListener('resize', onViewportChange);
    observer?.disconnect();
    window.clearTimeout(pending);
    pending = undefined;
    host.remove();
    host = layer = observer = null;
  }

  return {
    get visible() {
      return host !== null;
    },
    show,
    hide,
    toggle: () => (host ? hide() : show()),
  };
}

function makeBox({ rect, source, role }: Clickable, index: number): HTMLElement {
  const color = SOURCE_COLORS[source];
  const box = document.createElement('div');
  box.style.cssText = `
    position: absolute; box-sizing: border-box;
    left: ${rect.left}px; top: ${rect.top}px; width: ${rect.width}px; height: ${rect.height}px;
    border: 1.5px solid ${color}; background: ${color}14; border-radius: 2px;`;

  const label = document.createElement('span');
  label.textContent = `${index} ${role}`;
  label.style.cssText = `
    position: absolute; left: -1.5px; top: -1.5px; padding: 0 3px;
    font: 600 9px/12px ui-monospace, Menlo, monospace; white-space: nowrap;
    color: #fff; background: ${color}; border-radius: 2px 0 2px 0;`;
  box.append(label);
  return box;
}

function makePanel(items: Clickable[], ms: number): HTMLElement {
  const panel = document.createElement('div');
  panel.style.cssText = `
    position: fixed; right: 12px; bottom: 12px; padding: 8px 10px;
    font: 12px/1.5 ui-monospace, Menlo, monospace; color: #f8fafc;
    background: rgba(15, 23, 42, 0.88); border-radius: 6px;`;

  const line = (text: string, color?: string) => {
    const row = document.createElement('div');
    if (color) {
      const swatch = document.createElement('span');
      swatch.style.cssText = `display: inline-block; width: 9px; height: 9px; margin-right: 6px; background: ${color};`;
      row.append(swatch);
    }
    row.append(text);
    panel.append(row);
  };

  line(`yukio · ${items.length} clickables · ${ms.toFixed(0)} ms`);
  for (const [source, color] of Object.entries(SOURCE_COLORS) as [DetectionSource, string][]) {
    line(`${source.padEnd(8)} ${items.filter((item) => item.source === source).length}`, color);
  }
  line('Alt+Shift+D to hide');
  return panel;
}
