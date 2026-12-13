import { useState } from 'react'
import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import world from 'world-atlas/land-110m.json'
import type { Topology } from 'topojson-specification'
import { useCommunity, regions } from '../community'
const topo = world as unknown as Topology
const projection = geoNaturalEarth1().scale(169).translate([480, 240])
const land = geoPath(projection)(feature(topo, topo.objects.land)) || ''
const locations = [
  [-105, 47],
  [-57, -12],
  [15, 51],
  [20, 6],
  [93, 39],
  [140, -25],
]
export default function FanMap() {
  const { data } = useCommunity()
  const [i, set] = useState(-1)
  const totals = regions.map((_, ix) => data.memories.filter((m) => m.region === ix).length)
  return (
    <>
      <div className="world">
        <svg viewBox="0 0 960 480" aria-label="Fan regions" role="img">
          <path d={land} fill="#25231f" />
        </svg>
        {locations.map((coords, index) => {
          const [x, y] = projection([coords[0], coords[1]])!
          return (
            totals[index] > 0 && (
              <button
                key={index}
                aria-label={regions[index]}
                onClick={() => set(i === index ? -1 : index)}
                style={{ left: x / 9.6 + '%', top: y / 4.8 + '%' }}
              >
                {totals[index]}
              </button>
            )
          )
        })}
      </div>
      {data.memories.length === 0 ? (
        <p>The first pin appears when a memory is approved.</p>
      ) : (
        <p>
          {regions[i] || 'All regions'} {i !== -1 && <button onClick={() => set(-1)}> / Show all</button>}
        </p>
      )}
      {data.memories
        .filter((m) => i === -1 || m.region === i)
        .map((m, n) => (
          <p className="map-story" key={n}>
            “{m.story}”<br />
            <b>
              {m.name} · {m.city}
            </b>
          </p>
        ))}
    </>
  )
}
