import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const base = process.env.VITE_BASE || '/'

const staticDirIndex = {
  name: 'static-dir-index',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url === base + 'analiz' || req.url === base + 'analiz/') {
        req.url = base + 'analiz/index.html'
      }
      next()
    })
  }
}

export default defineConfig({
  base,
  plugins: [vue(), staticDirIndex]
})
