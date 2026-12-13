import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { MoveHorizontal, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import { num, time, useSaved } from '../utils'
import { tracks } from '../radio'
import { Stage } from './Stage'
import './turntable.css'

type Deck = {
  audio: HTMLAudioElement
  playing: boolean
  track: number
  elapsed: number
  pitch: number
  rate: number
  fast: boolean
  toggle: () => void
  advance: (n: number) => void
  tune: (n: number) => void
  setFast: (enabled: boolean) => void
  play: (index: number) => void
}
const inks = ['#ac301b', '#1f3969', '#65401f', '#382c32', '#155445', '#24292f']
const labels = ['#f9512a', '#98c4f6', '#fabd31', '#ff896e', '#71d5a7', '#f3e7d4']
const angle = (event: PointerEvent<HTMLElement>) => {
  const { x, y, width, height } = event.currentTarget.getBoundingClientRect()
  return Math.atan2(event.clientY - y - height / 2, event.clientX - x - width / 2)
}
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v))

export function Turntable({
  audio,
  playing,
  track,
  elapsed,
  pitch,
  rate,
  fast,
  toggle,
  advance,
  tune,
  setFast,
  play,
}: Deck) {
  const label = useRef<HTMLSpanElement>(null)
  const drag = useRef<{ a: number; seconds: number; playing: boolean; moved: boolean; id: number } | null>(
    null,
  )
  const [scrubbing, scrub] = useState(false)
  const [markers, setMarkers] = useSaved<Record<number, number>>('preview-cues', {})
  const current = tracks[track],
    cue = markers[track]
  const pct = clamp(elapsed / current.duration, 1)
  const rpm = fast ? 45 : 100 / 3
  const speed = (pitch > 0 ? '+' : '') + pitch.toFixed(1) + '%'
  useLayoutEffect(() => {
    const node = label.current!
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const draw = () => {
      node.style.transform = 'rotate(' + (media.matches ? 0 : (audio.currentTime * 200) % 360) + 'deg)'
      if (playing && !media.matches) frame = requestAnimationFrame(draw)
    }
    const refresh = () => {
      cancelAnimationFrame(frame)
      draw()
    }
    refresh()
    audio.addEventListener('seeked', refresh)
    media.addEventListener('change', refresh)
    return () => {
      cancelAnimationFrame(frame)
      audio.removeEventListener('seeked', refresh)
      media.removeEventListener('change', refresh)
    }
  }, [audio, playing, track])
  function seek(seconds: number) {
    audio.currentTime = clamp(seconds, current.duration - 0.01)
  }
  function grip(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || drag.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      a: angle(e),
      seconds: audio.currentTime,
      playing: !audio.paused,
      moved: false,
      id: e.pointerId,
    }
  }
  function spin(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const a = angle(e),
      delta = Math.atan2(Math.sin(a - d.a), Math.cos(a - d.a))
    if (!d.moved && Math.abs(delta) < 0.045) return
    if (!d.moved) {
      audio.pause()
      scrub(true)
    }
    d.moved = true
    d.a = a
    d.seconds = clamp(d.seconds + (delta * 1.8) / (Math.PI * 2), current.duration - 0.01)
    seek(d.seconds)
    label.current!.style.transform = 'rotate(' + d.seconds * 200 + 'deg)'
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    scrub(false)
    if (d.moved) {
      if (d.playing) play(track)
    } else if (e.type === 'pointerup') toggle()
  }
  function arrows(e: React.KeyboardEvent) {
    const values: Record<string, number> = {
      Home: 0,
      End: current.duration - 0.1,
      ArrowUp: elapsed + 5,
      ArrowRight: elapsed + 5,
      ArrowDown: elapsed - 5,
      ArrowLeft: elapsed - 5,
    }
    if (e.key in values) {
      e.preventDefault()
      seek(values[e.key])
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      toggle()
    }
  }
  return (
    <Stage kind="listening" name="Turntable">
      <div className="record-wall" style={{ backgroundColor: inks[track] }} />
      <div className="stage-body">
        <div className="stage-object">
          <div className="machine">
            <img
              alt="Silver direct-drive turntable"
              className="base-plate"
              src="/objects/deck.webp"
              draggable={false}
            />
            <div
              className="platter"
              role="slider"
              tabIndex={0}
              aria-label="Scrub record"
              aria-valuemin={0}
              aria-valuemax={current.duration}
              aria-valuenow={Math.floor(elapsed)}
              aria-valuetext={time(elapsed)}
              onPointerDown={grip}
              onPointerMove={spin}
              onPointerUp={release}
              onPointerCancel={release}
              onLostPointerCapture={release}
              onKeyDown={arrows}
            >
              <span ref={label} className="stamp" style={{ backgroundColor: labels[track] }}>
                <strong>g funk</strong>
                <span className="stamp-line">
                  <span>gf–0{track + 1}</span>
                  <span>33⅓</span>
                </span>
                <b>{current.name}</b>
              </span>
            </div>
            <img
              className="tonearm"
              alt=""
              src="/objects/arm.webp"
              style={{ transform: 'rotate(' + (playing || scrubbing ? 30.1 + pct * 21.7 : 0) + 'deg)' }}
            />
            <button
              className="machine-run"
              aria-label={playing ? 'Stop turntable' : 'Start turntable'}
              onClick={toggle}
            >
              {playing && <Pause fill="currentColor" />}
            </button>
            <button
              className="power-switch"
              aria-label="Toggle motor"
              onClick={toggle}
              aria-pressed={playing}
            />
            {[false, true].map((v, i) => (
              <button
                key={i}
                className={'machine-speed speed-' + i}
                aria-label={v ? '45 RPM' : '33⅓ RPM'}
                aria-pressed={fast === v}
                onClick={() => setFast(v)}
              />
            ))}
            <div className="fader-track">
              <span className="fader-cap" style={{ top: (pitch + 8) * 6.25 + '%' }} />
              <input
                aria-label="Turntable pitch"
                value={pitch}
                aria-valuetext={speed}
                type="range"
                min="-8"
                max="8"
                step=".1"
                onChange={(e) => tune(+e.target.value)}
              />
            </div>
          </div>
          <p className="hint">
            <MoveHorizontal size={16} />
            Drag the record to scrub
          </p>
        </div>
        <div className="stage-controls">
          <div className="row">
            <span className="mono">
              <span className="lower">g funk</span> Radio &nbsp; / &nbsp; {num(track + 1)}
            </span>
            <a className="radio-store" href={current.preview.link} target="_blank" rel="noreferrer">
              <img src="/art/itunes.svg" alt={'Get ' + current.name + ' on iTunes'} />
            </a>
          </div>
          <h2 key={track} aria-live="polite" className="ink">
            {current.name}
          </h2>
          <small>{current.artist} · Preview courtesy of iTunes</small>
          <div className="deck-seek">
            <span>{time(elapsed)}</span>
            <div>
              <svg viewBox="0 0 480 60" preserveAspectRatio="none" aria-hidden="true">
                {current.peaks.map((v, j) => (
                  <path
                    key={j}
                    d={'M' + (3 * j + 1) + ' ' + (30 - 0.28 * v) + 'v' + 0.56 * v}
                    stroke="currentColor"
                    strokeWidth="1.6"
                    opacity={j / 160 <= pct ? 1 : 0.48}
                  />
                ))}
              </svg>
              {cue != null && <b style={{ left: (cue / current.duration) * 100 + '%' }} />}
              <input
                aria-label="Seek on deck"
                type="range"
                min={0}
                max={current.duration}
                value={elapsed}
                step=".1"
                onChange={(e) => seek(+e.target.value)}
              />
            </div>
            <span>{time(current.duration)}</span>
          </div>
          <div className="deck-trans">
            <button aria-label="Restart preview" title="Restart preview" onClick={() => seek(0)}>
              <RotateCcw />
            </button>
            <button aria-label="Previous on deck" onClick={() => advance(-1)}>
              <SkipBack fill="currentColor" />
            </button>
            <button
              className="big-run"
              aria-label={playing ? 'Pause on deck' : 'Play on deck'}
              onClick={toggle}
            >
              {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            </button>
            <button aria-label="Next on deck" onClick={() => advance(1)}>
              <SkipForward fill="currentColor" />
            </button>
            <button
              aria-label="Restore original speed"
              title="Restore original speed"
              onClick={() => {
                setFast(false)
                tune(0)
              }}
            >
              <RotateCcw />
            </button>
          </div>
          <div className="speed-row">
            <button onClick={() => setFast(!fast)} aria-label="Change RPM">
              {rpm === 45 ? '45' : '33⅓'} RPM
            </button>
            <span>{rate.toFixed(2)}×</span>
            <label>
              Pitch{' '}
              <input
                type="range"
                min="-8"
                max="8"
                step=".1"
                aria-label="Adjust pitch"
                value={pitch}
                onChange={(e) => tune(+e.target.value)}
              />{' '}
              <b>{speed}</b>
            </label>
          </div>
          <div className="cue-row">
            <button onClick={() => setMarkers({ ...markers, [track]: audio.currentTime })}>
              {cue == null ? 'Set cue' : 'Move cue'}
            </button>
            <button disabled={cue == null} onClick={() => seek(cue)}>
              Cue &nbsp;{cue == null ? '–:––' : time(cue)}
            </button>
            {cue != null && (
              <button
                onClick={() => {
                  const next = { ...markers }
                  delete next[track]
                  setMarkers(next)
                }}
              >
                Clear cue
              </button>
            )}
          </div>
          <div className="track-bank">
            {tracks.map((t, i) => (
              <button
                key={t.name}
                aria-label={'Play ' + t.name}
                aria-current={i === track}
                title={t.name}
                onClick={() => (i === track ? toggle() : play(i))}
              >
                {num(i + 1)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Stage>
  )
}
