import assert from 'node:assert/strict'
import {Matrix4,Quaternion,Vector3} from 'three'
import {makeTracking} from '../src/tracking.js'
const tracker=makeTracking()
let now=0
const pose=(x=0,tilt=.67,depth=7)=>new Matrix4().makeRotationX(-tilt)
 .scale(new Vector3(1260,1260,1260)).setPosition(x*depth*1260,0,-depth*1260)
function send(m,dt=40){
 now+=dt
 tracker.observe(m,now)
 return tracker.visible(now)
}
assert.ok(!send(pose(.2))&&!send(pose())&&!send(pose())&&send(pose()))
const hold=tracker.matrix.clone()
assert.ok(send(pose(.16,1.3)))
assert.ok(tracker.matrix.equals(hold))
assert.ok(send(null)&&send(pose()))
assert.ok(tracker.matrix.equals(hold))
assert.ok(send(null))
assert.ok(!tracker.visible(now+=190))
assert.ok(!send(pose(.26))&&!send(null))
assert.ok(!send(pose(-.12))&&!send(pose(-.12))&&send(pose(-.12)))
assert.ok(tracker.matrix.equals(pose(-.12))||Math.abs(tracker.matrix.elements[12]/8820+.12)<1e-8)
tracker.reset()
for(let i=0;i<3;i++)send(pose())
const q=new Quaternion(),p=new Vector3(),s=new Vector3()
const rms=[0,0,0,0]
for(let i=0;i<180;i++){
 const x=.0025*Math.sin(i*3.1),a=.047*Math.cos(i*1.72)
 assert.ok(send(pose(x,.67+a,7+.055*Math.sin(i*2.31)),33))
 tracker.matrix.decompose(p,q,s)
 assert.ok(Math.abs(s.y-s.x)<1e-8)
 rms[0]+=x*x
 rms[1]+=(p.x/p.z)**2
 rms[2]+=a*a
 rms[3]+=(2*Math.atan2(q.x,q.w)+.67)**2
}
const ratio=i=>Math.sqrt(rms[i+1]/rms[i])
assert.ok(ratio(0)<.5&&ratio(2)<.5)
console.log('Synthetic residual jitter, center and tilt',ratio(0),ratio(2))
for(let i=1;i<=8;i++)assert.ok(send(pose(i*.012)))
assert.ok(Math.abs(tracker.matrix.elements[12]/tracker.matrix.elements[14]+.096)<.01)
console.log('Occlusion, false first sample, outlier, re-entry and pan OK')
