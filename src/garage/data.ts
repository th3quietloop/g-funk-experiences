import { selections } from '../recordings'
export const crate = selections.slice(0, 4)
export const tracks = selections
export const paints = [
  ['Candy red', '#b10913', '#57010a'],
  ['Biscayne blue', '#175390', '#0c264e'],
  ['Malachite', '#06604c', '#032f23'],
  ['Plum', '#673184', '#230739'],
  ['Pearl', '#ffefd8', '#c2a673'],
  ['Onyx', '#141418', '#090912'],
]
export const places = [
  { name: 'Custom shop', city: 'Long Beach', image: 'bay', scene: 3 },
  { name: 'Record store', city: 'Carson', image: 'shop', scene: 4 },
  { name: 'Waterfront', city: 'Long Beach', image: 'sunset', scene: 0 },
]
export const skies = ['sunset', 'day', 'night']
export const lighting = ['Sunset', 'Morning', 'Blue hour']
export const stances = ['Low', 'Cruise', 'Lifted', 'Nose up']
export type View = 'orbit' | 'driver' | 'backseat' | 'record' | 'trunk' | 'mpc' | 'wheel' | 'dice'
export type Tool = 'Places' | 'Settings' | 'Stereo'
export type Settings = {
  view: View
  album: number
  paint: number
  light: number
  stance: number
  track: number
  playing: boolean
  hop: number
  reset: number
  side: number
  exposure: number
  headlights: boolean
  split: number
  recenter: number
}
export type Spot = { id: string; label: string; x: number; y: number }
