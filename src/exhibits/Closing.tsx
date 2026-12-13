import { useEffect, useState } from 'react'
import { ArrowRight, ArrowLeft, Pause, Play, Plus, ArrowUpRight } from 'lucide-react'
import { useCommunity } from '../community'
import { useMuseum, type View } from '../museum'
import { Title } from '../components/Shared'
import { num } from '../utils'

const archive = [
  ['The album itself screams summer vibes.', 'Ghostchase', 'Regulate… g funk Era', 'Discogs, 2026'],
  [
    'I prefer Doggystyle to The Chronic. There, I said it.',
    'lethalnezzle',
    'Doggystyle',
    'Best Ever Albums, 2012',
  ],
  [
    'lol my mom’s jamming this right now. regulate kills.',
    'LapisLazuli',
    'Regulate… g funk Era',
    'Sputnikmusic, 2015',
  ],
  ['…give credit where credit is due…', 'The_Unknown_Artist', 'Above the Law', 'Discogs, 2026'],
  ['Man I haven’t heard this in a while.', 'bloc', 'The Chronic', 'Sputnikmusic, 2018'],
]
const more: [string, View][] = [
  ['Fan map', 'fanmap'],
  ['Vote for a track', 'ballot'],
  ['Five picks', 'curator'],
  ['In memory', 'tribute'],
  ['Tour prints', 'prints'],
]
export function Closing() {
  const { open } = useMuseum()
  const { data } = useCommunity()
  const [n, index] = useState(0)
  const [paused, pause] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const items = [...data.memories.map((m) => [m.story, m.name, m.city, 'Visitor']), ...archive]
  const [story, author, subject, source] = items[n % items.length]
  useEffect(() => {
    if (paused) return
    const id = window.setInterval(() => index((v) => (v + 1) % items.length), 8800)
    return () => clearInterval(id)
  }, [paused, items.length])
  function move(dir: number) {
    pause(true)
    index((v) => (v + dir + items.length) % items.length)
  }
  return (
    <>
      <Title first="In their" last="words." />
      <div className="spread closing">
        <div>
          <div className="row">
            <span className="mono">Fan wall / {num((n % items.length) + 1)}</span>
            <div className="arrows">
              <button className="circle" aria-label="Previous memory" onClick={() => move(-1)}>
                <ArrowLeft />
              </button>
              <button
                className="circle"
                onClick={() => pause(!paused)}
                aria-label={paused ? 'Resume memories' : 'Pause memories'}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button className="circle" aria-label="Next memory" onClick={() => move(1)}>
                <ArrowRight />
              </button>
            </div>
          </div>
          <blockquote key={story}>
            “{story}”
            <footer>
              {author} · {subject}
              <small>{source === 'Visitor' ? 'Visitor memory' : 'Archive · ' + source}</small>
            </footer>
          </blockquote>
        </div>
        <div className="more">
          <button className="pill" onClick={() => open('memory')}>
            Add a memory <Plus />
          </button>
          {more.map(([title, view]) => (
            <button className="row" key={view} onClick={() => open(view)}>
              {title}
              <ArrowUpRight />
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
