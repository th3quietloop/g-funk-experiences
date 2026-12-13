import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'
import { BlobPreconditionFailedError } from '@vercel/blob'
import { withCommunity } from '../storage.mjs'
import { processMuseum } from '../server.mjs'

test('Private storage preserves concurrent writes, moderation and visitor deletion', async () => {
  let version = 0
  let bytes
  let conflicts = 0
  const store = {
    async get(path, options) {
      assert.equal(options.access, 'private')
      assert.equal(options.useCache, false)
      assert.equal(options.headers['accept-encoding'], 'identity')
      return bytes ? { blob: { etag: 'W/"' + version + '"' }, stream: new Response(bytes).body } : null
    },
    async put(path, next, options) {
      assert.equal(options.access, 'private')
      if (!version) assert.equal(options.allowOverwrite, false)
      if (version && options.ifMatch !== '"' + version + '"') {
        conflicts++
        throw new BlobPreconditionFailedError()
      }
      version++
      bytes = next
    },
  }
  const a = randomUUID(), b = randomUUID()
  const act = (key, action, params = {}) =>
    withCommunity(db => processMuseum(db, { key, action, ...params }).data, store)
  await act(a, 'read')
  assert.equal(version, 0)
  await act(a, 'vote', { choice: 1 })
  await Promise.all([act(a, 'vote', { choice: 2 }), act(b, 'vote', { choice: 0 })])
  assert.deepEqual((await act(a, 'read')).counts, [1, 0, 1])
  assert.ok(conflicts > 0)
  await act(a, 'memory', { city: 'LA', story: 'Test entry', region: 0 })
  assert.equal((await act(a, 'read')).pending, 1)
  assert.equal((await act(b, 'read')).memories.length, 0)
  await act(a, 'forget')
  const result = await act(a, 'read')
  assert.deepEqual(result.counts, [1, 0, 0])
  assert.equal(result.pending, 0)
})
