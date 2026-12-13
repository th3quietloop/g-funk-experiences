import '@fontsource/anton/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import './ride.css'
import { asset, clamp, current, ease, length, sceneTime, stops } from './story'
import { rig } from './world'
import { listeningRoom } from './listening'
import { rideSoundtrack } from './soundtrack'
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!
const ride = $('#ride'),
  menu = $<HTMLDialogElement>('#navigation'),
  canvas = $<HTMLCanvasElement>('#scene')
const layers = Array.from(document.querySelectorAll<HTMLElement>('#chapters section'))
const photos = Array.from(document.querySelectorAll<HTMLElement>('.paper > *'))
const play = $('#run'),
  seek = $<HTMLInputElement>('#line input'),
  listening = $<HTMLDialogElement>('#listening')
const backup = $('#backup'),
  motion = matchMedia('(prefers-reduced-motion: reduce)')
const pos = () => clamp(window.scrollY / Math.max(1, $('#road').offsetHeight - innerHeight)) * length
let time = pos(),
  goal = time,
  playing = false,
  reduced = motion.matches,
  ready = false,
  last = -1,
  frame = 0
let ambient = 0,
  offset = 0
let before = performance.now(),
  x = 0,
  y = 0,
  targetX = 0,
  targetY = 0,
  ended = false
let start = 0,
  duration = 0,
  origin = 0,
  scrollFrom = 0
let world: Awaited<ReturnType<typeof rig>> = null
const ticker = $('#line i'),
  remaining = $('#run span'),
  numberLabel = $('#number'),
  shadow = $('.shade')
const finalScene = stops.length - 1
const stage = $('#stage')
const soundtrack = rideSoundtrack(
  $<HTMLAudioElement>('#recording'),
  $<HTMLButtonElement>('#mute'),
  $('#status'),
  stop,
  () => {
    start = performance.now() - time * 1000
    state()
    invalidate()
  },
)

