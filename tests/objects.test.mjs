import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { pattern } from '../src/groove.ts'
import { readTape } from '../src/objects/tapeFile.ts'

const tape = { version: 1, title: 'Long Beach', ink: 2, sides: [pattern(0), pattern(2)] }
const read = (data) => readTape(JSON.stringify(data))
test('A and B retain independent notes, swing, mute states and tempo', () => {
  const value = structuredClone(tape)
  value.sides[0].muted[1] = true
  value.sides[1].swing = 51
  value.sides[1].steps[0] = [1, 5, 12]
  assert.deepEqual(read(value), value)
  value.sides[0] = null
  assert.deepEqual(read(value), value)
})
test('Malformed or oversized imports cannot replace a tape', () => {
  for (const partial of [
    { version: 2 },
    { ink: -1 },
    { ink: 4 },
    { title: 9 },
    { title: 'x'.repeat(27) },
    { sides: [] },
    { sides: [null, null, null] },
  ]) {
    assert.throws(() => read({ ...tape, ...partial }))
  }
  for (const partial of [
    { swing: 71 },
    { bpm: 65 },
    { bpm: 99.2 },
    { preset: 3 },
    { steps: [[], [], [], [-1]] },
    { steps: [[1, 1], [], [], []] },
    { steps: [[], [], [16], []] },
    { steps: [[], []] },
    { muted: [true, true, true, 1] },
  ]) {
    assert.throws(() => read({ ...tape, sides: [null, { ...pattern(1), ...partial }] }))
  }
  assert.throws(() => readTape(' '.repeat(16500) + JSON.stringify(tape)))
  assert.throws(() => readTape('invalid'))
})
test('The 16 shelf selections and four A/B pairs have valid amplitude data and track links', () => {
  const entries = JSON.parse(readFileSync('src/previews.json', 'utf8'))
  const waves = JSON.parse(readFileSync('src/envelopes.json', 'utf8'))
  assert.equal(new Set(entries.filter((e) => e.album).map((e) => e.album)).size, 16)
  assert.equal(entries.length, waves.length)
  assert.equal(entries.length, 21)
  entries.forEach((e, i) => {
    const url = new URL(e.link)
    assert.equal(url.hostname, 'music.apple.com')
    assert.equal(url.searchParams.get('i'), String(e.id))
    assert.equal(new URL(e.src).hostname, 'audio-ssl.itunes.apple.com')
    assert.equal(waves[i].length, 750)
    assert.ok(waves[i].every((n) => Number.isInteger(n) && n > 0 && n <= 100))
    assert.ok(waves[i].some((n) => n < 65) && waves[i].some((n) => n > 85))
  })
})
test('The four editable scenes, seven image layers and live wheel subassemblies ship together', () => {
  for (const file of ['mixtape', 'wire-wheel', 'turntable', 'pressing'])
    assert.ok(statSync('blender/' + file + '.blend').size > 10000)
  for (const file of ['hub', 'cassette', 'deck', 'arm', 'wheel', 'wheel-parts', 'pressing']) {
    assert.equal(readFileSync('public/objects/' + file + '.webp').toString('ascii', 8, 12), 'WEBP')
  }
  const data = readFileSync('public/objects/wire-wheel.glb')
  assert.equal(data.toString('ascii', 0, 4), 'glTF')
  const model = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  for (const piece of ['Hub', 'Lacing', 'Rim', 'Tire', 'Cap', 'Whitewall'])
    assert.ok(model.nodes.some((n) => n.name.startsWith(piece)))
})
