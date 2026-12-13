import { useEffect, useRef, useState } from 'react'
import { Wheel } from '../objects/Wheel'
import { Disc3, ArrowUpRight } from 'lucide-react'
import { places, record } from '../catalog'
import { useMuseum } from '../museum'
import { Title } from '../components/Shared'

export function Ride() {
  const [place, select] = useState(0)
  const [switchName, activate] = useState('')
  const car = useRef<HTMLSpanElement>(null)
  const current = places[place]
  const { open, exhibit, showObject } = useMuseum()
  useEffect(() => {
    function pick() {
      const n = places.findIndex((p) => '#place-' + p.name.replace(' ', '-') === location.hash)
      if (n !== -1) select(n)
    }
    pick()
    window.addEventListener('hashchange', pick)
    return () => window.removeEventListener('hashchange', pick)
  }, [])
  function hop(name: string) {
    activate(name)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const node = car.current!
    node.getAnimations().forEach((a) => a.cancel())
    const tilt = name === 'Front' ? 1 : name === 'Rear' ? -1 : 0
    node.style.transformOrigin = (tilt === 1 ? '74%' : tilt === -1 ? '18%' : '50%') + ' 91%'
    const lift = tilt ? 0 : -27
    const steps = [0, -0.06, 1, 0.03, 0.34, 0, 0.09, 0]
    node.animate(
      steps.map((s, i) => ({
        transform: 'translateY(' + lift * s + '%) rotate(' + tilt * s * 10 + 'deg)',
        offset: [0, 0.07, 0.28, 0.49, 0.64, 0.78, 0.88, 1][i],
        easing: 'cubic-bezier(.32,0,.44,1)',
      })),
      { duration: 1010 },
    )
  }
  return (
    <div className="spread ride">
      <div className="garage">
        <Title first="Low and" last="slow." />
        <p>
          Long before the videos, Chicano and Black car clubs made cruising a Sunday ritual in Los Angeles.
        </p>
        <button className="car" onClick={() => hop('Hop')} aria-label="Make the Impala hop">
          <span ref={car} className="car-body">
            <img src="/art/impala.webp" loading="lazy" alt="Red 1964 Impala lowrider in profile" />
          </span>
        </button>
        <div className="switches">
          {['Front', 'Rear', 'Hop'].map((option) => (
            <button
              key={option}
              className={'pill ' + (switchName === option ? 'hit' : '')}
              onClick={() => hop(option)}
            >
              {option}
            </button>
          ))}
        </div>
        {exhibit === 'wheel' && <Wheel />}
        <div className="garage-bottom">
          <small className="mono" aria-live="polite">
            1964 Chevrolet Impala{switchName && ' / ' + switchName}
          </small>
          <button className="inspect-wheel" onClick={() => showObject('wheel')}>
            <img alt="" src="/objects/wheel.webp" loading="lazy" /> Wire wheel <ArrowUpRight size={16} />
          </button>
        </div>
      </div>
      <div className="map-side">
        <div className="map" role="group" aria-label="West Coast map">
          <img loading="lazy" alt="USGS map of the Los Angeles basin" src="/art/la.jpg" />
          {places.map((p, i) => (
            <button
              key={p.name}
              aria-pressed={i === place}
              style={{ left: p.x + '%', top: p.y + '%' }}
              onClick={() => select(i)}
            >
              <span>{p.name}</span>
            </button>
          ))}
          <small>USGS</small>
        </div>
        <div className="place" key={place} aria-live="polite">
          <h3>{current.name}</h3>
          <p>{current.story}</p>
          <button className="text-btn" onClick={() => open('album', current.album)}>
            <Disc3 />
            {record(current.album).title}
          </button>
        </div>
      </div>
    </div>
  )
}
