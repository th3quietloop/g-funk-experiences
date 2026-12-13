// An exclusive transport shared by all audio in the museum.
type Owner = 'radio' | 'lab' | 'tape' | 'sample' | 'album'
let owner: Owner | undefined
let stop: () => void = () => {}
export function takeAudio(who: Owner, pause: () => void) {
  if (owner !== who) stop()
  owner = who
  stop = pause
}
export function releaseAudio(who: Owner) {
  if (owner === who) {
    owner = undefined
    stop = () => {}
  }
}
