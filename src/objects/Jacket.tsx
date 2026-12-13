import { useEffect, useRef, useState } from 'react'
import { type Album, cover } from '../catalog'
import { takeAudio, releaseAudio } from '../audio'
import { PreviewRow } from '../exhibits/SamplePlayer'
import streams from '../previews.json'
import './jacket.css'

export function Jacket({ album, large = false }: { album: Album; large?: boolean }) {
  return (
    <span className="jacket">
      <span className="pressing">
        <img src="/objects/pressing.webp" draggable={false} loading={large ? 'eager' : 'lazy'} alt="" />
        {large && <span className="paper-center" />}
      </span>
      <span className="cardboard">
        <img
          loading={large ? 'eager' : 'lazy'}
          draggable={false}
          alt={large ? album.title + ' cover' : ''}
          src={cover(album.id)}
        />
      </span>
    </span>
  )
}

export function LinerRecord({ album }: { album: Album }) {
  const id = streams.findIndex((t) => t.album === album.id)
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, play] = useState(false)
  const [elapsed, tick] = useState(0)
  const [waiting, wait] = useState(false)
  const [error, fail] = useState(false)
  useEffect(() => {
    const a = audio.current
    return () => {
      a?.pause()
      releaseAudio('album')
    }
  }, [])
  if (id < 0) return <h4>{album.cut}</h4>
  function toggle() {
    const a = audio.current!
    if (!a.paused) {
      a.pause()
      return
    }
    if (a.ended || a.currentTime > 29.94) a.currentTime = 0
    takeAudio('album', () => a.pause())
    fail(false)
    wait(true)
    a.play().catch((e: Error) => {
      if (e.name !== 'AbortError') {
        fail(true)
        wait(false)
        releaseAudio('album')
      }
    })
  }
  return (
    <div className="album-player" data-playing={playing}>
      <audio
        src={streams[id].src}
        ref={audio}
        preload="none"
        onTimeUpdate={(e) => tick(e.currentTarget.currentTime)}
        onPlaying={() => {
          play(true)
          wait(false)
        }}
        onPause={() => {
          play(false)
          wait(false)
          releaseAudio('album')
        }}
      />
      <button
        className="jacket-play"
        aria-label={(playing ? 'Pause ' : 'Play ') + album.cut + ' on vinyl'}
        onClick={toggle}
      >
        <Jacket album={album} large />
      </button>
      <div className="sample-row" data-current={playing}>
        <PreviewRow
          {...{ id, active: playing, waiting, elapsed, toggle }}
          song={['', '', album.cut]}
          seek={(seconds) => {
            audio.current!.currentTime = seconds
            tick(seconds)
          }}
        />
      </div>
      <div role="status" className="credit-line">
        {error ? 'Preview unavailable. Try the store link.' : 'Preview provided courtesy of iTunes'}
      </div>
    </div>
  )
}
