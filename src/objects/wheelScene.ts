import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  MeshBasicMaterial,
  PlaneGeometry,
  OrthographicCamera,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export type Setup = { finish: number; whitewall: boolean; apart: boolean; focus: number }
export type WheelControl = {
  turn: (x: number, y: number) => void
  spin: () => void
  reset: () => void
  set: (state: Setup) => void
  dispose: () => void
}

const hues = ['#eef3fc', '#efb955', '#536073']
const offsets = [-2.1, 0, 1.89, 3.02]
const yawHome = -0.51,
  pitchHome = 0.22
const clamp = (v: number) => Math.max(-1.48, Math.min(1.48, v))

export async function createWheel(canvas: HTMLCanvasElement, signal: AbortSignal): Promise<WheelControl> {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) throw Error('WebGL unavailable')
  const res = await fetch('/objects/wire-wheel.glb', { signal })
  if (!res.ok) throw Error('Model unavailable')
  const gltf = await new GLTFLoader().parseAsync(await res.arrayBuffer(), '/objects/')
  const model = gltf.scene
  const parts: {
    mesh: Mesh
    index: number
    z: number
    white: boolean
    metal: boolean
    original: Color
    mat: MeshStandardMaterial
  }[] = []
  const materials = new Set<MeshStandardMaterial>()
  model.traverse((obj) => {
    if (!(obj instanceof Mesh)) return
    const index = /^(Tire|Whitewall)/.test(obj.name)
      ? 0
      : obj.name.startsWith('Rim')
        ? 1
        : obj.name.startsWith('Cap')
          ? 3
          : 2
    const mat: MeshStandardMaterial = obj.material.clone()
    materials.add(obj.material)
    materials.add(mat)
    obj.material = mat
    const metal = mat.metalness > 0.7
    if (metal) mat.roughness = Math.min(0.21, mat.roughness)
    parts.push({
      mesh: obj,
      index,
      z: obj.position.z,
      white: obj.name.startsWith('Whitewall'),
      metal,
      original: mat.color.clone(),
      mat,
    })
  })
  const disposeModel = () => {
    parts.forEach(({ mesh }) => mesh.geometry.dispose())
    materials.forEach((m) => m.dispose())
  }
  if (signal.aborted) {
    disposeModel()
    throw Error('Closed')
  }
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  const scene = new Scene(),
    tilt = new Group()
  // Reflect the edges of a photographic light tent in the chrome.
  const room = new Scene()
  room.background = new Color(0.023, 0.026, 0.031)
  const geometry = new PlaneGeometry(1, 1)
  const lights: MeshBasicMaterial[] = []
  function panel(x: number, y: number, z: number, w: number, h: number, power: number, tint = 0xffffff) {
    const m = new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power) })
    lights.push(m)
    const panel = new Mesh(geometry, m)
    panel.position.set(x, y, z)
    panel.lookAt(0, 0, 0)
    panel.scale.set(w, h, 1)
    room.add(panel)
  }
  panel(0, 6, 0.1, 14, 7, 2.6)
  panel(0, -6, 0.1, 12, 7, 0.36, 0xfbf3e9)
  panel(-4, 2, 4, 2.8, 8, 4.3, 0xfff5ec)
  panel(-2, 1, 5.9, 0.48, 9, 2.7)
  panel(5.8, 0, 3, 2, 9, 2.65, 0xdbebff)
  panel(5.9, 1, 0.7, 0.4, 9, 4.7)
  panel(1.1, 1, -6, 10, 1.65, 4.7)
  panel(-4.5, -1, -4, 1.7, 12, 2.55, 0xf0f4ff)
  panel(-6, 0.5, 0.25, 2.5, 7, 0.31)
  panel(3, -4, -3, 6, 1.5, 1.65)
  panel(0, -2, 6, 13, 0.64, 1.28, 0xc8d9e7)
  panel(0, 0.28, 6, 10, 0.32, 0.61)
  panel(3.9, 0.45, 4.2, 0.92, 3.8, 2.45)
  const gen = new PMREMGenerator(renderer)
  const env = gen.fromScene(room, 0.02)
  scene.environment = env.texture
  lights.forEach((m) => m.dispose())
  geometry.dispose()
  gen.dispose()
  const main = new DirectionalLight(0xfff5ee, 1.75)
  main.position.set(-3, 5, 4)
  const fill = new DirectionalLight(0xc4d6ff, 1.42)
  fill.position.set(5, 1, 2)
  tilt.add(model)
  scene.add(tilt, main, fill)
  const camera = new OrthographicCamera(-3, 3, 3, -3, 0.01, 50)
  camera.position.z = 12
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let yaw = yawHome,
    pitch = pitchHome,
    targetYaw = yaw,
    targetPitch = pitch,
    split = 0,
    goal = 0,
    spin = 0,
    speed = 0,
    frame = 0,
    last = 0,
    closed = false
  function schedule() {
    if (!closed && !frame) frame = requestAnimationFrame(draw)
  }
  function draw(now: number) {
    frame = 0
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
    last = now
    const blend = reduce.matches ? 1 : 1 - Math.exp(-dt * 8.7)
    const move = (from: number, to: number) => (Math.abs(from - to) < 0.001 ? to : from + (to - from) * blend)
    split = move(split, goal)
    yaw = move(yaw, targetYaw)
    pitch = move(pitch, targetPitch)
    if (Math.abs(speed) < 0.04 || reduce.matches) speed = 0
    spin = (spin + speed * dt) % (Math.PI * 2)
    speed *= Math.exp(-dt * 1.65)
    model.rotation.z = spin
    tilt.rotation.set(pitch, yaw, 0, 'YXZ')
    model.position.z = -0.28 * split
    for (const { mesh, z, index } of parts) mesh.position.z = z + offsets[index] * split
    camera.zoom = 6 / (5.28 + split * 2.62)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    if (speed || split !== goal || yaw !== targetYaw || pitch !== targetPitch) schedule()
  }
  function size() {
    if (!canvas.clientWidth || !canvas.clientHeight) return
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 1440 / canvas.clientWidth))
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    schedule()
  }
  const observer = new ResizeObserver(size)
  observer.observe(canvas)
  reduce.addEventListener('change', schedule)
  size()
  function frameView(apart: boolean) {
    goal = apart ? 1 : 0
    targetYaw = apart ? -1.214 : yawHome
    targetPitch = apart ? 0.17 : pitchHome
    yaw = targetYaw + Math.atan2(Math.sin(yaw - targetYaw), Math.cos(yaw - targetYaw))
  }
  return {
    turn(x, y) {
      yaw += x
      pitch = clamp(pitch + y)
      targetYaw = yaw
      targetPitch = pitch
      speed = 0
      schedule()
    },
    spin() {
      if (reduce.matches) spin += Math.PI / 5
      else speed = -12
      schedule()
    },
    reset() {
      speed = spin = 0
      frameView(false)
      schedule()
    },
    set({ finish, apart, focus, whitewall }) {
      if (goal !== Number(apart)) frameView(apart)
      const hue = new Color(hues[finish])
      for (const { mesh, index, white, metal, mat, original } of parts) {
        mesh.visible = !white || whitewall
        const show = focus === -1 || focus === index
        mat.color.copy(original)
        if (metal) mat.color.multiply(hue)
        mat.transparent = !show
        mat.opacity = show ? 1 : 0.17
        mat.depthWrite = show
        mat.needsUpdate = true
      }
      schedule()
    },
    dispose() {
      closed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      reduce.removeEventListener('change', schedule)
      disposeModel()
      env.dispose()
      renderer.dispose()
    },
  }
}
