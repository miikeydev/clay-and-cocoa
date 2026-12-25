import * as T from 'three'

// One unit in the anchor is the width of the image. Keep the printed foil
// at unit scale while allowing the pottery to overhang the card.
export const naturalScale=7.35

// Bound each silhouette against the four screen edges, including the
// perspective enlargement of the near rim. Work in units of card width.
export function fitPair(matrix,projection){
 const m=matrix.elements,p=projection.elements,unit=matrix.getMaxScaleOnAxis()
 const depth=-m[14]/unit
 let scale=naturalScale
 for(let axis=0;axis<2;axis++){
  const focal=p[axis*5],margin=axis?.92:.96
  const drift=axis?.26:.15
  const center=T.MathUtils.clamp(focal*m[12+axis]/(unit*depth),-drift,drift)
  for(let sign=-1;sign<=1;sign+=2){
   // Local plane coefficients of sign*focal*coordinate + margin*z.
   const x=Math.abs((sign*focal*m[axis]+margin*m[2])/unit)
   const y=(sign*focal*m[axis+4]+margin*m[6])/unit
   const z=Math.abs((sign*focal*m[axis+8]+margin*m[10])/unit)
   const cups=.14*x+.117*Math.hypot(x,z)+.213*Math.max(0,y)
   const handles=.327*x+.033*z+Math.max(.038*y,.191*y)
   // The heart is screen-aligned and rises higher in profile.
   const heart=.202*y+focal*(axis?(sign>0?.36+.13*Math.abs(m[1]/unit):0):.127)
   const extent=Math.max(cups,handles,heart)
   if(extent>0)scale=Math.min(scale,depth*(margin-sign*center)/extent)
  }
 }
 return Math.max(.45,scale)
}
export function makeFraming(anchor,scene,stage){
 const matrix=new T.Matrix4(),finger=new Map()
 let scale=0,zoom=1,requested=0,goal=0,headroom=0
 const span=()=>{
  const [a,b]=finger.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
 }
 stage.addEventListener('pointerdown',e=>{
  if(finger.size===2)return
  stage.setPointerCapture(e.pointerId)
  finger.set(e.pointerId,e)
  if(finger.size===2){
   zoom=scale||naturalScale
   requested=zoom/Math.max(1,span())
  }
 })
 stage.addEventListener('pointermove',e=>{
  if(!finger.has(e.pointerId))return
  finger.set(e.pointerId,e)
  if(finger.size===2)zoom=T.MathUtils.clamp(requested*span(),.65,12)
 })
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  stage.addEventListener(name,e=>finger.delete(e.pointerId))
 }
 stage.addEventListener('dblclick',()=>{requested=0;zoom=1})
 function fit(camera){
  anchor.updateWorldMatrix(true,false)
  camera.updateMatrixWorld()
  matrix.multiplyMatrices(camera.matrixWorldInverse,anchor.matrixWorld)
  return fitPair(matrix,camera.projectionMatrix)
 }
 return (camera,dt)=>{
  const desired=requested?zoom:fit(camera)
  if(!scale||!dt){
   scale=goal=desired
   headroom=0
  }else if(requested)goal=zoom
  else if(desired<goal*.96){
   goal=desired
   headroom=0
  }else if(desired>goal*1.10){
   headroom+=dt
   if(headroom>.36)goal=desired
  }else headroom=0
  scale=T.MathUtils.damp(scale,goal,requested?19:goal<scale?14:3.5,dt)
  scene.scale.setScalar(scale)
  return scale
 }
}
