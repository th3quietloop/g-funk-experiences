import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rideSoundtrack } from '../src/ride/soundtrack.ts'
import { length } from '../src/ride/story.ts'

function playback(t, media) {
  const calls = []
  const audio = {
    currentTime: 0,
    paused: true,
    muted: false,
    async play() {
      this.paused = false
      calls.push(['play', this.currentTime])
    },
    pause() {
      this.paused = true
      calls.push(['pause', this.currentTime])
      this.onpause()
    },
  }
  const button = { setAttribute() {}, querySelector: () => button }
  const notice = {}
  const prior = globalThis.window
  globalThis.window = { rideMedia: media, setTimeout: () => 0 }
  t.after(() => {
    if (prior) globalThis.window = prior
    else delete globalThis.window
  })
  const track = rideSoundtrack(
    audio,
    button,
    notice,
    () => track.pause(0),
    () => calls.push('unavailable'),
  )
  return { audio, button, notice, track, calls }
}

test('Regulate uses native audio on the ride and starts only on Play', (t) => {
  const html = readFileSync('ride.html', 'utf8')
  assert.match(html, /<audio id="recording" preload="none" playsinline/)
  assert.doesNotMatch(html + readFileSync('src/ride/soundtrack.ts', 'utf8'), /youtube|iframe/i)
  const { track, audio, button, calls } = playback(t)
  assert.deepEqual(calls, [])
  track.play(0)
  assert.match(audio.src, /^https:.*Regulate\.mp3$/)
  audio.currentTime = 34
  assert.equal(track.position(), 34)
  button.onclick()
  assert.equal(audio.muted, true)
  assert.equal(audio.paused, false)
  button.onclick()
  audio.currentTime = 50
  assert.equal(track.position(), length)
  track.pause(length)
  track.play(0)
  assert.deepEqual(calls, [
    ['play', 0],
    ['pause', 50],
    ['play', 0],
  ])
})

test('A manual scroll can move the scene back without rewinding or stopping the recording', (t) => {
  const { track, audio, calls } = playback(t)
  track.play(18)
  audio.currentTime = 29
  // While browsing, the visual timeline is independent. Only an explicit
  // pause records the new association between the story and song positions.
  assert.equal(track.active, true)
  assert.deepEqual(calls, [['play', 18]])
  track.pause(8)
  track.play(8)
  assert.equal(audio.currentTime, 29)
  audio.currentTime = 30.5
  assert.equal(track.position(), 9.5)
  track.pause(9.5)
  track.play(42)
  assert.equal(audio.currentTime, 42)
})

test('The private copy plays its local audio, and native pauses update the controls', (t) => {
  const src = 'data:audio/mpeg;base64,AAAA'
  const { track, audio, button } = playback(t, { 'regulate.mp3': src })
  track.play(0)
  assert.equal(audio.src, src)
  audio.paused = true
  audio.onpause()
  assert.equal(track.active, false)
  assert.equal(button.hidden, true)
})

test('An unavailable stream leaves the story usable and can be retried', (t) => {
  const { track, audio, notice, calls } = playback(t)
  track.play(0)
  audio.onerror()
  assert.equal(track.position(), undefined)
  assert.equal(calls.at(-1), 'unavailable')
  assert.match(notice.textContent, /unavailable/)
  track.play(8)
  assert.equal(track.position(), 8)
  assert.equal(notice.textContent, '')
})

test('A stream interrupted mid-song pauses instead of leaving a silent ending', (t) => {
  const { track, audio, notice, calls } = playback(t)
  track.play(0)
  audio.onplaying()
  audio.currentTime = 47.2
  audio.onerror()
  assert.equal(track.active, false)
  assert.deepEqual(calls.at(-1), ['pause', 47.2])
  assert.match(notice.textContent, /resume/)
})
