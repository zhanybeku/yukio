import { defineConfig } from 'wxt';

const icons = {
  16: 'icons/icon_wb16.png',
  32: 'icons/icon_wb32.png',
  48: 'icons/icon_wb48.png',
  128: 'icons/icon_wb128.png',
};

// See https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    icons,
    action: { default_icon: icons },
  },
});
