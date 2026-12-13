import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Download,
  Headphones,
  Link2,
  Search,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { chapters, record } from '../catalog'
import { num, spotify, urlFor, video } from '../utils'
import { useMuseum } from '../museum'

// Keep the artist initial and the genre in lowercase inside uppercase display type.
export function displayType(text: string) {
  return text.split(/(\bg funk\b|\bg\b)/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="lower">
        {part}
      </span>
    ) : (
      part
    ),
  )
}

export function Outside({
  href,
  children,
  style = '',
  label,
}: {
  href: string
  children: ReactNode
  style?: string
  label?: string
}) {
  return (
    <a href={href} className={style || 'out'} target="_blank" rel="noreferrer" aria-label={label}>
      {children}
      <ArrowUpRight size={17} />
    </a>
  )
}
export function Listen({ name }: { name: string }) {
  return (
    <div className="listen">
      <Outside style="pill" href={spotify(name)}>
        Spotify
      </Outside>
      <Outside href={video(name)}>YouTube</Outside>
    </div>
  )
}
export function Share({ id, label = 'Copy link' }: { id: string; label?: string }) {
  const { toast } = useMuseum()
  const [copied, setCopied] = useState(false)
  async function copy() {
    const url = urlFor(id)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast('Link copied')
      setTimeout(() => setCopied(false), 2100)
    } catch {
      window.prompt('Copy this link', url)
    }
  }
  return (
    <button className="text-btn" onClick={copy}>
      <Link2 />
      {copied ? 'Copied' : label}
    </button>
  )
}
export function Save({ id, full = false }: { id: string; full?: boolean }) {
  const { toggle, saved } = useMuseum()
  const on = saved.includes(id)
  return (
    <button
      className={full ? 'text-btn save' : 'icon save'}
      aria-label={(on ? 'Remove ' : 'Save ') + record(id).title + (on ? ' from crate' : ' to crate')}
      aria-pressed={on}
      onClick={() => toggle(id)}
    >
      <Bookmark fill={on ? 'currentColor' : 'none'} />
      {full && (on ? 'Saved to crate' : 'Save to crate')}
    </button>
  )
}
export function Field({
  value,
  change,
  label,
}: {
  value: string
  change: (s: string) => void
  label: string
}) {
  return (
    <label className="search">
      <Search size={19} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}

export function useRail(resetOn: string) {
  const ref = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState([true, false])
  useEffect(() => {
    const node = ref.current!
    const measure = () => {
      const first = node.scrollLeft < 3,
        last = node.scrollLeft + node.clientWidth >= node.scrollWidth - 3
      setEdges((prev) => (prev[0] === first && prev[1] === last ? prev : [first, last]))
    }
    node.scrollTo({ left: 0, behavior: 'instant' })
    const resize = new ResizeObserver(measure)
    resize.observe(node)
    node.addEventListener('scroll', measure)
    measure()
    return () => {
      resize.disconnect()
      node.removeEventListener('scroll', measure)
    }
  }, [resetOn])
  function arrows(name: string) {
    function advance(dir: number) {
      const node = ref.current!
      const width =
        (node.firstElementChild?.getBoundingClientRect().width ?? 0) +
        parseFloat(getComputedStyle(node).columnGap)
      node.scrollBy({ left: width * dir * Math.max(1, Math.floor((node.offsetWidth + 2) / width)) })
    }
    return (
      <div className="arrows">
        <button
          className="circle"
          disabled={edges[0]}
          onClick={() => advance(-1)}
          aria-label={'Previous ' + name}
        >
          <ArrowLeft />
        </button>
        <button className="circle" disabled={edges[1]} onClick={() => advance(1)} aria-label={'Next ' + name}>
          <ArrowRight />
        </button>
      </div>
    )
  }
  return { ref, arrows }
}
export function Chapter({ i, children }: { i: number; children: ReactNode }) {
  const info = chapters[i]
  const { open, jump, play } = useMuseum()
  const next = chapters[i + 1]
  return (
    <section tabIndex={-1} className={'chapter ch-' + i} id={info.id} aria-label={info.title}>
      <div className="chapter-head">
        <b>{num(i + 1)}</b>
        <span>{i === 2 ? info.title : info.section}</span>
        <i>/</i>
        <span>{info.era}</span>
        <button
          className="icon"
          aria-label={'Play chapter ' + (i + 1) + ' song preview'}
          title="Play chapter song preview"
          onClick={() => play(i)}
        >
          <Headphones />
        </button>
      </div>
      {children}
      <div className="chapter-actions">
        <button className="text-btn" onClick={() => open('sources', String(i))}>
          <BookOpen />
          Sources
        </button>
        <button className="text-btn" onClick={() => open('prints', String(i))}>
          <Download />
          Chapter print
        </button>
        <Share id={info.id} />
        <button className="text-btn next" onClick={() => jump(next?.id ?? 'opening')}>
          {next ? 'Next chapter' : 'Back to top'}
          {next ? <ArrowRight /> : <ArrowUp />}
        </button>
      </div>
    </section>
  )
}
export function Title({ first, last, children }: { first: string; last: string; children?: ReactNode }) {
  return (
    <div className="chapter-title">
      <h2 className="ink">
        {first} <span>{last}</span>
      </h2>
      {children}
    </div>
  )
}
