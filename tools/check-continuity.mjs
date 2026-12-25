import assert from 'node:assert/strict'
import {Matrix4,Quaternion,Vector3,PerspectiveCamera} from 'three'
import {makeTracking} from '../src/tracking.js'
import {cameraRotation,cameraUp} from '../src/vertical.js'
import {makeContinuity} from '../src/continuity.js'
const camera=new PerspectiveCamera(45,.58,10,1e5)
const q=new Quaternion(),z=new Vector3(0,0,1)
for(const a of [0,45,359])for(const b of [0,40,85])for(const g of [-25,30])for(const screen of [0,90,270]){
 const upright=z.clone().applyQuaternion(cameraRotation(q,a,b,g,screen).invert())
 assert.ok(upright.distanceTo(cameraUp(new Vector3(),b,g,screen))<1e-8)
}
const scale=new Vector3(1260,1260,1260)
const pose=(degrees,x=0)=>new Matrix4().makeRotationX(-degrees*Math.PI/180).scale(scale).setPosition(x,-500,-11200)
const up=m=>new Vector3().setFromMatrixColumn(m,2).normalize()
const center=m=>new Vector3().setFromMatrixPosition(m)
for(const sensors of [false,true])for(const fps of [20,30,60]){
 const tracker=makeTracking(),scene=makeContinuity()
 let frame=0
 function tick(degrees,observed){
  const now=++frame*1000/fps
  const tilt=sensors?cameraRotation(q,0,degrees,0,0):null
  tracker.observe(observed,now,sensors?cameraUp(new Vector3(),degrees,0,0):null)
  return scene.update(tracker.visible(now)?tracker.matrix:null,tracker.lastSample,tilt,now,1/fps,camera.projectionMatrix)
 }
 assert.equal(tick(0,null),false)
 assert.equal(tick(0,pose(0)),false)
 assert.equal(tick(0,pose(0)),false)
 assert.equal(tick(0,pose(0)),true)
 // In full occlusion, pivot from overhead to table height, stay there
 // longer than the entire animation, then recover at a new position.
 for(let i=1;i<=26*fps;i++){
  assert.ok(tick(Math.min(90,45*i/fps),null))
  assert.ok(scene.matrix.elements.every(Number.isFinite))
  assert.ok(up(scene.matrix).z>.11)
 }
 assert.ok(up(scene.matrix).y>.96)
 assert.ok(scene.light<.01)
 let previous=center(scene.matrix)
 for(let i=0;i<fps;i++){
  assert.ok(tick(42,pose(42,1080)))
  const current=center(scene.matrix)
  assert.ok(current.distanceTo(previous)<600)
  previous=current
 }
 assert.ok(previous.distanceTo(center(pose(42,1080)))<.01)
 assert.ok(scene.light>.99)
}
console.log('Continuous view across 26 seconds of occlusion and smooth return at 20, 30 and 60 Hz with and without tilt')
