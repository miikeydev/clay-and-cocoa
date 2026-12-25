import {Matrix4,Quaternion,Vector3} from 'three'

// All matrices here are in metres, relative to the XR local space.
// Only the reticle follows hits. Placement copies its transform exactly once.
export function makePlacement(){
 const matrix=new Matrix4(),point=new Vector3(),right=new Vector3()
 const rotation=new Quaternion(),vertical=new Vector3(0,1,0),unit=new Vector3(1,1,1)
 let samples=0,placed=false
 function reset(){samples=0;placed=false}
 function aim(hit,viewer){
  if(placed)return false
  if(!hit||hit.elements[5]<.93){
   samples=0
   return false
  }
  const dst=new Vector3().setFromMatrixPosition(hit)
  const eye=new Vector3().setFromMatrixPosition(viewer)
  if(dst.distanceTo(eye)>2||dst.distanceTo(eye)<.14||eye.y-dst.y<.025){
   samples=0
   return false
  }
  right.setFromMatrixColumn(viewer,0)
  const yaw=Math.atan2(-right.z,right.x)
  rotation.setFromAxisAngle(vertical,yaw)
  if(!samples||point.distanceTo(dst)>.055){point.copy(dst);samples=1}
  else{point.lerp(dst,.4);samples++}
  matrix.compose(point,rotation,unit)
  return samples>=4
 }
 function place(){
  if(placed||samples<4)return false
  placed=true
  return true
 }
 return {aim,place,reset,matrix,get placed(){return placed}}
}
