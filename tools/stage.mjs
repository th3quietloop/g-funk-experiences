// Stage only the runtime files for each Vercel project. Keep local data, source
// archives, renders and the private sharing package out of the public directories.
import { build } from 'vite'
import { siteUrl as url } from './sites.mjs'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const museum = 'g-funk-museum'
const ride = 'g-funk-ride'
const base = '.publish/build'
const json = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n')
await build({
  define: { 'import.meta.env.VITE_RIDE_URL': JSON.stringify(url(ride)) },
  build: { outDir: base, emptyOutDir: true },
})

function stage(name, page, dirs, poster, title) {
  const root = join('.publish', name)
  const dest = join(root, 'public')
  rmSync(dest, { recursive: true, force: true })
  mkdirSync(dest, { recursive: true })
  for (const dir of dirs) cpSync(join(base, dir), join(dest, dir), { recursive: true })
  cpSync(join(base, 'assets'), join(dest, 'assets'), {
    recursive: true,
    filter: (file) => !/\/garage-/.test(file) && !(name === ride ? /\/(museum|FanMap|wheelScene|inter-latin)-/ : /\/ride-/).test(file),
  })
  cpSync(poster, join(dest, 'poster.jpg'))
  const site = url(name)
  const html = readFileSync(join(base, page), 'utf8')
  const description = html.match(/name="description"\s+content="([^"]+)"/)[1]
  writeFileSync(
    join(dest, 'index.html'),
    html.replace(
      '</head>',
      [
        '<link rel="canonical" href="' + site + '">',
        '<meta property="og:url" content="' + site + '">',
        '<meta property="og:type" content="website">',
        '<meta property="og:title" content="' + title + '">',
        '<meta property="og:description" content="' + description + '">',
        '<meta property="og:image" content="' + site + 'poster.jpg">',
        '<meta name="twitter:card" content="summary_large_image">',
        '</head>',
      ].join('\n'),
    ),
  )
  json(join(root, 'vercel.json'), {
    outputDirectory: 'public',
    redirects: [{ source: '/ride.html', destination: name === museum ? url(ride) : '/', permanent: false }],
    headers: [
      {
        source: '/assets/(.*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ],
  })
  return root
}

stage(ride, 'ride.html', ['ride'], 'docs/ride/poster.jpg', 'Low &amp; Slow — g funk Museum')
const root = stage(
  museum,
  'index.html',
  ['art', 'objects', 'portraits', 'records'],
  'docs/v3/poster.jpg',
  'g funk Museum — Slow it down. Turn it up.',
)
const { dependencies } = JSON.parse(readFileSync('package.json', 'utf8'))
json(join(root, 'package.json'), {
  name: museum,
  private: true,
  type: 'module',
  dependencies: { '@vercel/blob': dependencies['@vercel/blob'] },
})
mkdirSync(join(root, 'api'), { recursive: true })
for (const file of ['server.mjs', 'storage.mjs', 'api/museum.mjs']) cpSync(file, join(root, file))
