import * as T from 'three'
import {tau,mix,sin,cos,ease,smooth} from './helpers.js'

// A pair of rounded lobes, joined along X. Blend the squared radii
// across the middle so the bridge thins before the two halves part.
export function makeClay(root,material){
 const slices=72,sides=36
 const geo=new T.BufferGeometry(),indices=[]
 const pos=new T.BufferAttribute(new Float32Array((slices+1)*sides*3),3)
 geo.setAttribute('position',pos)
 for(let i=0;i<slices;i++) for(let j=0;j<sides;j++){
  const a=i*sides+j,b=i*sides+(j+1)%sides
  indices.push(a,b,a+sides,b,b+sides,a+sides)
 }
 geo.setIndex(indices)
 const clay=new T.Mesh(geo,material)
 clay.frustumCulled=false
 root.add(clay)
 return (time,separation)=>{
  if(!(clay.visible=time<2.98&&time>.38))return
  const p=ease(time,.38,1.56)
  const split=ease(time,1.5,3.55)
  const breath=sin(5.5*time)*.042*sin(Math.PI*p)
  const r=mix(.1146,.091,smooth(separation,0,.097))
  const stretch=1+.1*sin(Math.PI*split)
  const neck=.012*(1-split)**2+.0001
  const sy=p*(1+breath-.12*sin(Math.PI*split))
  clay.scale.set(p,sy,p)
  for(let i=0;i<=slices;i++){
   const x=(separation+r*stretch)*(-1+2*i/slices)
   const left=r*r-((x+separation)/stretch)**2
   const right=r*r-((x-separation)/stretch)**2
   const h=Math.max(0,1-Math.abs(left-right)/neck)
   const radius=Math.sqrt(Math.max(0,Math.max(left,right)+neck*h*h*.25*split))
   for(let j=0;j<sides;j++){
    const a=j*tau/sides
    const rr=radius*(1+.013*cos(3*a+28*x+time)+.006*sin(6*a-19*x))
    pos.setXYZ(i*sides+j,x,r+rr*cos(a),rr*sin(a))
   }
  }
  pos.needsUpdate=true
  geo.computeVertexNormals()
 }
}

// Keep the painted UVs of the pottery while the wheel turns.
// One rising front reveals the glaze under a narrow line of kiln light.
export function finish(map=null){
 const mat=new T.MeshStandardMaterial({map,roughness:.72,side:T.DoubleSide})
 const fired={value:0}
 mat.userData.fired=fired
 mat.onBeforeCompile=shader=>{
  shader.uniforms.fired=fired
  shader.vertexShader='varying vec3 wheel;\n'+shader.vertexShader.replace(
    '#include <project_vertex>','wheel=transformed;\n#include <project_vertex>')
  shader.fragmentShader='varying vec3 wheel; uniform float fired;\n'+shader.fragmentShader.replace(
   '#include <map_fragment>',`#include <map_fragment>
    float turn = sin(255.0*wheel.y+1.4*sin(45.0*wheel.x)+wheel.z*32.);
    float curl = sin(wheel.x*61.+wheel.z*31.+wheel.y*86.)*.035 + .032*turn;
    float grain = fract(sin(dot(floor(wheel*690.),vec3(19.2,78.23,9.3)))*4153.);
    vec3 clay = vec3(.54,.172,.082)*(1.+curl+.08*grain);
    float gap=fired*.36-.072-wheel.y+.009*sin(35.*wheel.x+47.*wheel.z)+.004*turn+.003*grain;
    float coat=smoothstep(-.012,.012,gap);
    diffuseColor.rgb=mix(clay,diffuseColor.rgb,coat);
    diffuseColor.rgb+=vec3(.93,.44,.1)*exp(-abs(gap)*180.);
   `).replace('#include <roughnessmap_fragment>',
    '#include <roughnessmap_fragment>\nroughnessFactor=mix(.86,.56,coat);')
 }
 return mat
}
