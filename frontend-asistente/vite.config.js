import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      manifest: {
        name: 'Asistente para Lectores',
        short_name: 'AsistenteLectores',
        description: 'Acompañante de lectura impulsado por IA',
        theme_color: '#161e31',
        background_color: '#d0e4f8',
        display: 'standalone',
        icons: [
          {
            src: '/images/Guido_app.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/images/Guido_app.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
});