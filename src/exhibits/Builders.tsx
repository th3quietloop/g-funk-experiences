import { ArrowUpRight } from 'lucide-react'
import { artists, cover, credit } from '../catalog'
import { useMuseum } from '../museum'
import { displayType, Title, useRail } from '../components/Shared'

export function Portrait({ id, album }: { id: string; album: string }) {
  const img = credit(id) ? '/portraits/' + id + '.webp' : cover(album)
  return <img src={img} alt="" loading="lazy" />
}
export function Builders() {
  const { open } = useMuseum()
  const { ref, arrows } = useRail('artists')
  return (
    <>
      <Title first="Many hands," last="one sound." />
      <div ref={ref} className="rail builders" role="region" aria-label="Builders">
        {artists.map((a) => (
          <button className="builder" key={a.id} onClick={() => open('artist', a.id)}>
            <Portrait id={a.id} album={a.album} />
            <span>
              <b>{displayType(a.name)}</b>
              <small className="mono">{a.role}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="row naming">
        <button className="text-btn" onClick={() => open('naming')}>
          Who named it?
          <ArrowUpRight />
        </button>
        {arrows('artists')}
      </div>
    </>
  )
}
