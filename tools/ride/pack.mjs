// Inline fonts, images and geometry for the file:// edition.
// The private copy stays out of both the share ZIP and the staged website.
import { build } from 'esbuild'
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const types = { webp: 'image/webp', bin: 'application/octet-stream', svg: 'image/svg+xml' }
const media = {}
const local = process.argv.includes('--private')
if (local) {
  media['regulate.mp3'] =
    'data:audio/mpeg;base64,' + readFileSync('.storage/ride/regulate.mp3').toString('base64')
}
for (const name of readdirSync('public/ride')) {
  const mime = types[name.split('.').at(-1)]
  if (mime) media[name] = 'data:' + mime + ';base64,' + readFileSync('public/ride/' + name).toString('base64')
}
const built = await build({
  bundle: true,
  entryPoints: ['src/ride/main.ts'],
  minify: true,
  loader: { '.woff2': 'dataurl', '.woff': 'dataurl' },
  target: 'es2022',
  format: 'iife',
  outdir: 'dist-offline',
  write: false,
  legalComments: 'inline',
})
const script = built.outputFiles.find((f) => f.path.endsWith('.js')).text
const css = built.outputFiles.find((f) => f.path.endsWith('.css')).text
let html = readFileSync('ride.html', 'utf8')
  .replace(/(src|href)="\/ride\/([^"]+)"/g, (_, attribute, name) => attribute + '="' + media[name] + '"')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    '  <script type="module" src="/src/ride/main.ts"></script>',
    () =>
      '<script>window.rideMedia=' +
      JSON.stringify(media) +
      ';<\/script>\n<script>' +
      script.replaceAll('</script', '<\\/script') +
      '<\/script>',
  )
const licenses = [
  'three/LICENSE',
  'fflate/LICENSE',
  '@fontsource/anton/LICENSE',
  '@fontsource/ibm-plex-mono/LICENSE',
]
for (const item of licenses)
  html +=
    '\n<!-- ' + item + '\n' + readFileSync('node_modules/' + item, 'utf8').replaceAll('--', '–') + ' -->'
const folder = local ? '.storage/ride' : 'share'
mkdirSync(folder, { recursive: true })
writeFileSync(folder + '/Low-and-Slow.html', html)
console.log(folder + '/Low-and-Slow.html', (html.length / 1024 / 1024).toFixed(2), 'MB')
