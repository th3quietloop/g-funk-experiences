import { Cassette } from '../objects/Cassette'
import { displayType } from './Shared'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { chapters, cover } from '../catalog'
import './cut.css'

// Each cut features a record or object, never a portrait animation.
const scenes = [
  ['1964', '1975', 'haywood', 'Leon Haywood', 'I Want’a Do Something Freaky to You'],
  ['1975', '1990', 'tape', 'Above the Law', 'Livin’ Like Hustlers'],
  ['1990', '1994', 'regulate', 'Warren g', 'Regulate… g funk Era'],
  ['1994', '1964', 'wheel', 'Chevrolet', 'Impala • Wire wheels'],
  ['1964', '1999', '2001', 'Dr. Dre', '2001'],
  ['1999', '2022', 'vinyl', 'Inglewood', 'Super Bowl LVI'],
]
const ease = (n: number) => {
  const p = Math.min(1, Math.max(0, n))
  return p * p * (3 - 2 * p)
}
function digits(prev: string, next: string) {
  return [...next].map((d, i) => (
    <span key={i} className="reel">
      <span data-wheel={i}>
        {prev[i] !== d && <b>{prev[i]}</b>}
        <b>{d}</b>
      </span>
    </span>
  ))
}
export function Cut({ index, children }: { index: number; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [from, to, art, artist, title] = scenes[index]
  useLayoutEffect(() => {
    const node = ref.current!,
      inner = node.firstElementChild as HTMLElement
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const head = document.querySelector('header')!
    const frameArt = node.querySelector('figure')!
    const intro = node.querySelector<HTMLElement>('.opening')
    const wheels = Array.from(node.querySelectorAll<HTMLElement>('[data-wheel]')).filter(
      (el) => el.childElementCount > 1,
    )
    let frame = 0
    function draw() {
      frame = 0
      const rect = node.getBoundingClientRect()
      const view = innerHeight
      if (rect.bottom < 0 || rect.top > view) return
      const bar = head.offsetHeight
      const pin = index === 0
      const progress = reduced.matches
        ? 0
        : pin
          ? (bar - rect.top) / Math.max(1, rect.height - inner.offsetHeight)
          : (view - rect.top) / (view - bar)
      const cut = ease((progress - 0.03) / 0.52)
      const enter = ease((progress - (pin ? 0.13 : 0.05)) / (pin ? 0.4 : 0.65))
      const exit = pin ? 0 : ease((progress - 1) / 0.8)
      const vars = node.style
      if (pin) {
        // Reframe the car as a sleeve, then reveal the record in the same square.
        const w = inner.clientWidth,
          h = inner.clientHeight,
          side = Math.min(w, h)
        const scale = 1 - cut * (1 - frameArt.offsetWidth / side)
        const insetX = (cut * (w - side)) / 2
        const insetY = (cut * (h - side)) / 2
        vars.setProperty('--shrink', String(scale))
        vars.setProperty('--crop', String(cut))
        vars.setProperty('--x', insetX + 'px')
        vars.setProperty('--y', insetY + 'px')
        vars.setProperty('--lift', cut * 6 + '%')
        vars.setProperty('--wipe', ease((progress - 0.55) / 0.175) * side + 'px')
        vars.setProperty('--edges', String(ease(progress * 8)))
        vars.setProperty('--credit', String(ease((progress - 0.55) / 0.17)))
        vars.setProperty('--label', String(1 - ease((progress - 0.035) / 0.147)))
        if (intro) intro.inert = progress > 0.16
      }
      vars.setProperty('--enter', String(enter))
      vars.setProperty('--ex', String(exit))
      vars.setProperty('--zoom', String((pin ? 1.95 : 1.36) - (pin ? 0.95 : 0.36) * enter + 0.32 * exit))
      for (const wheel of wheels) {
        const i = Number(wheel.dataset.wheel)
        const part = ease((progress - (pin ? 0.28 : 0.13) - i * 0.058) / 0.315)
        wheel.style.transform = 'translate3d(0,' + -50 * part + '%,0)'
      }
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    draw()
    const watch = new ResizeObserver(request)
    watch.observe(node)
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    reduced.addEventListener('change', request)
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
      reduced.removeEventListener('change', request)
    }
  }, [index])
  return (
    <div
      ref={ref}
      className={'sequence scene-' + index}
      id={index === 0 ? 'opening' : undefined}
      tabIndex={index === 0 ? -1 : undefined}
    >
      <div className="cut">
        <div className="era" aria-hidden="true">
          <div className="digits">
            <div>{digits(from, to).slice(0, 2)}</div>
            <div>{digits(from, to).slice(2)}</div>
          </div>
          <figure className={'art-' + art}>
            {art === 'tape' ? (
              <Cassette lazy face={{ title, side: 'A', ink: 1, detail: artist + '  /  ' + to }} />
            ) : (
              <img
                loading={index ? 'lazy' : 'eager'}
                alt=""
                src={
                  art === 'wheel' ? '/objects/wheel.webp' : art === 'vinyl' ? '/art/vinyl.webp' : cover(art)
                }
              />
            )}
          </figure>
          <div className="cut-caption">
            <b>{displayType(artist)}</b>
            <em>{title}</em>
          </div>
        </div>
        {children && <div className="fold">{children}</div>}
      </div>
      <span className="sr">
        {to} • {artist}, {title}. {chapters[index].title}.
      </span>
    </div>
  )
}
