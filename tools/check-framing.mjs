import {Matrix4,Vector3,PerspectiveCamera} from 'three'
import assert from 'node:assert/strict'
import {fitPair,naturalScale} from '../src/framing.js'

// Matrix arithmetic only, no browser or renderer.
let checked=0
for(const aspect of [.52,.75,1,1.8]){
 const projection=new PerspectiveCamera(55,aspect,.01,100).projectionMatrix
 const [fx,fy]=[projection.elements[0],projection.elements[5]]
 for(const depth of [3,6,9,16])for(const tilt of [.1,.55,1.2,1.57]){
  for(let turn=0;turn<16;turn++){
   const matrix=new Matrix4().makeRotationX(tilt)
    .multiply(new Matrix4().makeRotationY(turn*Math.PI/8))
    .setPosition(-.11*depth/fx,-.21*depth/fy,-depth)
   const scale=fitPair(matrix,projection)
   assert.ok(scale>0&&scale<=naturalScale)
   function check(v){
    assert.ok(v.z<0)
    v.applyMatrix4(projection)
    assert.ok(Math.abs(v.x)<=.961&&Math.abs(v.y)<=.921)
    checked++
   }
   const up=Math.abs(matrix.elements[1])
   for(const side of [-1,1]){
    const project=(x,y,z)=>new Vector3(x,y,z).multiplyScalar(scale).applyMatrix4(matrix)
    check(project(.325*side,.14,.012))
    check(project(0,.202,0).addScaledVector(new Vector3(side*.114,.352+.13*up,0),scale))
    for(let i=0;i<32;i++)for(const h of [0,.21]){
     check(project(.14*side+.115*Math.sin(i),h,.115*Math.cos(i)))
    }
   }
  }
 }
}
const portrait=new PerspectiveCamera(55,591/1016,.01,100).projectionMatrix
for(const depth of [7.6,10,14]){
 const scale=fitPair(new Matrix4().makeRotationX(.8).setPosition(0,0,-depth),portrait)
 console.log({depth,scale,heightsMM:[.188,.208].map(h=>Math.round(63*h*scale))})
 assert.ok(scale>5)
}
console.log(checked,'projected points in frame')
