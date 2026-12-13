import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Download, Search, X, Disc3 } from 'lucide-react'
import { chapters, artists, record, records, sources, bibliography, credit, cover, places } from '../catalog'
import { useMuseum, shop, shows, type View, type Page } from '../museum'
import { useCommunity } from '../community'
import { download, num, searchKey, spotify, storageKey } from '../utils'
import { displayType, Listen, Field, Save, Outside } from './Shared'
import { LinerRecord } from '../objects/Jacket'
import { Portrait } from '../exhibits/Builders'
import { Timeline, branches, branchId } from '../exhibits/Legacy'
import { MapPanel, MemoryForm, Vote, Signup, Tribute, Picks } from './CommunityPanels'
import { Prints } from './Prints'
import credits from '../credits.json'
import './panels.css'

function MenuPage() {
  const { visited, open, jump } = useMuseum()
  return (
    <div className="menu-box">
      <div className="menu-index">
        <span>Chapters</span>
        <span>{visited.length} / 6 visited</span>
      </div>
      <div className="menu-chapters">
        {chapters.map(({ title, id }, i) => (
          <div key={id}>
            <button style={{ animationDelay: i * 45 + 90 + 'ms' }} onClick={() => jump(id)}>
              <em>{num(i + 1)}</em>
              {title}
              {visited.includes(i) && <Check aria-label="Visited" />}
            </button>
          </div>
        ))}
      </div>
      <div className="menu-extra">
        <a href={import.meta.env.VITE_RIDE_URL || '/ride.html'}>
          Play the ride <ArrowRight size={18} />
        </a>
        <button onClick={() => open('search')}>
          Search <Search size={18} />
        </button>
        <button onClick={() => open('crate')}>My crate</button>
        <button onClick={() => open('prints')}>Prints</button>
        <Outside href={shop}>Shop</Outside>
        <Outside href={shows}>Shows</Outside>
        <button onClick={() => open('signup')}>Updates</button>
        <button onClick={() => open('info')}>About</button>
      </div>
    </div>
  )
}
function SearchPage() {
  const { open, jump, showObject } = useMuseum()
  const [q, change] = useState('')
  const query = searchKey(q)
  const all: [string, string, () => void][] = [
    ...chapters.map((ch, i): [string, string, () => void] => [
      ch.title,
      'Chapter ' +
        (i + 1) +
        ' · ' +
        ['Sample map', 'Meet the builders', 'Record Shelf', 'West Coast map', 'Family Tree', 'Fan wall'][i],
      () => jump(ch.id),
    ]),
    ['Turntable', 'Radio · Vinyl player', () => showObject('turntable')],
    ['Wire wheel', 'Low and slow · 3D', () => showObject('wheel')],
    ...artists.map((a) => [a.name, a.role, () => open('artist', a.id)] as [string, string, () => void]),
    ...records.map(
      (a) =>
        [a.title, a.artist + ' / ' + a.year + ' / ' + a.cut, () => open('album', a.id)] as [
          string,
          string,
          () => void,
        ],
    ),
    ...places.map(
      (p) =>
        [p.name, 'West Coast map', () => jump('place-' + p.name.replace(' ', '-'))] as [
          string,
          string,
          () => void,
        ],
    ),
    ...branches
      .filter((n) => !artists.some((a) => a.name === n))
      .map((n) => [n, 'Family tree', () => jump(branchId(n))] as [string, string, () => void]),
  ]
  const found = query ? all.filter(([name, desc]) => searchKey(name + desc).includes(query)) : all.slice(0, 9)
  return (
    <>
      <Field label="Search the museum" value={q} change={change} />
      {found.map(([name, desc, run]) => (
        <button className="stack-line" key={name + desc} onClick={run}>
          <span>
            {name}
            <small>{desc}</small>
          </span>
          <ArrowRight />
        </button>
      ))}
      {!found.length && <p>No matches. Try a name, city or year.</p>}
    </>
  )
}
function Crate() {
  const { saved, open, jump } = useMuseum()
  const list = saved.map(record).filter(Boolean)
  function exportList() {
    const text = [
      'g funk Museum / My crate',
      ...list.map(
        (a) => a.artist + ' — ' + a.title + ' (' + a.year + ')\n' + spotify(a.artist + ' ' + a.title),
      ),
    ].join('\n\n')
    download(new Blob([text], { type: 'text/plain' }), 'g-funk-crate.txt')
  }
  return list.length ? (
    <>
      <div className="stack">
        {list.map((a) => (
          <div className="crate-line" key={a.id}>
            <button className="stack-line" onClick={() => open('album', a.id)}>
              <img alt="" src={cover(a.id)} />
              <span>
                {a.title}
                <small>
                  {displayType(a.artist)} / {a.year}
                </small>
              </span>
            </button>
            <Save id={a.id} />
          </div>
        ))}
      </div>
      <button className="pill" onClick={exportList}>
        <Download />
        Export playlist
      </button>
    </>
  ) : (
    <>
      <p>Bookmark a record to keep it here.</p>
      <button className="pill" onClick={() => jump(chapters[2].id)}>
        Browse records <ArrowRight />
      </button>
    </>
  )
}
function AlbumPage({ id }: { id: string }) {
  const a = record(id)
  return (
    <>
      <div className="row liner">
        <span className="mono">
          {displayType(a.artist)} / {a.year}
        </span>
        <Save full id={id} />
      </div>
      <LinerRecord album={a} />
      <p>{a.cue}</p>
      <Listen name={a.artist + ' ' + a.cut} />
      <details>
        <summary>Show the crew</summary>
        <p>{a.crew}</p>
        <small>Selected credits · {a.label}</small>
      </details>
      <Outside href={credit(a.id).page}>Release notes</Outside>
    </>
  )
}
function ArtistPage({ id }: { id: string }) {
  const a = artists.find((a) => a.id === id)!
  const { open } = useMuseum()
  const song = a.song || record(a.album).artist + ' ' + record(a.album).cut
  return (
    <>
      <div className="bio">
        <Portrait id={id} album={a.album} />
        <div>
          <small className="mono">{a.role}</small>
          <p>{a.bio}</p>
        </div>
      </div>
      {a.album ? (
        <button className="text-btn" onClick={() => open('album', a.album)}>
          <Disc3 />
          {record(a.album).title} <ArrowRight />
        </button>
      ) : (
        <h4>Domino / Getto Jam</h4>
      )}
      <Listen name={song} />
    </>
  )
}
function Naming() {
  const [i, set] = useState(0)
  const views = [
    [
      'Above the Law',
      'Cold 187um dates the sound to his early work in Pomona. The group used the name on “Call It What U Want.”',
      'cold',
    ],
    [
      'Warren g',
      'Warren put the name on his 1994 debut. His account starts with a turntable and an MPC.',
      'warren',
    ],
    [
      'Dr. Dre',
      'The Chronic took the sound nationwide. Colin Wolfe played bass and keys in those sessions.',
      'loc',
    ],
  ]
  const [publication, , link] = bibliography[views[i][2] as keyof typeof bibliography]
  return (
    <>
      <div className="choices">
        {views.map(([name], j) => (
          <button key={name} aria-pressed={i === j} onClick={() => set(j)}>
            {name}
          </button>
        ))}
      </div>
      <p>{views[i][1]}</p>
      <Outside href={link}>{publication}</Outside>
    </>
  )
}
function Sources({ i }: { i: number }) {
  const { open } = useMuseum()
  return (
    <>
      <p className="mono">{chapters[i].title}</p>
      {sources[i].map((key) => {
        const [p, n, url] = bibliography[key]
        return (
          <Outside key={key} href={url} style="stack-line">
            <span>
              {n}
              <small>{p}</small>
            </span>
          </Outside>
        )
      })}
      <button className="text-btn" onClick={() => open('credits')}>
        Image credits <ArrowRight />
      </button>
    </>
  )
}
function Credits() {
  return (
    <>
      <p>
        Some portraits are cropped and printed in monochrome. The car, logo and vinyl illustrations were made
        with ImageGen.
      </p>
      <Outside href={bibliography.map[2]}>Los Angeles map · USGS</Outside>
      {Object.entries(credits).map(([id, entry]) => (
        <div className="credit" key={id}>
          <Outside href={entry.credit}>
            {record(id)?.title ||
              artists.find((a) => a.id === id)?.name ||
              (
                {
                  pac: '2Pac',
                  roger: 'Roger Troutman',
                  nipsey: 'Nipsey Hussle',
                  zap: 'Zapp',
                  haywood: 'Leon Haywood / Ticro',
                  parliament: 'Parliament',
                  mcdonald: 'Michael McDonald',
                  george: 'George Clinton',
                } as Record<string, string>
              )[id] ||
              id}
          </Outside>
          {'author' in entry && (
            <small>
              {entry.author.replace('Unknown author Unknown author', 'Unknown author')} ·{' '}
              {entry.licenseURL && entry.license !== 'Fair use' ? (
                <a href={entry.licenseURL} target="_blank" rel="noreferrer">
                  {entry.license}
                </a>
              ) : entry.license === 'Fair use' ? (
                'Archive image'
              ) : (
                entry.license
              )}
            </small>
          )}
        </div>
      ))}
    </>
  )
}
function About() {
  const { api } = useCommunity(),
    { open } = useMuseum()
  const [failed, err] = useState(false)
  async function clear() {
    try {
      await api('forget')
      Object.keys(localStorage)
        .filter((k) => k.startsWith(storageKey))
        .forEach((k) => localStorage.removeItem(k))
      history.replaceState(null, '', location.pathname)
      window.scrollTo({ top: 0, behavior: 'instant' })
      location.reload()
    } catch {
      err(true)
    }
  }
  return (
    <>
      <p>
        An independent guide to g funk. The radio, Sample Map and Record Shelf feature recordings from the
        artists, with previews provided courtesy of iTunes.
      </p>
      <div className="stack">
        <Outside style="stack-line" href={bibliography.origin[2]}>
          Original museum
        </Outside>
        <button className="stack-line" onClick={() => open('credits')}>
          Image credits
          <ArrowRight />
        </button>
        <button className="stack-line" onClick={() => open('signup')}>
          Shows & updates
          <ArrowRight />
        </button>
      </div>
      <details>
        <summary>Your data</summary>
        <p>
          This browser remembers your crate, listening preferences and progress. The museum stores your
          vote, any submitted memories and opt-in requests. No advertising cookies.
        </p>
        <p>
          Clear these records to remove all of this browser’s visits, saves and submissions, including
          approved memories.
        </p>
        <button
          className="text-btn"
          onClick={() => {
            if (confirm('Remove this browser’s saved museum data and submissions?')) void clear()
          }}
        >
          Clear my data
        </button>
        {failed && <p>Couldn’t reach the museum. Your data is still here.</p>}
      </details>
    </>
  )
}
function content({ view, id }: Page) {
  switch (view) {
    case 'menu':
      return <MenuPage />
    case 'search':
      return <SearchPage />
    case 'crate':
      return <Crate />
    case 'album':
      return <AlbumPage id={id} />
    case 'artist':
      return <ArtistPage id={id} />
    case 'sources':
      return <Sources i={+id} />
    case 'credits':
      return <Credits />
    case 'prints':
      return <Prints initial={id} />
    case 'info':
      return <About />
    case 'signup':
      return <Signup />
    case 'naming':
      return <Naming />
    case 'timeline':
      return <Timeline />
    case 'tribute':
      return <Tribute />
    case 'curator':
      return <Picks />
    case 'ballot':
      return <Vote />
    case 'memory':
      return <MemoryForm />
    case 'fanmap':
      return <MapPanel />
  }
}
const headings: Record<View, string> = {
  menu: 'Museum menu',
  search: 'Search',
  crate: 'My crate',
  album: 'Record',
  artist: 'Artist',
  sources: 'Sources',
  credits: 'Image credits',
  prints: 'Tour prints',
  info: 'About',
  signup: 'Updates',
  naming: 'Who named it?',
  timeline: 'After 1996',
  tribute: 'Still in the mix',
  curator: 'Five picks',
  ballot: 'Fan vote',
  memory: 'Where were you?',
  fanmap: 'Fan map',
}
export function Panels({ stack, back }: { stack: Page[]; back: () => void }) {
  const { close, jump } = useMuseum()
  const ref = useRef<HTMLDialogElement>(null)
  const page = stack.at(-1),
    menu = page?.view === 'menu'
  useLayoutEffect(() => {
    const el = ref.current!
    if (!page) {
      el.close()
      return
    }
    if (!el.open) el.showModal()
    el.scrollTop = 0
    const focus = el.querySelector<HTMLElement>(page.view === 'search' ? 'input' : '.close')
    focus?.focus({ preventScroll: true })
  }, [page])
  const title =
    page?.view === 'album'
      ? record(page.id).title
      : page?.view === 'artist'
        ? artists.find((a) => a.id === page.id)?.name
        : page
          ? headings[page.view]
          : ''
  return (
    <dialog
      className={'sheet' + (menu ? ' full-menu' : '')}
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (menu) close()
        else back()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      {page && (
        <div className="sheet-inner" key={page.view + page.id}>
          <div className="row top-row">
            {stack.length > 1 && (
              <button className="icon" onClick={back} aria-label="Go back">
                <ArrowLeft />
              </button>
            )}
            {menu ? (
              <button className="mono" onClick={() => jump('opening')}>
                <span className="lower">g funk</span> Museum
              </button>
            ) : (
              <h2>{displayType(title || '')}</h2>
            )}
            <button className="circle close" onClick={close} aria-label="Close">
              <X />
            </button>
          </div>
          {content(page)}
        </div>
      )}
    </dialog>
  )
}
