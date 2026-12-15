import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// BASE_PATH permite publicar em subpasta (ex.: GitHub Pages em /selfENEM/).
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // registrado em src/main.tsx para recarregar ao atualizar
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'selfENEM',
        short_name: 'selfENEM',
        description: 'Estude para o ENEM de graça: rotina, questões de provas anteriores e videoaulas.',
        lang: 'pt-BR',
        theme_color: '#15171c',
        background_color: '#f5f6f8',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        globIgnores: ['inep/**', 'data/**'],
        navigateFallbackDenylist: [/privacidade\.html$/],
        runtimeCaching: [
          {
            // questões e índices de vídeos: usa a cópia salva e atualiza em segundo plano
            urlPattern: ({ url }) => url.pathname.includes('/data/') || url.hostname === 'api.enem.dev',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'dados', expiration: { maxEntries: 200 } },
          },
          {
            urlPattern: ({ url }) => url.hostname === 'enem.dev' || url.hostname === 'i.ytimg.com',
            handler: 'CacheFirst',
            options: { cacheName: 'imagens', expiration: { maxEntries: 500, maxAgeSeconds: 60 * 60 * 24 * 60 } },
          },
        ],
      },
    }),
  ],
})
