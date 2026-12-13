import { record } from './catalog'
import previews from './previews.json'

// Each title, sleeve, store page and audio excerpt belongs to the same release.
// The first four jackets sit on the convertible's backseat.
export const selections = ['chronic', 'doggystyle', 'regulate', 'safe', 'cali', '2001'].map((id) => {
  const index = previews.findIndex((p) => p.album === id)
  if (index < 0) throw new Error('Missing recording for ' + id)
  const album = record(id)
  return { ...album, preview: previews[index], index }
})
