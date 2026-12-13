import * as T from 'three'
import { crest, landing, liftAt } from './journey'
import { deckHeight, deckX, padDepth, padPitch, padTop } from './sampler'
import { suspension } from './hardware'
import { frontAngle, heading } from './places'
import { coast } from './light'
import { contents, model } from './props'
import { paints, crate, type Settings, type Spot, type View } from './data'

const { PI: pi, cos, sin, atan2, max, min } = Math
const { lerp, clamp, smootherstep } = T.MathUtils
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const deltaAngle = (a: number, b: number) => atan2(sin(b - a), cos(b - a))
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
// Solve the perspective silhouette of the chassis in camera space. This
// keeps both bumpers in frame without breathing in and out on each drag.
function orbitShot(yaw: number, pitch: number, aspect: number) {
  const radius = lerp(6.05, 7.76, T.MathUtils.smoothstep(aspect, 0.63, 1.2))
  const sx = sin(yaw),
    cx = cos(yaw)
  let lo = 0,
    hi = 0,
    near = 1,
    far = 1
  for (const x of [-2.809, 2.809])
    for (const z of [-1, 1]) {
      const b = sx * x - cx * z,
        scale = 1 - (cos(pitch) * (cx * x + sx * z)) / radius
      if (b / scale < lo / near) {
        lo = b
        near = scale
      }
      if (b / scale > hi / far) {
        hi = b
        far = scale
      }
    }
  const center = (lo * far + hi * near) / (near + far)
  const horizontal = max(aspect < 0.81 ? 2.12 : 2.966, (hi - lo) / ((near + far) * 0.924))
  const vertical = max(1.485, (2.8 * Math.abs(cx) + Math.abs(sx)) * sin(pitch) * 1.63 + 0.99 * cos(pitch))
  const fov = (360 / pi) * Math.atan(max(vertical, horizontal / aspect) / radius)
  return {
    x: sx * center,
    y: 0.677 - 0.265 * T.MathUtils.smoothstep(pitch, 0.083, 0.392),
    z: -cx * center,
    yaw,
    pitch,
    radius,
    fov,
  }
}
function shot(v: View, aspect: number, side: number) {
  const mobile = aspect < 0.81
  function frame(
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    radius: number,
    halfW: number,
    halfH: number,
  ) {
    const fov = (360 / pi) * Math.atan(max(halfH, halfW / aspect) / radius)
    return { x, y, z, yaw, pitch, radius, fov }
  }
  switch (v) {
    case 'wheel':
      return frame(1.51, 0.38, side * 0.87, side * 1.14, 0.043, 1.63, 0.62, 0.56)
    case 'mpc':
      return frame(
        -2.023 + deckX - 0.015,
        0.68 + deckHeight + padDepth,
        0,
        pi,
        pi / 2 - 0.0001,
        0.68,
        0.226,
        0.27,
      )
    case 'trunk':
      return frame(-2.01, 0.77, 0, pi, 1.168, 1.36, 0.66, 0.619)
    case 'driver':
      return frame(0.406, 0.957, -0.124, pi + 0.13, 0.361, 0.701, 0.705, 0.442)
    case 'backseat':
      return frame(-0.866, 0.835, 0, 0.014, 0.765, 1.317, 0.737, 0.501)
    case 'record':
      return frame(-0.727, 1.165, 0.17, -0.05, 0.423, 0.825, 0.352, 0.351)
    case 'dice':
      return frame(0.379, 1.085, 0, pi + 0.155, 0.11, 0.354, 0.114, 0.115)
    default: {
      // Use a longer lens for the exterior. Shift the focal point toward
      // the near fender so the two extremities have equal breathing room.
      const a = -frontAngle
      return orbitShot(a, mobile ? 0.192 : 0.052, aspect)
    }
  }
}
type Shot = ReturnType<typeof shot>
type Events = {
  choose: (id: string) => void
  project: (spots: Spot[]) => void
  padBounds: (x: number, y: number, w: number, h: number) => void
  error: (msg: string) => void
  level: (track: number) => number
}
export type Engine = Awaited<ReturnType<typeof garage>>
export async function garage(canvas: HTMLCanvasElement, initial: Settings, events: Events) {
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  })
  if (!gl) throw new Error('WebGL 2 unavailable')
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 0.016, 125)
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 0.92
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const [lighting, car, wheel] = await Promise.all([
    coast(renderer, scene, canvas.clientWidth < 700),
    model('/garage/convertible'),
    model('/ride/wire-wheel'),
  ])
  const body = new T.Group()
  body.add(car)
  scene.add(body)
  const props = await contents(car)
  const paint: T.MeshStandardMaterial[] = [],
    lamps: T.MeshStandardMaterial[] = []
  const gold = new T.MeshStandardMaterial({ color: 0xe9ad59, metalness: 0.94, roughness: 0.184 })
  const bayReflection = { value: 1 }
  const toBay = { value: new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationY(-heading)) }
  // Box projection keeps light from the windows in the right place on long panels.
  // Trace the specular ray to the room wall, then sample the probe at that point.
  const localReflection = T.ShaderChunk.envmap_physical_pars_fragment.replace(
    'vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec,',
    `if(bayReflection>.5){
      vec3 origin=cameraPosition-(vViewPosition*mat3(viewMatrix));
      vec3 d=toBay*reflectVec;
      vec3 wall=mix(vec3(-8.5,-.08,-8.5),vec3(9.5,4.24,8.5),step(0.,d));
      vec3 hits=abs(wall-toBay*origin)/max(abs(d),vec3(.0001));
      reflectVec=normalize(origin+reflectVec*min(hits.x,min(hits.y,hits.z)));
    }
    vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec,`,
  )
  const seen = new Set<T.Material>()
  for (const root of [car, wheel])
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      if (o.name.startsWith('Lacing') || o.name.startsWith('Hub')) o.material = gold
      const m = o.material as T.MeshStandardMaterial
      const name = m.name
      o.receiveShadow = true
      o.castShadow =
        name !== 'Tint' &&
        (root === wheel ||
          [
            'Candy apple',
            'Kandy shadow',
            'Pleated ivory',
            'Walnut',
            'Black chrome',
            'Deep black',
            'Oxblood velvet',
          ].includes(name) ||
          name === '')
      if (seen.has(m)) return
      seen.add(m)
      if (['Candy apple', 'Kandy shadow'].includes(name)) {
        paint.push(m)
        m.metalness = 0.67
        m.roughness = 0.151
        m.envMapIntensity = 0.78
        if (m instanceof T.MeshPhysicalMaterial) {
          m.clearcoat = 0.92
          m.clearcoatRoughness = 0.037
          // Fine metallic grain stays anchored in the enamel during a drag.
          m.onBeforeCompile = (shader) => {
            Object.assign(shader.uniforms, { bayReflection, toBay })
            shader.fragmentShader =
              'uniform mat3 toBay;\nuniform float bayReflection;\n' +
              shader.fragmentShader.replace('#include <envmap_physical_pars_fragment>', localReflection)
            shader.vertexShader =
              'varying vec3 enamelPoint;\n' +
              shader.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\nenamelPoint=position;',
              )
            shader.fragmentShader =
              'varying vec3 enamelPoint;\n' +
              shader.fragmentShader.replace(
                '#include <normal_fragment_maps>',
                `#include <normal_fragment_maps>
            vec3 p=fract(enamelPoint*vec3(621.3,578.29,489.72));
            p+=dot(p,p.yzx+19.132);
            float grain=fract((p.x+p.y)*p.z)-.5;
            float strength=clamp(1.2-length(fwidth(enamelPoint))*84.,.04,1.);
            roughnessFactor+=strength*grain*.17;
            diffuseColor.rgb*=1.+(grain*strength*.46);
          `,
              )
          }
        }
      } else if (name === 'Tint') {
        m.transparent = true
        m.depthWrite = false
        m.opacity = 0.33
        m.side = T.DoubleSide
        m.metalness = 0.38
        m.roughness = 0.08
        m.color.set(0x476d76)
      } else if (name === 'Sealed beam' || name === 'Stop lamp') {
        lamps.push(m)
      } else if (name === 'Rubber') {
        m.color.set(0x151215)
      } else if (name === 'Brass') {
        m.color.set(0xffce62)
        m.envMapIntensity = 1.7
      } else if (name === 'Polished chrome' || name === 'Spun alloy') {
        m.roughness = name === 'Polished chrome' ? 0.121 : 0.243
        m.envMapIntensity = 1.077
      }
    })
  const suspensionRig = suspension(scene, body, wheel)
  const trunk = props.hinge
  const beams = [-1, 1].map((s) => {
    const l = new T.SpotLight(0xffcb84, 0, 7, 0.49, 0.82, 1.65)
    l.position.set(2.87, 0.675, s * 0.71)
    l.target.position.set(6, 0, s * 0.74)
    car.add(l, l.target)
    return l
  })
  let s = { ...initial },
    w = canvas.clientWidth,
    h = canvas.clientHeight
  let to = shot(s.view, w / h, s.side),
    from = { ...to },
    pose = { ...to }
  let velX = 0,
    velY = 0,
    start = -1e4,
    duration = 0,
    last = 0,
    raf = 0,
    disposed = false
  let hopAt = -1e5,
    swingAt = -1e5,
    pull = 0,
    holding = false,
    lift = 0.002,
    tilt = 0,
    animated = true
  let pitch0 = 0,
    zoomGoal = 1,
    zoom = 1,
    anchor: T.Vector3 | undefined
  let lastMove = 0,
    fromInterior = 0,
    mixInterior = 0,
    fromWheel = 0,
    mixWheel = 0,
    fromZoom = 1
  let journey:
    { i: number; elapsed: number; atPeak: boolean; arrive: () => void; done: () => void } | undefined
  async function changePlace(i: number, arrive: () => void) {
    if (journey || i === s.light) return
    await lighting.prepare(i)
    if (disposed) return
    // Time-of-day changes keep the waterfront camera and crossfade the sky.
    if (reduced.matches || (i < 3 && s.light < 3)) {
      lighting.activate(i)
      bayReflection.value = i === 3 ? 1 : 0
      arrive()
      animated = true
      wake()
      return
    }
    velX = velY = 0
    zoomGoal = zoom
    return new Promise<void>((done) => {
      journey = { i, elapsed: 0, atPeak: false, arrive, done }
      wake()
    })
  }
  const views = new Map<View, { yaw: number; pitch: number; zoom: number }>()
  let destinationZoom = 1,
    spread = 0
  const ray = new T.Raycaster(),
    down = new Map<number, { x: number; y: number }>()
  let first = { x: 0, y: 0 },
    dragged = false
  const projected = vec()
  function drawSpots() {
    const list: Spot[] = []
    const add = (id: string, label: string, p: T.Vector3, local = true) => {
      if (local) body.localToWorld(p)
      projected.copy(p).project(camera)
      const x = ((projected.x + 1) * w) / 2,
        y = ((1 - projected.y) * h) / 2
      if (x < 14 || x > w - 14 || y < 34 || y > h - 36 || Math.abs(projected.z) > 1) return
      list.push({ id, label, x, y })
    }
    if (s.view === 'orbit') {
      const sign = sin(pose.yaw) > 0 ? 1 : -1
      const shopAngle = deltaAngle(-frontAngle, pose.yaw)
      if (s.light === 3 && Math.abs(shopAngle) > 2.7 && pose.pitch < 0.25)
        add('places', 'Change location', vec(0.5, 2.27, 8.24).applyAxisAngle(vec(0, 1, 0), heading), false)
      if (s.light === 3 && Math.abs(shopAngle - pi / 2) < 0.54 && pose.pitch < 0.27)
        add('paint', 'Choose paint', vec(9.47, 2.78, 1.39).applyAxisAngle(vec(0, 1, 0), heading), false)
      if (cos(pose.yaw) < -0.25) add('trunk', 'Open the trunk', vec(-2.545, 0.956, 0))
      if (Math.abs(sin(pose.yaw)) > 0.34 && cos(pose.yaw) > -0.55 && pose.pitch < 0.98)
        add(
          'wheel',
          'Inspect front wheel',
          suspensionRig
            .front(sign)
            .clone()
            .setZ(sign * 0.99),
          false,
        )
      if (cos(pose.yaw) > -0.75 || pose.pitch > 0.33)
        add('backseat', 'Browse records', vec(-0.948, 1.094, -0.05))
      if (pose.pitch > 0.37 || cos(pose.yaw) < -0.65) add('driver', 'Driver’s seat', vec(0.149, 1.09, -0.32))
    } else if (s.view === 'trunk') {
      add('mpc', 'Play the pads', props.speakers.mpc.deck.localToWorld(vec(-0.142, 0.14, padDepth)), false)
    } else if (s.view === 'mpc') {
      const deck = props.speakers.mpc.deck
      // Align native multi-touch targets with the actual top face of the 16 pads.
      const corner = (col: number, row: number) =>
        deck
          .localToWorld(vec((col - 2) * padPitch.x, padTop + (0.5 - row) * padPitch.y, padDepth))
          .project(camera)
      const a = corner(0, 0),
        b = corner(4, 4)
      events.padBounds(((a.x + 1) * w) / 2, ((1 - a.y) * h) / 2, ((b.x - a.x) * w) / 2, ((a.y - b.y) * h) / 2)
    } else if (s.view === 'driver') {
      add('horn', 'Horn', vec(0.168, 0.93, -0.36))
      add('dice', 'Fuzzy dice', vec(0.38, 1.107, 0))
      add('stereo', 'Car stereo', vec(0.42, 0.819, 0.072))
    } else if (s.view === 'backseat') {
      props.records.forEach((r, i) =>
        add('album' + i, crate[i].artist, r.album.localToWorld(vec(-0.035, -0.108, 0.012)), false),
      )
    }
    events.project(list)
  }
  function wake() {
    if (!disposed && !raf) raf = requestAnimationFrame(frame)
  }
  function resize() {
    w = max(1, canvas.clientWidth)
    h = max(1, canvas.clientHeight)
    renderer.setPixelRatio(min(devicePixelRatio, 2, Math.sqrt(3.6e6 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    const base = shot(s.view, w / h, s.side)
    if (!duration && s.view === 'orbit') pose = orbitShot(pose.yaw, pose.pitch, w / h)
    else pose.fov = to.fov = base.fov
    if (!duration) from = { ...pose }
    else if (s.view === 'orbit') to = orbitShot(to.yaw, to.pitch, w / h)
    wake()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  function travel(next: Settings, quick = false) {
    const viewChange = next.view !== s.view
    velX = velY = 0
    fromZoom = zoom
    const home = next.recenter !== s.recenter
    if (home) views.clear()
    else if (viewChange && !duration) views.set(s.view, { yaw: pose.yaw, pitch: pose.pitch, zoom })
    const remembered =
      !home && viewChange && ['orbit', 'driver', 'backseat', 'trunk'].includes(next.view)
        ? views.get(next.view)
        : undefined
    destinationZoom = zoomGoal = remembered?.zoom ?? 1
    fromInterior = mixInterior
    fromWheel = mixWheel
    holding = false
    pull = 0
    anchor = undefined
    from = { ...pose }
    to = shot(next.view, w / h, next.side)
    if (remembered) {
      if (next.view === 'orbit') to = orbitShot(remembered.yaw, remembered.pitch, w / h)
      else Object.assign(to, { yaw: remembered.yaw, pitch: remembered.pitch })
    }
    to.yaw = from.yaw + deltaAngle(from.yaw, to.yaw)
    start = performance.now()
    duration =
      quick || reduced.matches ? 0 : [s.view, next.view].includes('mpc') ? 555 : viewChange ? 915 : 520
    pitch0 = viewChange && [s.view, next.view].includes('orbit') ? 0.27 : 0
    if (!duration) {
      pose = { ...to }
      zoom = destinationZoom
      mixInterior = next.view === 'orbit' || next.view === 'wheel' ? 0 : 1
      mixWheel = next.view === 'wheel' ? 1 : 0
    }
    if (next.view === 'dice') swingAt = start + duration * 0.62
    events.project([])
  }
  function set(next: Settings, init = false) {
    if (next.view !== s.view || next.reset !== s.reset || next.album !== s.album || init) travel(next, init)
    if (init || next.light !== s.light || next.headlights !== s.headlights) {
      for (const m of lamps)
        m.emissiveIntensity =
          m.name === 'Sealed beam' ? (next.headlights ? 4.8 : 0.17) : next.headlights ? 2.6 : 0.26
      for (const b of beams) b.intensity = next.headlights ? 10.5 : 0
    }
    bayReflection.value = next.light === 3 ? 1 : 0
    renderer.toneMappingExposure = 0.96 * Math.pow(2, next.exposure)
    if (next.paint !== s.paint || init)
      for (const m of paint) m.color.set(paints[next.paint][m.name === 'Candy apple' ? 1 : 2])
    if (next.hop !== s.hop) hopAt = performance.now()
    props.dial.material = props.faces[next.track]
    s = { ...next }
    animated = true
    wake()
  }
  function moveCamera() {
    const pitch = pose.pitch + spread * 0.057 - tilt * T.MathUtils.smoothstep(pose.pitch, 1.19, pi / 2),
      yaw = pose.yaw - spread * 0.63 * s.side
    const target = vec(pose.x, pose.y, pose.z)
    if (mixInterior > 0) target.lerp(body.localToWorld(target.clone()), mixInterior)
    if (mixWheel > 0) {
      const hub = suspensionRig.front(s.side)
      target.z += s.side * spread * 0.59
      target.x += (hub.x - 1.51) * mixWheel
      target.y += (hub.y - 0.324 + 0.08 * lighting.lift.value) * mixWheel
    }
    const at = target
      .clone()
      .addScaledVector(vec(cos(yaw) * cos(pitch), sin(pitch), sin(yaw) * cos(pitch)), pose.radius)
    at.y = max(0.068, at.y)
    camera.position.copy(at)
    camera.lookAt(target)
    // Lens zoom avoids crossing the windshield and dashboard on a pinch.
    camera.fov = pose.fov * (1 + spread * 0.43)
    camera.zoom = lerp(zoom, 1, spread)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function frame(now: number) {
    raf = 0
    if (disposed) return
    const instant = reduced.matches
    const dt = min(max(now - last, 1), 70)
    last = now
    let again = false
    if (duration) {
      const t = instant ? 1 : smootherstep(now - start, 0, duration)
      for (const key of Object.keys(pose) as (keyof Shot)[]) pose[key] = lerp(from[key], to[key], t)
      pose.pitch += pitch0 * sin(pi * t)
      mixInterior = lerp(fromInterior, s.view === 'orbit' || s.view === 'wheel' ? 0 : 1, t)
      mixWheel = lerp(fromWheel, s.view === 'wheel' ? 1 : 0, t)
      zoom = lerp(fromZoom, destinationZoom, t)
      if (t === 1) duration = 0
      else again = true
    } else if (!down.size && Math.abs(velX) + Math.abs(velY) > 0.00006 && !instant) {
      rotate(velX * dt, velY * dt)
      velX *= Math.exp(-dt / 117)
      velY *= Math.exp(-dt / 117)
      again = true
    }
    if (!duration && Math.abs(zoomGoal - zoom) > 0.0001) {
      zoom = instant ? zoomGoal : lerp(zoom, zoomGoal, 1 - Math.exp(-dt / 68))
      again = true
    }
    const u = (now - hopAt) / 1000
    let transfer = 0
    if (journey) {
      const change = journey
      if (instant) change.elapsed = landing
      else if (!change.atPeak && change.elapsed < crest) {
        change.elapsed = Math.min(crest, change.elapsed + dt)
      } else change.elapsed += dt
      if (!change.atPeak && (instant || change.elapsed > crest)) {
        // The previous frame is exactly at full lift. Blend at that pose
        // only, so the wheels, trim and body stay registered across the cut.
        change.atPeak = true
        if (!instant) change.elapsed = crest
        change.arrive()
        lighting.activate(change.i)
        bayReflection.value = change.i === 3 ? 1 : 0
      }
      transfer = liftAt(change.elapsed)
      if (change.elapsed >= landing) {
        journey = undefined
        change.done()
      }
      again = animated = true
    }
    const bounce =
      instant || u > 1.42
        ? 0
        : max(0, sin((pi * u) / 0.68)) * Math.exp(-1.52 * u) +
          0.18 * Math.abs(sin((2 * pi * u) / 0.68)) * Math.exp(-1.6 * u)
    const p = instant ? 1 : 1 - Math.exp(-dt / 117)
    const height = [0.002, 0.104, 0.24, 0.193][s.stance]
    const angle = s.stance === 3 ? 0.092 : 0
    lift = lerp(lift, height, p)
    tilt = lerp(tilt, angle, p)
    const movement = (1 - 0.24 * (s.stance >= 2 ? 1 : 0)) / max(1, zoom)
    body.position.y = lift + bounce * 0.357 + transfer * 0.32 * movement
    body.rotation.z = tilt + bounce * 0.162 + transfer * 0.129 * movement
    lighting.lift.value = clamp((body.position.y - 0.058) * 3, 0, 1)
    const lidTarget = s.view === 'trunk' || s.view === 'mpc' ? -1.275 : 0
    trunk.rotation.z = lerp(trunk.rotation.z, lidTarget, instant ? 1 : 1 - Math.exp(-dt / 215))
    props.speakers.box.visible = Math.abs(trunk.rotation.z) > 0.012
    const swing = (now - max(swingAt, hopAt)) * 0.001
    const swaying = !instant && swing >= 0 && swing < 3.1
    const weight = swaying ? Math.exp(-1.48 * swing) : 0
    props.dice.strings.forEach((cord, i) => {
      const phase = swing * (8.1 + i * 0.32)
      const traveling = holding ? 0 : weight * Math.sin(swing * 7.28)
      const released = pull && swingAt >= hopAt ? pull * cos(phase) : sin(phase) * 0.36
      cord.rotation.x = holding ? pull : weight * released
      cord.rotation.z = traveling * (i ? 0.21 : -0.24)
      cord.rotation.y = traveling * (i ? -0.85 : 0.91)
      props.dice.tufts[i].visible = s.view === 'dice'
    })
    if (swaying || swing < 0) again = true
    if (
      (!instant && u < 1.42) ||
      Math.abs(lift - height) + Math.abs(tilt - angle) + Math.abs(trunk.rotation.z - lidTarget) > 0.0006
    )
      again = animated = true
    if (props.place(s.view === 'record' ? s.album : -1, dt, instant)) again = animated = true
    if (!instant && s.playing && s.view === 'record' && s.track === s.album) {
      props.records[s.album].lp.rotation.z -= dt * 0.0023
      again = true
    }
    if (props.speakers.box.visible) {
      const pulse = !instant && s.playing
      const hit = props.speakers.mpc.update(now, instant)
      const excursion = (pulse ? 0.012 * events.level(s.track) ** 2 : 0) + (instant ? 0 : 0.015 * hit)
      if (hit > 0) again = true
      for (const cone of props.speakers.cones) cone.position.y = 0.052 + excursion
      if (pulse) again = true
    }
    if (lighting.update(now, instant)) again = animated = true
    body.updateMatrixWorld()
    const goal = s.view === 'wheel' ? s.split : 0
    if (Math.abs(spread - goal) > 0.0005) {
      spread = instant ? goal : lerp(spread, goal, 1 - Math.exp(-dt / 102))
      animated = again = true
    } else spread = goal
    suspensionRig.inspect(s.side, spread)
    suspensionRig.update()
    moveCamera()
    if (animated) renderer.shadowMap.needsUpdate = true
    animated = false
    lighting.reflect(camera)
    renderer.render(scene, camera)
    if (!duration) drawSpots()
    if (again) wake()
  }
  function rotate(dx: number, dy: number) {
    if (journey || s.view === 'mpc') return
    const angle = shot(s.view, w / h, s.side)
    const full = s.view === 'orbit'
    const extent = full
      ? Infinity
      : s.view === 'wheel'
        ? 1.28
        : s.view === 'trunk'
          ? 0.86
          : s.view === 'driver'
            ? 0.57
            : 0.44
    pose.yaw = full ? pose.yaw + dx : angle.yaw + clamp(deltaAngle(angle.yaw, pose.yaw + dx), -extent, extent)
    const a = full
      ? -0.065
      : s.view === 'backseat'
        ? 0.553
        : s.view === 'trunk'
          ? 0.78
          : s.view === 'driver'
            ? 0.118
            : 0
    const b = full ? 1.48 : min(1.52, angle.pitch + 0.485)
    pose.pitch = clamp(pose.pitch + dy, a, b)
    if (full) pose = orbitShot(pose.yaw, pose.pitch, w / h)
  }
  function zoomBy(value: number) {
    if (journey || s.view === 'mpc') return
    zoomGoal = clamp(zoomGoal * value, 0.67, s.view === 'orbit' ? 4 : 2.65)
    wake()
  }
  function gap() {
    const [p, q] = [...down.values()]
    return max(1, Math.hypot(p.x - q.x, p.y - q.y))
  }
  function pick(x: number, y: number) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2((2 * (x - rect.left)) / w - 1, 1 - (2 * (y - rect.top)) / h), camera)
    let id = ''
    if (s.view === 'backseat') {
      id = ray.intersectObjects(
        props.records.map((r) => r.album),
        true,
      )[0]?.object.userData.action
    } else if (s.view === 'trunk') {
      if (ray.intersectObject(props.speakers.mpc.deck, true).length) id = 'mpc'
      else if (ray.intersectObject(props.speakers.box, true).length) id = 'stereo'
    } else if (s.view === 'orbit' || s.view === 'driver') {
      const sphere = new T.Sphere()
      let near = Infinity
      function check(action: string, x: number, y: number, z: number, r: number) {
        sphere.center.copy(action === 'wheel' ? suspensionRig.front(z) : body.localToWorld(vec(x, y, z)))
        sphere.radius = r
        const pt = ray.ray.intersectSphere(sphere, vec())
        if (!pt) return
        const d = pt.distanceTo(camera.position)
        if (d < near) {
          id = action
          near = d
        }
      }
      if (s.view === 'orbit') {
        for (const sign of [-1, 1]) {
          check('wheel', 1.51, 0.272, 0.85 * sign, 0.358)
          check('trunk', -2.27, 0.78, 0.354 * sign, 0.49)
          check('backseat', -0.966, 0.978, 0.309 * sign, 0.382)
        }
        check('driver', 0.214, 1, -0.186, 0.411)
        check('driver', 0.198, 0.975, 0.42, 0.34)
        if (!id) {
          const detail = lighting.detail(ray)
          if (detail && !ray.intersectObject(car, true).length) id = detail
        }
      } else {
        check('dice', 0.378, 1.117, 0, 0.104)
        check('horn', 0.19, 0.93, -0.356, 0.162)
        check('stereo', 0.432, 0.817, 0.055, 0.164)
      }
    } else if (s.view === 'wheel' && ray.intersectObjects(suspensionRig.frontParts(s.side), true).length)
      id = 'split'
    else if (s.view === 'dice' && ray.intersectObjects(props.dice.strings, true).length) id = 'swing'
    else if (s.view === 'record' && ray.intersectObject(props.records[s.album].album, true).length)
      id = 'preview'
    events.choose(id || 'canvas')
  }
  function press(e: PointerEvent) {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    first = { x: e.clientX, y: e.clientY }
    down.set(e.pointerId, first)
    velX = velY = 0
    dragged = down.size > 1 || Boolean(duration)
    holding =
      !dragged &&
      s.view === 'dice' &&
      !reduced.matches &&
      Math.abs(e.clientY / h - 0.426) < 0.18 &&
      Math.abs(e.clientX / w - 0.5) < 0.37
    if (holding) pull = props.dice.strings[0].rotation.x
    if (down.size === 2) anchor = vec(gap(), zoomGoal)
  }
  function move(e: PointerEvent) {
    const prev = down.get(e.pointerId)
    if (!prev || duration) return
    if (!dragged && Math.hypot(first.x - e.clientX, first.y - e.clientY) < 4) return
    dragged = true
    down.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (anchor && down.size === 2) zoomBy((gap() / anchor.x) * (anchor.y / zoomGoal))
    else if (holding) {
      pull = clamp(pull - ((e.clientX - prev.x) * 1.6) / (min(w, h) * zoom), -0.42, 0.42)
    } else if (down.size === 1) {
      const k = (s.view === 'orbit' ? 4.6 : 2.23) / (max(315, min(w, h)) * Math.sqrt(zoom))
      const dx = (e.clientX - prev.x) * k,
        dy = (e.clientY - prev.y) * k * 0.65
      rotate(dx, dy)
      lastMove = performance.now()
      velX = clamp(dx / 23, -0.004, 0.004)
      velY = clamp(dy / 23, -0.002, 0.002)
    }
    wake()
  }
  function release(e: PointerEvent) {
    if (!down.delete(e.pointerId)) return
    if (holding) {
      holding = false
      swingAt = performance.now()
    }
    if (down.size < 2) anchor = undefined
    if (performance.now() - lastMove > 85) velX = velY = 0
    if (!dragged && e.type === 'pointerup' && !duration) pick(e.clientX, e.clientY)
    wake()
  }
  const ctl = new AbortController(),
    opts = { signal: ctl.signal }
  canvas.addEventListener('pointerdown', press, opts)
  canvas.addEventListener('pointermove', move, opts)
  canvas.addEventListener('pointercancel', release, opts)
  canvas.addEventListener('pointerup', release, opts)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoomBy(Math.exp(-clamp(e.deltaY, -100, 100) * 0.0024))
    },
    { ...opts, passive: false },
  )
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      animated = true
      wake()
    },
    opts,
  )
  resize()
  set(s, true)
  cancelAnimationFrame(raf)
  frame(performance.now())
  return {
    set,
    changePlace,
    strike(i: number) {
      props.speakers.mpc.strike(i, performance.now())
      wake()
    },
    zoomBy,
    turn: (x: number, y: number) => {
      if (!duration) {
        rotate(x, y)
        wake()
      }
    },
    swing: () => {
      pull = 0
      swingAt = performance.now()
      wake()
    },
    side: () => (sin(pose.yaw) > 0 ? 1 : -1),
    async photo() {
      const old = renderer.getPixelRatio(),
        scale = 3840 / max(w, h)
      try {
        renderer.setPixelRatio(1)
        renderer.setSize(Math.round(w * scale), Math.round(h * scale), false)
        lighting.reflect(camera)
        renderer.render(scene, camera)
        const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.97))
        if (!out) throw Error()
        const url = URL.createObjectURL(out)
        const link = document.createElement('a')
        link.download = 'g-funk-' + (s.view === 'orbit' ? 'convertible' : s.view) + '.jpg'
        link.href = url
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
      } finally {
        renderer.setPixelRatio(old)
        resize()
      }
    },
    dispose() {
      disposed = true
      journey?.done()
      ctl.abort()
      observer.disconnect()
      cancelAnimationFrame(raf)
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          o.material.map?.dispose()
          o.material.normalMap?.dispose()
          o.material.dispose()
        }
      })
      props.faces.forEach((m) => {
        m.map?.dispose()
        m.dispose()
      })
      lighting.dispose()
      renderer.dispose()
    },
  }
}
