import {PerspectiveCamera,Matrix4,Vector3} from 'three'
import assert from 'node:assert/strict'
import {outlinePose,makeOutlineDetector} from '../src/card-outline.js'
const w=298,h=512
const projection=new PerspectiveCamera(45,w/h,10,1e5).projectionMatrix
const blank=makeOutlineDetector(w,h)
assert.equal(blank(new Uint8Array(w*h*4)),null)
assert.equal(blank(new Uint8Array(w*h*4).fill(255)),null)
const vec=(m,c)=>new Vector3().setFromMatrixColumn(m,c)
let peakAngle=0,peakOffset=0,cases=0
for(const tilt of [25,50,62,70,76]){
 for(let azimuth=0;azimuth<360;azimuth+=5){
  const pose=new Matrix4().makeRotationX(-tilt*Math.PI/180)
    .multiply(new Matrix4().makeRotationZ(azimuth*Math.PI/180))
    .setPosition(.08,-.51,-10)
  const quad=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y])=>{
   const p=new Vector3(x/2,y*44/63,0).applyMatrix4(pose).applyMatrix4(projection)
   return {x:w*(1+p.x)/2-.5,y:h*(1-p.y)/2-.5}
  })
  for(const up of [vec(pose,2),null]){
   const recovered=outlinePose(quad,w,h,projection,up,1)
   assert.ok(recovered)
   const angle=vec(recovered,0).angleTo(vec(pose,0))*180/Math.PI
   const offset=vec(recovered,3).distanceTo(vec(pose,3))
   peakOffset=Math.max(peakOffset,offset)
   peakAngle=Math.max(peakAngle,angle)
   cases++
  }
 }
}
console.log({cases,peakAngle,peakOffset})
assert.ok(peakAngle<2&&peakOffset<.12)
