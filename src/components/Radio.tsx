import { forwardRef, memo, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { ListMusic, Pause, Play, SkipBack, SkipForward, Volume1, Volume2, VolumeX, X } from 'lucide-react'
import { tracks } from '../radio'
import { time, useSaved, num } from '../utils'
import { releaseAudio, takeAudio } from '../audio'
import { useMuseum } from '../museum'
import { Turntable } from '../objects/Turntable'

export type RadioHandle = { select: (track: number) => void }
const Wave = memo(function Wave({ peaks }: { peaks: number[] }) {
  return (
    <svg viewBox="0 0 640 44" preserveAspectRatio="none" aria-hidden="true">
      {peaks.map((n, i) => (
        <path
          key={i}
          d={'M' + (i * 4 + 1) + ' ' + (22 - n * 0.2) + 'v' + n * 0.4}
          strokeWidth="1.75"
          strokeLinecap="round"
          stroke="currentColor"
        />
      ))}
    </svg>
  )
})

export const Radio = forwardRef<RadioHandle, functionProps>(function Radio({ onError }, ref) {
  const { exhibit, showObject } = useMuseum()
  const [fast, setFast] = useState(false)
  const [pitch, tune] = useState(0)
  const rate = (fast ? 1.35 : 1) * (1 + pitch / 100)
  const audio = useRef<HTMLAudioElement>(null)
  const pop = useRef<HTMLDialogElement>(null)
  const [playing, setPlaying] = useState(false)
  const [savedTrack, setTrack] = useSaved('track', 0)
  const track = tracks[savedTrack] ? savedTrack : 0
  const [volume, setVolume] = useSaved('volume', 0.66)
  const [muted, setMuted] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [showVol, setShowVol] = useState(false)
  const current = tracks[track] || tracks[0]
  const pct = Math.min(100, (elapsed / current.duration) * 100)
  useEffect(() => {
    const el = audio.current!
    el.preservesPitch = false
    el.defaultPlaybackRate = rate
    el.playbackRate = rate
  }, [rate, track])
  useEffect(() => {
    if (audio.current) {
      audio.current.volume = volume
      audio.current.muted = muted
    }
  }, [volume, muted])
  useEffect(() => () => releaseAudio('radio'), [])
  function play(index: number) {
    const el = audio.current!
    takeAudio('radio', () => el.pause())
    const src = tracks[index].preview.src
    if (el.src !== src) {
      setTrack(index)
      setElapsed(0)
      el.src = src
    }
    el.play().catch((error: Error) => {
      if (error.name !== 'AbortError') onError('This preview is unavailable. Choose another record.')
    })
  }
  useImperativeHandle(ref, () => ({ select: play }))
  function toggle() {
    if (audio.current!.paused) play(track)
    else audio.current!.pause()
  }
  function advance(direction: number) {
    play((track + tracks.length + direction) % tracks.length)
  }
  return (
    <aside aria-label="g funk Radio" className={'radio' + (playing ? ' is-playing' : '')}>
      <audio
        ref={audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
        onEnded={() => setPlaying(false)}
      />
      <button
        className="track-info"
        onClick={() => showObject('turntable')}
        title="Open turntable"
        aria-label={'Turntable, ' + current.name}
      >
        <img className="disc" src="/art/vinyl.webp" alt="" />
        <span>
          <strong>{current.artist}</strong>
          <b>{current.name}</b>
        </span>
      </button>
      <div className="transport">
        <button aria-label="Previous track" onClick={() => advance(-1)}>
          <SkipBack />
        </button>
        <button className="play" onClick={toggle} aria-label={playing ? 'Pause radio' : 'Play radio'}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button aria-label="Next track" onClick={() => advance(1)}>
          <SkipForward />
        </button>
      </div>
      <div className="scrub">
        <span>{time(elapsed)}</span>
        <div className="wave">
          <Wave peaks={current.peaks} />
          <div className="played" style={{ clipPath: 'inset(0 ' + (100 - pct) + '% 0 0)' }}>
            <Wave peaks={current.peaks} />
          </div>
          <input
            aria-label="Seek through track"
            aria-valuetext={time(elapsed)}
            type="range"
            min="0"
            max={current.duration}
            step=".1"
            value={elapsed}
            onChange={(e) => {
              audio.current!.currentTime = +e.target.value
              setElapsed(+e.target.value)
            }}
          />
        </div>
        <span>{time(current.duration)}</span>
      </div>
      <a className="radio-credit" href={current.preview.link} target="_blank" rel="noreferrer">
        <img src="/art/itunes.svg" alt={'Get ' + current.name + ' on iTunes'} />
        <small>Preview courtesy of iTunes</small>
      </a>
      <div className="extras">
        <div
          className="volume"
          onMouseEnter={() => setShowVol(true)}
          onMouseLeave={() => setShowVol(false)}
          onFocus={() => setShowVol(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setShowVol(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setShowVol(false)
          }}
        >
          <button
            aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
            onClick={() => {
              if (!volume) {
                setVolume(0.6)
                setMuted(false)
              } else setMuted(!muted)
            }}
          >
            {muted || !volume ? <VolumeX /> : volume < 0.5 ? <Volume1 /> : <Volume2 />}
          </button>
          {showVol && (
            <div className="vol-range">
              <input
                aria-label="Volume"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setVolume(+e.target.value)
                  setMuted(false)
                }}
              />
            </div>
          )}
        </div>
        <button aria-label="Open playlist" onClick={() => pop.current?.showModal()}>
          <ListMusic />
        </button>
      </div>
      {exhibit === 'turntable' && (
        <Turntable
          {...{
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
          }}
          audio={audio.current!}
        />
      )}
      <dialog
        ref={pop}
        className="sheet radio-list"
        aria-label="Radio playlist"
        onClick={(e) => {
          if (e.target === pop.current) pop.current.close()
        }}
      >
        <div className="sheet-inner">
          <div className="row">
            <h2>
              <span className="lower">g funk</span> Radio
            </h2>
            <button className="circle" aria-label="Close playlist" onClick={() => pop.current?.close()}>
              <X />
            </button>
          </div>
          <p>Song previews provided courtesy of iTunes.</p>
          {tracks.map((item, i) => (
            <button
              className="queue-line"
              key={item.name}
              aria-current={track === i}
              onClick={() => {
                if (i === track) toggle()
                else play(i)
              }}
            >
              <span className="mono">{num(i + 1)}</span>
              <span>
                {item.name}
                <small>{item.artist}</small>
              </span>
              <span>{time(item.duration)}</span>
              {playing && i === track ? <Pause /> : <Play />}
            </button>
          ))}
          <a className="radio-store" href={current.preview.link} target="_blank" rel="noreferrer">
            <img src="/art/itunes.svg" alt={'Get ' + current.name + ' on iTunes'} />
          </a>
          <label className="queue-volume">
            <Volume2 /> Volume{' '}
            <input
              aria-label="Playlist volume"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setVolume(+e.target.value)
                setMuted(false)
              }}
            />
          </label>
        </div>
      </dialog>
    </aside>
  )
})
type functionProps = { onError: (message: string) => void }
