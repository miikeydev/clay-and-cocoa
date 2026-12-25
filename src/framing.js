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
export function makeFraming(anchor,scene,stage,enabled=()=>true){
 const matrix=new T.Matrix4(),finger=new Map()
 let scale=0,zoom=1,requested=0,goal=0
 let tap,lastTap=-Infinity
 const span=()=>{
  const [a,b]=finger.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
 }
 stage.addEventListener('pointerdown',e=>{
  if(!enabled()||finger.size===2)return
  stage.setPointerCapture(e.pointerId)
  finger.set(e.pointerId,e)
  tap=finger.size===1&&e.pointerType==='touch'?e:null
  if(finger.size===2){
   zoom=scale||naturalScale
   requested=zoom/Math.max(1,span())
  }
 })
 stage.addEventListener('pointermove',e=>{
  if(!finger.has(e.pointerId))return
  if(tap&&Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)>12)tap=null
  finger.set(e.pointerId,e)
  if(finger.size===2)zoom=T.MathUtils.clamp(requested*span(),.65,12)
 })
 const refit=()=>{if(enabled()){requested=0;goal=0}}
 stage.addEventListener('pointerup',e=>{
  if(tap&&e.pointerId===tap.pointerId&&e.timeStamp-tap.timeStamp<280){
   if(e.timeStamp-lastTap<340)refit()
   lastTap=e.timeStamp
  }
  tap=null
 })
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  stage.addEventListener(name,e=>finger.delete(e.pointerId))
 }
 stage.addEventListener('dblclick',refit)
 function fit(camera){
  anchor.updateWorldMatrix(true,false)
  camera.updateMatrixWorld()
  matrix.multiplyMatrices(camera.matrixWorldInverse,anchor.matrixWorld)
  return fitPair(matrix,camera.projectionMatrix)
 }
 return (camera,dt)=>{
  // Fit once. Moving to the side, approaching the card or losing sight
  // of it must never move the feet of the cups relative to the print.
  if(requested)goal=zoom
  else if(!goal)goal=fit(camera)
  scale=scale?T.MathUtils.damp(scale,goal,requested?19:10,dt):goal
  scene.scale.setScalar(scale)
  return scale
 }
}
