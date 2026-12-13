import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { current, drumPress, length, sceneTime, stops } from '../src/ride/story.ts'

function nodes(name) {
  const binary = gunzipSync(readFileSync(`public/ride/${name}.bin`))
  assert.equal(binary.toString('ascii', 0, 4), 'glTF')
  assert.equal(binary.readUInt32LE(4), 2)
  assert.equal(binary.readUInt32LE(8), binary.length)
  const scene = JSON.parse(binary.toString('utf8', 20, 20 + binary.readUInt32LE(12)))
  for (const item of [...scene.buffers, ...(scene.images ?? [])]) {
    assert.equal(item.uri, undefined, 'The offline edition needs self-contained models')
  }
  return scene.nodes.map((node) => node.name)
}

test('The six menu destinations, timeline and reduced motion stills agree', () => {
  const html = readFileSync('ride.html', 'utf8')
  assert.equal(stops.length, 6)
  assert.equal(html.match(/<section /g).length, stops.length)
  assert.equal(Number(html.match(/type="range".*?max="(\d+)"/)[1]), length)
  stops.forEach(({ time, start }, i) => {
    assert.equal(current(time), i)
    assert.equal(current(start), i)
    assert.equal(current(start - 0.01), Math.max(0, i - 1))
    assert.equal(readFileSync(`public/ride/still-${i}.webp`).toString('ascii', 8, 12), 'WEBP')
  })
  for (let tick = 0; tick <= length * 10; tick++) {
    const t = tick / 10
    assert.equal(sceneTime(t, false), t)
    assert.equal(sceneTime(t, true), stops[current(t)].time)
  }
})

test('The album replaces the replica tape, with the car and wheel still separate', () => {
  assert.ok(nodes('coupe').includes('coupe'))
  assert.ok(nodes('wire-wheel').includes('Hub'))
  assert.ok(existsSync('public/ride/chronic.webp'))
  assert.equal(existsSync('public/ride/tape.bin'), false)
})

test('The ride keeps all six scenes on the page without calls to action', () => {
  const html = readFileSync('ride.html', 'utf8')
  assert.doesNotMatch(html, /<a\b|data-museum|pad-grid|Tap the pads/i)
  const scenes = [...html.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/g)]
  assert.equal(scenes.length, 6)
  for (const [, scene] of scenes) assert.doesNotMatch(scene, /<(button|input|form)\b/)
  assert.match(html, /id="run" aria-label="Play the ride"/)
  assert.ok(stops.every((stop) => !('link' in stop)))
})

test('The four visual drum keys follow scene time during scrubbing', () => {
  const pads = nodes('sampler').filter((name) => name.startsWith('Pad_'))
  assert.equal(pads.length, 16)
  for (let i = 0; i < 4; i++) assert.ok(pads.includes('Pad_' + i))
  assert.equal(drumPress(29.99, 0), 0)
  assert.equal(drumPress(30, 0), 1)
  assert.equal(drumPress(30.63, 1), 0)
  assert.equal(drumPress(30.64, 1), 1)
  assert.equal(drumPress(32.97, 0), 0)
  assert.equal(drumPress(33.01, 0), 1)
  assert.equal(drumPress(37.2, 2), 0)
  assert.equal(drumPress(37.2, 3), 1)
  assert.equal(drumPress(39.71, 1), 1)
  assert.equal(drumPress(40, 2), 0)
})
