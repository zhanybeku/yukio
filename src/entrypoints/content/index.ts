import { createDebugOverlay } from '@/lib/overlay/debug-overlay';
import './style.css';

export default defineContentScript({
  matches: ['https://mail.google.com/*'],
  main(ctx) {
    const overlay = createDebugOverlay();

    // Alt+Shift+D toggles the detection overlay. Match on `code`, not `key`
    ctx.addEventListener(
      window,
      'keydown',
      (event) => {
        if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyD') {
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) overlay.toggle();
        }
      },
      { capture: true },
    );
    ctx.onInvalidated(() => overlay.hide());

    console.log('[yukio] content script loaded — Alt+Shift+D toggles the detection overlay');
  },
});
