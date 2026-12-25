import {Vector3,MathUtils} from 'three'

// Last row of the W3C Z-X'-Y'' device rotation. Heading cancels out:
// only tilt is needed. Convert natural-device axes to the current screen.
export function cameraUp(target,beta,gamma,angle){
 const b=MathUtils.degToRad(beta),g=MathUtils.degToRad(gamma)
 const a=MathUtils.degToRad(angle)
 const x=-Math.sin(g)*Math.cos(b),y=Math.sin(b)
 return target.set(x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),Math.cos(b)*Math.cos(g))
}

export function makeVertical(){
 const up=new Vector3(),next=new Vector3()
 let stamp=-Infinity,angle=0
 const screenAngle=()=>window.screen.orientation?.angle??window.orientation??0
 function sample(event){
  if(document.hidden||!Number.isFinite(event.beta)||!Number.isFinite(event.gamma))return
  const now=performance.now(),a=screenAngle()
  cameraUp(next,event.beta,event.gamma,a)
  if(now-stamp>400||a!==angle)up.copy(next)
  else up.lerp(next,1-Math.exp(-Math.max(1,now-stamp)/33)).normalize()
  stamp=now
  angle=a
 }
 return {
  async start(){
   const api=window.DeviceOrientationEvent
   if(!api)return
   try{
    if(typeof api.requestPermission==='function'&&await api.requestPermission()!=='granted')return
    window.addEventListener('deviceorientation',sample)
   }catch{/* Orientation is optional. The printed image works alone. */}
  },
  read(now){
   return now-stamp<550&&angle===screenAngle()&&up.z>.04?up:null
  },
  stop(){
   window.removeEventListener('deviceorientation',sample)
   stamp=-Infinity
  }
 }
}
