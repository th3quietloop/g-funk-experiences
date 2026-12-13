import { useCallback, useEffect, useRef, useState } from 'react'
import { Bookmark, ArrowUpRight, Menu, ChevronDown } from 'lucide-react'
import { Cut } from './components/Cut'
import { Poster, Wordmark } from './components/Poster'
import { Radio, type RadioHandle } from './components/Radio'
import { Panels } from './components/Panels'
import { Chapter, Outside } from './components/Shared'
import { chapters } from './catalog'
import { Context, shop, shows, type Page, type View, type ExhibitObject } from './museum'
import { Community, useCommunityState } from './community'
import { useSaved, urlFor } from './utils'
import { Roots } from './exhibits/Roots'
import { Builders } from './exhibits/Builders'
import { Shelf } from './exhibits/Shelf'
import { Ride } from './exhibits/Ride'
import { Legacy } from './exhibits/Legacy'
import { Closing } from './exhibits/Closing'
import './exhibits/exhibits.css'

const exhibits = [Roots, Builders, Shelf, Ride, Legacy, Closing]
const targetFor = (id: string) =>
  id === 'beat-lab'
    ? chapters[1].id
    : id.startsWith('branch-')
      ? chapters[4].id
      : id.startsWith('place-')
        ? chapters[3].id
        : id
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function jumpInstant(target: HTMLElement) {
  target.scrollIntoView({ behavior: 'instant', block: 'start' })
  target.focus({ preventScroll: true })
}
let cancelTravel = () => {}
function travel(target: HTMLElement) {
  cancelTravel()
  const start = window.scrollY,
    end = target.getBoundingClientRect().top + start - document.querySelector('header')!.offsetHeight
  if (reduce() || Math.abs(end - start) < 80) {
    jumpInstant(target)
    return
  }
  if (end < start || end - start > innerHeight * 2.64) {
    if (!document.startViewTransition) {
      jumpInstant(target)
      return
    }
    const transition = document.startViewTransition(() => jumpInstant(target))
    cancelTravel = () => transition.skipTransition()
    return
  }
  const t = performance.now()
  let id = 0
  function stop() {
    cancelAnimationFrame(id)
    cancelTravel = () => {}
    window.removeEventListener('pointerdown', stop)
    window.removeEventListener('wheel', stop)
    window.removeEventListener('touchstart', stop)
    window.removeEventListener('keydown', stop)
  }
  function draw(now: number) {
    const f = Math.min(1, (now - t) / (target === document.getElementById(chapters[0].id) ? 1530 : 1170))
    // Pause the camera briefly as the sleeve and year lock into place.
    const k =
      f < 0.48
        ? (0.46 * (1 - Math.cos((Math.PI * f) / 0.48))) / 2
        : 0.46 + (0.54 * (1 - Math.cos((Math.PI * (f - 0.48)) / 0.52))) / 2
    window.scrollTo({ top: start + (end - start) * k, behavior: 'instant' })
    if (f < 1) id = requestAnimationFrame(draw)
    else {
      stop()
      jumpInstant(target)
    }
  }
  cancelTravel = stop
  window.addEventListener('pointerdown', stop)
  window.addEventListener('wheel', stop, { passive: true })
  window.addEventListener('touchstart', stop, { passive: true })
  window.addEventListener('keydown', stop)
  id = requestAnimationFrame(draw)
}

