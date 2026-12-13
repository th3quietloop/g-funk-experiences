import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { gunzipSync } from 'fflate'
import { crate } from './data'
import { photo } from './light'
import { soundSystem } from './hardware'

const loader = new GLTFLoader()
const pi = Math.PI
export async function model(url: string) {
  const res = await fetch(url + '.bin')
  if (!res.ok) throw Error('Model unavailable')
  return (
    await loader.parseAsync(gunzipSync(new Uint8Array(await res.arrayBuffer())).buffer as ArrayBuffer, '')
  ).scene
}

function makeText(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  draw(ctx)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// One shared, seeded layer of tapered tufts along the rounded cube normals.
function fleece() {
  const verts: number[] = []
  let seed = 213
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 16500; i++) {
    const axis = i % 3,
      sign = i % 6 < 3 ? -1 : 1
    const point = new T.Vector3().setComponent(axis, 0.0275 * sign)
    point.setComponent((axis + 1) % 3, 0.055 * (random() - 0.5))
    point.setComponent((axis + 2) % 3, 0.055 * (random() - 0.5))
    const base = point.clone().clampScalar(-0.0185, 0.0185)
    const normal = point.sub(base).normalize()
    base.addScaledVector(normal, 0.00893)
    const tangent = new T.Vector3()
      .setComponent((axis + 1) % 3, 0.00046)
      .applyAxisAngle(normal, random() * pi)
    const tip = base
      .clone()
      .addScaledVector(normal, 0.00045 + 0.0017 * random())
      .addScaledVector(tangent, random() - 0.5)
    verts.push(...base.clone().sub(tangent).toArray(), ...base.add(tangent).toArray(), ...tip.toArray())
  }
  const result = new T.BufferGeometry()
  result.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  result.computeVertexNormals()
  return result
}

function rearView() {
  const pair = new T.Group(),
    ivory = new T.MeshStandardMaterial({ color: 0xffeac7, roughness: 0.83 })
  const ink = new T.MeshStandardMaterial({ color: 0x1c0d0b, roughness: 0.7 })
  const pile = fleece()
  const wool = new T.MeshStandardMaterial({ color: 0xffe8c1, roughness: 0.95, side: T.DoubleSide })
  const strings: T.Group[] = [],
    tufts: T.Mesh[] = []
  const dots = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]
  const rotations = [
    [0, 0],
    [0, pi / 2],
    [pi / 2, 0],
    [-pi / 2, 0],
    [0, -pi / 2],
    [0, pi],
  ]
  const bead = new T.SphereGeometry(0.0047, 18, 12),
    g = new RoundedBoxGeometry(0.055, 0.055, 0.055, 4, 0.009)
  for (const s of [-1, 1]) {
    const mount = new T.Group()
    strings.push(mount)
    const die = new T.Mesh(g, ivory)
    const fuzz = new T.Mesh(pile, wool)
    tufts.push(fuzz)
    die.add(fuzz)
    die.position.set(0, -0.149 + s * 0.009, s * 0.04)
    die.rotation.set(s * 0.22, s * 0.72, s * 0.26)
    rotations.forEach(([x, y], i) => {
      const face = new T.Group()
      face.rotation.set(x, y, 0)
      for (const n of dots[(s < 0 ? [3, 2, 1, 6, 5, 4] : [1, 4, 2, 5, 3, 6])[i]]) {
        const pip = new T.Mesh(bead, ink)
        pip.position.set(((n % 3) - 1) * 0.014, (Math.floor(n / 3) - 1) * 0.014, 0.0267)
        face.add(pip)
      }
      die.add(face)
    })
    const cord = new T.MeshStandardMaterial({ color: 0xe9ae5a, metalness: 0.78, roughness: 0.23 })
    const tube = new T.TubeGeometry(new T.LineCurve3(new T.Vector3(), die.position.clone()), 4, 0.00115, 8)
    mount.add(die, new T.Mesh(tube, cord))
    const link = new T.SphereGeometry(0.00182, 9, 7)
    const chain = new T.InstancedMesh(link, cord, 25)
    for (let j = 0; j < 25; j++) {
      chain.setMatrixAt(j, new T.Matrix4().setPosition(die.position.clone().multiplyScalar((j + 1) / 31)))
    }
    mount.add(chain)
    pair.add(mount)
  }
  pair.position.set(0.379, 1.259, 0)
  return { pair, strings, tufts }
}

