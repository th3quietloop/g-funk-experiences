import { instrument } from './pads'
import { tracks } from './data'
import envelopes from '../envelopes.json'

export function stereo(onEnded: () => void, onError: (msg: string) => void) {
  const player = new Audio()
  player.preload = 'none'
  player.volume = 0.74
  player.onended = onEnded
  let token = 0
  let context: AudioContext | undefined
  let pads: ReturnType<typeof instrument> | undefined
  function pressPad(index: number, velocity: number) {
    try {
      const ctx = (context ??= new AudioContext({ latencyHint: 'interactive' }))
      if (ctx.state !== 'running')
        void ctx.resume().catch(() => onError('Audio unavailable. Try another tap.'))
      pads ??= instrument(ctx)
      pads(index, velocity)
    } catch {
      onError('Pad audio unavailable.')
    }
  }
  function dispose() {
    stop()
    player.onended = null
    if (context) void context.close()
  }
  function stop() {
    ++token
    player.pause()
  }
  function play(track: number, restart: boolean) {
    const src = tracks[track].preview.src
    const version = ++token
    if (player.src !== src) player.src = src
    else if (restart || player.ended) player.currentTime = 0
    void player.play().catch(() => {
      if (version !== token) return
      onEnded()
      onError('Preview unavailable. Choose another record.')
    })
  }
  // A short two-tone car horn, independent of the stereo.
  async function horn() {
    try {
      const ctx = (context ??= new AudioContext())
      await ctx.resume()
      for (const hz of [349.23, 440]) {
        const tone = ctx.createOscillator(),
          level = ctx.createGain(),
          filter = ctx.createBiquadFilter()
        tone.type = 'sawtooth'
        tone.frequency.value = hz
        filter.frequency.value = 1590
        const t = ctx.currentTime
        level.gain.setValueAtTime(0, t)
        level.gain.linearRampToValueAtTime(0.092, t + 0.025)
        level.gain.setValueAtTime(0.085, t + 0.239)
        level.gain.exponentialRampToValueAtTime(0.0001, t + 0.44)
        tone.connect(filter).connect(level).connect(ctx.destination)
        tone.start()
        tone.stop(t + 0.46)
      }
    } catch {
      onError('Horn unavailable.')
    }
  }
  function level(track: number) {
    if (player.paused || !Number.isFinite(player.duration) || player.readyState < 3) return 0
    const peaks = envelopes[tracks[track].index]
    return (peaks[Math.floor((peaks.length * player.currentTime) / player.duration)] ?? 0) / 100
  }
  return { stop, play, horn, level, pressPad, dispose }
}
