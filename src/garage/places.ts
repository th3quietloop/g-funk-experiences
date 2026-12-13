import * as T from 'three'

const pi = Math.PI
// Work in room coordinates with +Z pointing towards the opening camera.
// Keep the windows and sign behind the opening shot on tall phones.
export const portrait = window.matchMedia('(max-aspect-ratio: 4/5)').matches
export const frontAngle = portrait ? 0.537 : 0.81
export const heading = pi / 2 + frontAngle

function setBuilder() {
  const room = new T.Group()
  room.rotation.y = heading
  const box = new T.BoxGeometry()
  const stock = new Map<number, T.MeshBasicMaterial>()
  function beam(x: number, y: number, z: number, w: number, h: number, d: number, color: number, yaw = 0) {
    let material = stock.get(color)
    if (!material) {
      material = new T.MeshBasicMaterial({ color, toneMapped: false })
      stock.set(color, material)
    }
    const obj = new T.Mesh(box, material)
    obj.scale.set(w, h, d)
    obj.position.set(x, y, z)
    obj.rotation.y = yaw
    room.add(obj)
    return obj
  }
  function panel(
    map: T.Texture,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw: number,
    u = 0,
    v = 0,
    uw = 1,
    vh = 1,
    brightness = 1,
  ) {
    const plane = new T.PlaneGeometry(w, h)
    const uv = plane.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uw * uv.getX(i), v + vh * uv.getY(i))
    const face = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({
        map,
        toneMapped: false,
        color: new T.Color(brightness, brightness, brightness),
      }),
    )
    face.position.set(x, y, z)
    face.rotation.y = yaw
    room.add(face)
    return face
  }
  // Invisible picking surfaces let wall objects work at any camera angle or zoom.
  function detail(action: string, x: number, y: number, z: number, w: number, h: number, yaw = 0) {
    const region = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ visible: false }))
    region.position.set(x, y, z)
    region.rotation.y = yaw
    region.userData.action = action
    room.add(region)
    return region
  }
  return { room, beam, panel, detail }
}

