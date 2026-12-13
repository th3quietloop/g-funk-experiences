import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { gunzipSync } from 'fflate'
import { asset, drumPress, ease, mix } from './story'

const loader = new GLTFLoader()
async function model(name: string) {
  const response = await fetch(asset(name + '.bin'))
  if (!response.ok) throw Error(name + ' could not load')
  const binary = gunzipSync(new Uint8Array(await response.arrayBuffer()))
  return (await loader.parseAsync(binary.buffer as ArrayBuffer, '')).scene
}

// A curved bank of strip lights gives the chrome readable edges even in silhouette.
function studio(renderer: T.WebGLRenderer) {
  const room = new T.Scene()
  room.background = new T.Color(0.017, 0.013, 0.011)
  const panel = new T.PlaneGeometry()
  function light(x: number, y: number, z: number, w: number, h: number, power: number, color = 0xffffff) {
    const m = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) })
    const light = new T.Mesh(panel, m)
    light.position.set(x, y, z)
    light.scale.set(w, h, 1)
    light.lookAt(0, 0, 0)
    room.add(light)
  }
  light(0, 7, 0, 16, 17, 1.5, 0xe6edff)
  light(0, -7, 0, 9, 16, 0.23, 0xf4dfcc)
  light(-6, 3, 0, 8, 6, 2.8)
  light(0, 3, -6, 13, 5, 2.2, 0xffedd1)
  light(5.5, 3.8, 0, 14, 5, 2.1, 0xc3dfff)
  light(1, 4, 5, 16, 4, 2.6, 0xdbeeff)
  light(1, 1.4, 5.6, 12, 0.21, 3.4)
  light(3, -2.3, 6, 11, 2, 0.49, 0xf4c8a8)
  light(-5, -2.6, 2, 1.7, 9, 2.5, 0xffefe6)
  light(3, -1, 4, 0.57, 6, 2.4, 0xfff1d8)
  light(6, -2.6, 0, 10, 0.7, 1.52)
  light(-4, 1, -4, 1.2, 10, 3.3)
  light(1.2, 1, -4, 0.4, 10, 3.2, 0xd9efff)
  const gen = new T.PMREMGenerator(renderer)
  const env = gen.fromScene(room, 0.01)
  gen.dispose()
  panel.dispose()
  room.children.forEach((node) => ((node as T.Mesh).material as T.Material).dispose())
  return env
}

