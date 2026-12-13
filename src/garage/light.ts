import * as T from 'three'
import { workshop, recordStore } from './places'
import { pavement } from './pavement'
import { skies } from './data'

const texture = new T.TextureLoader()
export async function photo(src: string) {
  const map = await texture.loadAsync(src)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// The horizon stays at eye level. Open up the view towards the Pacific, then
// ease into the longer shore behind the viewer, blending the edge at the seam.
function dome(map: T.Texture, inland: T.Texture, index = 0) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      inland: { value: inland },
      timeSlot: { value: index },
      priorSlot: { value: index },
      sky: { value: map },
      previous: { value: map },
      fade: { value: 1 },
      power: { value: 1 },
    },
    side: T.BackSide,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
    varying vec3 direction;
    void main(){
      direction = position;
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
    }`,
    fragmentShader: `
    varying vec3 direction;
    uniform sampler2D sky,previous,inland;
    uniform float timeSlot,priorSlot;
    uniform float fade,power;
    void main(){
      vec3 d=normalize(direction);
      float a=atan(d.z,d.x);
      float t=atan(sin(a-2.33159),cos(a-2.33159));
      float u=.456+.27*t+.074*atan(3.6*t);
      float h=asin(clamp(d.y,-1.,1.));
      float v=.453+1.93*h/(1.+2.44*abs(h));
      vec2 uv=vec2(u,clamp(v,.035,.99));
      vec3 c=mix(textureLod(previous,uv,0.).rgb,textureLod(sky,uv,0.).rgb,fade);
      float blend=1.-smoothstep(0.,.062,min(u,1.-u));
      if(blend>0.) {
        float east=mod(t+6.283185,6.283185);
        float x=.5+(east-3.305)*.245;
        float y=.246+1.77*h/(1.+1.69*abs(h));
        vec2 pos=vec2(x,(2.+clamp(y,.016,.983))/3.);
        vec3 city=mix(textureLod(inland,pos-vec2(0.,priorSlot/3.),0.).rgb,
                      textureLod(inland,pos-vec2(0.,timeSlot/3.),0.).rgb,fade);
        c=mix(c,city,blend);
      }
      if(power>1.) {
        // Keep the reflection bright where the sky meets the sea.
        c*=power*(.135+1.5*smoothstep(.422,.494,v));
        c+=vec3(1.,.8,.6)*pow(max(0.,1.-abs(v-.464)*53.),4.)*1.45;
      }
      if(power==1.) {
        c = mix(c, vec3(dot(c,vec3(.2126,.7152,.0722))), .13);
        c = pow(c, vec3(.99,1.03,.945));
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(85, 48, 24), mat)
  sky.renderOrder = -10
  sky.frustumCulled = false
  return sky
}

