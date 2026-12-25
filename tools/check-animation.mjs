import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {storyTime,duration} from '../src/timing.js'
import {makeHandle} from '../src/handle.js'
import {ease} from '../src/helpers.js'
const file=readFileSync('public/wheel.glb')
const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
assert.equal(storyTime(duration),12.95)
for(let i=1;i<=1800;i++){
 const step=storyTime(i/60)-storyTime((i-1)/60)
 assert.ok(step>0&&step<.02)
}
for(const suffix of ['L','R']){
 const cup=scene.getObjectByName('Cup'+suffix)
 const handle=scene.getObjectByName('Handle'+suffix)
 const attr=handle.geometry.attributes.position
 const original=attr.array.slice(),pull=makeHandle(handle)
 for(let cycle=0;cycle<2;cycle++){
  pull(0)
  assert.equal(handle.visible,false)
  for(let n=1;n<=60;n++){
   pull(n/60)
   assert.ok(attr.array.every(Number.isFinite))
  }
  assert.deepEqual(attr.array,original)
 }
 const pos=cup.geometry.attributes.position
 const [ball,bowl]=cup.geometry.morphAttributes.position
 assert.ok(cup.geometry.morphTargetsRelative)
 for(let k=0;k<=120;k++){
  const t=2.98+k/40
  const open=ease(t,3.22,4.52),lift=ease(t,4.17,5.68)
  let low=1,high=0
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i)+(1-open)*ball.getY(i)+open*(1-lift)*bowl.getY(i)
   low=Math.min(low,y);high=Math.max(high,y)
  }
  assert.ok(low>-.003&&low<.01&&high>.10&&high<.22)
 }
}
console.log('Timing, morph heights, handle growth and replay OK')
