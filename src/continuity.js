import {Matrix4,Quaternion,Vector3,MathUtils} from 'three'

// During a short gap we can compensate for rotating the camera in place.
// Without a position measurement we must stop drawing, never pin the model
// to the screen. A full reacquisition starts at the new observed location.
export function makeContinuity(){
 const matrix=new Matrix4()
 const position=new Vector3(),rotation=new Quaternion(),scale=new Vector3()
 const aim=new Vector3(),goal=new Quaternion(),size=new Vector3()
 const base=new Vector3(),baseRot=new Quaternion(),phone=new Quaternion(),delta=new Quaternion()
 let started=false,following=false,calibrated=false,last=-Infinity
 let returning=0,light=0,opacity=0
 function update(observation,stamp,device,now,dt){
  if(!started&&!observation)return false
  if(observation){
   observation.decompose(aim,goal,size)
   if(!started||opacity===0){
    position.copy(aim);rotation.copy(goal);scale.copy(size)
    if(!started)opacity=light=1
    started=true
    returning=0
   }else if(!following)returning=.24
   if(stamp!==last||!following){
    last=stamp
    base.copy(aim)
    baseRot.copy(goal)
    calibrated=!!device
    if(device)phone.copy(device)
   }
   following=true
   opacity=Math.min(1,opacity+dt*6)
  }else{
   following=false
   returning=0
   const age=now-last
   opacity=Math.min(opacity,1-MathUtils.smoothstep(age,285,565))
   if(opacity===0){light=0;return false}
   aim.copy(base)
   goal.copy(baseRot)
   if(device&&calibrated){
    delta.copy(device).invert().multiply(phone)
    aim.applyQuaternion(delta)
    goal.premultiply(delta)
   }
  }
  const amount=following&&returning>0?1-Math.exp(-dt*18):1
  position.lerp(aim,amount)
  rotation.slerp(goal,amount)
  scale.lerp(size,amount)
  returning=Math.max(0,returning-dt)
  light=MathUtils.damp(light,following&&returning<.16?1:0,14,dt)
  matrix.compose(position,rotation,scale)
  return true
 }
 return {update,matrix,get started(){return started},get light(){return light},get opacity(){return opacity}}
}
