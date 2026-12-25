import assert from 'node:assert/strict'
import {Matrix4,Quaternion,Vector3} from 'three'
import {makeTracking} from '../src/tracking.js'
import {cameraRotation,cameraUp} from '../src/vertical.js'
import {makeContinuity} from '../src/continuity.js'
import {makePlacement} from '../src/table-placement.js'
const q=new Quaternion(),z=new Vector3(0,0,1)
for(const a of [0,45,359])for(const b of [0,40,85])for(const g of [-25,30])for(const screen of [0,90,270]){
 const upright=z.clone().applyQuaternion(cameraRotation(q,a,b,g,screen).invert())
 assert.ok(upright.distanceTo(cameraUp(new Vector3(),b,g,screen))<1e-8)
}
const scale=new Vector3(1260,1260,1260)
const pose=(degrees,x=0)=>new Matrix4().makeRotationX(-degrees*Math.PI/180).scale(scale).setPosition(x,-500,-11200)
const center=m=>new Vector3().setFromMatrixPosition(m)
for(const sensors of [false,true])for(const fps of [20,30,60]){
 const tracker=makeTracking(),scene=makeContinuity()
 let frame=0
 function tick(degrees,observed){
  const now=++frame*1000/fps
  const tilt=sensors?cameraRotation(q,0,degrees,0,0):null
  tracker.observe(observed,now,sensors?cameraUp(new Vector3(),degrees,0,0):null)
  return scene.update(tracker.visible(now)?tracker.matrix:null,tracker.lastSample,tilt,now,1/fps)
 }
 assert.equal(tick(0,null),false)
 assert.equal(tick(0,pose(0)),false)
 assert.equal(tick(0,pose(0)),false)
 assert.equal(tick(0,pose(0)),true)
 // A blink is tolerated. A prolonged loss must not trail the viewer.
 for(let i=1;i<=26*fps;i++){
  const active=tick(Math.min(90,45*i/fps),null)
  if(i/fps<.25)assert.ok(active)
  if(i/fps>.57)assert.ok(!active)
  assert.ok(scene.matrix.elements.every(Number.isFinite))
 }
 assert.equal(scene.opacity,0)
 assert.equal(scene.light,0)
 for(let i=0;i<fps;i++){
  assert.equal(tick(42,pose(42,1080)),i>=2)
  if(i>=2)assert.ok(center(scene.matrix).distanceTo(center(pose(42,1080)))<.01)
 }
 assert.equal(scene.opacity,1)
 assert.ok(scene.light>.99)
}
const fixed=makePlacement()
const hit=new Matrix4().setPosition(.08,-.3,-.4)
const viewer=new Matrix4()
assert.ok(!fixed.aim(new Matrix4().makeRotationX(Math.PI/2),viewer))
assert.ok(!fixed.place())
for(let i=0;i<4;i++)assert.equal(fixed.aim(hit,viewer),i===3)
assert.ok(fixed.place())
const locked=fixed.matrix.clone()
for(let step=0;step<360;step++){
 const a=step*Math.PI/180
 viewer.makeRotationY(a).setPosition(3*Math.sin(a),0,3*Math.cos(a))
 assert.ok(!fixed.aim(new Matrix4().setPosition(1,-.55,2),viewer))
 assert.ok(fixed.matrix.equals(locked))
}
fixed.reset()
assert.ok(!fixed.placed&&!fixed.place())
console.log('Short gaps, prolonged loss, re-entry and stationary placement through 360 viewer poses OK')