function tuner(preset: number) {
  const face = makeText(768, 184, (ctx) => {
    ctx.fillStyle = '#16201c'
    ctx.fillRect(0, 0, 768, 184)
    ctx.font = '500 100px monospace'
    ctx.fillStyle = '#ffd898'
    ctx.fillText(['92.3', '93.5', '94.7', '96.3', '99.1', '101.7'][preset], preset === 5 ? 189 : 233, 104)
    ctx.font = 'bold 49px monospace'
    ctx.fillText('FM', 43, 99)
    ctx.fillText('MHz', 601, 99)
    for (let i = 0; i < 66; i++) ctx.fillRect(25 + 11 * i, 135, 3, i % 5 ? 15 : 30)
    ctx.fillStyle = '#fe6233'
    ctx.fillRect(156 + preset * 79, 112, 6, 63)
  })
  const display = new T.Mesh(new T.PlaneGeometry(0.21, 0.052), face)
  display.rotation.y = -pi / 2
  display.position.set(0.422, 0.843, 0.052)
  return display
}

export async function contents(car: T.Group) {
  const [covers, vinyl] = await Promise.all([
    Promise.all(crate.map((a) => photo('/records/' + a.id + '.webp'))),
    photo('/ride/vinyl.webp'),
  ])
  const trunk = car.getObjectByName('Trunk')!
  const hinge = new T.Group()
  hinge.position.set(-1.454, 0.897, 0)
  trunk.position.copy(hinge.position).negate()
  hinge.add(trunk)
  const dice = rearView()
  const stations = Array.from({ length: 6 }, (_, i) => tuner(i))
  const dial = stations[0]
  const faces = stations.map((o) => o.material)
  stations.slice(1).forEach((o) => o.geometry.dispose())
  const speakers = soundSystem()
  car.add(hinge, speakers.box, dice.pair, dial)
  const base = new T.BoxGeometry(0.354, 0.354, 0.009)
  const card = new T.MeshStandardMaterial({ color: 0xb69774, roughness: 0.77 })
  const face = new T.PlaneGeometry(0.354, 0.354)
  const disc = new T.Mesh(
    new T.CircleGeometry(0.159, 96),
    new T.MeshStandardMaterial({ map: vinyl, metalness: 0.15, roughness: 0.29, side: T.DoubleSide }),
  )
  const records = covers.map((map, i) => {
    const album = new T.Group()
    const sleeve = new T.Mesh(base, card),
      label = new T.Mesh(face, new T.MeshStandardMaterial({ map, roughness: 0.51 }))
    label.position.z = 0.0047
    label.userData.action = sleeve.userData.action = 'album' + i
    sleeve.castShadow = sleeve.receiveShadow = true
    label.receiveShadow = true
    const lp = disc.clone()
    lp.userData.action = 'album' + i
    album.add(lp, sleeve, label)
    car.add(album)
    const start = new T.Vector3(-0.965 + i * 0.031, 0.848 + Math.abs(i - 1.5) * 0.013, 0.426 - i * 0.282)
    const rot = new T.Quaternion().setFromEuler(
      new T.Euler(-0.4, pi / 2 + (0.08 - i * 0.045), [-0.13, -0.032, 0.031, 0.125][i], 'YXZ'),
    )
    return { start, rot, lp, album, amt: 0 }
  })
  const sleeveEnd = new T.Quaternion().setFromEuler(new T.Euler(-0.44, pi / 2 - 0.05, 0.04, 'YXZ'))
  const jacketLift = new T.Vector3(-0.748, 1.204, 0.079)
  function place(selected: number, delta: number, instant: boolean) {
    const speed = instant ? 1 : delta / 575
    let changing = false
    records.forEach((r, i) => {
      const wanted = selected === i ? 1 : 0
      r.amt = T.MathUtils.clamp(r.amt + (wanted ? speed : -speed), 0, 1)
      changing ||= wanted !== r.amt
      const t = T.MathUtils.smootherstep(r.amt, 0, 1)
      r.album.position.copy(r.start).lerp(jacketLift, t)
      r.album.position.y += 0.074 * Math.sin(t * pi)
      r.album.position.x += 0.031 * Math.sin(t * pi)
      r.album.quaternion.copy(r.rot).slerp(sleeveEnd, t)
      r.lp.position.set(-0.215 * T.MathUtils.smoothstep(t, 0.28, 1), 0.013, -0.006)
    })
    return changing
  }
  return { hinge, dice, dial, records, speakers, place, faces }
}
