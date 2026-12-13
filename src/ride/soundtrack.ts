// The audio player on https://www.warreng.com/test serves this album recording.
// Private offline builds supply the same recording inline, without a network request.
const regulate =
  'https://static1.squarespace.com/static/5571dd11e4b0ac340eafca67/t/559312b7e4b0be53ba2984d7/1433707049615/01+Regulate.mp3'

export function rideSoundtrack(
  audio: HTMLAudioElement,
  mute: HTMLButtonElement,
  notice: HTMLElement,
  onPause: () => void,
  onUnavailable: () => void,
) {
  let active = false
  let started = false
  let pausedScene = -1
  let offset = 0
  let attempt = 0
  let timer = 0

  function update() {
    mute.hidden = !active
    mute.querySelector('use')!.setAttribute('href', audio.muted ? '#muted' : '#audible')
    const label = (audio.muted ? 'Unmute' : 'Mute') + ' Regulate'
    mute.setAttribute('aria-label', label)
    mute.title = label + ' · Warren g & Nate Dogg'
  }
  mute.onclick = () => {
    audio.muted = !audio.muted
    update()
  }
  function clearNotice() {
    clearTimeout(timer)
    notice.textContent = ''
  }
  function pause(scene: number) {
    if (!active) return
    active = false
    attempt++
    pausedScene = scene
    clearNotice()
    audio.pause()
    update()
  }
  function unavailable() {
    if (!active) return
    pause(-1)
    if (started) {
      onPause()
      notice.textContent = 'Music interrupted. Press Play to resume.'
    } else {
      onUnavailable()
      notice.textContent = 'Music unavailable. Press Pause, then Play to retry.'
    }
    timer = window.setTimeout(clearNotice, 4000)
  }
  audio.onerror = unavailable
  audio.onplaying = () => {
    if (active) started = true
  }
  audio.onpause = () => {
    // Only handle a pause initiated outside the page, for example on the lock screen.
    if (active && audio.paused && !audio.ended && !audio.error) onPause()
  }
  audio.onended = () => {
    if (active && audio.ended) onPause()
  }

  function play(scene: number) {
    const request = ++attempt
    clearNotice()
    active = true
    started = false
    if (!audio.src || audio.error) {
      const media = (window as Window & { rideMedia?: Record<string, string> }).rideMedia
      audio.src = media?.['regulate.mp3'] ?? regulate
    }
    // After scrolling, a pause and resume should pick up the same beat even
    // though the listener has moved to a different point in the story.
    const resume = !audio.ended && Math.abs(scene - pausedScene) < 0.05
    offset = resume ? scene - audio.currentTime : 0
    if (!resume && (scene || audio.currentTime)) audio.currentTime = scene
    update()
    // Keep this call synchronous with the original tap for mobile Safari.
    void audio.play().catch(() => {
      if (request === attempt) unavailable()
    })
  }
  return {
    play,
    pause,
    get active() {
      return active
    },
    position() {
      return active ? audio.currentTime + offset : undefined
    },
  }
}
