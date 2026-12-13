// Animation time is independent of the optional record previews.
export const length = 50
export const stops = [
  { name: 'Low & slow', time: 0, start: 0 },
  { name: 'Out of tapes', time: 8.6, start: 5.4 },
  { name: 'The Chronic', time: 16, start: 12.5 },
  { name: 'The first loop', time: 25.4, start: 21.2 },
  { name: 'The beat', time: 34, start: 30 },
  { name: 'Ride on', time: 46, start: 40.1 },
]
export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const ease = (a: number, b: number, t: number) => {
  const p = clamp((t - a) / (b - a))
  return p * p * (3 - 2 * p)
}
export const current = (time: number) => stops.reduce((i, stop, j) => (time >= stop.start ? j : i), 0)
export const sceneTime = (time: number, reduced: boolean) => (reduced ? stops[current(time)].time : time)
// Model the four drum keys from the scene time, including swing.
const kicks = [
  [0, 6, 10, 15],
  [0, 3, 8, 11],
]
export function drumPress(t: number, pad: number) {
  if (t < 30 || t >= 40 || pad > 3) return 0
  const bar = Math.floor(t / 2.5)
  const beat = (t - bar * 2.5 - (pad === 1 ? 0.009 : 0)) / 0.625
  let tick = Math.floor(beat * 4)
  if (tick % 2 && beat < tick / 4 + 0.047) tick--
  const open = tick === 14 && bar === 14
  const hit =
    (pad === 0 && kicks[bar % 2].includes(tick)) ||
    (pad === 1 && (tick === 4 || tick === 12 || (bar === 15 && tick >= 14))) ||
    (pad === 2 && !open && (tick % 2 === 0 || tick === 7)) ||
    (pad === 3 && open)
  if (!hit) return 0
  return 1 - ease(0.035, 0.13, (beat - tick / 4 - 0.047 * (tick % 2)) * 0.625)
}
export const asset = (name: string): string => {
  const bundle = (window as Window & { rideMedia?: Record<string, string> }).rideMedia
  return bundle ? bundle[name] : '/ride/' + name
}
