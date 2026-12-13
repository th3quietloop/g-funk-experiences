// The garage is an independent static site. Only the assets used by the viewer
// get copied. Vite's bulk public directory copy is disabled to exclude the museum API,
// storage, other chapters, working files and documentation.
import { build } from 'vite'
import { siteUrl } from '../sites.mjs'
import react from '@vitejs/plugin-react'
import { mkdirSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const root = '.publish/g-funk-garage'
const out = join(root, 'public')
const staging = '.publish/garage-build'
const site = siteUrl('g-funk-garage')
await build({
  configFile: false,
  publicDir: 'public',
  plugins: [react()],
  build: {
    copyPublicDir: false,
    outDir: staging,
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: 'garage.html',
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/three.')) return id.includes('core') ? 'geometry' : 'renderer'
        },
      },
    },
  },
})
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
cpSync(join(staging, 'assets'), join(out, 'assets'), { recursive: true })
for (const asset of [
  'garage',
  'art/itunes.svg',
  ...['wire-wheel.bin', 'mark.webp', 'vinyl.webp'].map((file) => 'ride/' + file),
  ...['chronic', 'doggystyle', 'regulate', 'safe', 'cali', '2001'].map((id) => 'records/' + id + '.webp'),
]) {
  const dest = join(out, asset)
  mkdirSync(dirname(dest), { recursive: true })
  cpSync(join('public', asset), dest, { recursive: true })
}
cpSync('docs/garage/poster.jpg', join(out, 'poster.jpg'))
const html = readFileSync(join(staging, 'garage.html'), 'utf8')
const description = html.match(/name="description"\s+content="([^"]+)"/)[1]
writeFileSync(
  join(out, 'index.html'),
  html.replace(
    '</head>',
    `
    <link rel="canonical" href="${site}">
    <meta property="og:url" content="${site}">
    <meta property="og:type" content="website">
    <meta property="og:title" content="g funk Garage">
    <meta property="og:image" content="${site}poster.jpg">
    <meta property="og:description" content="${description}">
    <meta name="twitter:card" content="summary_large_image">
  </head>`,
  ),
)
writeFileSync(
  join(root, 'vercel.json'),
  JSON.stringify(
    {
      outputDirectory: 'public',
      headers: [
        {
          source: '/assets/(.*)',
          headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
        },
      ],
    },
    null,
    2,
  ) + '\n',
)