export type Pose = {
  w: number
  h: number
  time: number
  seconds: number
  x: number
  y: number
  reduced: boolean
}
export async function rig(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!gl) return null
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.91
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const env = studio(renderer)
  scene.environment = env.texture
  scene.environmentIntensity = 0.73
  const key = new T.DirectionalLight(0xfff4e5, 2.15)
  const fill = new T.DirectionalLight(0xddeaff, 1.18)
  const rim = new T.DirectionalLight(0xffb982, 2.6)
  key.position.set(5, 8, 5)
  fill.position.set(-5, 1, 3)
  rim.position.set(-2, 3, -6)
  scene.add(key, fill, rim)
  const [car, wheel, artwork, machine, vinylMap] = await Promise.all([
    model('coupe'),
    model('wire-wheel'),
    new T.TextureLoader().loadAsync(asset('chronic.webp')),
    model('sampler'),
    new T.TextureLoader().loadAsync(asset('vinyl.webp')),
  ])
  const tuned = new Set<T.Material>()
  for (const object of [car, wheel, machine])
    object.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      const m = node.material as T.MeshStandardMaterial
      if (tuned.has(m)) return
      tuned.add(m)
      if (m.name.includes('chrome') || m.name.includes('alloy')) {
        m.envMapIntensity = 0.48
        m.roughness = 0.135
      }
      if (m.name === 'Candy apple' || m.name === 'Kandy shadow') {
        m.envMapIntensity = 0.43
        m.color.set(m.name === 'Candy apple' ? 0xa50308 : 0x780408)
        m.metalness = 0.75
        m.roughness = 0.15
        if (m instanceof T.MeshPhysicalMaterial) m.clearcoat = 0.27
      }
      if (m.name === 'Tint') m.envMapIntensity = 0.126
      if (m.name === 'Stop lamp') m.emissiveIntensity = 2.9
      if (m.name === 'Rubber') m.color.set(0x090909)
    })
  const wheels: T.Group[] = []
  const auto = new T.Group()
  car.position.y = -0.605
  auto.add(car)
  for (const s of [1, -1])
    for (const a of [1, -1]) {
      const hub = wheel.clone()
      hub.position.set(1.51 * a, a > 0 ? -0.428 : -0.341, 0.831 * s)
      if (s < 0) hub.rotation.y = Math.PI
      hub.scale.setScalar(0.135)
      car.parent!.add(hub)
      wheels.push(hub)
    }
  const heroWheel = wheels[0]
  artwork.colorSpace = T.SRGBColorSpace
  artwork.anisotropy = 4
  const cover = new T.MeshBasicMaterial({ map: artwork, toneMapped: false })
  const board = new T.MeshStandardMaterial({ color: 0xceb993, roughness: 0.81 })
  const jacket = new T.Mesh(new T.BoxGeometry(1, 1, 0.022), [board, board, board, board, cover, board])
  const pads = Array.from({ length: 4 }, (_, i) => machine.getObjectByName('Pad_' + i) as T.Mesh)
  const rubber = pads.map((p) => {
    const m = (p.material as T.MeshStandardMaterial).clone()
    p.material = m
    m.emissive.set(0xff370e)
    return m
  })
  vinylMap.colorSpace = T.SRGBColorSpace
  vinylMap.anisotropy = 4
  const face = new T.MeshBasicMaterial({ map: vinylMap, toneMapped: false })
  const edge = new T.MeshStandardMaterial({ color: 0x100e0e, roughness: 0.23, metalness: 0.2 })
  const lp = new T.Group()
  const disc = new T.Mesh(new T.CylinderGeometry(1, 1, 0.022, 160), [edge, face, face])
  disc.rotation.x = Math.PI / 2
  lp.add(disc)
  scene.add(auto, jacket, machine, lp)
  let width = 0,
    height = 0
  const PI = Math.PI,
    turn = Math.PI * 2
  const axis = new T.Vector3()
  const joint = new T.Vector3()
  function draw({ w, h, time: t, seconds, x, y, reduced }: Pose) {
    const slim = w / h < 0.94,
      unit = Math.min(h, w)
    const step = (a: number, b: number) => ease(a, b, t)
    const distance = Math.max(w * 0.99, h * 1.48)
    if (width !== w || height !== h) {
      width = w
      height = h
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio, 1920 / Math.max(w, h)))
      renderer.setSize(w, h, false)
      camera.position.z = distance
      camera.near = distance * 0.01
      camera.far = distance * 8
      camera.fov = (Math.atan((h * 0.5) / distance) * 360) / PI
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const phase = reduced ? 0 : seconds,
      breathe = Math.sin(phase * 1.44)
    function pose(
      o: T.Object3D,
      tx: number,
      ty: number,
      k: number,
      pitch: number,
      yaw: number,
      roll: number,
      z = 0,
    ) {
      o.position.set((tx - 0.5) * w, (0.5 - ty) * h, z)
      o.scale.setScalar(k)
      o.rotation.set(pitch, yaw, roll, 'ZXY')
    }
    const night = step(38, 42)
    const room = step(29, 32) * (1 - step(39, 42))
    scene.environmentIntensity = 0.71 - 0.2 * room - 0.071 * night
    key.intensity = 1.91 - 0.82 * room
    fill.intensity = 1.096 - 0.67 * room
    rim.intensity = 2.5 + night * 2.2 + room * 4.5
    key.color.setRGB(1, 0.91 - 0.42 * night - 0.25 * room, 0.79 - 0.6 * night - 0.37 * room)
    scene.environmentRotation.y = 0.23 * night + 0.17 * x
    auto.visible = t < 14.6 || t >= 38
    lp.visible = t >= 19 && t <= 32
    machine.visible = t >= 29 && t < 41.8
    jacket.visible = t >= 11.1 && t <= 22.6
    if (auto.visible) {
      const zoom = step(2.95, 7.4)
      const drop = step(5.3, 7.79)
      const travel = step(10.3, 14.15)
      const rear = t > 37
      const carSize = Math.min(w * (slim ? Math.min(0.99, (0.735 * h) / w) : 0.87), h * 1.46) / 5.67
      const jump = step(1.25, 3.8) * (1 - step(3.8, 5.3))
      const turnIn = step(38.68, 43.4)
      const aim = (a: number, b: number) => mix(a, b, zoom)
      const axle = heroWheel.position.set(1.51, -0.428, 0.831)
      heroWheel.scale.setScalar(0.135)
      const cx = aim(slim ? 0.454 : 0.427, slim ? 0.5 : 0.303) + travel * (slim ? -0.135 : 0.098)
      const cy =
        aim((slim ? 0.57 : 0.588) - 0.043 * jump, slim ? 0.325 : 0.493) + travel * (slim ? 0.131 : 0.029)
      const size = aim(
        carSize,
        (slim ? Math.min(w * 0.733, h * 0.436) : Math.min(0.47 * w, 0.768 * h)) / 0.65,
      )
      const s = size * (1 - 0.9 * step(11.44, 14.46))
      if (!rear) {
        pose(
          auto,
          cx,
          cy,
          s,
          aim(-0.196 + 0.061 * y, 0),
          aim(-0.883 + 0.113 * x + 0.149 * jump, 0),
          aim(0.058 + 0.113 * jump, 0.0),
        )
        axis
          .copy(axle)
          .multiplyScalar(s * zoom)
          .applyEuler(auto.rotation)
        auto.position.sub(axis)
        auto.position.y += breathe * h * 0.006 * (1 - zoom)
      } else {
        const fly = step(43.65, 50)
        pose(
          auto,
          0.432 + 0.012 * fly,
          mix(1.48, slim ? 0.572 : 0.58, turnIn) - fly * 0.017,
          carSize * (1.57 - 0.52 * turnIn - 0.135 * fly),
          -0.167 + y * 0.07,
          2.858 - 0.65 * turnIn - 0.13 * fly + x * 0.135,
          -0.28 * (1 - turnIn) + 0.042 + fly * 0.024,
        )
        auto.position.y += breathe * h * 0.006
      }
      const slide = rear ? 0 : drop * 5.4
      car.position.x = -slide
      car.position.y = -0.605 + (rear ? 0 : 0.075 * jump + 0.565 * drop)
      car.visible = rear || drop < 1
      wheels.forEach((hub, i) => {
        const speed = -phase * 1.07 - zoom * 2.21 - 4.3 * travel
        hub.rotation.z = i < 2 ? speed : -speed
        if (i !== 0) {
          hub.visible = car.visible
          hub.position.x = (i % 2 ? -1.51 : 1.51) - slide
        } else {
          hub.rotation.y = rear
            ? 0
            : drop * (1 - travel) * (-0.41 + 0.12 * x + 0.077 * breathe) + travel * PI * 2
          hub.rotation.x = rear ? 0 : drop * (1 - travel) * (0.17 + 0.082 * y)
          hub.visible = rear || t < 14.36
        }
      })
    }
    const side = slim ? Math.min(w * 0.7, h * 0.398) : Math.min(w * 0.41, h * 0.53)
    const lift = step(11.1, 14.48)
    const slide = step(18.96, 22.45)
    const hubX = 0.5 + (side * 0.47) / w
    if (jacket.visible) {
      pose(
        jacket,
        0.5 - (1 - lift) * 0.17 - slide * 1.1,
        (slim ? 0.47 : 0.516) + (1 - lift) * 0.71 + 0.084 * slide + 0.006 * breathe,
        side * (1.17 - 0.17 * lift),
        -0.08 + y * 0.127 - 0.92 * (1 - lift),
        -0.21 + x * 0.17 + 0.48 * (1 - lift),
        0.114 + 0.23 * (1 - lift) + 0.37 * slide,
      )
      jacket.updateMatrixWorld(true)
      if (t < 14.36) {
        const dock = step(12.4, 13.76)
        joint.set(0, 0, 0.119).applyMatrix4(jacket.matrixWorld)
        heroWheel.position.lerp(auto.worldToLocal(joint), dock)
        const scale = mix(0.135, (jacket.scale.x * 0.079) / auto.scale.x, dock)
        heroWheel.scale.setScalar(scale * (1 - step(13.62, 14.36)))
      }
    }
    if (lp.visible) {
      const roll = step(19.32, 23.36)
      const dive = step(27.61, 30.36)
      const exit = step(29.52, 31.9)
      const radius = slim ? Math.min(0.399 * w, h * 0.231) : Math.min(0.249 * w, 0.407 * h)
      pose(
        lp,
        mix(hubX, slim ? 0.5 : 0.668, roll) - dive * 0.228 + exit * 1.1,
        mix(0.48, slim ? 0.31 : 0.477, roll) - 0.066 * dive - 0.012 * breathe + 0.885 * exit,
        0.003 + radius * roll * (1 + 2.78 * dive),
        (-0.602 + 0.076 * y + 0.06 * breathe) * roll * (1 - dive),
        (-0.535 + 0.084 * x) * roll * (1 - dive),
        -1.51 * phase - turn * roll - 2.68 * dive,
      )
      // The vinyl turns around its own spindle inside the camera tilt.
      lp.rotation.order = 'YXZ'
      if (t < 21.62) {
        const rise = step(19, 21.62)
        // Slide the vinyl out from behind the right edge of the actual sleeve.
        joint.set(0.08 + 1.1 * rise, 0, -0.081).applyMatrix4(jacket.matrixWorld)
        lp.position.lerp(joint, 1 - rise)
        lp.position.y += unit * 0.14 * Math.sin(PI * rise)
        lp.scale.setScalar(mix(side * 0.46 * step(19, 19.55), lp.scale.x, rise))
      }
    }
    if (machine.visible) {
      const enter = step(29.14, 32.46)
      const leave = step(37.98, 41.76)
      const k = (slim ? Math.min(w * 0.822, h * 0.631) : Math.min(0.49 * w, 0.72 * h)) / 8
      pose(
        machine,
        0.5 - 0.015 * enter + 0.24 * leave,
        (slim ? 0.485 : 0.548) + 0.006 * breathe + 0.619 * (1 - enter) - leave * 1.28,
        0.003 + k * enter * (1 + 0.35 * leave),
        -0.525 + 0.101 * y - 0.92 * (1 - enter) + leave * 0.79,
        0.323 + 0.145 * x + 0.41 * (1 - enter) + 0.19 * leave,
        0.204 - 0.47 * (1 - enter) + 0.627 * leave,
      )
      for (let i = 0; i < pads.length; i++) {
        const fall = reduced ? 0 : drumPress(t, i)
        rubber[i].emissiveIntensity = 0.94 * fall
        pads[i].position.z = -0.058 * fall
      }
    }
    renderer.render(scene, camera)
  }
  function dispose() {
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        for (const m of [o.material].flat()) m.dispose()
      }
    })
    env.dispose()
    vinylMap.dispose()
    renderer.dispose()
  }
  return { draw, dispose }
}
