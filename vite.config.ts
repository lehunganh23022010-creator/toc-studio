import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'toc-cover.jpg'],
      manifest: {
        name: 'Tóc Studio — Book Writing Manager',
        short_name: 'Tóc Studio',
        description: 'Mobile-first PWA for managing book projects with two-way Google Docs sync.',
        theme_color: '#FAF6F0',
        background_color: '#FAF6F0',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,jpg,png,json,woff2}'],
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
  },
});
