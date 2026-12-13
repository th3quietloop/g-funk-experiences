import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { database, museumAPI } from './server.mjs'
function attach(server) {
  const db = database()
  server.middlewares.use(museumAPI(db))
  server.httpServer?.once('close', () => db.close())
}
export default defineConfig({
  optimizeDeps: { include: ['three', 'three/addons/loaders/GLTFLoader.js', 'fflate'] },
  plugins: [react(), { name: 'museum', configureServer: attach, configurePreviewServer: attach }],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.storage/ride/**', '**/*.sqlite*'] } },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: { museum: 'index.html', ride: 'ride.html', garage: 'garage.html' },
      output: {
        // Keep reusable math and geometry separate from the on-demand WebGL renderer.
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
        },
      },
    },
  },
})
