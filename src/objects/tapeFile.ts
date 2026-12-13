import type { Pattern } from '../groove'

export type TapeData = {
  version: 1
  title: string
  ink: number
  sides: (Pattern | null)[]
}

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}
function isPattern(value: unknown): value is Pattern {
  if (!value || typeof value !== 'object') return false
  const { bpm, swing, preset, steps, muted } = value as Partial<Pattern>
  return (
    inRange(bpm, 66, 122) &&
    inRange(swing, 50, 70) &&
    inRange(preset, 0, 2) &&
    Array.isArray(muted) &&
    muted.length === 4 &&
    muted.every((v) => typeof v === 'boolean') &&
    Array.isArray(steps) &&
    steps.length === 4 &&
    steps.every(
      (row) =>
        Array.isArray(row) &&
        row.length <= 16 &&
        new Set(row).size === row.length &&
        row.every((step) => inRange(step, 0, 15)),
    )
  )
}
export function readTape(source: string): TapeData {
  if (source.length > 16384) throw Error('Large file')
  const { version, title, ink, sides } = JSON.parse(source)
  if (
    version !== 1 ||
    typeof title !== 'string' ||
    title.length > 26 ||
    /[\u0000-\u001f]/.test(title) ||
    !inRange(ink, 0, 3) ||
    !Array.isArray(sides) ||
    sides.length !== 2 ||
    !sides.every((s) => s === null || isPattern(s))
  )
    throw Error('Invalid tape')
  const patterns = sides.map((side: Pattern | null) => {
    if (!side) return null
    const { bpm, swing, preset, muted, steps } = side
    return { bpm, swing, preset, muted, steps }
  })
  return { version, title, ink, sides: patterns }
}
