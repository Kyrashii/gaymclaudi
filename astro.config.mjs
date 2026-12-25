import { defineConfig } from 'astro/config';
import scopeCss from './tools/scope-css.mjs';

export default defineConfig({
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  devToolbar: { enabled: false },
  vite: { css: { postcss: { plugins: [scopeCss()] } }, build: { assetsInlineLimit: 0, target: 'es2022' } },
});
