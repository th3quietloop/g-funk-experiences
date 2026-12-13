import { useEffect, useState } from 'react'
import { ArrowUpRight, ArrowRight } from 'lucide-react'
import { bibliography, credit, cover, record } from '../catalog'
import { useMuseum } from '../museum'
import { displayType, Field, Title, Share } from '../components/Shared'
import { searchKey } from '../utils'
const groups = [
  ['Leon Haywood', 'Parliament', 'Zapp & Roger Troutman', 'Michael McDonald'],
  ['Above the Law', 'Dr. Dre', 'Colin Wolfe', 'Warren g', 'DJ Quik', 'Snoop Dogg', 'Nate Dogg', '2Pac'],
  ['The Game', 'Kendrick Lamar', 'Dām-Funk', 'YG', 'Nipsey Hussle', 'Terrace Martin', 'Mustard'],
]
export const branches = groups.flat()
export const branchId = (name: string) => 'branch-' + searchKey(name)
const links: [number, number, string, string][] = [
  [0, 5, 'A sample on “Nuthin’ but a G Thang”', 'hay'],
  [1, 5, '“Mothership Connection” in “Let Me Ride”', 'pfunk'],
  [2, 8, 'A studio session with Roger in 1992', 'quik'],
  [2, 11, 'The talk box on “California Love”', 'roger'],
  [3, 7, 'The four bars under “Regulate”', 'warren'],
  [4, 5, 'Production on Livin’ Like Hustlers', 'hustlers'],
  [5, 6, 'Bass and keys on The Chronic', 'wolfe'],
  [5, 7, 'Making beats on the MPC', 'hay'],
  [5, 9, 'Doggystyle, produced by Dre', 'doggystyle'],
  [5, 11, 'Two verses on “California Love”', 'cali'],
  [7, 9, 'Members of Long Beach trio 213', 'hay'],
  [7, 10, 'Two sides of the story in “Regulate”', 'warren'],
  [5, 12, 'Production on The Documentary', 'doc'],
  [5, 13, 'Together on “The Recipe”', 'kendrick'],
  [9, 14, 'A duo called 7 Days of Funk', 'seven'],
  [9, 13, 'Sharing the halftime stage in 2022', 'show'],
  [13, 16, '“Dedication” on Victory Lap', 'victory'],
  [15, 16, '“Last Time That I Checc’d”', 'victory'],
  [15, 17, '“Twist My Fingaz” production', 'brazy'],
  [13, 17, 'Keys and production on good kid, m.A.A.d city', 'kendrick'],
  [16, 18, 'On “No Reason” with YG, Jeezy and RJ', 'mustard'],
]
export function Legacy() {
  const [index, pick] = useState(branches.indexOf('Warren g'))
  const [expanded, expand] = useState(false)
  const [q, change] = useState('')
  const { open } = useMuseum()
  const connections = links
    .filter(([a, b]) => a === index || b === index)
    .map(([a, b, why, src]) => ({ other: a === index ? b : a, why, src }))
  const matches = branches.filter((n) => searchKey(n).includes(searchKey(q)))
  function select(i: number) {
    change('')
    expand(false)
    pick(i)
    history.replaceState({}, '', '#' + branchId(branches[i]))
  }
  useEffect(() => {
    function read() {
      const n = branches.findIndex((name) => location.hash === '#' + branchId(name))
      if (n >= 0) {
        change('')
        expand(false)
        pick(n)
      }
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  return (
    <>
      <Title first="The funk" last="never left.">
        <button className="text-btn" onClick={() => open('timeline')}>
          1999–2022 <ArrowUpRight />
        </button>
      </Title>
      <div className="spread legacy">
        <div>
          <div className="row tree-head">
            <h3>Family tree</h3>
            <Field label="Find a name" value={q} change={change} />
          </div>
          {matches.length > 0 ? (
            <div className="tree">
              {groups.map((group, k) => (
                <div key={k}>
                  <div className="mono">{['Roots', 'Builders', 'New school'][k]}</div>
                  {group
                    .filter((n) => matches.includes(n))
                    .map((n) => {
                      const i = branches.indexOf(n)
                      return (
                        <button
                          key={n}
                          onClick={() => select(i)}
                          aria-pressed={i === index}
                          className={connections.some((c) => c.other === i) ? 'linked' : ''}
                        >
                          {n}
                        </button>
                      )
                    })}
                </div>
              ))}
            </div>
          ) : (
            <p className="no-results">
              No matching artist.{' '}
              <button onClick={() => change('')} className="text-btn">
                Reset
              </button>
            </p>
          )}
        </div>
        <div className="branch" key={index} aria-live="polite">
          <div className="row">
            <h3>{displayType(branches[index])}</h3>
            <Share id={branchId(branches[index])} label="Share branch" />
          </div>
          {connections.slice(0, expanded ? undefined : 4).map(({ other, why, src }) => {
            const ref = bibliography[src as keyof typeof bibliography]
            return (
              <div className="edge" key={other}>
                <button onClick={() => select(other)}>
                  <b>
                    {branches[other]} <ArrowRight size={14} />
                  </b>
                  <span>{why}</span>
                </button>
                <a
                  className="icon"
                  title={ref?.[0] || 'Release credits'}
                  aria-label={'Source for ' + why}
                  target="_blank"
                  rel="noreferrer"
                  href={ref?.[2] || credit(src).page}
                >
                  <ArrowUpRight />
                </a>
              </div>
            )
          })}
          {connections.length > 4 && (
            <button className="text-btn" aria-expanded={expanded} onClick={() => expand(!expanded)}>
              {expanded ? 'Show less' : 'Show ' + (connections.length - 4) + ' more'}
            </button>
          )}
        </div>
      </div>
    </>
  )
}
export function Timeline() {
  const { open } = useMuseum()
  return (
    <>
      <div className="stack">
        {['2001', 'doc', 'kendrick', 'seven', 'brazy', 'victory'].map((id) => {
          const r = record(id)
          return (
            <button key={id} className="stack-line" onClick={() => open('album', id)}>
              <img src={cover(id)} alt="" />
              <span>
                <small className="mono">
                  {r.year} / {r.artist}
                </small>
                {r.title}
              </span>
              <ArrowUpRight />
            </button>
          )
        })}
      </div>
      <p>In 2022, Dr. Dre, Snoop Dogg and Kendrick Lamar shared the halftime stage in Inglewood.</p>
      <a className="out" href={bibliography.show[2]} target="_blank" rel="noreferrer">
        Los Angeles Times <ArrowUpRight />
      </a>
    </>
  )
}
