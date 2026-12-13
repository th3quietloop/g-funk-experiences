import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Lightbulb,
  MapPin,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Speaker,
  Volume2,
  VolumeX,
  X,
  EyeOff,
  Grid2x2,
} from 'lucide-react'
import { type Engine, garage } from './scene'
import {
  crate,
  lighting,
  paints,
  places,
  stances,
  tracks,
  type Settings,
  type Spot,
  type Tool,
  type View,
} from './data'
import { padKeys, padNames, padNumber } from './pads'
import { hold } from './journey'
import { stereo } from './sound'
import './screen.css'

const adjustments = ['Hydraulics', 'Paint', 'Light', 'View'] as const
const start: Settings = {
  view: 'orbit',
  album: 0,
  paint: 0,
  light: 3,
  exposure: 0,
  headlights: false,
  split: 0,
  recenter: 0,
  stance: 0,
  track: 0,
  playing: false,
  hop: 0,
  reset: 0,
  side: -1,
}

function Hydraulics() {
  return (
    <svg
      viewBox="0 0 32 26"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g transform="rotate(-13 16 14)">
        <path d="M4 16H2v-5l7-1 4-4h7l5 4 5 1v5h-2m-17 0h10M9 10h16m-7-4v4" />
        <circle cx="7.5" cy="16" r="3" />
        <circle cx="24.5" cy="16" r="3" />
      </g>
      <path d="M17 24h13m-5-1v-4m-2 2 2-2 2 2" />
    </svg>
  )
}
function SteeringWheel() {
  return (
    <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M2.6 9Q12 5 21.4 9M2 11q8 0 8.3 10.6M22 11q-8 0-8.3 10.6" />
    </svg>
  )
}
function Icon({ label, action, kids }: { label: string; action: () => void; kids: ReactNode }) {
  return (
    <button aria-label={label} title={label} onClick={action}>
      {kids}
    </button>
  )
}
function App() {
  const canvas = useRef<HTMLCanvasElement>(null),
    spots = useRef<HTMLDivElement>(null)
  const engine = useRef<Engine | null>(null)
  const [s, update] = useState(start)
  const [tool, menu] = useState<Tool | null>(null)
  const [mode, ready] = useState<'loading' | '3d' | 'still'>('loading')
  const [notice, say] = useState('')
  const [expanded, expand] = useState(false)

  const [hidden, hide] = useState(false)
  const [moving, transition] = useState(false)
  const padGrid = useRef<HTMLDivElement>(null)
  const fingers = useRef(new Map<number, number>())
  const [loadingPlace, setLoadingPlace] = useState(false)
  const previousFrame = useRef<HTMLCanvasElement>(null)
  const dialog = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const [section, setSection] = useState<(typeof adjustments)[number]>('Hydraulics')
  const [coastLight, setCoast] = useState(0)
  const [markers, showMarkers] = useState(true)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const timeout = useRef(0)
  function notify(message: string) {
    say(message)
    clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => say(''), 2950)
  }
  const [audio] = useState(() => stereo(() => update((v) => ({ ...v, playing: false })), notify))
  function patch(data: Partial<Settings>) {
    update((prev) => ({ ...prev, ...data }))
  }
  const onPads = s.view === 'mpc'
  const stillView = s.view + (s.view === 'record' ? s.album : '') + '.webp'
  const isRecord = s.view === 'record'
  const a = crate[s.album]
  const back: View = onPads ? 'trunk' : isRecord ? 'backseat' : s.view === 'dice' ? 'driver' : 'orbit'
  function pause() {
    audio.stop()
    patch({ playing: false })
  }
  function play(track = s.track, restart = false) {
    if (s.playing && s.track === track && !restart) return pause()
    audio.play(track, restart)
    patch({ track, playing: true })
  }
  function view(v: View, album = s.album) {
    menu(null)
    fingers.current.clear()
    if (padGrid.current) padGrid.current.style.visibility = 'hidden'
    hide(false)
    patch({ view: v, album, split: 0, side: engine.current?.side() ?? -1, reset: s.reset + 1 })
  }
  const outside = s.view === 'orbit'
  const fallback = mode === 'still'
  const now = tracks[s.track]
  const place = places.find((p) => p.scene === s.light) ?? places[2]
  const backLabel = onPads
    ? 'Back to trunk'
    : isRecord
      ? 'Back to records'
      : s.view === 'dice'
        ? 'Back to driver’s seat'
        : 'Back to car'
  const cycle = (dir: number) => view('record', (s.album + dir + crate.length) % crate.length)

  async function relocate(i: number) {
    if (moving || !engine.current) return
    if (i === s.light) return menu(null)
    menu(null)
    transition(true)
    const timer = window.setTimeout(() => setLoadingPlace(true), 750)
    try {
      await engine.current.changePlace(i, () => {
        clearTimeout(timer)
        setLoadingPlace(false)
        const fade = previousFrame.current
        const source = canvas.current
        if (
          !matchMedia('(prefers-reduced-motion: reduce)').matches &&
          fade &&
          source &&
          (i >= 3 || s.light >= 3)
        ) {
          fade.width = source.width
          fade.height = source.height
          fade.getContext('2d')?.drawImage(source, 0, 0)
          fade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: hold, easing: 'ease-in-out' })
        }
        if (i < 3) setCoast(i)
        patch({ light: i })
      })
    } catch {
      notify('Couldn’t load this location. Try again.')
    } finally {
      clearTimeout(timer)
      setLoadingPlace(false)
      transition(false)
      requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
    }
  }
  function strike(i: number, pressure = 0.5) {
    if (!onPads || tool || hidden) return
    audio.pressPad(i, pressure > 0 ? 0.57 + 0.78 * pressure : 1)
    engine.current?.strike(i)
    const key = padGrid.current?.children[i] as HTMLButtonElement | undefined
    key?.animate([{ backgroundColor: 'rgb(255 158 79/.5)' }, { backgroundColor: 'transparent' }], {
      duration: 180,
    })
  }
  function closePanel() {
    menu(null)
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }
  function open(k: Tool) {
    if (tool === k) return closePanel()
    trigger.current = document.activeElement as HTMLElement
    menu(k)
  }
  function hit(id: string) {
    if (moving) return
    if (hidden) return hide(false)
    if (tool) return menu(null)
    if (id === 'canvas') return hide(true)
    if (id === 'paint') {
      setSection('Paint')
      return open('Settings')
    }
    if (id === 'stereo') return open('Stereo')
    if (id === 'places') return open('Places')
    if (id === 'split') return patch({ split: s.split > 0.5 ? 0 : 1 })
    if (id.startsWith('album')) return view('record', Number(id.slice(5)))
    if (id === 'horn') {
      void audio.horn()
      engine.current?.swing()
      return
    }
    if (id === 'swing') {
      engine.current?.swing()
      return
    }
    if (id === 'preview') return play(s.album)
    if (id === 'hop') {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        patch({ stance: s.stance === 3 ? 0 : 3 })
      } else patch({ hop: s.hop + 1 })
      return
    }
    view(id as View)
  }
  const action = useRef(hit)
  action.current = hit
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
      else hide(true)
    } catch {
      notify('Full screen is unavailable.')
    }
  }

  function reset() {
    menu(null)
    hide(false)
    patch({ view: 'orbit', split: 0, recenter: s.recenter + 1, reset: s.reset + 1 })
  }
  function snap() {
    menu(null)
    void engine.current
      ?.photo()
      .then(() => notify('Photo saved'))
      .catch(() => notify('Couldn’t save this view.'))
  }
  const keys = useRef((_e: KeyboardEvent) => {})
  keys.current = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || mode === 'loading') return
    const code = e.key.toLowerCase()

    if (moving) return
    if (code === 'escape') {
      if (hidden) hide(false)
      else if (tool) closePanel()
      else if (!outside) view(back)
      else if (expanded) void fullscreen()
      return
    }
    if (code === 'tab' && hidden) hide(false)
    if (tool && code === 'tab') {
      const list = dialog.current?.querySelectorAll<HTMLElement>('button:enabled,input,a')
      if (list && list.length) {
        const first = list[0],
          last = list[list.length - 1]
        if (e.shiftKey && e.target === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && e.target === last) {
          e.preventDefault()
          first.focus()
        }
      }
      return
    }
    if (tool || e.target instanceof HTMLInputElement) return
    if (onPads && code.length === 1 && padKeys.includes(code.toUpperCase())) {
      if (!e.repeat) strike(padKeys.indexOf(code.toUpperCase()))
      return
    }
    if (code === 't' && !e.repeat) view('trunk')
    if (code === 'm' && !e.repeat) play(isRecord ? s.album : s.track)
    if (code === '+' || code === '=') engine.current?.zoomBy(1.18)
    if (code === '-') engine.current?.zoomBy(0.85)
    if (code === '0') reset()
    if (code.startsWith('arrow')) {
      e.preventDefault()
      const x = code === 'arrowleft' ? -1 : code === 'arrowright' ? 1 : 0
      if (isRecord && x) cycle(x)
      else engine.current?.turn(x * 0.13, code === 'arrowdown' ? -0.082 : code === 'arrowup' ? 0.082 : 0)
    }
  }
  useEffect(() => {
    const onFull = () => expand(!!document.fullscreenElement)
    const onKey = (e: KeyboardEvent) => keys.current(e)
    document.addEventListener('fullscreenchange', onFull)
    window.addEventListener('keydown', onKey)
    function project(list: Spot[]) {
      const ui = spots.current
      if (!ui) return
      const old = new Set([...ui.children] as HTMLButtonElement[])
      for (const { id, x, y, label } of list) {
        let button = ui.querySelector<HTMLButtonElement>('[data-id="' + id + '"]')
        if (!button) {
          button = document.createElement('button')
          button.dataset.id = id
          button.setAttribute('aria-label', label)
          button.className = 'spot'
          button.dataset.label = label
          button.addEventListener('click', () => action.current(id))
          ui.append(button)
        }
        old.delete(button)
        button.style.transform =
          'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%)'
      }
      old.forEach((b) => b.remove())
    }
    let live = true
    garage(canvas.current!, start, {
      choose: (id) => action.current(id),
      project,
      padBounds: (x, y, w, h) => {
        const grid = padGrid.current
        if (!grid) return
        Object.assign(grid.style, {
          left: x + 'px',
          top: y + 'px',
          width: w + 'px',
          height: h + 'px',
          visibility: 'visible',
        })
      },
      error: notify,
      level: audio.level,
    })
      .then((g) => {
        if (!live) return g.dispose()
        engine.current = g
        ready('3d')
      })
      .catch((e) => {
        console.error(e)
        ready('still')
      })
    return () => {
      live = false
      engine.current?.dispose()
      audio.dispose()
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFull)
    }
  }, [])
  useEffect(() => engine.current?.set(s), [s])

  useEffect(() => {
    if (tool)
      dialog.current
        ?.querySelector<HTMLButtonElement>('header > button:last-child')
        ?.focus({ preventScroll: true })
  }, [tool])
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReduced(mq.matches)
    mq.addEventListener('change', change)
    return () => mq.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    if (!outside) document.querySelector<HTMLButtonElement>('.back')?.focus({ preventScroll: true })
  }, [s.view])
  function credit(record: typeof now, showTitle = false) {
    return (
      <div className="music-credit">
        <span>
          {showTitle && (
            <b>
              {record.artist} · {record.cut}
            </b>
          )}
          Preview courtesy of iTunes
        </span>
        <a className="store" href={record.preview.link} rel="noreferrer" target="_blank">
          <img src="/art/itunes.svg" alt={'Get ' + record.cut + ' on iTunes'} />
        </a>
      </div>
    )
  }

  function listen(track: number) {
    const on = s.playing && s.track === track
    return (
      <button
        className="listen"
        onClick={() => play(track)}
        aria-label={(on ? 'Pause ' : 'Play ') + tracks[track].cut}
      >
        {on ? <Pause /> : <Play />}
        <span>{tracks[track].cut}</span>
      </button>
    )
  }
  function ride() {
    return (
      <div className="options ride">
        {stances.map((name, i) => (
          <button key={name} aria-pressed={s.stance === i} onClick={() => patch({ stance: i })}>
            {name}
          </button>
        ))}
        {!reduced && (
          <button className="hop" onClick={() => patch({ hop: s.hop + 1 })}>
            Hop
          </button>
        )}
      </div>
    )
  }

  const compactCredit = isRecord && (!s.playing || s.track === s.album)
  const showDetails = !hidden && mode !== 'loading'
  return (
    <main
      data-renderer={mode}
      data-view={s.view}
      data-place={place.name}
      data-clean={hidden}
      aria-busy={moving}
    >
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="logo" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -1 0 0 1 0" />
        </filter>
      </svg>
      <canvas
        ref={canvas}
        id="viewport"
        aria-label="A custom 1964 convertible. Drag to look around. Pinch to zoom. Tap open space to hide or show controls. Arrow keys turn the camera."
      />
      {mode !== '3d' && (
        <picture className="fallback" onClick={() => hit('canvas')}>
          <source
            media={onPads ? '(max-aspect-ratio: 113/135)' : '(max-aspect-ratio: 3/4)'}
            srcSet={'/garage/phone-' + stillView}
          />
          <img alt="g funk Garage" src={'/garage/' + stillView} />
        </picture>
      )}

      {onPads && (
        <div
          className="pads"
          hidden={hidden || !!tool}
          ref={padGrid}
          role="group"
          aria-label="Sampler pads"
          onPointerMove={(e) => {
            const previous = fingers.current.get(e.pointerId)
            if (previous === undefined || !e.buttons) return
            // Pointer capture keeps each finger independent during rolls and slides.
            const pad = document
              .elementFromPoint(e.clientX, e.clientY)
              ?.closest<HTMLButtonElement>('[data-pad]')
            if (!pad || !e.currentTarget.contains(pad)) return
            const i = Number(pad.dataset.pad)
            if (i === previous) return
            fingers.current.set(e.pointerId, i)
            strike(i, e.pressure)
          }}
          onLostPointerCapture={(e) => fingers.current.delete(e.pointerId)}
        >
          {padNames.map((label, i) => (
            <button
              type="button"
              key={label}
              data-pad={i}
              aria-label={'Pad ' + padNumber(i) + ', ' + label}
              aria-keyshortcuts={padKeys[i]}
              onPointerDown={(e) => {
                if (e.button !== 0) return
                e.preventDefault()
                e.currentTarget.setPointerCapture(e.pointerId)
                fingers.current.set(e.pointerId, i)
                strike(i, e.pressure)
              }}
              onClick={(e) => {
                if (e.detail === 0) strike(i)
              }}
            />
          ))}
        </div>
      )}
      <canvas className="fade" ref={previousFrame} aria-hidden="true" />
      <div
        ref={spots}
        className="spots"
        role="group"
        aria-label="Explore the car"
        hidden={fallback || !!tool || !markers || !showDetails || moving}
      />
      {mode === 'loading' && (
        <div className="loading" role="status">
          Opening the garage…
        </div>
      )}
      <div className="hud" hidden={!showDetails}>
        <div className="bar" inert={!!tool || moving}>
          {outside ? (
            <div className="identity">
              <div className="wordmark">
                <img alt="g funk" src="/ride/mark.webp" />
                <span>Garage</span>
              </div>
              <div className="town">
                <MapPin />
                {place.city}, CA
              </div>
            </div>
          ) : (
            <button className="back" onClick={() => view(back)}>
              <ChevronLeft />
              {backLabel}
            </button>
          )}
          {outside && !fallback && (
            <button
              className="location"
              aria-label={'Change location, ' + place.name}
              aria-expanded={tool === 'Places'}
              onClick={() => open('Places')}
            >
              {place.name}
              <ChevronDown />
            </button>
          )}
          {outside ? (
            <nav aria-label="Explore">
              {!fallback && (
                <button
                  className="hydraulics"
                  aria-expanded={tool === 'Settings'}
                  onClick={() => {
                    setSection('Hydraulics')
                    open('Settings')
                  }}
                >
                  <Hydraulics />
                  Hydraulics
                </button>
              )}
              <button data-view-target="driver" onClick={() => view('driver')}>
                <SteeringWheel />
                Driver’s seat
              </button>
              <button data-view-target="backseat" onClick={() => view('backseat')}>
                <Disc3 />
                Records
              </button>
              <button data-view-target="trunk" onClick={() => view('trunk')}>
                <Speaker />
                Trunk
              </button>
            </nav>
          ) : (
            <div className="actions" key={s.view}>
              {s.view === 'driver' && (
                <>
                  <button onClick={() => hit('horn')}>Honk</button>
                  {!fallback && <button onClick={() => view('dice')}>Fuzzy dice</button>}
                </>
              )}
              {s.view === 'backseat' &&
                (fallback ? (
                  <div className="still-records">
                    {crate.map((r, i) => (
                      <button key={r.id} aria-label={r.artist} onClick={() => view('record', i)}>
                        <img src={'/records/' + r.id + '.webp'} alt="" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="hint">Tap a record to lift it out.</span>
                ))}
              {onPads && <span className="key-map">Keys {padKeys.match(/.{4}/g)?.join(' · ')}</span>}
              {s.view === 'trunk' && (
                <>
                  <button className="sampler" onClick={() => view('mpc')}>
                    <Grid2x2 />
                    Pads
                  </button>
                  <Icon
                    label="Previous track"
                    action={() => play((s.track + tracks.length - 1) % tracks.length, true)}
                    kids={<ChevronLeft />}
                  />
                  {listen(s.track)}
                  <Icon
                    label="Next track"
                    action={() => play((s.track + 1) % tracks.length, true)}
                    kids={<ChevronRight />}
                  />
                </>
              )}
              {s.view === 'dice' && (
                <>
                  {!reduced && <button onClick={() => hit('swing')}>Swing the dice</button>}
                  {listen(2)}
                </>
              )}
              {s.view === 'wheel' && (
                <>
                  <button className="split" onClick={() => hit('split')}>
                    {s.split > 0.5 ? 'Reassemble' : 'Pull apart'}
                  </button>
                  <input
                    aria-label="Wheel separation"
                    type="range"
                    min="0"
                    max="1"
                    step=".01"
                    value={s.split}
                    onChange={(e) => patch({ split: e.target.valueAsNumber })}
                  />
                  <button onClick={() => hit('hop')}>
                    {reduced ? (s.stance === 3 ? 'Lower' : 'Lift') : 'Hop'}
                  </button>
                </>
              )}
              {isRecord && (
                <>
                  <div className="sleeve">
                    <Icon label="Previous record" action={() => cycle(-1)} kids={<ChevronLeft />} />
                    <div className="meta">
                      <small>
                        {a.artist} · {a.year}
                      </small>
                      <strong>{a.title}</strong>
                    </div>
                    <Icon label="Next record" action={() => cycle(1)} kids={<ChevronRight />} />
                  </div>
                  {listen(s.album)}
                </>
              )}
            </div>
          )}
          <div className="tools">
            <button
              aria-label="Stereo"
              title="Stereo"
              aria-expanded={tool === 'Stereo'}
              onClick={() => open('Stereo')}
            >
              {s.playing ? <Volume2 /> : <VolumeX />}
            </button>
            {!fallback && (
              <>
                <Icon label="Save photo" action={snap} kids={<Camera />} />
                {!outside && !onPads && (
                  <button
                    aria-label="Settings"
                    title="Settings"
                    aria-expanded={tool === 'Settings'}
                    onClick={() => open('Settings')}
                  >
                    <SlidersHorizontal />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        {tool ? (
          <section
            ref={dialog}
            className="panel"
            role="dialog"
            aria-modal="true"
            data-panel={tool}
            aria-label={tool}
          >
            <header>
              {tool === 'Settings' ? (
                <div className="sections">
                  {adjustments.map((k) => (
                    <button key={k} aria-pressed={section === k} onClick={() => setSection(k)}>
                      {k}
                    </button>
                  ))}
                </div>
              ) : (
                <h2>{tool === 'Places' ? 'Location' : tool}</h2>
              )}
              <Icon label={'Close ' + tool.toLowerCase()} action={closePanel} kids={<X />} />
            </header>
            {tool === 'Places' && (
              <>
                <div className="places">
                  {places.map((p) => (
                    <button
                      key={p.name}
                      disabled={moving}
                      aria-pressed={place === p}
                      onClick={() => relocate(p.scene === 0 ? coastLight : p.scene)}
                    >
                      <img alt="" src={'/garage/' + p.image + '.webp'} />
                      <div className="meta">
                        <strong>{p.name}</strong>
                        <small>{p.city}, CA</small>
                      </div>
                      {place === p && <Check />}
                    </button>
                  ))}
                </div>
                {s.light < 3 && (
                  <div className="group">
                    <h3>Time of day</h3>
                    <div className="options">
                      {lighting.map((l, i) => (
                        <button
                          key={l}
                          disabled={moving}
                          aria-pressed={s.light === i}
                          onClick={() => relocate(i)}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
            {tool === 'Settings' && (
              <>
                {section === 'Paint' && (
                  <div className="group">
                    <h3>{paints[s.paint][0]}</h3>
                    <div className="paints">
                      {paints.map(([p, c], i) => (
                        <button
                          key={p}
                          aria-pressed={s.paint === i}
                          aria-label={p}
                          title={p}
                          onClick={() => patch({ paint: i })}
                        >
                          <i style={{ backgroundColor: c }} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {section === 'Hydraulics' && (
                  <div className="group">
                    <h3>Ride height</h3>
                    {ride()}
                  </div>
                )}
                {section === 'Light' && (
                  <div className="group adjustments">
                    <div className="exposure">
                      <Lightbulb />
                      Exposure
                      <input
                        aria-label="Exposure"
                        type="range"
                        min="-.85"
                        max=".85"
                        step=".05"
                        value={s.exposure}
                        onChange={(e) => patch({ exposure: e.target.valueAsNumber })}
                      />
                      <button onClick={() => patch({ exposure: 0 })} aria-label="Reset exposure">
                        {s.exposure.toFixed(2)}
                      </button>
                    </div>
                    <button
                      role="switch"
                      aria-checked={s.headlights}
                      onClick={() => patch({ headlights: !s.headlights })}
                    >
                      Headlights
                      <i />
                    </button>
                  </div>
                )}
                {section === 'View' && (
                  <>
                    <div className="group adjustments">
                      <button role="switch" aria-checked={markers} onClick={() => showMarkers(!markers)}>
                        Show hotspots
                        <i />
                      </button>
                    </div>
                    <div className="group settings-actions">
                      <button onClick={reset}>
                        <RotateCcw />
                        Reset view
                      </button>
                      <button
                        onClick={() => {
                          menu(null)
                          hide(true)
                        }}
                      >
                        <EyeOff />
                        Hide controls
                      </button>
                      {s.view !== 'wheel' && (
                        <button onClick={() => view('wheel')}>
                          <Disc3 />
                          Inspect wheel
                        </button>
                      )}
                      {document.fullscreenEnabled && (
                        <Icon
                          label={expanded ? 'Exit full screen' : 'Full screen'}
                          action={fullscreen}
                          kids={
                            <>
                              {expanded ? <Minimize /> : <Maximize />}
                              {expanded ? 'Exit full screen' : 'Full screen'}
                            </>
                          }
                        />
                      )}
                    </div>
                    <p>Drag to look around. Tap open space to hide or show controls.</p>
                  </>
                )}
              </>
            )}
            {tool === 'Stereo' && (
              <>
                <div className="playlist">
                  {tracks.map((t, i) => (
                    <button
                      key={t.id}
                      aria-label={(s.playing && s.track === i ? 'Pause ' : 'Play ') + t.cut}
                      aria-pressed={s.playing && s.track === i}
                      onClick={() => play(i)}
                    >
                      <img src={'/records/' + t.id + '.webp'} alt="" />
                      <div className="meta">
                        <strong>{t.cut}</strong>
                        <small>{t.artist}</small>
                      </div>
                      {s.track === i && s.playing ? <Pause /> : <Play />}
                    </button>
                  ))}
                </div>
                {credit(now)}
              </>
            )}
          </section>
        ) : (
          (s.playing || isRecord) && (
            <div className="track">
              {s.playing && <Icon label="Pause preview" action={pause} kids={<Pause />} />}
              {credit(compactCredit ? a : now, !compactCredit)}
            </div>
          )
        )}
        {fallback && !tool && outside && !s.playing && (
          <p className="status">Still photos · 3D unavailable</p>
        )}
        {loadingPlace && (
          <div className="status" role="status">
            Loading location…
          </div>
        )}
        {notice && (
          <div className="notice" role="status">
            {notice}
          </div>
        )}
      </div>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
