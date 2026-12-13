import { selections } from '../recordings'
import previews from '../previews.json'
import { asset } from './story'

const regulate = selections.find(({ id }) => id === 'regulate')!

// A listening break is independent of the animation and the exported film.
export function listeningRoom(
  panel: HTMLDialogElement,
  trigger: HTMLElement,
  pause: () => void,
  redraw: () => void,
) {
  const cuts = [
    {
      artist: 'Dr. Dre & Snoop Doggy Dogg',
      cut: 'Nuthin’ but a “g” Thang',
      preview: previews.find((p) => p.id === 1668461604)!,
    },
    selections[0],
    selections[1],
    regulate,
  ]
  const audio = new Audio()
  audio.preload = 'none'
  const buttons: HTMLButtonElement[] = []
  const notice = panel.querySelector('#notice')!
  let selected = -1
  function sync() {
    buttons.forEach((button, i) => {
      const active = selected === i && !audio.paused
      button.querySelector('use')!.setAttribute('href', active ? '#pause' : '#play')
      button.setAttribute('aria-label', (active ? 'Pause ' : 'Play ') + cuts[i].cut)
    })
  }
  cuts.forEach(({ cut, artist, preview }, i) => {
    const row = document.createElement('div')
    const button = document.createElement('button')
    button.innerHTML = '<svg aria-hidden="true"><use href="#play"/></svg><span><small></small><b></b></span>'
    button.querySelector('small')!.textContent = artist
    button.querySelector('b')!.textContent = cut
    buttons.push(button)
    button.onclick = () => {
      if (i === selected && !audio.paused) return audio.pause()
      if (selected !== i) audio.src = preview.src
      selected = i
      notice.textContent = 'Previews provided courtesy of iTunes'
      void audio.play().catch((error: Error) => {
        if (error.name !== 'AbortError' && selected === i)
          notice.textContent = 'Preview unavailable. Check your connection.'
        sync()
      })
    }
    const link = document.createElement('a')
    link.href = preview.link
    link.target = '_blank'
    link.rel = 'noreferrer'
    const badge = new Image()
    badge.src = asset('itunes.svg')
    badge.alt = 'Get ' + cut + ' on iTunes'
    link.append(badge)
    row.append(button, link)
    panel.querySelector('#cuts')!.append(row)
  })
  audio.onplay = audio.onpause = audio.onended = sync
  sync()
  trigger.onclick = () => {
    pause()
    panel.showModal()
  }
  panel.querySelector<HTMLButtonElement>('#done')!.onclick = () => panel.close()
  panel.onclose = () => {
    audio.pause()
    redraw()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause()
  })
}
