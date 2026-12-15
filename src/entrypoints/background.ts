export default defineBackground(() => {
  console.log('[yukio] background started', { id: browser.runtime.id });
});