function reflections(
  renderer: T.WebGLRenderer,
  map: T.Texture,
  inland: T.Texture,
  i: number,
  architecture?: T.Group,
) {
  const room = new T.Scene(),
    sky = dome(map, inland, Math.min(2, i))
  sky.material.uniforms.power.value = [1.4, 1.21, 1.45][i] ?? 1
  if (architecture) {
    room.add(architecture.clone())
    room.background = new T.Color(i === 3 ? 0x291a12 : 0x26214b)
  } else room.add(sky)
  const p = new T.PlaneGeometry()
  const panels: T.Material[] = []
  function strip(x: number, y: number, z: number, w: number, h: number, value: number, color: number) {
    const m = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(value) })
    const plane = new T.Mesh(p, m)
    plane.scale.set(w, h, 1)
    plane.position.set(x, y, z)
    plane.lookAt(0, 0, 0)
    room.add(plane)
    panels.push(m)
  }
  const cool = [0xe0e8ff, 0xf9faff, 0xb8d1ff, 0xffebdb, 0x84b1ff][i],
    warm = [0xffdfb5, 0xfff8e6, 0xffb693, 0xffc584, 0xff795d][i]
  if (i === 3) {
    for (let j = 0; j < 6; j++) strip(1.2 + j, 2.2, 6 - j, 0.83, 2.55, 4.9, 0xffedd5)
    strip(2, 2.82, -3.6, 7, 0.13, 4.4, 0xffeee2)
    strip(4, 0.56, -2.1, 4, 0.17, 2.8, 0xffe9ca)
    strip(-1, 2.25, -5.4, 11, 0.13, 4.2, 0xfff4df)
    // Brighten the reflected window grid without washing out the room itself.
    for (const face of room.children[0].children) {
      if (!(face instanceof T.Mesh) || !face.material.map) continue
      const m: T.MeshBasicMaterial = face.material.clone()
      face.material = m
      panels.push(m)
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
          #include <map_fragment>
          diffuseColor.rgb*=1.+19.*smoothstep(.36,.88,diffuseColor.r);
        `,
        )
      }
    }
  }
  if (i === 4) {
    strip(-3, 2.3, 4, 8, 0.43, 7.8, 0xff2814)
    strip(3, 2.25, -5, 9, 0.33, 5, 0x779dff)
  }
  strip(0, 7, 0, 9, 8, 0.84, cool)
  strip(4, 4, -7, 12, 1, 2.6, cool)
  if (i !== 3) strip(4, 2, 6, 13, 1.4, 2.2, warm)
  if (i !== 3) strip(-7, 3, -4, 2, 8, 2.7, warm)
  strip(-2, 1.1, -6, 11, 0.15, 3.6, warm)
  strip(-5, -1.2, 4, 10, 0.44, 1.7, cool)
  strip(6, -1.55, 0, 10, 0.52, 2.5, warm)
  strip(1, -1.69, -6, 13, 0.33, 1.76, cool)
  strip(-4, 0.5, 5, 7, 0.11, 4, warm)
  if (i !== 3) strip(7, 3, 0, 2.5, 6, 1.8, cool)
  const pm = new T.PMREMGenerator(renderer)
  const env = pm.fromScene(room, 0.002, 0.1, 100, { size: 256 })
  pm.dispose()
  p.dispose()
  panels.forEach((m) => m.dispose())
  sky.geometry.dispose()
  sky.material.dispose()
  return env
}

const profiles = [
  {
    sun: 0xffbf85,
    power: 3.43,
    x: -3.42,
    y: 4.98,
    z: 7.75,
    hemi: 0xe2dcff,
    bounce: 0xd79772,
    fill: 0xffe1d1,
    strength: 1.22,
    env: 0.9,
    ground: 0x98857f,
  },
  {
    sun: 0xfff1d5,
    power: 3.61,
    x: 3,
    y: 8,
    z: -5,
    hemi: 0xd4ecff,
    bounce: 0x947661,
    fill: 0xffffff,
    strength: 0.88,
    env: 0.83,
    ground: 0xd3cfc9,
  },
  {
    sun: 0x96c1ff,
    power: 1.82,
    x: -2,
    y: 4,
    z: 6,
    hemi: 0x7285e4,
    bounce: 0xa87d9e,
    fill: 0xffbb91,
    strength: 0.89,
    env: 0.64,
    ground: 0x777698,
  },
  {
    sun: 0xffc679,
    power: 3.55,
    x: 2.15,
    y: 3.5,
    z: 6.75,
    hemi: 0xffdab6,
    bounce: 0xa06541,
    fill: 0xffeee5,
    strength: 1.43,
    env: 1.05,
    ground: 0xd3b1a1,
  },
  {
    sun: 0xff956a,
    power: 3.22,
    x: -3,
    y: 4,
    z: 6,
    hemi: 0x838af3,
    bounce: 0xa04b59,
    fill: 0xc4d4ff,
    strength: 1.33,
    env: 0.93,
    ground: 0x897fa6,
  },
]

export async function coast(renderer: T.WebGLRenderer, scene: T.Scene, mobile: boolean) {
  const [map, inland, diff, norm, bay, sides, slab] = await Promise.all([
    photo('/garage/sunset.webp'),
    photo('/garage/inland.webp'),
    photo('/garage/diff.webp'),
    texture.loadAsync('/garage/nor_gl.webp'),
    photo('/garage/bay.webp'),
    photo('/garage/garage-sides.webp'),
    photo('/garage/slab.webp'),
  ])
  const sky = dome(map, inland),
    sun = new T.DirectionalLight(),
    fill = new T.DirectionalLight(),
    hemi = new T.HemisphereLight()
  fill.position.set(6, 4, -4)
  sun.castShadow = true
  const res = mobile ? 1024 : 2048
  sun.shadow.mapSize.set(res, res)
  Object.assign(sun.shadow.camera, { near: 0.5, far: 25, left: -4, right: 4, bottom: -3, top: 3 })
  sun.shadow.normalBias = 0.006
  sun.shadow.bias = -0.00018
  sun.shadow.radius = 3.5
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(sky, sun, hemi, fill)
  const floor = pavement(renderer, scene, diff, norm, slab, mobile)
  const ground = floor.material
  const garage = workshop(bay, sides)
  let store: ReturnType<typeof recordStore> | undefined
  scene.add(garage.room)
  sky.visible = false
  scene.background = new T.Color(0x25160f)
  const shade = new T.Mesh(
    new T.PlaneGeometry(8, 4.6),
    new T.ShaderMaterial({
      uniforms: { lift: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 pt; void main(){pt=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
    varying vec2 pt;
    uniform float lift;
    void main(){
      vec2 p=abs(pt);
      float d=length(max(p-vec2(2.32,.64),0.));
      vec2 wheel=(p-vec2(1.51,.863))*vec2(.86,1.45);
      float a=(.93-.4*lift)*exp(-3.96*d*d);
      float b=.94*exp(-24.*dot(wheel,wheel));
      gl_FragColor=vec4(.016,.01,.015,1.-(1.-a)*(1.-b));
    }`,
    }),
  )
  shade.rotation.x = -Math.PI / 2
  shade.position.y = 0.002
  shade.renderOrder = -2
  scene.add(shade)
  const cache = new Map<number, { sky: T.Texture; env: T.WebGLRenderTarget }>()
  cache.set(3, { sky: map, env: reflections(renderer, map, inland, 3, garage.room) })
  let current = 3,
    prior = 3,
    request = 0,
    start = -1e5
  const un = sky.material.uniforms
  const temp = new T.Color()
  function update(now: number, instant: boolean) {
    const f = instant ? 1 : T.MathUtils.smoothstep(now - start, 0, 640)
    un.fade.value = prior >= 3 ? 1 : f
    const a = profiles[prior],
      b = profiles[current],
      mix = (x: number, y: number) => T.MathUtils.lerp(x, y, f)
    sun.position.set(mix(a.x, b.x), mix(a.y, b.y), mix(a.z, b.z))
    sun.color.set(a.sun).lerp(temp.set(b.sun), f)
    sun.intensity = mix(a.power, b.power)
    hemi.color.set(a.hemi).lerp(temp.set(b.hemi), f)
    hemi.groundColor.set(a.bounce).lerp(temp.set(b.bounce), f)
    hemi.intensity = 0.61
    ground.color.set(a.ground).lerp(temp.set(b.ground), f)
    fill.color.set(a.fill).lerp(temp.set(b.fill), f)
    fill.intensity = mix(a.strength, b.strength)
    scene.environment = cache.get(f > 0.45 ? current : prior)!.env.texture
    scene.environmentIntensity = mix(a.env, b.env)
    return f < 1
  }
  async function prepare(i: number) {
    const key = ++request
    if (i === current) return
    if (!cache.has(i)) {
      if (i === 4) {
        const [facade, street] = await Promise.all([photo('/garage/shop.webp'), photo('/garage/street.webp')])
        if (request !== key) {
          facade.dispose()
          street.dispose()
          return
        }
        store = recordStore(facade, street)
        cache.set(i, { sky: map, env: reflections(renderer, map, inland, 4, store.room) })
        store.room.visible = false
        scene.add(store.room)
      } else {
        const water = i === 0 ? map : await photo('/garage/' + skies[i] + '.webp')
        if (request !== key) {
          if (water !== map) water.dispose()
          return
        }
        cache.set(i, { sky: water, env: reflections(renderer, water, inland, i) })
      }
    }
  }
  function activate(i: number) {
    garage.room.visible = i === 3
    if (store) store.room.visible = i === 4
    sky.visible = i < 3
    ;(scene.background as T.Color).set(i === 3 ? 0x24140e : 0x0b1244)
    floor.set(i)
    prior = current
    current = i
    un.priorSlot.value = prior < 3 ? prior : 0
    un.timeSlot.value = current < 3 ? current : 0
    un.previous.value = un.sky.value
    un.sky.value = cache.get(i)!.sky
    start = current < 3 && prior < 3 ? performance.now() : -1e5
  }
  return {
    prepare,
    activate,
    update,
    reflect(camera: T.PerspectiveCamera) {
      garage.overhead.visible = camera.position.y < 2.93
      floor.reflect(camera, shade)
    },
    detail(ray: T.Raycaster): string | undefined {
      const regions = current === 3 ? garage.details : current === 4 ? store?.details : null
      return regions && ray.intersectObjects(regions, false)[0]?.object.userData.action
    },
    lift: shade.material.uniforms.lift,
    dispose: () => {
      request++
      inland.dispose()
      floor.dispose()
      cache.forEach((e) => {
        e.env.dispose()
        e.sky.dispose()
      })
    },
  }
}
