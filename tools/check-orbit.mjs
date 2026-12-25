import {Matrix4,Vector3,Group,PerspectiveCamera} from 'three'
import assert from 'node:assert/strict'
import {cameraUp} from '../src/vertical.js'
import {makeTablePose} from '../src/table-pose.js'
import {makeTracking} from '../src/tracking.js'
import {makeFraming} from '../src/framing.js'

const cardPose=makeTablePose(),up=new Vector3()
const column=(matrix,index)=>new Vector3().setFromMatrixColumn(matrix,index)
for(const beta of [18,43,69]){
 const portrait=cameraUp(up,beta,0,0).clone()
 for(const [angle,b,g] of [[90,0,-beta],[270,0,beta],[180,-beta,0]]){
  assert.ok(portrait.distanceTo(cameraUp(up,b,g,angle))<1e-8)
 }
}
const tracker=makeTracking()
const scene=new Group(),table=new Group(),camera=new PerspectiveCamera(55,.55,.01,20000)
table.matrixAutoUpdate=false
const frame=makeFraming(table,scene,{addEventListener(){}})
let fixed,now=0,poses=0,maxLag=0
for(const pitch of [12,35,54,76]){
 tracker.reset()
 const vertical=cameraUp(up,pitch,0,0)
 const base=new Matrix4().makeRotationX(-pitch*Math.PI/180)
 for(let deg=-3;deg<=360;deg++){
  const turn=Math.max(0,deg)*Math.PI/180
  const pose=base.clone().multiply(new Matrix4().makeRotationZ(turn))
   .scale(new Vector3(1260,1260,1260)).setPosition(260,-735,-1260*(8+2*Math.cos(turn)))
  const raw=pose.clone()
  if(deg%3===0){
   const ray=column(pose,3).normalize()
   for(let i=0;i<3;i++){
    const axis=column(pose,i).reflect(ray)
    if(i===2)axis.negate()
    axis.toArray(raw.elements,4*i)
   }
  }
  const aligned=raw.clone()
  cardPose(aligned,vertical)
  for(let i=0;i<4;i++)assert.ok(column(aligned,i).distanceTo(column(pose,i))<1e-7)
  tracker.observe(raw,now+=40,vertical)
  if(deg<0)continue
  assert.ok(tracker.visible(now))
  const lag=column(tracker.matrix,0).angleTo(column(pose,0))*180/Math.PI
  maxLag=Math.max(maxLag,lag)
  assert.ok(lag<2)
  table.matrix.copy(tracker.matrix).multiply(new Matrix4().makeRotationX(Math.PI/2))
  const scale=frame(camera,deg===0?0:.04)
  fixed??=scale
  assert.equal(scale,fixed)
  poses++
 }
}
console.log({poses,maxLagDegrees:maxLag,fixedScale:fixed})
