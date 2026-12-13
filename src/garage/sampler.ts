import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { padNames, padNumber } from './pads'

// In the local frame of the unit, X goes across the face and Z comes out of it.
export const padPitch = { x: 0.095, y: 0.065 }
export const padTop = 0.064
export const padDepth = 0.052
export const deckX = -0.32
export const deckHeight = 0.131

function lettering(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  const ink = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
  return { ctx, map, ink }
}
export function sampler() {
  const deck = new T.Group()
  deck.position.set(deckX, deckHeight, 0)
  deck.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0)),
  )
  const paint = (color: number, metalness = 0.1, roughness = 0.48) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const ivory = paint(0xe4daca, 0.15),
    charcoal = paint(0x211f20),
    alu = paint(0x8d847f, 0.7, 0.37),
    red = paint(0xb92911)
  const mount = (
    shape: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = deck,
  ) => {
    const obj = new T.Mesh(shape, m)
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  function panel(w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material, r = 0.003) {
    return mount(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
  }
  // Powder-coated shell, rubber surround and an inset LCD.
  panel(0.424, 0.37, 0.025, 0, 0, 0.0125, charcoal, 0.007)
  panel(0.42, 0.366, 0.021, 0, 0, 0.026, ivory, 0.006)
  panel(0.39, 0.266, 0.006, 0, -0.033, 0.037, charcoal)
  panel(0.163, 0.056, 0.006, -0.002, 0.139, 0.037, charcoal)
  const lcd = lettering(680, 196)
  mount(new T.PlaneGeometry(0.15, 0.043), lcd.ink, -0.002, 0.139, 0.0405)
  function display(hit = -1) {
    const c = lcd.ctx
    c.fillStyle = '#a2c194'
    c.fillRect(0, 0, 680, 196)
    c.fillStyle = '#16271c'
    c.font = 'bold 50px monospace'
    c.fillText(hit === -1 ? 'BANK A' : 'PAD ' + String(padNumber(hit)).padStart(2, '0'), 24, 61)
    c.font = 'bold 86px monospace'
    c.fillText(hit === -1 ? 'Tap a pad' : padNames[hit], 21, 159)
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i === hit ? '#16271c' : '#72936b'
      c.fillRect(532 + (i % 4) * 34, 31 + Math.floor(i / 4) * 34, 26, 26)
    }
    lcd.map.needsUpdate = true
  }
  display()
  const print = lettering(500, 235)
  print.ctx.fillStyle = '#3a312e'
  print.ctx.font = 'italic bold 137px Georgia'
  print.ctx.fillText('g funk', 28, 113, 431)
  print.ctx.fillStyle = '#92210f'
  print.ctx.fillRect(34, 149, 421, 10)
  print.ctx.font = 'bold 49px monospace'
  print.ctx.fillText('SAMPLER   16', 35, 215)
  mount(new T.PlaneGeometry(0.103, 0.049), print.ink, -0.14, 0.14, 0.0368)
  const screw = new T.CylinderGeometry(0.004, 0.004, 0.0012, 16)
  screw.rotateX(Math.PI / 2)
  for (const x of [-0.201, 0.201])
    for (const y of [-0.174, 0.174]) {
      mount(screw, alu, x, y, 0.0365)
      panel(0.005, 0.001, 0.0005, x, y, 0.0372, charcoal)
    }
  const knob = new T.CylinderGeometry(0.019, 0.021, 0.018, 40)
  knob.rotateX(Math.PI / 2)
  for (const [x, turn] of [
    [0.115, -0.62],
    [0.168, 0.54],
  ]) {
    mount(knob, charcoal, x, 0.139, 0.045)
    const face = new T.CylinderGeometry(0.0158, 0.0158, 0.0015, 40)
    face.rotateX(Math.PI / 2)
    mount(face, alu, x, 0.139, 0.055)
    panel(
      0.002,
      0.011,
      0.0005,
      x - 0.01 * Math.sin(turn),
      0.139 + 0.01 * Math.cos(turn),
      0.056,
      ivory,
    ).rotation.z = turn
    for (let k = -4; k <= 4; k++) {
      const angle = k * 0.47
      panel(
        0.0012,
        0.003,
        0.0007,
        x + 0.0265 * Math.sin(angle),
        0.139 + 0.0265 * Math.cos(angle),
        0.0366,
        k === 4 ? red : charcoal,
      ).rotation.z = -angle
    }
  }

  const slab = new RoundedBoxGeometry(0.085, 0.055, 0.014, 3, 0.004)
  const labelFace = new T.PlaneGeometry(0.081, 0.05)
  const pads = padNames.map((name, i) => {
    const surface = paint([0x444249, 0x49413b, 0x373436, 0x29292a][Math.floor(i / 4)], 0.02, 0.8)
    const button = mount(
      slab,
      surface,
      ((i % 4) - 1.5) * padPitch.x,
      padTop - Math.floor(i / 4) * padPitch.y,
      padDepth - 0.007,
    )
    const label = lettering(324, 200)
    const c = label.ctx
    c.fillStyle = ['#a6d4be', '#fae2a2', '#ffa16c', '#ff7959'][Math.floor(i / 4)]
    c.fillRect(18, 20, 60, 8)
    c.font = 'bold 34px monospace'
    c.fillText(String(padNumber(i)).padStart(2, '0'), 259, 43)
    c.fillStyle = '#fff5e0'
    c.font = 'bold 55px Helvetica Neue, Helvetica, sans-serif'
    c.textAlign = 'center'
    c.fillText(name, 162, 131, 292)
    mount(labelFace, label.ink, 0, 0, 0.0072, button)
    return { button, surface, when: -1000 }
  })
  let lastHit = -1000
  return {
    deck,
    strike(i: number, now: number) {
      lastHit = pads[i].when = now
      display(i)
    },
    update(now: number, reduced: boolean) {
      const t = now - lastHit
      for (const { button, surface, when } of pads) {
        const age = Math.max(0, now - when)
        const pressure = 1 - T.MathUtils.smoothstep(age, 40, 235)
        surface.emissive.setRGB(0.88 * pressure, 0.158 * pressure, 0.025 * pressure)
        button.position.z = padDepth - 0.007 - (reduced ? 0 : 0.0038 * pressure)
      }
      return Math.max(0, 1 - t / 235)
    },
  }
}
