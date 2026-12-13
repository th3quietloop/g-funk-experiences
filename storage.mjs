// Each function invocation uses a unique directory, never the local museum DB.
// Compare ETags when saving so two visitors cannot overwrite one another.
import { get, put, BlobPreconditionFailedError } from '@vercel/blob'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { database } from './server.mjs'

const file = 'museum.sqlite'
const blob = 'community/' + file
export async function withCommunity(work, store = { get, put }) {
  for (let attempt = 0; ; attempt++) {
    // Compressed responses can carry a weak HTTP ETag, which Blob won't
    // accept for ifMatch. Request the original representation for its write tag.
    const snapshot = await store.get(blob, {
      access: 'private',
      useCache: false,
      headers: { 'accept-encoding': 'identity' },
    })
    const dir = mkdtempSync(join(tmpdir(), 'g-funk-'))
    try {
      const path = join(dir, file)
      if (snapshot) {
        if (!snapshot.blob.etag || !snapshot.stream) throw Error('Missing snapshot metadata')
        writeFileSync(path, Buffer.from(await new Response(snapshot.stream).arrayBuffer()), { mode: 0o600 })
      }
      const db = database(dir)
      let result, changed
      try {
        db.exec('PRAGMA secure_delete = ON')
        result = work(db)
        changed = db.prepare('SELECT total_changes() AS n').get().n > 0
      } finally {
        db.close()
      }
      if (!changed) return result
      try {
        await store.put(blob, readFileSync(path), {
          access: 'private',
          addRandomSuffix: false,
          contentType: 'application/octet-stream',
          ...(snapshot ? { ifMatch: snapshot.blob.etag.replace(/^W\//, '') } : { allowOverwrite: false }),
        })
        return result
      } catch (err) {
        // Only retry a definite write conflict. Never repeat an ambiguous append.
        if (
          attempt >= 4 ||
          !(err instanceof BlobPreconditionFailedError || (!snapshot && /already exists/i.test(err.message)))
        )
          throw err
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
    await delay(20 * (attempt + 1) + Math.random() * 40)
  }
}
