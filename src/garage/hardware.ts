import { sampler } from './sampler'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const { PI: pi, sin, cos } = Math
const finish = (color: number, metalness: number, roughness: number) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })
const chrome = () => finish(0xe8edf1, 0.91, 0.19)
const brass = () => finish(0xe4a850, 0.86, 0.24)

// The shock, moving shaft and links are measured between their two joints each frame.
export function suspension(scene: T.Scene, chassis: T.Group, wheel: T.Group) {
  const steel = chrome(),
    gold = brass(),
    arm = finish(0x424146, 0.62, 0.36)
  const red = finish(0x98180f, 0.55, 0.3)
  const unit = new T.CylinderGeometry(1, 1, 1, 16)
  const up = v(0, 1, 0),
    dir = v()
  function rod(radius: number, material: T.Material) {
    const mesh = new T.Mesh(unit, material)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    return (a: T.Vector3, b: T.Vector3) => {
      dir.subVectors(b, a)
      mesh.position.lerpVectors(a, b, 0.5)
      mesh.scale.set(radius, dir.length(), radius)
      mesh.quaternion.setFromUnitVectors(up, dir.normalize())
    }
  }
  const turns = Array.from({ length: 137 }, (_, i) => {
    const t = i / 136
    return v(0.067 * cos(t * pi * 12), t * 0.29, 0.067 * sin(t * pi * 12))
  })
  const spring = new T.TubeGeometry(new T.CatmullRomCurve3(turns), 136, 0.009, 7)
  const mount = new T.SphereGeometry(0.045, 16, 10)
  const differential = new T.Mesh(new T.SphereGeometry(0.123, 24, 16), arm)
  const drive = rod(0.035, steel)
  scene.add(differential)
  const ends = [-1, 1].map((axle) => {
    const x = axle * 1.51
    const beam = rod(0.046, arm)
    const wheels = [-1, 1].map((side) => {
      const tire = wheel.clone()
      tire.rotation.y = side < 0 ? pi : 0
      tire.scale.setScalar(0.135)
      const parts: { mesh: T.Mesh; rest: number; travel: number }[] = []
      if (axle === 1)
        tire.traverse((child) => {
          if (!(child instanceof T.Mesh)) return
          const travel = child.name.startsWith('Cap')
            ? 1.28
            : child.name.startsWith('Hub')
              ? 0.98
              : child.name.startsWith('Lacing')
                ? 0.71
                : child.name.startsWith('Rim')
                  ? 0.385
                  : 0.055
          parts.push({ mesh: child, rest: child.position.z, travel: travel / 0.135 })
        })
      function inspect(spread: number) {
        for (const { mesh, rest, travel } of parts) mesh.position.z = rest + spread * travel
      }
      const lower = v(),
        upper = v(),
        mid = v(),
        at = v()
      const springMesh = new T.Mesh(spring, steel)
      const joint = new T.Mesh(mount, gold)
      const hub = rod(0.097, steel),
        piston = rod(0.029, steel),
        cylinder = rod(0.049, red)
      const collar = rod(0.056, gold),
        seat = rod(0.081, arm),
        line = rod(0.009, gold)
      const fore = rod(0.027, steel),
        aft = rod(0.027, steel),
        tie = rod(0.018, arm)
      scene.add(tire, springMesh, joint)
      function update(cx: number, y: number) {
        const point = (dx: number, h: number, z: number) =>
          at.set(x + dx, h, z * side).applyMatrix4(chassis.matrixWorld)
        tire.position.set(cx, y, 0.863 * side)
        lower.set(cx, y, 0.72 * side)
        upper.copy(point(0, 0.643, 0.68))
        hub(lower, at.set(cx, y, 0.868 * side))
        fore(lower, point(-0.32, 0.28, 0.453))
        aft(lower, point(0.32, 0.28, 0.453))
        tie(lower, point(-0.18, 0.51, 0.472))
        joint.position.copy(lower)
        mid.copy(upper).addScaledVector(dir.subVectors(lower, upper).normalize(), 0.19)
        cylinder(upper, mid)
        piston(mid, lower)
        collar(mid, at.copy(mid).lerp(upper, 0.16))
        seat(lower, at.copy(lower).lerp(upper, 0.064))
        line(mid, point(-0.216, 0.545, 0.629))
        springMesh.position.copy(lower)
        springMesh.quaternion.setFromUnitVectors(up, dir.subVectors(upper, lower).normalize())
        springMesh.scale.y = lower.distanceTo(upper) / 0.29
      }
      return { tire, update, inspect, side }
    })
    const center = v(),
      end = v()
    function update() {
      center.set(x, 0.324, 0).applyMatrix4(chassis.matrixWorld)
      // The tires stay planted until the shocks reach full droop.
      const y = Math.max(0.324, center.y - 0.383)
      const cx = center.x
      beam(center.set(cx, y, -0.744), end.set(cx, y, 0.744))
      if (axle < 0) {
        differential.position.set(cx, y, 0)
        drive(differential.position, end.set(0.62, 0.37, 0).applyMatrix4(chassis.matrixWorld))
      }
      for (const wheel of wheels) wheel.update(cx, y)
    }
    return { wheels, update }
  })
  return {
    update() {
      ends.forEach((end) => end.update())
    },
    inspect(side: number, spread: number) {
      for (const w of ends[1].wheels) w.inspect(w.side === side ? spread : 0)
    },
    frontParts(side: number) {
      return ends[1].wheels[side > 0 ? 1 : 0].tire.children
    },
    front(side: number) {
      return ends[1].wheels[side > 0 ? 1 : 0].tire.position
    },
  }
}

