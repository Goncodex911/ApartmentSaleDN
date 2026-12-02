import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const NAVY = '#0f2a45'; // Màu nền logo ApartmentDN

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  plugins: [
    react(),
    // Story 9.1: cài app ra màn hình chính + xem kho ngoại tuyến
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt', // Có bản mới → hỏi người dùng (không tự tải lại giữa lúc đang nhập form)
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon-64.png'],
      manifest: {
        name: 'ApartmentDN - Kho Căn Hộ Cho Thuê',
        short_name: 'ApartmentDN',
        description: 'Kho căn hộ cho thuê Đà Nẵng cho CTV và Quản lý',
        lang: 'vi',
        start_url: '/apartments',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: NAVY,
        background_color: NAVY,
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Story 27.3: Service Worker tự viết (src/sw.ts) để nhận thông báo đẩy; cấu hình cache chuyển vào sw.ts
      injectManifest: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'] },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
