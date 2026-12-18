import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { SITE_URL } from './src/core/config/site';

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'ignore',
  build: {
    assets: '_astro',
    inlineStylesheets: 'never',
  },
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [react()],
});
