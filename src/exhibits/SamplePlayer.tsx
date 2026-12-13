import { memo, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeftRight, AudioLines, Pause, Play, RotateCcw, X } from 'lucide-react'
import { releaseAudio, takeAudio } from '../audio'
import { displayType } from '../components/Shared'
import { time, num } from '../utils'
import streams from '../previews.json'
import levels from '../envelopes.json'
import './samples.css'

// Start in seconds inside each 30-second preview, then seconds per beat.
// These are listening cues. There is no time stretching or isolated stem.
const cues = [
  [
    [11.805, 60 / 95.2],
    [9.147, 60 / 94.9],
  ],
  [
    [15.079, 60 / 90.8],
    [18.83, 60 / 92.7],
  ],
  [
    [11.437, 60 / 105.2],
    [17.349, 60 / 91.5],
  ],
  [
    [18.316, 60 / 95.6],
    [9.165, 60 / 95.4],
  ],
]
type Song = [string, string, string]
type Props = { pair: number; covers: string[]; songs: Song[]; choices: ReactNode; children: ReactNode }

// No third-party audio lives in the app. These paths are drawn from a low-resolution amplitude envelope.
const Envelope = memo(function Envelope({ id, detail = false }: { id: number; detail?: boolean }) {
  const [start, beat] = cues[id >> 1]?.[id % 2] ?? [0, 0]
  const width = detail ? 128 : 184
  const values = levels[id]
  let path = ''
  for (let j = 0; j < width; j++) {
    const index = (pos: number) => Math.floor((detail ? (start + 8 * beat * pos) / 30 : pos) * values.length)
    const lo = index(j / width),
      hi = index((j + 1) / width)
    const h = Math.max(2, ...values.slice(lo, Math.max(lo + 1, hi)))
    path += 'M' + (j + 0.5) + ' ' + (50 - h / 2) + 'v' + h
  }
  return (
    <svg aria-hidden="true" viewBox={'0 0 ' + width + ' 100'} preserveAspectRatio="none">
      <path d={path} strokeWidth=".69" stroke="currentColor" />
    </svg>
  )
})

export function PreviewRow({
  id,
  song,
  active,
  waiting,
  toggle,
  elapsed,
  seek,
}: {
  id: number
  song: Song
  active: boolean
  waiting: boolean
  toggle: () => void
  elapsed: number
  seek: (t: number) => void
}) {
  const [date, who, title] = song
  const promo = streams[id]
  const [from, beat] = cues[id >> 1]?.[id % 2] ?? [0, 0]
  return (
    <>
      <div className="song-label">
        <button
          className="circle"
          onClick={() => toggle()}
          aria-label={(active ? 'Pause ' : 'Play ') + title + ' preview'}
        >
          {active ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </button>
        <div>
          {who && (
            <small className="mono">
              {date ? date + ' / ' : ''}
              {displayType(who)}
            </small>
          )}
          <h4>
            <a href={promo.link} target="_blank" rel="noreferrer">
              {title}
            </a>
          </h4>
        </div>
        <a
          href={promo.link}
          className="store-link"
          aria-label={'Get ' + title + ' on iTunes'}
          target="_blank"
          rel="noreferrer"
        >
          <img src="/art/itunes.svg" alt="Get it on iTunes" />
        </a>
      </div>
      <div className="preview-track">
        <div className="preview-wave">
          {beat > 0 && (
            <div
              className="highlight"
              style={{ left: (from / 30) * 100 + '%', width: ((beat * 8) / 30) * 100 + '%' }}
            />
          )}
          <Envelope id={id} />
          <div
            className="preview-fill"
            style={{ clipPath: 'inset(0 ' + (100 - clamp(elapsed / 30, 1) * 100) + '% 0 0)' }}
          >
            <Envelope id={id} />
          </div>
          <i style={{ left: clamp(elapsed / 30, 1) * 100 + '%' }} />
          <input
            type="range"
            min="0"
            max="29.99"
            step=".01"
            value={elapsed}
            aria-label={'Seek ' + title + ' preview'}
            aria-valuetext={time(elapsed)}
            onChange={(e) => seek(+e.target.value)}
          />
        </div>
        <small>{active && waiting ? '…' : time(elapsed > 0 ? elapsed : 30)}</small>
      </div>
    </>
  )
}

function Compare({ covers, songs }: { covers: string[]; songs: Song[] }) {
  const [split, move] = useState(50)
  return (
    <div className="compare">
      <img alt={songs[1][2] + ' cover'} loading="lazy" src={covers[1]} />
      <img
        alt={songs[0][2] + ' artwork'}
        loading="lazy"
        src={covers[0]}
        style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }}
      />
      <div style={{ left: split + '%' }}>
        <ArrowLeftRight />
      </div>
      <input
        type="range"
        min={0}
        max={100}
        aria-label="Compare record artwork"
        aria-valuetext={split + '% ' + songs[0][1]}
        value={split}
        onChange={(e) => move(+e.target.value)}
      />
    </div>
  )
}
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v))

