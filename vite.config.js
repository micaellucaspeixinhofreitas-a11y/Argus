import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
  // previa.html: página isolada onde rodam os componentes originais da biblioteca
  build: { rolldownOptions: { input: ['index.html', 'previa.html'] } },
  preview: { proxy: { '/api': { target: `http://localhost:${process.env.API_PORT || 3001}`, changeOrigin: false, xfwd: true } } },
  server: {
    proxy: { '/api': { target: `http://localhost:${process.env.API_PORT || 3001}`, changeOrigin: false, xfwd: true } },
  },
})