export function workshop(bay: T.Texture, sides: T.Texture) {
  const { room, beam, panel, detail } = setBuilder()
  const wall = 4.24
  // Use a narrower projection on the clock and hubcaps to keep them round.
  panel(bay, -0.58, 1.84, -8.5, 9.84, 3.68, 0, 0, 0.109, 0.728, 0.89, 0.74)
  panel(bay, 5.765, 1.84, -8.5, 2.85, 3.68, 0, 0.728, 0.109, 0.272, 0.89, 0.74)
  panel(bay, 0.845, 3.96, -8.5, 12.69, 0.56, 0, 0, 0.934, 1, 0.066, 0.6)
  beam(0.845, 3.67, -8.4, 12.69, 0.18, 0.16, 0x2d1a0f)
  panel(sides, 8.345, wall / 2, -8.5, 2.31, wall, 0, 0.227, 0.073, 0.219, 0.422, 0.56)
  beam(7.19, wall / 2, -8.39, 0.18, wall, 0.18, 0x2a1309)
  panel(sides, -7, wall / 2, -8.5, 3, wall, 0, 0.06, 0.564, 0.18, 0.43, 0.87)
  panel(sides, -8.5, wall / 2, 0, 17, wall, pi / 2, 0, 0.566, 1, 0.43, 0.9)
  panel(sides, 9.5, wall / 2, 0, 11.2, wall, -pi / 2, 0, 0.073, 1, 0.422, 0.76)
  for (const dir of [-1, 1]) {
    panel(
      sides,
      9.5,
      wall / 2,
      dir * 7.05,
      2.9,
      wall,
      -pi / 2,
      dir > 0 ? 0.596 : 0.275,
      0.565,
      0.26,
      0.43,
      0.71,
    )
    beam(9.41, 2.12, dir * 5.58, 0.16, 4.24, 0.17, 0x351f0d)
  }
  // The roll-up door opens to the shop yard. Light and the small panes also
  // appear in the chrome when looking from the reverse angle.
  panel(sides, 0.5, wall / 2, 8.5, 18, wall, pi, 0, 0.565, 1, 0.418, 0.52)
  beam(0.5, wall / 2, 8.46, 6.5, wall, 0.09, 0x251e19)
  for (let i = 0; i < 21; i++) {
    const top = i * 0.18 + 0.09
    beam(0.5, top, 8.385, 6.13, 0.163, 0.06, i % 2 ? 0x524036 : 0x4c3a30)
  }
  for (const x of [-2.69, 3.69]) {
    beam(x, 2, 8.33, 0.145, 4, 0.15, 0x241915)
    beam(x - 0.063, 2, 8.24, 0.024, 4, 0.02, 0x91694d)
  }
  for (let j = 0; j < 6; j++)
    panel(sides, -2 + j, 2.27, 8.345, 0.9, 0.39, pi, 0.035 + j * 0.157, 0.78, 0.15, 0.1, 1.1)
  for (const x of [-8.4, -5.44, 9.39]) {
    beam(x, 2.13, -8.36, 0.17, 4.26, 0.17, 0x321d10)
    beam(x - 0.08, 2.13, -8.25, 0.032, 4.26, 0.025, 0x896044)
  }
  // Open rafters. Cull the overhead assembly for a top-down inspection.
  const overhead = new T.Group()
  room.add(overhead)
  const roof = new T.Mesh(
    new T.PlaneGeometry(18, 17),
    new T.MeshBasicMaterial({ color: 0x22150e, toneMapped: false }),
  )
  roof.rotation.x = pi / 2
  roof.position.set(0.5, 4.23, 0)
  overhead.add(roof)
  for (let i = 0; i < 14; i++) {
    const boards = panel(sides, 0.5, 4.219, -7.72 + 1.18 * i, 18, 1.21, 0, 0, 0.947, 1, 0.052, 0.43)
    boards.rotation.x = pi / 2
    overhead.add(boards)
  }
  for (let j = 0; j < 15; j++) {
    const z = -8.31 + j * 1.18
    overhead.add(beam(0.5, 4.13, z, 18, 0.22, 0.115, 0x170f0b))
    overhead.add(beam(0.5, 4.04, z + 0.06, 18, 0.024, 0.012, 0x533521))
  }
  for (const x of [-6.6, -3, 0.6, 4.2, 7.8]) {
    overhead.add(beam(x, 3.94, 0, 0.24, 0.23, 17, 0x2c190e))
    overhead.add(beam(x - 0.125, 3.94, 0, 0.013, 0.23, 17, 0x63422c))
  }
  for (const x of [-4.8, 0.28, 5.4])
    for (const z of [-5.55, 0, 5.55]) {
      for (const dx of [-0.63, 0.63]) overhead.add(beam(x + dx, 3.52, z, 0.013, 1, 0.013, 0x241e18))
      overhead.add(beam(x, 3.06, z, 1.78, 0.102, 0.26, 0x574433))
      overhead.add(beam(x, 3.02, z + 0.13, 1.78, 0.015, 0.012, 0xcba37b))
      for (const dz of [-0.07, 0.07]) overhead.add(beam(x, 2.987, z + dz, 1.62, 0.052, 0.046, 0xfff4d9))
    }
  // A dusty oblique shaft broken up by the window mullions. Use actual depth
  // so the body, chrome and upholstery occlude it while the camera travels.
  const light = new T.Mesh(
    new T.PlaneGeometry(10, 3.4),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v; void main(){
      float stripe=v.y+v.x*.86;
      float t=smoothstep(.38,.68,stripe)*(1.-smoothstep(.95,1.19,stripe));
      float frame=sin(stripe*112.)*.24+sin(stripe*76.)*.11;
      float a=t*(.74+frame)*smoothstep(0.,.15,v.y)*smoothstep(0.,.1,1.-v.y)*pow(1.-v.x,1.55);
      gl_FragColor=vec4(1.,.77,.5,a*.245);}`,
    }),
  )
  light.position.set(-0.53, 1.7, -7.65)
  light.renderOrder = 1
  room.add(light)
  const details = [
    detail('paint', 9.44, 2.78, 1.39, 2.32, 0.73, -pi / 2),
    detail('wheel', 5.82, 1.36, -8.43, 2.72, 1.62),
    detail('places', 0.5, 1.92, 8.25, 6.16, 3.76, pi),
  ]
  return { room, overhead, details }
}

export function recordStore(front: T.Texture, street: T.Texture) {
  const { room, panel, beam, detail } = setBuilder()
  // The sidewalk, canopy and lit shop windows sit at different depths.
  panel(front, 0.43, 1.74, -8.46, 12.48, 3.48, 0, 0, 0.125, 1, 0.579, 0.86)
  panel(front, 0.43, 2.43, -8.075, 12.52, 0.425, 0, 0, 0.503, 1, 0.067, 1)
  beam(0.43, 2.2, -8.25, 12.53, 0.055, 0.44, 0x391a17)
  beam(0.43, 0.033, -8.25, 12.58, 0.068, 0.65, 0x67453f)
  beam(0.43, 0.042, -7.931, 12.58, 0.065, 0.043, 0x8e3424)
  beam(0.43, 3.496, -8.45, 12.62, 0.056, 0.14, 0x34202b)
  beam(0.43, 1.73, -10.53, 12.44, 3.46, 4, 0x291e26)
  for (const x of [-5.77, 6.63]) {
    beam(x, 1.742, -8.375, 0.145, 3.484, 0.17, 0x482024)
    beam(x + 0.054, 1.74, -8.267, 0.025, 3.48, 0.024, 0x9e5c3d)
  }
  // Artwork across the street wraps around the far side of the lot.
  const streetwall = new T.Mesh(
    new T.CylinderGeometry(43, 43, 32, 96, 1, true),
    new T.MeshBasicMaterial({ map: street, side: T.BackSide, toneMapped: false }),
  )
  streetwall.position.y = 5.92
  streetwall.rotation.y = pi + 0.72
  streetwall.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.00335,.00605,.057805),smoothstep(.82,.999,vMapUv.y));
    `,
    )
  }
  const uv = streetwall.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, (1 - uv.getX(i)) * 2)
  street.wrapS = T.MirroredRepeatWrapping
  room.add(streetwall)
  for (const x of [-8.45, 9.45]) {
    beam(x, 2.6, -8.43, 0.119, 5.2, 0.119, 0x231c26)
    beam(x, 5.14, -7.87, 0.13, 0.083, 1.29, 0x171520)
    beam(x, 5.08, -7.34, 0.38, 0.085, 0.65, 0xffc384)
  }
  return { room, details: [detail('backseat', 0.41, 3.01, -8.36, 6.21, 0.78)] }
}
