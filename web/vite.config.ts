import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Em desenvolvimento o front chama /api e /hubs no próprio endereço (como em produção, onde o Cloudflare Pages
// repassa para a VM); o Vite leva essas rotas para a API local, inclusive o WebSocket do SignalR.
const apiLocal = process.env.API_PROXY_TARGET ?? 'http://localhost:5180'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': { target: apiLocal, changeOrigin: true },
      '/hubs': { target: apiLocal, changeOrigin: true, ws: true },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
