import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  base: '/hotcook-planner/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'ホットクック献立プランナー',
        short_name: 'ホットクック献立',
        description: 'ホットクックの献立と買い物リストを管理するアプリ',
        theme_color: '#1F3A3D',
        background_color: '#EFF1E6',
        display: 'standalone',
        start_url: '/hotcook-planner/',
        scope: '/hotcook-planner/',
        icons: [
          { src: 'icon.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
    }),
  ],
})
