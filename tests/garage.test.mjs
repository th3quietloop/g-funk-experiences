import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crest, hold, landing, liftAt } from '../src/garage/journey.ts'
import { padNames, padNumber, padKeys } from '../src/garage/pads.ts'

test('The car holds the same pose through the scenery crossfade and settles back to its stance', () => {
  assert.equal(liftAt(0), 0)
  for (let t = 1; t < crest; t++) assert.ok(liftAt(t) > liftAt(t - 1))
  for (let t = crest; t <= crest + hold; t++) assert.equal(liftAt(t), 1)
  for (let t = crest + hold; t < landing; t++) assert.ok(liftAt(t) >= 0 && liftAt(t) <= 1)
  assert.equal(liftAt(landing), 0)
  assert.equal(liftAt(landing + 100), 0)
})

test('Sixteen sampler keys have distinct sounds and shortcuts, numbered up from the bottom row', () => {
  assert.equal(new Set(padKeys).size, 16)
  assert.equal(new Set(padNames).size, 16)
  assert.deepEqual(
    padNames.map((_, i) => padNumber(i)),
    [13, 14, 15, 16, 9, 10, 11, 12, 5, 6, 7, 8, 1, 2, 3, 4],
  )
  assert.equal(padNames[padKeys.indexOf('Z')], 'Kick')
  assert.equal(padNames[padKeys.indexOf('X')], 'Clap')
})
