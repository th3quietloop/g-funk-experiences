import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { database, museumAPI } from '../server.mjs'
import { readFileSync, existsSync } from 'node:fs'

async function museum(t) {
  const db = database(':memory:')
  const server = createServer(museumAPI(db))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    server.close()
    db.close()
  })
  const url = 'http://127.0.0.1:' + server.address().port + '/api/museum'
  const key = randomUUID()
  const request = (data, headers = {}) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ key, ...data }),
    })
  async function send(action, data = {}, status = 200) {
    const res = await request({ action, ...data })
    assert.equal(res.status, status)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    return res.json()
  }
  return { db, request, send }
}

test('New installations have no votes or submissions', async (t) => {
  const { send } = await museum(t)
  assert.deepEqual(await send('read'), {
    counts: [0, 0, 0],
    vote: -1,
    joined: false,
    pending: 0,
    memories: [],
  })
})

test('Changing a ballot moves a single vote, with no double counting', async (t) => {
  const { send } = await museum(t)
  await send('vote', { choice: 1 })
  await send('vote', { choice: 1 })
  await send('vote', { choice: 0, key: randomUUID() })
  const result = await send('vote', { choice: 2 })
  assert.deepEqual(result.counts, [1, 0, 1])
  assert.equal(result.vote, 2)
  await send('vote', { choice: 3 }, 400)
})

const story = { city: 'Carson', story: 'I heard it on the radio.', region: 0 }
test('Memories require review and share only approved fields', async (t) => {
  const { db, send } = await museum(t)
  const other = randomUUID()
  const sent = await send('memory', { ...story, approved: 1 })
  assert.equal(sent.pending, 1)
  const hidden = await send('read', { key: other })
  assert.equal(hidden.pending, 0)
  assert.deepEqual(hidden.memories, [])
  db.exec('UPDATE memories SET approved=1 WHERE id=1')
  assert.deepEqual((await send('read', { key: other })).memories, [{ ...story, name: 'Anonymous' }])
  assert.equal((await send('read')).pending, 0)
})
test('Reject empty, invalid or excessive submissions', async (t) => {
  const { send } = await museum(t)
  for (const error of [{ region: 6 }, { city: '  ' }, { story: '' }, { story: 'x'.repeat(261) }])
    await send('memory', { ...story, ...error }, 400)
  for (let n = 0; n < 5; n++) await send('memory', story)
  await send('memory', story, 400)
})
test('Updates require opt-in, keep addresses private and can be withdrawn', async (t) => {
  const { db, send } = await museum(t)
  const signup = { email: 'listener@example.com', phone: '5555555555' }
  await send('join', signup, 400)
  await send('join', { ...signup, consent: true }, 400)
  const response = await send('join', { ...signup, consent: true, sms: true })
  assert.equal(response.joined, true)
  assert.ok(!JSON.stringify(response).includes('listener'))
  assert.equal((await send('read', { key: randomUUID() })).joined, false)
  assert.equal((await send('leave')).joined, false)
  assert.equal(db.prepare('SELECT count(*) AS n FROM signup').get().n, 0)
})
test('Clearing data removes this visitor’s memories, votes and requests only', async (t) => {
  const { db, send } = await museum(t)
  await send('vote', { choice: 1, key: randomUUID() })
  await send('vote', { choice: 2 })
  await send('join', { email: 'a@example.com', consent: true })
  await send('memory', story)
  db.exec('UPDATE memories SET approved=1')
  await send('memory', story)
  assert.deepEqual(await send('forget'), {
    counts: [0, 1, 0],
    vote: -1,
    joined: false,
    pending: 0,
    memories: [],
  })
})
test('Invalid inputs and requests from another origin are refused', async (t) => {
  const { send, request } = await museum(t)
  await send('read', { key: 'nonsense' }, 400)
  await send('invalid', {}, 400)
  assert.equal((await request({ action: 'read' }, { Origin: 'https://example.org' })).status, 403)
  assert.equal((await request({ action: 'read' }, { 'Content-Type': 'text/plain' })).status, 405)
})
test('Only the six released song previews are used by the stereo and deck', () => {
  const selections = readFileSync('src/recordings.ts', 'utf8')
  const ids = [...selections.match(/selections = \[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
  assert.equal(new Set(ids).size, 6)
  const entries = JSON.parse(readFileSync('src/previews.json', 'utf8'))
  const waves = JSON.parse(readFileSync('src/envelopes.json', 'utf8'))
  for (const id of ids) {
    const index = entries.findIndex((p) => p.album === id)
    assert.ok(index >= 0)
    assert.ok(waves[index].length === 750)
    assert.ok(existsSync('public/records/' + id + '.webp'))
  }
  for (const path of [
    'public/radio',
    'public/ride/ride.mp3',
    'public/ride/pads.mp3',
    'public/garage/tape.webp',
    'public/garage/phone-tape.webp',
  ]) {
    assert.equal(existsSync(path), false)
  }
})
