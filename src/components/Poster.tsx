import { ArrowDown, Disc3 } from 'lucide-react'
import { useMuseum } from '../museum'

export function Wordmark() {
  const { jump } = useMuseum()
  return (
    <a
      className="wordmark"
      href="#opening"
      onClick={(e) => {
        e.preventDefault()
        jump('opening')
      }}
      aria-label="g funk Museum, back to top"
    >
      <img src="/art/g-funk.webp?v=2" width="750" height="250" alt="g funk" />
      <span>Museum</span>
    </a>
  )
}

export function Poster() {
  const { jump, showObject } = useMuseum()
  return (
    <section aria-label="Opening" className="opening">
      <div className="poster">
        <img
          alt="A chrome 1964 Impala against a red sun, downtown Los Angeles and palm trees"
          className="cruise"
          fetchPriority="high"
          src="/art/cruise.webp"
        />
        <div className="poster-copy">
          <h1 className="ink">
            <span>Slow it down.</span> <span>Turn it up.</span>
          </h1>
          <p>A six-chapter ride through the sound of the West Coast.</p>
          <div className="poster-actions">
            <a
              className="pill start"
              href="#the-funk-came-first"
              onClick={(e) => {
                e.preventDefault()
                jump('the-funk-came-first')
              }}
            >
              Start the tour <ArrowDown />
            </a>
            <button className="deck-link" onClick={() => showObject('turntable')}>
              <Disc3 />
              Turntable
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
