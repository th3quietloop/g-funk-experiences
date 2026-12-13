import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Rotate3D, RotateCcw, Layers, Disc3 } from 'lucide-react'
import { Stage } from './Stage'
import type { Setup, WheelControl } from './wheelScene'
import './wheel.css'

const base: Setup = { finish: 0, whitewall: true, apart: false, focus: -1 }
const parts = [
  ['Tire', 'The white band follows the curve of the sidewall. Tread wraps around the outside edge.'],
  ['Rim', 'A stepped lip frames the spokes. The barrel runs back inside the tire.'],
  ['Spokes', 'One hundred wires cross in pairs, lacing the outer rim to the hub.'],
  ['Spinner', 'The three ears of the center cap turn with the wheel. Look for the four-point star.'],
]
const finishes = ['Chrome', 'Gold', 'Gunmetal']
export function Wheel() {
  const [setup, set] = useState(base)
  const [status, ready] = useState<'loading' | 'live' | 'studio'>('loading')
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<WheelControl | null>(null)
  const drag = useRef<{ x: number; y: number; id: number } | null>(null)
  const live = status === 'live'
  useEffect(() => {
    const node = canvas.current!
    const cancel = new AbortController()
    function fallback() {
      if (cancel.signal.aborted) return
      scene.current?.dispose()
      scene.current = null
      ready('studio')
    }
    node.addEventListener('webglcontextlost', fallback)
    import('./wheelScene')
      .then((m) => m.createWheel(node, cancel.signal))
      .then((api) => {
        if (cancel.signal.aborted) {
          api.dispose()
          return
        }
        scene.current = api
        ready('live')
      })
      .catch(fallback)
    return () => {
      node.removeEventListener('webglcontextlost', fallback)
      cancel.abort()
      scene.current?.dispose()
      scene.current = null
    }
  }, [])
  useEffect(() => {
    scene.current?.set(setup)
  }, [setup, live])
  function begin(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || !live || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    const last = drag.current
    if (!last || e.pointerId !== last.id) return
    const scale = 5.4 / e.currentTarget.clientWidth
    scene.current?.turn((e.clientX - last.x) * scale, (e.clientY - last.y) * scale)
    last.x = e.clientX
    last.y = e.clientY
  }
  return (
    <Stage kind="workshop" name="Wire wheel">
      <div className="stage-body">
        <div className="stage-object">
          <div className="wheel-view" data-view={status}>
            {!live && (
              <img
                alt="Whitewall wire wheel"
                src={setup.apart ? '/objects/wheel-parts.webp' : '/objects/wheel.webp'}
              />
            )}
            <canvas
              ref={canvas}
              tabIndex={live ? 0 : -1}
              aria-label="Wire wheel. Drag or use arrow keys to rotate."
              role="img"
              onPointerDown={begin}
              onPointerMove={move}
              onLostPointerCapture={() => {
                drag.current = null
              }}
              onKeyDown={(e) => {
                const delta: Record<string, number[]> = {
                  ArrowLeft: [-0.24, 0],
                  ArrowRight: [0.24, 0],
                  ArrowUp: [0, -0.24],
                  ArrowDown: [0, 0.24],
                }
                if (delta[e.key]) {
                  e.preventDefault()
                  scene.current?.turn(delta[e.key][0], delta[e.key][1])
                }
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault()
                  scene.current?.spin()
                }
              }}
            />
          </div>
          <p className="hint">
            {live ? (
              <>
                <Rotate3D size={17} />
                Drag or use arrow keys to turn
              </>
            ) : status === 'studio' ? (
              'Studio view · 3D unavailable'
            ) : (
              'Loading 3D…'
            )}
          </p>
        </div>
        <div className="stage-controls">
          <div className="mono">1964 Impala &nbsp; / &nbsp; 100 spokes</div>
          <h2 className="ink">
            Wire
            <br />
            <span>wheel.</span>
          </h2>
          <div className="wheel-tools">
            <button
              className="pill"
              aria-pressed={setup.apart}
              onClick={() => set({ ...setup, focus: -1, apart: !setup.apart })}
            >
              <Layers />
              {setup.apart ? 'Assemble' : 'Take apart'}
            </button>
            {status !== 'studio' && (
              <button className="text-btn" disabled={!live} onClick={() => scene.current?.spin()}>
                <Disc3 />
                Spin
              </button>
            )}
            <button
              className="text-btn"
              onClick={() => {
                set(base)
                scene.current?.reset()
              }}
            >
              <RotateCcw />
              Reset
            </button>
          </div>
          {status !== 'studio' && (
            <div className="stage-band finishes">
              {finishes.map((label, i) => (
                <button
                  disabled={!live}
                  key={label}
                  aria-pressed={i === setup.finish}
                  onClick={() => set({ ...setup, finish: i })}
                >
                  {label}
                </button>
              ))}
              <label>
                <input
                  type="checkbox"
                  checked={setup.whitewall}
                  onChange={(e) => set({ ...setup, whitewall: e.target.checked })}
                  disabled={!live}
                />
                Whitewall
              </label>
            </div>
          )}
          <div className="stage-band part-list">
            {parts.map(([name], i) => (
              <button
                key={name}
                aria-pressed={setup.focus === i}
                onClick={() => set({ ...setup, apart: true, focus: setup.focus === i ? -1 : i })}
              >
                {name}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="part-note">
            {setup.focus === -1 ? 'Pick a part to see where it fits.' : parts[setup.focus][1]}
          </p>
        </div>
      </div>
    </Stage>
  )
}
