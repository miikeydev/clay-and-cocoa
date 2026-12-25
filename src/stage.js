import * as T from 'three'
import {paint,radial,decal,starPath,tau,sin,cos,ease,smooth,generator} from './helpers.js'

export function makeStage(root,preview){
 const shade=radial([[0,'#130924fd'],[.36,'#170d25bc'],[.65,'#140f243f'],[1,'#54110500']])
 const shadows=[-1,1].map(()=>decal(root,shade,.32,.28,.001,-1))
 const contact=[-1,1].map(()=>decal(root,shade,.218,.206,.0013,0))
 const glow=decal(root,radial([[0,'#fffaeaff'],[.4,'#ffbd719a'],[1,'#f8954d00']]),1,.72,.0001,-4)
 const sparkle=paint(96,96,c=>{
  const g=c.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,'#ffe9a7');g.addColorStop(.4,'#ffc46650');g.addColorStop(1,'#ff9b4200')
  c.fillStyle=g;c.fillRect(0,0,96,96)
  c.fillStyle='#fff3c0';starPath(c,48,48,36)
 })
 const random=generator(27)
 // Draw the entire field of billboards in a single call.
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const seeds=[],sizes=[]
 g.instanceCount=25
 for(let j=0;j<g.instanceCount;j++){
  seeds.push(random()*tau,random(),random(),j<10?1:0)
  sizes.push(.013+random()**3*.035)
 }
 g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
 g.setAttribute('diameter',new T.InstancedBufferAttribute(new Float32Array(sizes),1))
 const uniforms={time:{value:0},glints:{value:sparkle},strength:{value:new T.Vector2()}}
 const stars=new T.Mesh(g,new T.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,
  vertexShader:`
   attribute vec4 seed;
   attribute float diameter;
   uniform float time;
   uniform vec2 strength;
   varying float opacity;
   varying vec2 coord;
   void main(){
    float phase=fract(time*.19+seed.y);
    float a=seed.x+time*.13;
    vec3 center=vec3(cos(a)*(.22+.18*seed.z),phase*mix(.27,.54,seed.w),sin(a)*.17);
    vec4 projected=modelViewMatrix*vec4(center,1.);
    projected.xy+=position.xy*diameter*(.88+.23*sin(time*3.+seed.x))*length(modelViewMatrix[0].xyz);
    gl_Position=projectionMatrix*projected;
    float fade=sin(phase*3.14159265);
    opacity=mix(strength.x,strength.y,seed.w)*fade*fade;
    coord=uv;
   }`,
  fragmentShader:`
   uniform sampler2D glints;
   varying float opacity;
   varying vec2 coord;
   void main(){
    gl_FragColor=texture2D(glints,coord);
    gl_FragColor.a*=opacity;
    #include <colorspace_fragment>
   }`
 }))
 stars.frustumCulled=false
 stars.renderOrder=6
 root.add(stars)
 return (time,sep)=>{
  const appear=ease(time,0,1.28)
  const flare=Math.exp(-((time-6.75)**2)/.67)
  const light=appear*(1-.69*smooth(time,1,3))+.37*flare
  if(!preview)glow.scale.setScalar(.24+.27*smooth(time,.42,3.6))
  glow.material.opacity=light*(preview?.48:.56)*(1-smooth(time,7,9))
  shadows.forEach((plane,i)=>{
   plane.position.x=(i?1:-1)*sep+.007
   plane.position.z=.006
   plane.scale.setScalar(ease(time,.38,1.58)*(.9+.16*ease(time,3.1,5.3)))
   plane.material.opacity=.52+.43*ease(time,1.6,2.9)
   contact[i].position.x=(i?1:-1)*sep
   contact[i].scale.setScalar(ease(time,.4,1.6)*(.62+.42*ease(time,3.4,5.5)))
   contact[i].material.opacity=.8
  })
  uniforms.time.value=time
  uniforms.strength.value.set(appear*(.68+.25*flare),ease(time,9.3,12.6))
 }
}

