// The location changes while the hydraulic cylinders hold the chassis up.
// Sample the same pose on both sides of the change, even on slow devices.
export const crest = 285
export const hold = 175
export const landing = crest + hold + 575

export function liftAt(ms: number) {
  if (ms <= 0 || ms >= landing) return 0
  if (ms < crest) return Math.sin((0.5 * Math.PI * ms) / crest) ** 1.44
  if (ms < crest + hold) return 1
  const t = (ms - crest - hold) / 575
  if (t < 0.49) return Math.cos((t / 0.49) * Math.PI * 0.5) ** 1.4
  return 0.155 * Math.sin((Math.PI * (t - 0.49)) / 0.51) ** 2
}