function Comparison({
  pair,
  covers,
  songs,
  tick,
  playing,
  toggle,
  seek,
  exit,
}: {
  pair: number
  covers: string[]
  songs: Song[]
  tick: number
  playing: boolean
  toggle: () => void
  seek: (t: number) => void
  exit: () => void
}) {
  const pos = Math.min(15.999, tick)
  const active = pos < 8 ? 0 : 1
  const point = pos % 8
  const labels = pair === 2 ? ['Zapp', '2Pac'] : ['Source', 'The beat']
  return (
    <div className="switchboard" aria-label="Eight beats from each preview">
      <div className="row board-head">
        <div className="cover-pair">
          {covers.map((cover, i) => (
            <img alt="" src={cover} key={i} data-on={i === active} />
          ))}
        </div>
        <div className="board-count">
          <strong>{labels[active]}</strong>
          <small className="mono">{num(1 + Math.floor(point))} / 08</small>
        </div>
        <button className="circle" aria-label="Back to artwork" onClick={exit}>
          <X />
        </button>
      </div>
      <div className="tracks">
        {[0, 1].map((i) => (
          <div key={i} className="board-lane" data-on={i === active}>
            <div className="row">
              <span className="mono">{displayType(songs[i][1])}</span>
              <small>{songs[i][0]}</small>
            </div>
            <div className="lane-waves">
              <div
                className="moving-roll"
                style={{ transform: 'translate3d(' + (-point * 100) / 24 + '%,0,0)' }}
              >
                {[-1, 0, 1].map((k) => (
                  <div key={k}>
                    <Envelope id={pair * 2 + i} detail />
                    {Array.from({ length: 8 }, (_, beat) => (
                      <i key={beat} style={{ left: beat * 12.5 + '%' }} />
                    ))}
                  </div>
                ))}
              </div>
              <div className="still-line" style={{ left: point * 12.5 + '%' }} />
            </div>
          </div>
        ))}
        <div className="needle" />
        {pair !== 2 && tick >= 6.7 && tick <= 9.5 && (
          <div
            aria-hidden="true"
            className="source-drop"
            style={{
              transform: 'translateY(' + Math.min(1, (tick - 6.7) / 1.3) * 100 + '%)',
              opacity: Math.min(0.82, (tick - 6.7) * 1.2, (9.5 - tick) * 0.6),
            }}
          >
            <div className="lane-waves">
              <div
                className="moving-roll"
                style={{ transform: 'translate3d(' + (-point * 100) / 24 + '%,0,0)' }}
              >
                {[0, 1, 2].map((k) => (
                  <div key={k}>
                    <Envelope id={pair * 2} detail />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="board-controls">
        <button
          className="circle"
          onClick={toggle}
          aria-label={playing ? 'Pause comparison' : 'Play comparison'}
        >
          {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </button>
        <div className="board-scan">
          <div className="board-progress">
            <div style={{ width: (tick * 100) / 16 + '%' }} />
            <i />
          </div>
          <input
            aria-label="Scrub comparison"
            aria-valuetext={labels[active] + ', beat ' + (Math.floor(point) + 1) + ' of 8'}
            type="range"
            min={0}
            max={16}
            step=".01"
            value={tick}
            onChange={(e) => seek(+e.target.value)}
          />
        </div>
        <button className="icon" onClick={() => seek(0)} aria-label="Rewind comparison">
          <RotateCcw />
        </button>
      </div>
    </div>
  )
}

export function SamplePlayer({ pair, covers, songs, choices, children }: Props) {
  const [guide, setGuide] = useState(false)
  const [error, fail] = useState('')
  const [playing, setPlaying] = useState(false)
  const [waiting, wait] = useState(false)
  const [row, setRow] = useState(0)
  const [times, paint] = useState([0, 0])
  const media = useRef<HTMLAudioElement[]>([])
  const stage = useRef<HTMLDivElement>(null)
  const transport = useRef({ row: 0, guide: false, running: false, frame: 0, version: 0 })
  const player = transport.current
  const offsets = cues[pair]
  const position = (index: number, t: number) =>
    index * 8 + clamp((t - offsets[index][0]) / offsets[index][1], 8)
  const tick = position(row, times[row])
  function update(i: number, t: number) {
    paint((prev) => (i === 0 ? [t, prev[1]] : [prev[0], t]))
  }
  function stop() {
    player.version++
    cancelAnimationFrame(player.frame)
    media.current.forEach((a) => a?.pause())
    player.running = false
    wait(false)
    setPlaying(false)
    releaseAudio('sample')
  }
  useEffect(() => {
    const nodes = media.current
    const current = transport.current
    const pause = () => {
      if (document.hidden && current.guide && current.running) stop()
    }
    document.addEventListener('visibilitychange', pause)
    return () => {
      document.removeEventListener('visibilitychange', pause)
      current.version++
      current.running = false
      cancelAnimationFrame(current.frame)
      nodes.forEach((a) => {
        a.pause()
        a.removeAttribute('src')
        a.load()
      })
      releaseAudio('sample')
    }
  }, [])
  function start(i: number, comparison: boolean, at: number) {
    stop()
    takeAudio('sample', stop)
    const version = player.version
    player.running = true
    player.row = i
    player.guide = comparison
    setRow(i)
    setGuide(comparison)
    fail('')
    wait(true)
    const a = media.current[i]
    if (comparison && i === 0) media.current[1].preload = 'auto'
    a.currentTime = at
    update(i, at)
    function draw() {
      if (!player.running || player.version !== version) return
      const t = a.currentTime
      update(i, t)
      if (comparison && position(i, t) >= (i + 1) * 8 - 0.006) {
        update(i, offsets[i][0] + 8 * offsets[i][1])
        if (!i) start(1, true, offsets[1][0])
        else stop()
      } else if (a.ended) stop()
      else player.frame = requestAnimationFrame(draw)
    }
    a.play()
      .then(() => {
        if (version !== player.version) return
        setPlaying(true)
        wait(false)
        draw()
      })
      .catch(() => {
        if (version !== player.version) return
        stop()
        fail(a.error ? 'Preview unavailable. Try the store link.' : 'Press play to continue.')
      })
  }
  function solo(i: number) {
    if (!guide && player.running && row === i) {
      stop()
      return
    }
    const t = times[i]
    start(i, false, guide || t > 29.86 ? 0 : t)
  }
  function seek(i: number, seconds: number) {
    update(i, seconds)
    if (player.running && row === i && !guide) media.current[i].currentTime = seconds
    else {
      stop()
      setRow(i)
      setGuide(false)
    }
  }
  function scrub(t: number, run = player.running) {
    const i = t < 8 ? 0 : 1
    const s = offsets[i][0] + offsets[i][1] * (t - i * 8)
    if (run && player.running && row === i && guide) {
      media.current[i].currentTime = s
      update(i, s)
    } else if (run) start(i, true, s)
    else {
      setRow(i)
      update(i, s)
    }
  }
  function compare() {
    if (guide && (playing || waiting)) {
      stop()
      return
    }
    if (!guide || tick >= 15.985) start(0, true, offsets[0][0])
    else scrub(tick, true)
    if (!guide && stage.current!.getBoundingClientRect().top < 70) {
      stage.current!.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    }
  }
  return (
    <>
      <div className="map-stage" ref={stage}>
        <Compare covers={covers} songs={songs} />
        {guide && (
          <Comparison
            {...{ pair, covers, songs, tick, playing, toggle: compare, seek: scrub }}
            exit={() => {
              stop()
              setGuide(false)
              paint([0, 0])
              fail('')
            }}
          />
        )}
      </div>
      <div className="pairs">
        <div className="row sample-heading">
          <h3>Sample map</h3>
          <button className="pill compare-button" onClick={compare}>
            {guide && playing ? <Pause /> : <AudioLines />}
            {guide && waiting
              ? 'Loading…'
              : guide && playing
                ? 'Pause'
                : guide && tick >= 15.985
                  ? 'Replay'
                  : guide && tick > 0
                    ? 'Resume'
                    : pair === 2
                      ? 'Hear both'
                      : 'Hear the switch'}
          </button>
        </div>
        {choices}
        <div className="pair-copy">
          <div className="preview-pair">
            {songs.map(([date, who, title], i) => {
              const id = pair * 2 + i
              const promo = streams[id]
              const active = i === row && (playing || waiting)
              return (
                <div className="sample-row" key={id} data-current={active}>
                  <audio
                    ref={(a) => {
                      if (a) media.current[i] = a
                    }}
                    src={promo.src}
                    preload="none"
                    onPause={() => {
                      if (player.running && player.row === i && media.current[i]?.paused) stop()
                    }}
                    onWaiting={() => {
                      if (player.running && player.row === i) wait(true)
                    }}
                    onPlaying={() => {
                      if (player.running && player.row === i) wait(false)
                    }}
                  />
                  <PreviewRow
                    id={id}
                    song={[date, who, title]}
                    active={active}
                    waiting={waiting}
                    toggle={() => (active ? stop() : solo(i))}
                    elapsed={times[i]}
                    seek={(t) => seek(i, t)}
                  />
                </div>
              )
            })}
          </div>
          <div className="credit-line" role="status">
            {error || 'Previews provided courtesy of iTunes'}
          </div>
          {children}
        </div>
      </div>
    </>
  )
}
