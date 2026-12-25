import {Vector3,MathUtils,Quaternion,Euler} from 'three'

const axes=new Euler(),zAxis=new Vector3(0,0,1),screenTurn=new Quaternion()
export function cameraRotation(out,alpha,beta,gamma,angle){
 const rad=MathUtils.degToRad
 axes.set(rad(beta),rad(gamma),rad(alpha),'ZXY')
 return out.setFromEuler(axes).multiply(screenTurn.setFromAxisAngle(zAxis,-rad(angle)))
}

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
 const rotation=new Quaternion(),target=new Quaternion()
 let stamp=-Infinity,angle=0
 const screenAngle=()=>window.screen.orientation?.angle??window.orientation??0
 function sample(event){
  if(document.hidden||!Number.isFinite(event.beta)||!Number.isFinite(event.gamma))return
  const now=performance.now(),a=screenAngle()
  cameraUp(next,event.beta,event.gamma,a)
  cameraRotation(target,Number.isFinite(event.alpha)?event.alpha:0,event.beta,event.gamma,a)
  const amount=now-stamp>400||a!==angle?1:1-Math.exp(-Math.max(1,now-stamp)/33)
  up.lerp(next,amount).normalize()
  rotation.slerp(target,amount)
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
  orientation(){
   return Number.isFinite(stamp)&&angle===screenAngle()?rotation:null
  },
  stop(){
   window.removeEventListener('deviceorientation',sample)
   stamp=-Infinity
  }
 }
}
