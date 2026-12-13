import * as T from 'three'
import { heading } from './places'

// Mirror the real scene in the polished concrete and wet asphalt. The coarse
// render target softens the reflected highlights, the normal breaks them up.
export function pavement(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  diff: T.Texture,
  norm: T.Texture,
  slab: T.Texture,
  mobile: boolean,
) {
  for (const t of [diff, slab, norm]) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.set(13, 13)
    t.anisotropy = 8
  }
  const size = mobile ? 352 : 576
  const reflection = new T.WebGLRenderTarget(size, size, { type: T.HalfFloatType })
  const mirror = new T.PerspectiveCamera()
  const matrix = new T.Matrix4()
  const roomMatrix = new T.Matrix4().makeRotationY(-heading)
  const place = { value: 3 }
  const material = new T.MeshStandardMaterial({
    map: slab,
    normalMap: norm,
    normalScale: new T.Vector2(0.39, 0.39),
    roughness: 0.71,
    transparent: true,
  })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      mirrorImage: { value: reflection.texture },
      mirrorMatrix: { value: matrix },
      roomMatrix: { value: roomMatrix },
      place,
    })
    shader.vertexShader =
      'varying vec3 groundPoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      groundPoint=(modelMatrix*vec4(transformed,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      `
      varying vec3 groundPoint;
      uniform mat4 mirrorMatrix,roomMatrix;
      uniform sampler2D mirrorImage;
      uniform float place;
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float r=length(vViewPosition);
      diffuseColor.a *= 1.-smoothstep(11.,26.,r);
      if(place>2.5){
        vec3 p=(roomMatrix*vec4(groundPoint,1.)).xyz;
        vec4 m=mirrorMatrix*vec4(groundPoint,1.);
        vec2 grain=texture2D(normalMap,vNormalMapUv).xy-.5;
        vec2 drift=texture2D(normalMap,vNormalMapUv*.27).xy-.5;
        vec2 uv=m.xy/max(.001,m.w)*.5+.5+vec2(.014,.059)*(grain+drift*.36);
        vec3 image=texture2D(mirrorImage,uv).rgb;
        image+=texture2D(mirrorImage,uv+vec2(.004,.011)).rgb;
        image+=texture2D(mirrorImage,uv-vec2(.004,.011)).rgb;
        image*=.3333;
        float facing=1.-smoothstep(.08,.88,cameraPosition.y/r);
        float mottled=clamp((diffuseColor.r-.039)*5.9,.0,.6);
        if(place<3.5) {
          // Light projected by the bank of windows along the west wall.
          vec2 q=vec2(p.z-.39*p.x,p.x*.56);
          vec2 pane=abs(fract((q+vec2(.14,.2))/vec2(1.06,.745))-.5);
          vec2 frame=smoothstep(vec2(.36),vec2(.5),pane);
          float breakUp=1.-smoothstep(.35,.47,abs(fract(q.x*.236)-.5));
          float beam=(1.-smoothstep(2.8,5.7,abs(q.x-1.)))*
            (1.-smoothstep(-1.,3.,p.x))*(1.-smoothstep(3.8,5.2,abs(p.x+.68)));
          beam*=mix(.18,1.,(1.-frame.x)*(1.-frame.y)*breakUp);
          float ao=1.-smoothstep(.0,.7,min(8.5-abs(p.z),9.-abs(p.x-.5)));
          outgoingLight*=.67+.97*beam;
          outgoingLight+=diffuseColor.rgb*vec3(4.,2.05,.88)*beam;
          outgoingLight+=image*vec3(.34,.26,.205)*facing*(.29+mottled);
          outgoingLight*=1.-ao*.72;
        }else{
          outgoingLight+=image*(.21+mottled)*facing*vec3(.56,.41,.39);
          outgoingLight+=vec3(.16,.031,.004)*exp(-.19*pow(abs(p.z+7.8),2.));
        }
      }
      #include <opaque_fragment>
    `,
      )
  }
  const lot = new T.Mesh(new T.PlaneGeometry(60, 60), material)
  lot.rotation.x = -Math.PI / 2
  lot.receiveShadow = true
  lot.renderOrder = -3
  scene.add(lot)
  const target = new T.Vector3()
  const look = new T.Vector3()
  function reflect(camera: T.PerspectiveCamera, shade: T.Mesh) {
    if (place.value < 3) return
    mirror.position.copy(camera.position)
    mirror.position.y *= -1
    camera.getWorldDirection(look)
    look.y *= -1
    target.copy(mirror.position).add(look)
    mirror.up.set(0, -1, 0)
    mirror.lookAt(target)
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    mirror.updateMatrixWorld()
    matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    lot.visible = shade.visible = false
    const old = renderer.getRenderTarget()
    renderer.setRenderTarget(reflection)
    renderer.render(scene, mirror)
    renderer.setRenderTarget(old)
    lot.visible = shade.visible = true
  }
  return {
    material,
    reflect,
    set(i: number) {
      place.value = i
      material.map = i === 3 ? slab : diff
      material.normalScale.setScalar(i === 3 ? 0.39 : 0.7)
    },
    dispose() {
      reflection.dispose()
      slab.dispose()
      diff.dispose()
    },
  }
}