const media = (v: string) => v.padStart(2, '0')
function icon(sel: string, name: string) {
  document.querySelector(sel + ' use')!.setAttribute('href', '#' + name)
}
function drawTimeline(w: number, h: number) {
  ticker.style.transform = 'scaleX(' + time / length + ')'
  seek.value = String(time)
  const countdown = '0:' + media(String(time >= length - 0.009 ? 0 : Math.ceil(length - time)))
  if (remaining.textContent !== countdown) remaining.textContent = countdown
  const t = sceneTime(time, reduced),
    i = current(t)
  if (last !== i) {
    last = i
    ride.dataset.stop = String(i)
    numberLabel.textContent = media(String(i + 1)) + ' / ' + media(String(stops.length))
    $('#back').inert = i === 0
    $('#next').hidden = i === finalScene
    document.querySelectorAll('.jumps button').forEach((el, j) => {
      if (i === j) el.setAttribute('aria-current', 'step')
      else el.removeAttribute('aria-current')
    })
    layers.forEach((node, j) => {
      node.inert = i !== j
      node.setAttribute('aria-hidden', String(i !== j))
    })
  }
  // The wheel turns into an album jacket. Its record wipes to black.
  const step = (a: number, b: number) => ease(a, b, t)
  const q = step(4.37, 6.55),
    r = step(11.3, 13.53),
    s = step(20.1, 22.24),
    u = step(28.95, 30.85),
    v = step(38.99, 41.22)
  photos[0].style.transform = 'scale(' + (1 + 0.37 * q) + ') translateY(' + q * 24 + '%)'
  photos[0].style.clipPath = 'inset(0 0 ' + 100 * q + '% 0)'
  photos[0].style.visibility = q === 1 ? 'hidden' : ''
  photos[1].style.clipPath = 'polygon(0 0,100% 0,100% ' + (r * 124 - 19) + '%,0 ' + r * 124 + '%)'
  photos[1].style.visibility = !r || s === 1 ? 'hidden' : ''
  photos[2].style.clipPath = 'inset(0 ' + (1 - s) * 100 + '% 0 0)'
  photos[3].style.clipPath = 'circle(' + u * 155 + 'vmax at 50% 50%)'
  photos[4].style.clipPath =
    'polygon(0 ' + ((1 - v) * 127 - 20) + '%,100% ' + (1 - v) * 127 + '%,100% 100%,0 100%)'
  photos[4].style.visibility = v ? '' : 'hidden'
  photos[4].style.transform = 'scale(' + (1 + 0.08 * (1 - step(41, 50))) + ')'
  const fades = [
    1 - step(2.26, 4.49),
    step(6.19, 7.85) * (1 - step(10.12, 11.88)),
    step(13, 14.47) * (1 - step(18.32, 20.15)),
    step(21.45, 23.31) * (1 - step(27.9, 29.64)),
    step(30.21, 31.88) * (1 - step(37.94, 39.78)),
    step(41.12, 43.41),
  ]
  const fade = fades[i]
  layers[i].inert = fade < 0.54
  if (reduced || fade > 0.999) {
    layers[i].style.opacity = '1'
    layers[i].style.transform = ''
  } else {
    layers[i].style.opacity = String(fade)
    const sign = t < stops[i].time ? 1 : -1
    layers[i].style.transform =
      'translateY(' + sign * (1 - fade) * 8 + '%) scale(' + (1 + (1 - fade) * 0.09) + ')'
  }
  const shade = shadow,
    slim = w / h < 0.94
  shade.style.opacity = String((fades[1] + fades[3]) * 0.28)
  shade.style.width = slim ? '49vw' : '34vw'
  shade.style.height = slim ? '2vh' : '3vh'
  shade.style.left = slim ? '25.5vw' : i === 1 ? '14vw' : '52vw'
  shade.style.top = slim
    ? i === 1
      ? 'calc(33% + min(37cqw,22cqh))'
      : 'calc(31% + min(36cqw,22cqh))'
    : i === 1
      ? '88%'
      : 'calc(49% + min(23cqw,37cqh))'
  if (!world) {
    if (backup.dataset.pose !== String(i)) {
      backup.dataset.pose = String(i)
      backup.querySelector('img')!.src = asset('still-' + i + '.webp')
    }
    backup.style.opacity = String(Math.max(0.22, fade))
  }
}
function state() {
  ended = time >= length - 0.009
  const action = playing
    ? 'Pause the ride'
    : soundtrack.active
      ? 'Pause Regulate'
      : ended
        ? 'Replay the ride'
        : 'Play the ride'
  play.setAttribute('aria-label', action)
  icon('#run', playing || soundtrack.active ? 'pause' : ended ? 'again' : 'play')
  $('#motion').textContent = reduced ? 'Full motion' : 'Reduce motion'
}
function invalidate() {
  if (!frame) frame = requestAnimationFrame(loop)
}
function hold() {
  playing = false
  duration = 0
  goal = time
  state()
}
function stop() {
  soundtrack.pause(time)
  hold()
}
function commit() {
  scrollTo(0, (time / length) * ($('#road').offsetHeight - innerHeight))
  scrollFrom = scrollY
}
function run() {
  if (playing || soundtrack.active) {
    stop()
    return
  }
  if (time >= length - 0.02) {
    time = 0
    commit()
  }
  if (ride.dataset.capture !== 'silent') soundtrack.play(time)
  start = performance.now() - time * 1000
  duration = 0
  playing = true
  offset = ambient - time
  state()
  invalidate()
}
function go(i: number) {
  const target = i === finalScene ? length : (stops[i]?.time ?? 0)
  hold()
  origin = time
  goal = target
  duration = reduced ? 0 : Math.min(3450, 750 + Math.abs(goal - origin) * 143)
  start = performance.now()
  if (!duration) {
    time = goal
    commit()
  }
  state()
  invalidate()
}
function loop(now: number) {
  frame = 0
  const dt = Math.max(1, Math.min(now - before, 62))
  before = now
  if (playing) {
    const position = soundtrack.position() ?? (now - start) / 1000
    time = Math.min(length, Math.max(time, position))
    goal = time
    commit()
    if (time >= length) stop()
  } else if (duration) {
    const k = clamp((now - start) / duration)
    time = origin + (goal - origin) * ease(0, 1, k)
    commit()
    if (k === 1) {
      duration = 0
      state()
    }
  } else if (Math.abs(goal - time) > 0.001 && !reduced) {
    time += (goal - time) * (1 - Math.exp(-dt * 0.018))
  } else {
    time = goal
    if (ended !== time >= length - 0.009) state()
  }
  x += (targetX - x) * (1 - Math.exp(-dt * 0.009))
  y += (targetY - y) * (1 - Math.exp(-dt * 0.009))
  ambient = playing ? time + offset : ambient + dt * 0.001
  const w = stage.clientWidth,
    h = stage.clientHeight
  drawTimeline(w, h)
  const t = sceneTime(time, reduced)
  world?.draw({
    w,
    h,
    time: t,
    seconds: ambient,
    x: reduced ? 0 : x,
    y: reduced ? 0 : y,
    reduced,
  })
  if (
    !menu.open &&
    !listening.open &&
    !document.hidden &&
    (playing || duration || goal !== time || (ready && world && !reduced))
  )
    invalidate()
}
stops.forEach(({ name }, i) => {
  const b = document.createElement('button')
  b.innerHTML = '<span>0' + (i + 1) + '</span>' + name
  b.addEventListener('click', () => {
    menu.close()
    go(i)
  })
  $('.jumps').append(b)
})
$('#index').onclick = () => {
  hold()
  menu.showModal()
  if (!reduced)
    menu.animate([{ clipPath: 'inset(100% 0 0)' }, { clipPath: 'inset(0 0 0)' }], {
      duration: 360,
      easing: 'cubic-bezier(.24,.85,.33,1)',
    })
}
$('#close').onclick = () => menu.close()
menu.onclose = invalidate
$('#home').onclick = () => go(0)
listeningRoom(listening, $('#volume'), stop, invalidate)
$('#motion').onclick = () => {
  reduced = !reduced
  state()
  menu.close()
  invalidate()
}
motion.onchange = () => {
  reduced = motion.matches
  state()
  invalidate()
}
play.onclick = run
$('#back').onclick = () => go(Math.max(0, last - 1))
$('#next').onclick = () => go(Math.min(last + 1, finalScene))
seek.oninput = () => {
  hold()
  time = goal = Number(seek.value)
  commit()
  state()
  invalidate()
}
addEventListener('keydown', (e) => {
  if (menu.open || listening.open || e.ctrlKey || e.altKey || e.metaKey || e.target === seek) return
  if ((e.key === ' ' || e.key === 'Enter') && !(e.target as HTMLElement).closest('button')) {
    e.preventDefault()
    run()
  }
  if (
    ['ArrowLeft', 'ArrowUp', 'PageUp', 'ArrowRight', 'ArrowDown', 'PageDown', 'Home', 'End'].includes(e.key)
  ) {
    e.preventDefault()
    go(
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? finalScene
          : Math.min(
              finalScene,
              Math.max(0, last + (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key) ? -1 : 1)),
            ),
    )
  }
})
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  targetX = clamp(e.clientX / innerWidth) * 2 - 1
  targetY = clamp(e.clientY / innerHeight) * 2 - 1
})
// Manual navigation takes over the camera only. The song keeps its own
// playhead until the listener pauses it or starts another recording.
function interrupt() {
  if (!menu.open && !listening.open && (playing || duration)) hold()
}
addEventListener('wheel', interrupt, { passive: true })
addEventListener('touchmove', interrupt, { passive: true })
addEventListener(
  'scroll',
  () => {
    if (menu.open || listening.open || duration || playing || Math.abs(scrollY - scrollFrom) < 0.01) return
    scrollFrom = scrollY
    goal = pos()
    if (reduced) time = goal
    if (ended || goal === length) state()
    invalidate()
  },
  { passive: true },
)
addEventListener('resize', () => {
  commit()
  invalidate()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop()
  else invalidate()
})
addEventListener('pageshow', invalidate)
canvas.addEventListener('webglcontextlost', () => {
  world = null
  backup.hidden = false
  invalidate()
})
let phone: boolean | undefined
function skies() {
  const next = stage.clientWidth / stage.clientHeight < 0.94
  if (next === phone) return
  phone = next
  for (const [node, name] of [
    [photos[0], 'day'],
    [photos[4], 'dusk'],
  ] as const) {
    ;(node as HTMLImageElement).src = asset(name + (phone ? '-phone' : '') + '.webp')
  }
}
new ResizeObserver(() => {
  skies()
  invalidate()
}).observe(stage)
skies()
state()
drawTimeline(stage.clientWidth, stage.clientHeight)
rig(canvas)
  .then((value) => {
    world = value
    if (world) backup.hidden = true
  })
  .catch((e) => console.info('Using still images for this browser.', e))
  .finally(() => {
    ready = true
    ride.dataset.renderer = world ? 'webgl' : 'stills'
    invalidate()
  })
