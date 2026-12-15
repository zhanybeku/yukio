import './style.css';

export default defineContentScript({
  matches: ['https://mail.google.com/*'],
  main() {
    console.log('[yukio] content script loaded');
  },
});
