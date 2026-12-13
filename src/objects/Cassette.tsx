import { useEffect, useRef } from 'react'
import './cassette.css'

export const inks = [
  ['Vermilion', '#c6371a'],
  ['Marine', '#143868'],
  ['Pine', '#105444'],
  ['Carbon', '#191916'],
]
export type Face = { title: string; side: string; ink: number; detail: string }

let layers: Promise<HTMLImageElement[]> | undefined
async function artwork() {
  if (!layers)
    layers = Promise.all(
      ['cassette', 'hub'].map(async (name) => {
        const image = new Image()
        image.src = '/objects/' + name + '.webp'
        await image.decode()
        return image
      }),
    ).catch((err) => {
      layers = undefined
      throw err
    })
  const [images] = await Promise.all([
    layers,
    document.fonts.load('120px Anton'),
    document.fonts.load('600 35px "IBM Plex Mono"'),
  ])
  return images
}

// The museum edition, live label and PNG all share the Blender camera coordinates.
async function draw(canvas: HTMLCanvasElement, face: Face, includeHubs: boolean) {
  const [shell, hub] = await artwork()
  const ctx = canvas.getContext('2d')!
  canvas.width = 1500
  canvas.height = 960
  ctx.drawImage(shell, 0, 0, 1500, 960)
  const color = inks[face.ink][1]
  const paper = '#f6ecd9'
  ctx.fillStyle = color
  ctx.fillRect(117, 122, 166, 166)
  ctx.fillRect(320, 278, 1063, 10)
  ctx.fillRect(117, 628, 1266, 58)
  ctx.fillStyle = paper
  ctx.textAlign = 'center'
  ctx.font = '126px Anton'
  ctx.fillText(face.side, 200, 259)
  ctx.textAlign = 'left'
  ctx.font = '600 35px "IBM Plex Mono",monospace'
  ctx.fillText('TYPE I', 143, 669)
  ctx.textAlign = 'right'
  ctx.fillText(face.detail.toUpperCase(), 1356, 669, 955)
  ctx.fillStyle = '#161616'
  ctx.textAlign = 'left'
  ctx.font = '124px Anton,sans-serif'
  ctx.fillText(face.title.trim() || 'Untitled', 320, 237, 1063)
  if (includeHubs)
    for (const x of [443.25, 1056.75]) {
      ctx.drawImage(hub, x - 106.35, 476.25 - 106.35, 212.7, 212.7)
    }
}
export async function coverPng(face: Face) {
  const canvas = document.createElement('canvas')
  await draw(canvas, face, true)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject()), 'image/png'),
  )
}

export function Cassette({
  face,
  playing = false,
  lazy = false,
}: {
  face: Face
  playing?: boolean
  lazy?: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { title, detail, ink, side } = face
  useEffect(() => {
    const node = canvas.current!
    const paint = () => {
      void draw(node, { title, side, detail, ink }, lazy).catch(() => {
        node.style.background = 'center/contain no-repeat url(/objects/cassette.webp)'
      })
    }
    if (!lazy) {
      paint()
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          paint()
          observer.disconnect()
        }
      },
      { rootMargin: '100% 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [title, detail, ink, side, lazy])
  return (
    <div className={'cassette-art' + (playing ? ' turning' : '')}>
      <canvas
        ref={canvas}
        width="1500"
        height="960"
        role="img"
        aria-label={(title || 'Untitled') + ', side ' + side + ', ' + detail}
      />
      {!lazy &&
        [0, 1].map((i) => <img className="hub" key={i} alt="" src="/objects/hub.webp" draggable={false} />)}
    </div>
  )
}
