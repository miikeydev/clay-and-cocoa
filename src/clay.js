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
  const join=1-smooth(time,2.7,2.98)
  const stretch=1+.10*sin(Math.PI*split)*join
  const neck=.012*(1-split)**2+.0001
  const sy=p*(1+breath-.12*sin(Math.PI*split)*join)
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

export {finish} from './pigment.js'
