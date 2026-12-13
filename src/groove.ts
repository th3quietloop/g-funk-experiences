// The live clock and WAV renderer share the same note events, groove and mix.
export const lanes = ['Drums', 'Bass', 'Whistle', 'Chords']
export type Pattern = { preset: number; bpm: number; swing: number; steps: number[][]; muted: boolean[] }
export const grooves = [
  {
    name: 'Pacific',
    bpm: 94,
    swing: 54,
    root: 33,
    steps: [
      [0, 2, 4, 6, 8, 10, 11, 12, 14],
      [0, 3, 6, 9, 11, 14],
      [3, 8, 10, 13],
      [0, 7, 10],
    ],
  },
  {
    name: 'Sunset',
    bpm: 82,
    swing: 60,
    root: 29,
    steps: [
      [0, 3, 4, 6, 8, 10, 12, 14, 15],
      [0, 6, 7, 10, 13],
      [2, 6, 11],
      [0, 6, 12],
    ],
  },
  {
    name: 'Dayton',
    bpm: 104,
    swing: 56,
    root: 36,
    steps: [
      [0, 2, 4, 5, 8, 9, 10, 12, 14],
      [0, 2, 5, 8, 10, 14],
      [0, 7, 9, 12, 15],
      [2, 5, 11, 14],
    ],
  },
]
export function pattern(i: number): Pattern {
  const { steps, bpm, swing } = grooves[i]
  return { preset: i, steps, bpm, swing, muted: lanes.map(() => false) }
}
type Bus = { ctx: BaseAudioContext; output: GainNode; noise: AudioBuffer }
export function mixer(ctx: BaseAudioContext): Bus {
  const output = ctx.createGain()
  output.gain.value = 0.72
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -8
  limiter.ratio.value = 8
  limiter.attack.value = 0.003
  limiter.release.value = 0.12
  output.connect(limiter).connect(ctx.destination)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate)
  const wave = noise.getChannelData(0)
  let seed = 8127
  for (let i = 0; i < wave.length; i++) {
    seed = (seed * 16807) % 2147483647
    wave[i] = seed / 1073741824 - 1
  }
  return { ctx, output, noise }
}
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
function voice(
  bus: Bus,
  t: number,
  start: number,
  end: number,
  peak: number,
  length: number,
  pan: number,
  type: OscillatorType = 'sine',
  bend = 0.046,
) {
  const { ctx, output } = bus
  const source = ctx.createOscillator(),
    amp = ctx.createGain(),
    mix = ctx.createStereoPanner()
  source.type = type
  source.frequency.setValueAtTime(start, t)
  source.frequency.exponentialRampToValueAtTime(end, t + bend)
  amp.gain.setValueAtTime(0, t)
  amp.gain.linearRampToValueAtTime(peak, t + 0.008)
  amp.gain.exponentialRampToValueAtTime(peak * 0.52, t + length * 0.78)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
  mix.pan.value = pan
  source.connect(amp).connect(mix).connect(output)
  source.start(t)
  source.stop(t + length + 0.005)
}
function hiss({ ctx, noise, output }: Bus, t: number, hp: number, vol: number, duration: number) {
  const n = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    amp = ctx.createGain()
  n.buffer = noise
  filter.type = 'highpass'
  filter.frequency.value = hp
  amp.gain.setValueAtTime(vol, t)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  n.connect(filter).connect(amp).connect(output)
  n.start(t)
  n.stop(t + duration + 0.01)
}
export function stepLength(p: Pattern, n: number) {
  return ((30 / p.bpm) * (n % 2 === 0 ? p.swing : 100 - p.swing)) / 100
}
export function trigger(bus: Bus, t: number, step: number, p: Pattern) {
  const s = step % 16,
    root = grooves[p.preset].root
  const has = (i: number) => !p.muted[i] && p.steps[i].includes(s)
  if (has(0)) {
    if (s === 4 || s === 12) {
      voice(bus, t, 246, 166, 0.48, 0.11, 0)
      for (const delay of [0, 0.009, 0.018]) hiss(bus, t + delay, 1240, 0.32, delay > 0.015 ? 0.235 : 0.065)
    } else if (![2, 7, 9, 14, 15].includes(s)) {
      voice(bus, t, 148, 47, 0.89, 0.205, 0, 'sine', 0.056)
      hiss(bus, t, 1000, 0.15, 0.025)
    }
    hiss(bus, t, 7200, 0.225, s === 14 ? 0.25 : 0.104)
  }
  if (has(1)) {
    const f = hz(root + [0, 0, 7, 12, 0, 10, 0, 7, 12, 0, 7, 10, 0, 5, 7, 10][s])
    voice(bus, t, f * 1.13, f, 0.47, 19 / p.bpm, 0, 'triangle', 0.02)
    voice(bus, t, f * 2, f * 2, 0.15, 0.135, 0)
  }
  if (has(2)) {
    const f = hz(root + 36 + [7, 10, 12, 10, 7, 3, 5, 0, 7, 10, 12, 14, 10, 7, 5, 3][s])
    voice(bus, t, 0.83 * f, f, 0.14, 23 / p.bpm, 0.08)
    voice(bus, t + 22.5 / p.bpm, 0.86 * f, f, 0.044, 0.145, -0.45)
  }
  if (has(3)) {
    for (const [j, offset] of [3, 7, 10, 14].entries()) {
      const f = hz(root + 24 + offset)
      voice(bus, t + j * 0.005, f, f, 0.11, 36 / p.bpm, -0.3 + j * 0.18)
      voice(bus, t + j * 0.005, f * 2.002, f * 2.002, 0.027, 0.13, 0.24)
    }
  }
}
export async function renderWave(p: Pattern, eight: boolean) {
  const seconds = eight ? 8 : (4 * 240) / p.bpm
  const rate = 44100
  const ctx = new OfflineAudioContext(2, Math.round(seconds * rate), rate)
  const bus = mixer(ctx)
  for (let t = 0, i = 0; t < seconds - 0.001; t += stepLength(p, i++)) trigger(bus, t, i, p)
  const result = await ctx.startRendering()
  const bytes = new ArrayBuffer(44 + result.length * 4)
  const out = new DataView(bytes)
  function chars(pos: number, s: string) {
    for (let i = 0; i < s.length; i++) out.setUint8(pos + i, s.charCodeAt(i))
  }
  function u32(pos: number, n: number) {
    out.setUint32(pos, n, true)
  }
  function u16(pos: number, n: number) {
    out.setUint16(pos, n, true)
  }
  chars(0, 'RIFF')
  u32(4, bytes.byteLength - 8)
  chars(8, 'WAVEfmt ')
  u32(16, 16)
  u16(20, 1)
  u16(22, 2)
  u32(24, rate)
  u32(28, rate * 4)
  u16(32, 4)
  u16(34, 16)
  chars(36, 'data')
  u32(40, bytes.byteLength - 44)
  for (let c = 0; c < 2; c++) {
    const wave = result.getChannelData(c)
    for (let i = 0; i < wave.length; i++) {
      const level = wave[i] * Math.min(1, (wave.length - 1 - i) / 330)
      out.setInt16(44 + 4 * i + 2 * c, Math.round(Math.max(-1, Math.min(level, 1)) * 32767), true)
    }
  }
  return new Blob([bytes], { type: 'audio/wav' })
}
