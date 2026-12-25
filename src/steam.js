import * as T from 'three'
import {sin,cos,mix,smooth,ease,radial} from './helpers.js'

const V=T.Vector3
const count=112,columns=9
// A strip with a soft edge and a twisting core. The two sides use the
// same endpoints at the point and notch, even while the steam sways.
function plume(root,side){
 const geo=new T.BufferGeometry(),indices=[],uv=[]
 const pos=new T.BufferAttribute(new Float32Array((count+1)*columns*3),3)
 geo.setAttribute('position',pos)
 for(let j=0;j<=count;j++){
  for(let k=0;k<columns;k++){
   const n=j*columns+k
   uv.push(2*k/(columns-1)-1,j/count)
   if(j<count&&k<columns-1)indices.push(n,n+1,n+columns,n+1,n+columns+1,n+columns)
  }
 }
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 const uniforms={time:{value:0},progress:{value:0},side:{value:side}}
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  vertexShader:`
    varying vec2 coord;
    void main(){
      coord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec2 coord;
    uniform float time,progress,side;
    void main(){
      float t=coord.y;
      float v=coord.x;
      float wave=t*20.-time*2.35+side;
      float heart=smoothstep(.35,.52,t);
      float tip=1.-smoothstep(progress-.052,progress,t);
      float strength=smoothstep(0.,.07,t)*tip;
      float drift=sin(wave)*.28*(1.-heart);
      float core=exp(-pow(abs(v-drift)*5.5,2.));
      float ribbon=exp(-pow(abs(v+sin(wave*1.35)*.39)*10.,2.));
      float halo=exp(-v*v*4.);
      float spark=exp(-pow(abs(progress-.04-t)*39.,2.));
      float mist=exp(-pow(abs(v-.42*sin(wave*1.52+side))*3.,2.));
      float alpha=(.24*halo+core*(.36+.38*heart+.14*cos(wave))+ribbon*.31+.26*halo*spark+.23*mist*(1.-heart));
      vec3 color=mix(vec3(1.,.51,.19),vec3(1.,.94,.76),core+.12*ribbon);
      color=mix(vec3(.46,.13,.025),color,smoothstep(.04,.48,halo));
      gl_FragColor=vec4(color,alpha*strength);
      #include <colorspace_fragment>
    }`
 })
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false;mesh.renderOrder=5
 root.add(mesh)
 const points=Array.from({length:count+1},()=>new V())
 const tangent=new V(),offset=new V()
 const stem=new T.CubicBezierCurve3(new V(),new V(),new V(),new V())
 const arc=new T.CubicBezierCurve3(new V(),new V(),new V(),new V())
 const crown=new T.CubicBezierCurve3(new V(),new V(),new V(),new V())
 return (time,view,right,up,point,seconds)=>{
  const progress=smooth(time,9.12+(side+1)*.12,12.95)*1.06
  if(!(mesh.visible=progress>0))return
  uniforms.time.value=seconds*.78
  uniforms.progress.value=progress
  const breath=1+.014*sin(seconds*1.56)+.055*sin(Math.PI*smooth(time,12.58,13.43))
  const base=(side===1?.193:.173)
  const lateral=side*right.x
  const bend=side*(1-Math.abs(right.x))
  stem.v0.set(side*.14,base,0)
  stem.v1.copy(stem.v0)
  stem.v1.y+=.078
  stem.v1.addScaledVector(up,.052).addScaledVector(right,.06*bend+.019*sin(seconds*1.22+side))
  stem.v2.copy(point).addScaledVector(up,-.027).addScaledVector(right,lateral*(.073+.018*cos(seconds*1.32))+.059*bend)
  stem.v3.copy(point)
  const put=(v,x,y)=>v.copy(point).addScaledVector(up,breath*y).addScaledVector(right,side*x*breath)
  arc.v0.copy(point)
  put(arc.v1,.026,.037);put(arc.v2,.103,.071);put(arc.v3,.103,.126)
  crown.v0.copy(arc.v3)
  put(crown.v1,.103,.191);put(crown.v2,.031,.195);put(crown.v3,0,.146)
  for(let j=0;j<=count;j++){
   const p=points[j]
   if(j<44)stem.getPoint(j/44,p)
   else if(j<80)arc.getPoint((j-44)/36,p)
   else crown.getPoint((j-80)/32,p)
  }
  for(let j=0;j<=count;j++){
   tangent.subVectors(points[Math.min(j+1,count)],points[Math.max(0,j-1)])
   const taper=1-.78*smooth(j,107,112)-.65*(1-smooth(Math.abs(j-44),0,3))
   const width=mix(.033,.017,smooth(j,25,48))*(.87+.13*sin(j*.17-time*2))*taper
   offset.crossVectors(view,tangent).normalize().multiplyScalar(width)
   const {x,y,z}=points[j]
   for(let k=0;k<columns;k++){
    const f=1-2*k/(columns-1)
    pos.setXYZ(columns*j+k,x+offset.x*f,y+offset.y*f,z+offset.z*f)
   }
  }
  pos.needsUpdate=true
 }
}
export function makeSteam(root){
 const flows=[plume(root,-1),plume(root,1)]
 const view=new V(),right=new V(),up=new V(),point=new V()
 const cameraInScene=new T.Matrix4()
 const haze=new T.Sprite(new T.SpriteMaterial({
  map:radial([[0,'#ffb366c0'],[.47,'#ffa54e5c'],[1,'#ff8b3800']]),
  depthWrite:false,transparent:true,blending:T.AdditiveBlending
 }))
 root.add(haze)
 haze.scale.setScalar(.41)
 return (time,camera,seconds)=>{
  if(!(haze.visible=time>9)){
   if(time<9)flows.forEach(f=>f(0))
   return
  }
  root.updateWorldMatrix(true,false)
  camera.updateWorldMatrix(true,false)
  cameraInScene.copy(root.matrixWorld).invert().multiply(camera.matrixWorld)
  // Use the phone's up vector. Projecting the card's X axis becomes
  // singular in profile and flips the heart over on the far side.
  right.setFromMatrixColumn(cameraInScene,0).normalize()
  up.setFromMatrixColumn(cameraInScene,1).normalize()
  view.setFromMatrixColumn(cameraInScene,2).normalize()
  // Anchor the meeting point above the clay. Lift it in screen space
  // only as needed to clear the rims, especially from straight overhead.
  const clearance=.122+.13*Math.abs(up.x)
  const lift=.119*Math.max(0,up.y)
  point.set(0,.202+lift,0).addScaledVector(up,clearance-lift*up.y+.002*sin(seconds*1.25))
  point.addScaledVector(right,.002*sin(seconds*.97))
  flows.forEach(f=>f(time,view,right,up,point,seconds))
  haze.position.copy(point).addScaledVector(up,.09)
  haze.material.opacity=ease(time,10.4,12.9)*(.45+.12*cos(seconds*1.5))+.36*Math.exp(-((time-12.72)**2)/.048)
 }
}
