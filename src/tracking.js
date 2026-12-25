import {Matrix4,Quaternion,Vector3,MathUtils} from 'three'
import {makeTablePose} from './table-pose.js'

// MindAR updates at the camera's cadence. Filter a rigid transform only
// when there is a real observation, independently of display refresh rate.
export function makeTracking(){
 const correct=makeTablePose(),raw=new Matrix4(),matrix=new Matrix4()
 const sample=new Vector3(),rot=new Quaternion(),size=new Vector3()
 const position=new Vector3(),rotation=new Quaternion()
 const candidate=new Vector3(),candidateRot=new Quaternion()
 const oldUp=new Vector3(),newUp=new Vector3(),swing=new Quaternion(),flat=new Quaternion()
 let locked=false,count=0,last=-Infinity,seen=-Infinity,missing=false
 function reset(){
  locked=false
  count=0
  missing=false
 }
 function visible(now){
  if(locked&&now-last>(missing?155:340))reset()
  return locked
 }
 function observe(input,now,up=null){
  visible(now)
  if(now-seen>320)count=0
  seen=now
  if(!input||!input.elements.every(Number.isFinite)){
   count=0
   missing=true
   return
  }
  raw.copy(input)
  correct(raw,up)
  raw.decompose(sample,rot,size)
  if(size.x<=0||Math.abs(size.y/size.x-1)>.05||Math.abs(size.z/size.x-1)>.05||
     sample.z>=-size.x*.75||raw.elements[10]<=0){
   count=0
   missing=true
   return
  }
  rot.normalize()
  // Use the target centre on the image plane and logarithmic depth.
  // Depth noise then cannot shift the card laterally as it is smoothed.
  sample.set(sample.x/-sample.z,sample.y/-sample.z,Math.log(-sample.z/size.x))
  const delta=Math.hypot(position.x-sample.x,position.y-sample.y)
  const depth=Math.abs(position.z-sample.z),angle=rotation.angleTo(rot)
  if(!locked||delta>.075||depth>.16||angle>.37){
   // Reject a lone pose flip. Require a coherent run before showing a
   // different location. Never interpolate across the gap after a loss.
   if(!count||Math.hypot(candidate.x-sample.x,candidate.y-sample.y)>.05||
      Math.abs(candidate.z-sample.z)>.1||candidateRot.angleTo(rot)>.23){
    candidate.copy(sample)
    candidateRot.copy(rot)
    count=1
    return
   }
   candidate.lerp(sample,.6)
   candidateRot.slerp(rot,.5)
   if(++count<3)return
   position.copy(candidate)
   rotation.copy(candidateRot)
  }else{
   const dt=MathUtils.clamp((now-last)/1000,.008,.09)
   const response=(error,quiet,fast,rate)=>{
    if(error<quiet)return 0
    const speed=MathUtils.smoothstep(error,quiet,fast)
    return (1-Math.exp(-dt*(rate+60*speed)))*(1-quiet/error)
   }
   const pan=response(delta,.00085,.015,10)
   position.x+=(sample.x-position.x)*pan
   position.y+=(sample.y-position.y)*pan
   position.z+=(sample.z-position.z)*response(depth,.005,.065,5)
   // Follow a walk around the card independently of noisy changes of tilt.
   // Retain stronger tilt suppression when the sensor isn't available.
   oldUp.set(0,0,1).applyQuaternion(rotation)
   newUp.set(0,0,1).applyQuaternion(rot)
   swing.setFromUnitVectors(newUp,oldUp)
   flat.copy(rot).premultiply(swing)
   rotation.slerp(flat,response(rotation.angleTo(flat),.004,.065,12))
   const tilt=oldUp.angleTo(newUp)
   swing.invert().slerp(identity,1-(up?response(tilt,.004,.065,12):response(tilt,.016,.17,4)))
   rotation.premultiply(swing).normalize()
  }
  const z=Math.exp(position.z)*size.x
  matrix.compose(sample.set(position.x*z,position.y*z,-z),rotation,size.setScalar(size.x))
  missing=false
  locked=true
  count=0
  last=now
 }
 return {observe,visible,reset,matrix,get lastSample(){return last}}
}
const identity=new Quaternion()