export function App() {
  const community = useCommunityState()
  const [stack, setStack] = useState<Page[]>([])
  const [exhibit, show] = useState<ExhibitObject | null>(null)
  const [msg, setMsg] = useState('')
  const timer = useRef(0)
  const [visited, mark] = useSaved<number[]>('stops', [])
  const [saved, save] = useSaved<string[]>('crate', [])
  const radio = useRef<RadioHandle>(null)
  const open = useCallback((view: View, id = '') => setStack((list) => [...list, { view, id }]), [])
  const dismiss = (target?: HTMLElement) => {
    const menu = document.querySelector<HTMLDialogElement>('dialog.full-menu[open]')
    if (!menu || reduce()) {
      setStack([])
      return
    }
    if (menu.dataset.closing) return
    menu.dataset.closing = 'true'
    target?.scrollIntoView({ behavior: 'instant', block: 'start' })
    const out = menu.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], {
      duration: 410,
      easing: 'cubic-bezier(.65,0,.24,1)',
      fill: 'forwards',
    })
    out.onfinish = () => {
      delete menu.dataset.closing
      menu.close()
      out.cancel()
      setStack([])
      target?.focus({ preventScroll: true })
    }
  }
  const close = () => dismiss()
  const jump = (id: string) => {
    const target = document.getElementById(targetFor(id))
    if (!target) return
    const inPanel = stack.length > 0
    const inMenu = stack.at(-1)?.view === 'menu' && !reduce()
    if (location.hash !== '#' + id) history.pushState(null, '', urlFor(id))
    if (target.id !== id) window.dispatchEvent(new HashChangeEvent('hashchange'))
    dismiss(target)
    if (!inMenu) requestAnimationFrame(() => (inPanel ? jumpInstant(target) : travel(target)))
  }
  const toast = useCallback((s: string) => {
    clearTimeout(timer.current)
    setMsg(s)
    timer.current = window.setTimeout(() => setMsg(''), 2200)
  }, [])
  function toggle(id: string) {
    const had = saved.includes(id)
    save(had ? saved.filter((k) => k !== id) : [...saved, id])
    if (!stack.length) toast(had ? 'Removed from crate' : 'Saved to crate')
  }
  useEffect(() => {
    function route() {
      cancelTravel()
      const id = location.hash.slice(1)
      const target = document.getElementById(targetFor(id))
      if (target) jumpInstant(target)
    }
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (document.querySelector('dialog.radio-list[open],dialog.stage[open]')) return
        setStack([{ view: 'search', id: '' }])
      }
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const el of entries) {
          if (!el.isIntersecting) continue
          const index = chapters.findIndex((c) => c.id === el.target.id)
          mark((prev) => (prev.includes(index) ? prev : [...prev, index]))
        }
      },
      { rootMargin: '-16% 0px -30% 0px' },
    )
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const el of entries)
          if (el.isIntersecting) {
            el.target.classList.add('is-here')
            reveal.unobserve(el.target)
          }
      },
      { rootMargin: '0px 0px -50px 0px' },
    )
    document.querySelectorAll('.chapter').forEach((node) => {
      observer.observe(node)
      reveal.observe(node)
    })
    window.addEventListener('keydown', shortcut)
    window.addEventListener('popstate', route)
    if (location.hash) document.fonts.ready.then(() => requestAnimationFrame(route))
    return () => {
      cancelTravel()
      observer.disconnect()
      reveal.disconnect()
      window.removeEventListener('keydown', shortcut)
      window.removeEventListener('popstate', route)
    }
  }, [mark])
  return (
    <Context.Provider
      value={{
        exhibit,
        showObject: (object) => {
          setStack([])
          show(object)
        },
        open,
        close,
        jump,
        toast,
        saved,
        visited,
        toggle,
        saveAll: (ids) => save([...new Set([...saved, ...ids])]),
        play: (i) => radio.current?.select(i),
      }}
    >
      <Community.Provider value={community}>
        <header className="header">
          <Wordmark />
          <nav aria-label="Museum">
            <button onClick={() => open('menu')}>
              Chapters <ChevronDown size={17} />
            </button>
            {[
              ['Record Shelf', chapters[2].id],
              ['Family Tree', chapters[4].id],
            ].map(([name, id]) => {
              return (
                <a
                  key={id}
                  href={'#' + id}
                  onClick={(e) => {
                    e.preventDefault()
                    jump(id)
                  }}
                >
                  {name}
                </a>
              )
            })}
          </nav>
          <div className="utilities">
            <a href={shop} target="_blank" rel="noreferrer">
              Shop <ArrowUpRight size={18} />
            </a>
            <button aria-label="Saved records" title="My crate" onClick={() => open('crate')}>
              <Bookmark />
              {saved.length > 0 && <i className="saved-dot" />}
            </button>
            <button aria-label="Menu" onClick={() => open('menu')}>
              <Menu />
            </button>
          </div>
        </header>
        <main>
          {exhibits.map((Exhibit, i) => (
            <div key={chapters[i].id}>
              <Cut index={i}>{!i && <Poster />}</Cut>
              <Chapter i={i}>
                <Exhibit />
              </Chapter>
            </div>
          ))}
        </main>
        <footer className="foot">
          <a
            className="brand"
            href="#opening"
            onClick={(e) => {
              e.preventDefault()
              jump('opening')
            }}
          >
            g funk Museum
          </a>
          <Outside href={shop}>Shop</Outside>
          <Outside href={shows}>Tour dates</Outside>
          <button onClick={() => open('signup')}>Updates</button>
          <button onClick={() => open('info')}>About & privacy</button>
        </footer>
        <Radio ref={radio} onError={toast} />
        <Panels stack={stack} back={() => setStack((s) => s.slice(0, -1))} />
        {msg && (
          <div role="status" className="toast">
            {msg}
          </div>
        )}
      </Community.Provider>
    </Context.Provider>
  )
}
