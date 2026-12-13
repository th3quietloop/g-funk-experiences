import { Jacket } from '../objects/Jacket'
import { useState } from 'react'
import { records, years, notes } from '../catalog'
import { useMuseum } from '../museum'
import { searchKey } from '../utils'
import { displayType, useRail, Save, Field } from '../components/Shared'

export function Shelf() {
  const [year, setYear] = useState('All')
  const [q, change] = useState('')
  const { open } = useMuseum()
  const { ref, arrows } = useRail(year + q)
  const filtered = records.filter(
    (a) =>
      (year === 'All' || (year === 'Later' ? a.year > 1996 : String(a.year) === year)) &&
      searchKey([a.title, a.artist, a.crew, a.cut, a.label, a.year].join(' ')).includes(searchKey(q)),
  )
  return (
    <>
      <div className="chapter-title">
        <h2 className="ink">Record Shelf</h2>
        <div className="shelf-tools">
          <Field label="Search records" value={q} change={change} />
          {arrows('records')}
        </div>
      </div>
      <div className="months">
        {years.map((y) => (
          <button key={y} aria-pressed={y === year} onClick={() => setYear(y)}>
            {y}
          </button>
        ))}
      </div>
      {year !== 'All' && <p className="year-note">{notes[years.indexOf(year)]}</p>}
      <div className="rail spread" ref={ref} aria-label="Record shelf" role="region">
        {filtered.map((a) => (
          <article className="record" key={a.id}>
            <button onClick={() => open('album', a.id)} className="sleeve">
              <Jacket album={a} />
              <b>{displayType(a.artist)}</b>
              <span>
                {a.year} / {a.title}
              </span>
            </button>
            <Save id={a.id} />
          </article>
        ))}
      </div>
      {filtered.length === 0 && (
        <div className="no-results">
          No matching records.{' '}
          <button
            className="text-btn"
            onClick={() => {
              change('')
              setYear('All')
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  )
}