// Recessed twin woofers and a finned amplifier sit below the hinged deck lid.
export function soundSystem() {
  const box = new T.Group(),
    rim = chrome(),
    gold = brass()
  const carpet = finish(0x4e100f, 0, 0.93),
    cone = finish(0x1a191c, 0.07, 0.54)
  const foam = finish(0x080809, 0, 0.83),
    satin = finish(0x414148, 0.64, 0.32)
  const add = (mesh: T.Mesh, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z)
    box.add(mesh)
    return mesh
  }
  function panel(x: number, y: number, z: number, l: number, h: number, w: number, m: T.Material) {
    add(new T.Mesh(new RoundedBoxGeometry(l, h, w, 2, Math.min(h, w) * 0.19), m), x, y, z)
  }
  panel(0, 0, 0, 1.041, 0.073, 1.235, carpet)
  const cones = [-1, 1].map((side) => {
    const z = side * 0.3,
      x = 0.134
    const ring = (radius: number, thickness: number, y: number, mat: T.Material) => {
      const mesh = new T.Mesh(new T.TorusGeometry(radius, thickness, 12, 64), mat)
      mesh.rotation.x = -pi / 2
      add(mesh, x, y, z)
    }
    ring(0.265, 0.017, 0.062, rim)
    ring(0.249, 0.012, 0.062, foam)
    ring(0.22, 0.026, 0.069, foam)
    ring(0.191, 0.004, 0.066, gold)
    const base = new T.Mesh(new T.CylinderGeometry(0.214, 0.214, 0.024, 64), cone)
    add(base, x, 0.048, z)
    const diaphragm = new T.Mesh(new T.CylinderGeometry(0.209, 0.073, 0.037, 64, 1, true), satin)
    satin.side = T.DoubleSide
    const dust = new T.Mesh(new T.SphereGeometry(0.085, 40, 24), foam)
    dust.scale.y = 0.47
    diaphragm.add(dust)
    add(diaphragm, x, 0.052, z)
    for (let i = 0; i < 8; i++) {
      const angle = (i * pi) / 4
      add(
        new T.Mesh(new T.CylinderGeometry(0.008, 0.009, 0.01, 6), gold),
        x + cos(angle) * 0.263,
        0.079,
        z + sin(angle) * 0.263,
      )
    }
    return diaphragm
  })
  panel(-0.322, 0.061, 0, 0.264, 0.061, 0.922, rim)
  panel(-0.322, 0.096, 0, 0.234, 0.026, 0.904, foam)
  for (let i = -14; i <= 14; i++) panel(-0.322, 0.108, i * 0.03, 0.22, 0.031, 0.014, satin)
  panel(-0.322, 0.126, 0, 0.049, 0.012, 0.877, gold)
  for (const s of [-1, 1]) {
    const path = new T.CatmullRomCurve3([
      v(-0.322, 0.076, s * 0.44),
      v(-0.296, 0.066, s * 0.53),
      v(-0.196, 0.084, s * 0.543),
      v(-0.061, 0.062, s * 0.476),
    ])
    add(new T.Mesh(new T.TubeGeometry(path, 24, 0.009, 8), gold), 0, 0, 0)
  }
  box.position.set(-2.023, 0.68, 0)
  const mpc = sampler()
  box.add(mpc.deck)
  return { box, cones, mpc }
}
