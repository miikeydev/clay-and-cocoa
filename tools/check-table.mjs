import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {makeTablePose} from '../src/table-pose.js'

// Numeric checks only. The camera looks along -Z. Rotate the printed
// card on the desk and place its centre above/below the optical axis.
const correct=makeTablePose()
const column=(matrix,i)=>new Vector3().setFromMatrixColumn(matrix,i)
let cases=0
for(const pitch of [0,.38,.72,1.15]){
 for(const x of [-.22,0,.24])for(const y of [-.1,0,.085]){
  for(let turn=0;turn<16;turn++){
   const card=new Matrix4().makeRotationX(-pitch)
    .multiply(new Matrix4().makeRotationZ(turn*Math.PI/8))
    .scale(new Vector3(630,630,630)).setPosition(x*3000,y*3000,-3000)
   const good=card.clone()
   correct(good)
   assert.ok(good.equals(card))
   cases++
   if(!pitch)continue
   const bad=card.clone(),ray=column(card,3).normalize()
   for(let i=0;i<3;i++){
    const axis=column(card,i).reflect(ray)
    if(i===2)axis.negate()
    axis.toArray(bad.elements,4*i)
   }
   correct(bad)
   for(let i=0;i<4;i++)assert.ok(column(card,i).distanceTo(column(bad,i))<1e-8)
   cases++
  }
 }
}
const shallow=new Matrix4().makeRotationX(.06).setPosition(0,0,-10)
correct(shallow)
assert.ok(Math.abs(column(shallow,2).y)<.001)
console.log(cases+1,'table pose checks passed')
