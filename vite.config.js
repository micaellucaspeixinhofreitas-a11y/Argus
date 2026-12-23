import { existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const here = path => fileURLToPath(new URL(path, import.meta.url))
const ORIGINALS = here('./src/library/originals/')
const SHIMS = { 'next/image': 'image', 'next/link': 'link', 'next-themes': 'themes' }

// Componentes originais (src/library/originals/<autor>/…) ficam como o autor escreveu. Aqui os endereços "@/…"
// de cada um apontam para a pasta do próprio autor, e as peças do Next.js apontam para versões mínimas.
function originals() {
  return {
    name: 'argus-originais',
    enforce: 'pre',
    resolveId(id, from) {
      if (!from?.startsWith(ORIGINALS)) return null
      if (SHIMS[id]) return here(`./src/library/shims/${SHIMS[id]}.jsx`)
      if (!id.startsWith('@/')) return null
      const base = `${ORIGINALS}${from.slice(ORIGINALS.length).split('/')[0]}/${id.slice(2)}`
      return ['', '.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts'].map(e => base + e).find(f => existsSync(f) && statSync(f).isFile())
    },
  }
}

export default defineConfig({
  base: '/',
  plugins: [originals(), react(), tailwindcss()],
  // previa.html: página isolada onde rodam os componentes originais da biblioteca
  build: { rolldownOptions: { input: ['index.html', 'previa.html'] } },
  preview: { proxy: { '/api': { target: `http://localhost:${process.env.API_PORT || 3001}`, changeOrigin: false, xfwd: true } } },
  server: {
    proxy: { '/api': { target: `http://localhost:${process.env.API_PORT || 3001}`, changeOrigin: false, xfwd: true } },
  },
})
