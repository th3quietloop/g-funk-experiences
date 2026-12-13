import envelopes from './envelopes.json'
import { selections } from './recordings'

export const tracks = selections.map(({ artist, cut, preview, index }) => {
  const wave = envelopes[index]
  const peaks = Array.from({ length: 160 }, (_, i) => {
    const first = Math.floor((i * wave.length) / 160)
    return Math.max(...wave.slice(first, Math.floor(((i + 1) * wave.length) / 160)))
  })
  return { name: cut, artist, preview, peaks, duration: 30 }
})
