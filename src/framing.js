import * as T from 'three'

// One unit in the anchor is the width of the image. Keep the printed foil
// at unit scale while allowing the pottery to overhang the card.
export const naturalScale=2.8
export function makeFraming(anchor,scene,stage){
 const matrix=new T.Matrix4(),finger=new Map()
 let scale=0,zoom=1,requested=0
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
  if(finger.size===2)zoom=T.MathUtils.clamp(requested*span(),.65,5)
 })
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  stage.addEventListener(name,e=>finger.delete(e.pointerId))
 }
 stage.addEventListener('dblclick',()=>{requested=0;zoom=1})
 function fit(camera){
  // Size against the distance to the card, independent of azimuth. A
  // side view must not cause zoom pumping as handles overlap.
  anchor.updateWorldMatrix(true,false)
  camera.updateMatrixWorld()
  matrix.multiplyMatrices(camera.matrixWorldInverse,anchor.matrixWorld)
  const m=matrix.elements,p=camera.projectionMatrix.elements
  const depth=-m[14]/matrix.getMaxScaleOnAxis()
  const across=depth/(.326*p[0]/.86+.205)
  const above=depth/(.54*p[5]/.90+.235)
  return Math.max(.45,Math.min(naturalScale,across,above))
 }
 return (camera,dt)=>{
  const desired=requested?zoom:fit(camera)
  if(!scale||!dt)scale=desired
  else if(requested||Math.abs(scale-desired)>.04*scale){
   scale=T.MathUtils.damp(scale,desired,requested?19:7,dt)
  }
  scene.scale.setScalar(scale)
  return scale
 }
}
