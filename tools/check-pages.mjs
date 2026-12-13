// Serve the actual production build on loopback using an isolated, empty database.
// This check works without a browser, accounts or access to a music provider.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview } from 'vite'

const scratch = await mkdtemp(join(tmpdir(), 'g-funk-check-'))
process.env.GFUNK_DATA_DIR = scratch
let server
try {
  server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
  const base = 'http://127.0.0.1:' + server.httpServer.address().port
  const pages = [
    ['/', 'g funk Museum', '/records/regulate.webp'],
    ['/ride.html', 'Low &amp; Slow', '/ride/coupe.bin'],
    ['/garage.html', 'g funk Garage', '/garage/convertible.bin'],
  ]
  for (const [path, title, media] of pages) {
    const response = await fetch(base + path)
    assert.equal(response.status, 200, path)
    const html = await response.text()
    assert.ok(html.split('<title>')[1]?.split('</title>')[0].includes(title), path + ' title')
    const bundle = html.match(/<script [^>]*src="(\/assets\/[^"]+\.js)"/)?.[1]
    assert.ok(bundle, path + ' built script')
    for (const asset of [bundle, media]) {
      const r = await fetch(base + asset)
      assert.equal(r.status, 200, asset)
      assert.doesNotMatch(r.headers.get('content-type') ?? '', /text\/html/, asset)
      assert.ok((await r.arrayBuffer()).byteLength > 0, asset)
    }
    console.log('OK', path, bundle, media)
  }
  const data = await fetch(base + '/api/museum', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ key: randomUUID(), action: 'read' }),
  })
  assert.equal(data.status, 200)
  const state = await data.json()
  assert.deepEqual(state.counts, [0, 0, 0])
  assert.deepEqual(state.memories, [])
  console.log('OK /api/museum with an empty temporary SQLite database')
} finally {
  await server?.close()
  await rm(scratch, { recursive: true, force: true })
}
