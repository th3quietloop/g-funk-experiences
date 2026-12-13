import { useEffect, useRef, useState, useCallback } from 'react'
import { mixer, trigger, stepLength, type Pattern } from './groove'
import { releaseAudio, takeAudio } from './audio'
import { useMuseum } from './museum'

// Preview a side with exactly the same timing and mix as the sequencer.
export function useTransport(owner: 'lab' | 'tape', pattern: Pattern | null) {
  const { toast } = useMuseum()
  const [playing, run] = useState(false)
  const [head, setHead] = useState(-1)
  const latest = useRef(pattern)
  const shutdown = useRef<() => void>(() => {})
  const clock = useRef<AudioContext | null>(null)
  const stop = useCallback(() => shutdown.current(), [])
  useEffect(() => {
    latest.current = pattern
  }, [pattern])
  useEffect(() => stop, [stop])
  function start() {
    if (clock.current) {
      shutdown.current()
      return
    }
    if (!latest.current) return
    const ctx = new AudioContext()
    clock.current = ctx
    const bus = mixer(ctx)
    let n = 0,
      when = ctx.currentTime + 0.045
    const timers = new Set<number>()
    const schedule = () => {
      if (ctx.currentTime > when + 0.1) when = ctx.currentTime + 0.025
      while (when < ctx.currentTime + 0.095) {
        const step = n++ % 16,
          p = latest.current!
        trigger(bus, when, step, p)
        if (owner === 'lab') {
          const id = window.setTimeout(
            () => {
              setHead(step)
              timers.delete(id)
            },
            Math.max(0, (when - ctx.currentTime) * 1000),
          )
          timers.add(id)
        }
        when += stepLength(p, step)
      }
    }
    const id = window.setInterval(schedule, 25)
    const stop = () => {
      if (ctx !== clock.current) return
      clearInterval(id)
      timers.forEach(clearTimeout)
      run(false)
      clock.current = null
      setHead(-1)
      releaseAudio(owner)
      void ctx.close()
    }
    shutdown.current = stop
    takeAudio(owner, stop)
    run(true)
    ctx
      .resume()
      .then(() => {
        if (clock.current === ctx) schedule()
      })
      .catch(() => {
        stop()
        toast('Could not start sound.')
      })
  }
  return { playing, head, start, stop }
}
