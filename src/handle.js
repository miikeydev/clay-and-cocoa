import * as T from 'three'
import {smooth} from './helpers.js'

// The Blender wrap follows the pulled handle from top to bottom. Reuse its
// U coordinate to reveal a rounded tip, then press it back into the body.
export function makeHandle(handle){
 const {position,uv}=handle.geometry.attributes
 const original=position.array.slice()
 const rings=Array.from({length:33},()=>new T.Vector3())
 const weights=new Float32Array(33)
 const index=[]
 const point=new T.Vector3()
 for(let j=0;j<position.count;j++){
  const u=uv.getX(j)
  // Endcaps in the source use constant UVs inside the glaze swatch.
  const k=Math.abs(u-.1)<.0001?(position.getY(j)>.1?0:32):Math.round(32*u)
  rings[k].add(point.fromBufferAttribute(position,j))
  weights[k]++
  index.push(k)
 }
 for(let k=0;k<33;k++){
  if(!weights[k])throw Error('Missing handle ring '+k)
  rings[k].divideScalar(weights[k])
 }
 let last=-1
 const tip=new T.Vector3()
 return grow=>{
  handle.visible=grow>0
  if(!handle.visible||grow===last)return
  last=grow
  if(grow===1){
   position.array.set(original)
  }else{
   const edge=grow*35
   const k=Math.min(31,Math.floor(edge))
   tip.lerpVectors(rings[k],rings[k+1],Math.min(1,edge-k))
   for(let j=0;j<position.count;j++){
    const amount=smooth(edge-index[j],0,3)
    point.fromArray(original,j*3).lerp(tip,1-amount)
    position.setXYZ(j,point.x,point.y,point.z)
   }
  }
  position.needsUpdate=true
 }
}
