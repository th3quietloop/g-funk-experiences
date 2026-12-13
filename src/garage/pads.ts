// Row order follows a sampler, with the drum sounds closest to the player.
// These are single instrument hits, independent of the store previews.
export const padKeys = '1234QWERASDFZXCV'
export const padNames = [
  'Glide',
  'Whistle',
  'Bend',
  'High',
  'Keys',
  'Wah',
  'Stab',
  'Chime',
  'Bass',
  'Pop',
  'Slide',
  'Rim',
  'Kick',
  'Clap',
  'Hat',
  'Open',
]
export const padNumber = (i: number) => 13 - Math.floor(i / 4) * 4 + (i % 4)

// Synthesis runs locally on the audio clock. A press schedules just one hit.
export function instrument(ctx: BaseAudioContext) {
  const bus = ctx.createDynamicsCompressor()
  bus.threshold.value = -12
  bus.knee.value = 7
  bus.ratio.value = 6
  bus.attack.value = 0.002
  bus.release.value = 0.1
  bus.connect(ctx.destination)
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.55), ctx.sampleRate)
  const wave = noise.getChannelData(0)
  let seed = 156
  for (let i = 0; i < wave.length; i++) {
    seed = (seed * 16807) % 2147483647
    wave[i] = seed / 1073741824 - 1
  }
  const voices = new Map<string, GainNode>()
  let lastLead = -Infinity,
    lastPitch = 392
  return (index: number, velocity = 1) => {
    const now = ctx.currentTime
    const choke =
      index < 4
        ? 'lead'
        : index < 7
          ? 'keys'
          : index >= 8 && index < 11
            ? 'bass'
            : index >= 14
              ? 'hat'
              : String(index)
    const previous = voices.get(choke)
    previous?.gain.setTargetAtTime(0, now, 0.008)
    const hit = ctx.createGain()
    voices.set(choke, hit)
    hit.gain.value = Math.min(1, Math.max(0.25, velocity))
    hit.connect(bus)
    function envelope(
      source: AudioNode,
      peak: number,
      decay: number,
      attack = 0.003,
      delay = 0,
      dest: AudioNode = hit,
    ) {
      const amp = ctx.createGain()
      const t = now + delay
      amp.gain.setValueAtTime(0, t)
      amp.gain.linearRampToValueAtTime(peak, t + attack)
      amp.gain.exponentialRampToValueAtTime(peak * 0.36, t + decay * 0.55)
      amp.gain.exponentialRampToValueAtTime(0.0001, t + decay)
      source.connect(amp).connect(dest)
    }
    function tone(
      start: number,
      end: number,
      vol: number,
      duration: number,
      type: OscillatorType = 'sine',
      glide = 0.055,
      dest: AudioNode = hit,
      attack = 0.003,
    ) {
      const osc = ctx.createOscillator()
      osc.type = type
      osc.frequency.setValueAtTime(start, now)
      osc.frequency.exponentialRampToValueAtTime(end, now + glide)
      envelope(osc, vol, duration, attack, 0, dest)
      osc.start(now)
      osc.stop(now + duration + 0.01)
      return osc
    }
    function filter(type: BiquadFilterType, from: number, to: number, time: number, q: number) {
      const fx = ctx.createBiquadFilter()
      fx.type = type
      fx.frequency.setValueAtTime(from, now)
      fx.frequency.exponentialRampToValueAtTime(to, now + time)
      fx.Q.value = q
      fx.connect(hit)
      return fx
    }
    function hiss(freq: number, volume: number, length: number, offset = 0, high = false) {
      const sample = ctx.createBufferSource()
      sample.buffer = noise
      const eq = filter(high ? 'highpass' : 'bandpass', freq, freq, 0.01, high ? 0.65 : 1)
      envelope(sample, volume, length, 0.001, offset, eq)
      sample.start(now + offset, offset * 1.7)
      sample.stop(now + offset + length + 0.002)
    }
    if (index < 4) {
      const pitch = [392, 466.16, 523.25, 783.99][index]
      const from = now - lastLead < 0.6 ? lastPitch : pitch * [0.667, 0.89, 1.335, 0.75][index]
      const osc = tone(from, pitch, 0.24, 0.76, 'sine', 0.086, hit, 0.012)
      tone(from * 2, pitch * 2, 0.054, 0.59, 'triangle', 0.086)
      const lfo = ctx.createOscillator(),
        depth = ctx.createGain()
      lfo.frequency.value = 5.35
      depth.gain.setValueAtTime(0, now)
      depth.gain.linearRampToValueAtTime(16, now + 0.31)
      lfo.connect(depth).connect(osc.detune)
      lfo.start(now)
      lfo.stop(now + 0.78)
      lastLead = now
      lastPitch = pitch
    } else if (index <= 6) {
      const notes = [
        [196, 233.08, 293.66, 349.23],
        [174.61, 220, 261.63, 329.63],
        [233.08, 293.66, 349.23, 440],
      ][index - 4]
      const fx = index === 5 ? filter('bandpass', 530, 2200, 0.19, 3.1) : hit
      if (index === 5) (fx as BiquadFilterNode).frequency.exponentialRampToValueAtTime(480, now + 0.48)
      for (const f of notes) {
        tone(
          f,
          f,
          index === 5 ? 0.18 : 0.1,
          index === 6 ? 0.29 : 0.93,
          index === 5 ? 'sawtooth' : 'triangle',
          0.01,
          fx,
          0.008,
        )
        tone(f * 2.003, f * 2, 0.033, 0.28, 'sine', 0.14, fx)
      }
    } else if (index === 7) {
      for (const ratio of [1, 2.01, 3.98, 5.38])
        tone(587.33 * ratio, 587.33 * ratio, 0.19 / ratio, 1.2 / Math.sqrt(ratio))
    } else if (index <= 10) {
      const f = [49, 98, 73.42][index - 8]
      const start = [56, 121, 98][index - 8]
      const glide = index === 10 ? 0.16 : 0.036
      const fx = filter('lowpass', index === 9 ? 2550 : 760, 150, 0.21, 2.1)
      tone(start, f, 0.42, 0.61, 'sine', glide)
      tone(start * 2, f * 2, 0.27, 0.49, 'sawtooth', glide, fx)
      tone(start * 3, f * 3, 0.073, 0.39, 'triangle', glide)
    } else if (index === 11) {
      tone(535, 464, 0.2, 0.084)
      tone(1370, 1120, 0.11, 0.055, 'triangle')
      hiss(2250, 0.17, 0.053)
    } else if (index === 12) {
      tone(172, 47, 0.73, 0.365, 'sine', 0.069)
      tone(178, 91, 0.175, 0.135, 'triangle', 0.055)
      hiss(3030, 0.18, 0.023)
    } else if (index === 13) {
      for (const offset of [0, 0.011, 0.022]) hiss(1250, 0.54, 0.032, offset)
      hiss(1880, 0.41, 0.25, 0.033)
      tone(220, 166, 0.13, 0.102)
    } else {
      const length = index === 14 ? 0.087 : 0.475
      hiss(6520, 0.22, length, 0, true)
      const metal = filter('highpass', 5730, 5730, 0.01, 0.74)
      for (const f of [423, 621, 782, 914, 1197]) tone(f, f, 0.036, length, 'square', 0.01, metal)
    }
  }
}
