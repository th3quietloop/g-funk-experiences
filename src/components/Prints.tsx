import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { chapters } from '../catalog'
import { useMuseum } from '../museum'
import { num, download } from '../utils'

const editions = [
  ['THE FUNK', 'CAME FIRST.', '#f9eedb', '#12110f', '#c83a20', 'vinyl'],
  ['MANY HANDS,', 'ONE SOUND.', '#121212', '#ede7d8', '#fa4a28', 'vinyl'],
  ['THE WORLD', 'RODE ALONG.', '#192e61', '#fff1dd', '#fff1dd', 'vinyl'],
  ['LOW AND', 'SLOW.', '#f9eedb', '#12110f', '#ce3119', 'impala'],
  ['THE FUNK', 'NEVER LEFT.', '#d9371e', '#fff1dd', '#fff1dd', 'vinyl'],
  ['IN THEIR', 'WORDS.', '#101010', '#f64325', '#f6ecd9', 'vinyl'],
  ['SLOW IT DOWN.', 'TURN IT UP.', '#fcf0df', '#12110f', '#e63118', 'cruise'],
]
function image(path: string) {
  const img = new Image()
  img.src = '/art/' + path + '.webp'
  return img.decode().then(() => img)
}
export function Prints({ initial }: { initial: string }) {
  const { visited } = useMuseum()
  const [i, pick] = useState(+initial || 0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, set] = useState(false)
  useEffect(() => {
    let active = true
    const [one, two, paper, ink, color, asset] = editions[i]
    set(false)
    Promise.all([image(asset), document.fonts.load('200px Anton')]).then(([img]) => {
      if (!active) return
      const c = canvas.current!.getContext('2d')!
      c.fillStyle = paper
      c.fillRect(0, 0, 1080, 2160)
      c.fillStyle = ink
      c.font = 'bold 42px Inter'
      c.textAlign = 'left'
      c.fillText('g funk Museum', 64, 360)
      c.textAlign = 'right'
      c.fillText(i === 6 ? 'TOUR EDITION' : num(i + 1) + ' / 06', 1016, 360)
      c.fillRect(64, 390, 952, 4)
      c.textAlign = 'center'
      c.font = '265px Anton'
      c.fillText(one, 540, 700, 960)
      c.fillStyle = color
      c.fillText(two, 540, 975, 960)
      if (asset === 'impala') {
        c.globalCompositeOperation = 'multiply'
        c.drawImage(img, -215, 1240, 1530, 510)
        c.globalCompositeOperation = 'source-over'
      } else if (asset === 'cruise') c.drawImage(img, -547, 1120, 1660, 830)
      else {
        const x = [540, 230, 850, 0, 540, 600][i],
          size = [860, 1320, 1420, 0, 990, 1300][i]
        c.save()
        c.beginPath()
        c.arc(x, 1050 + size / 2, size * 0.497, 0, Math.PI * 2)
        c.clip()
        c.drawImage(img, x - size / 2, 1050, size, size)
        c.restore()
      }
      c.fillStyle = ink
      c.font = 'bold 33px IBM Plex Mono, monospace'
      c.fillText(i === 6 ? 'WEST COAST' : chapters[i].era.toUpperCase(), 540, 2060)
      set(true)
    })
    return () => {
      active = false
    }
  }, [i])
  return (
    <>
      <div className="months print-menu">
        {editions.map((_, k) => (
          <button
            key={k}
            disabled={k === 6 && visited.length < 6}
            aria-pressed={i === k}
            onClick={() => pick(k)}
          >
            {k === 6 ? 'Bonus' : num(k + 1)}
          </button>
        ))}
      </div>
      <canvas
        ref={canvas}
        width="1080"
        height="2160"
        className="print-preview"
        aria-label={editions[i].slice(0, 2).join(' ')}
      />
      <div className="center">
        <button
          disabled={!ready}
          className="pill"
          onClick={() =>
            canvas.current!.toBlob((b) => {
              if (b) download(b, 'g-funk-' + num(i + 1) + '.png')
            })
          }
        >
          <Download />
          Save wallpaper
        </button>
        <p>
          {visited.length < 6
            ? 6 - visited.length + ' more stops to unlock the bonus print.'
            : 'Tour complete. Bonus print unlocked.'}
        </p>
      </div>
    </>
  )
}
