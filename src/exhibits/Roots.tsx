import { useState } from 'react'
import { Disc3 } from 'lucide-react'
import { cover, record, bibliography } from '../catalog'
import { Outside, Title } from '../components/Shared'
import { SamplePlayer } from './SamplePlayer'
import { useMuseum } from '../museum'
const samples = [
  [
    'Haywood',
    'haywood',
    '1975',
    'Leon Haywood',
    'I Want’a Do Something Freaky to You',
    'chronic',
    'Dr. Dre & Snoop Doggy Dogg',
    'Nuthin’ but a “G” Thang',
    'Warren g found this record in Carson. Follow Haywood’s bass into Dre’s beat.',
    'hay',
  ],
  [
    'Parliament',
    'parliament',
    '1975',
    'Parliament',
    'Mothership Connection (Star Child)',
    'chronic',
    'Dr. Dre',
    'Let Me Ride',
    'Listen for the swaying synth. Dre sped it up a touch, then brought the refrain back with new voices.',
    'pfunk',
  ],
  [
    'Zapp',
    'zap',
    '1980',
    'Zapp',
    'More Bounce to the Ounce',
    'cali',
    '2Pac, Dr. Dre & Roger Troutman',
    'California Love',
    'Roger Troutman returned to the studio with his talk box to sing the hook.',
    'roger',
  ],
  [
    'McDonald',
    'mcdonald',
    '1982',
    'Michael McDonald',
    'I Keep Forgettin’ (Every Time You’re Near)',
    'regulate',
    'Warren g & Nate Dogg',
    'Regulate',
    'Listen for McDonald’s keys looping under Warren g and Nate Dogg.',
    'warren',
  ],
]
export function Roots() {
  const [i, select] = useState(0)
  const { open } = useMuseum()
  const [, image, year, artist, source, id, performer, song, note, src] = samples[i]
  const [publication, , href] = bibliography[src as keyof typeof bibliography]
  return (
    <div id="sample-map" tabIndex={-1}>
      <Title first="The funk" last="came first." />
      <div className="spread samples">
        <SamplePlayer
          key={i}
          pair={i}
          covers={[cover(image), cover(id)]}
          songs={[
            [year, artist, source],
            [String(record(id).year), performer, song],
          ]}
          choices={
            <div className="choices">
              {samples.map(([name], j) => (
                <button key={name} aria-pressed={i === j} onClick={() => select(j)}>
                  {name}
                </button>
              ))}
            </div>
          }
        >
          <p>{note}</p>
          <div className="row">
            <button className="text-btn" onClick={() => open('album', id)}>
              <Disc3 />
              Liner notes
            </button>
            <Outside href={href}>{publication}</Outside>
          </div>
        </SamplePlayer>
      </div>
    </div>
  )
}
