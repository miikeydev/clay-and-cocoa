import {Matrix4,Quaternion,Vector3,MathUtils} from 'three'

// Keep playback independent of image recognition once the card has been
// acquired. Without a visual position measurement only rotation is known.
// Retain the last distance and gently bring an off-screen centre into view.
export function makeContinuity(){
 const matrix=new Matrix4()
 const position=new Vector3(),rotation=new Quaternion(),scale=new Vector3()
 const aim=new Vector3(),goal=new Quaternion(),size=new Vector3()
 const base=new Vector3(),baseRot=new Quaternion(),world=new Quaternion()
 const normal=new Vector3(),limit=new Vector3(),swing=new Quaternion()
 let started=false,following=false,calibrated=false,last=-Infinity
 let returning=0,lostAt=0,light=0
 function update(observation,stamp,device,now,dt,projection){
  if(!started&&!observation)return false
  if(observation){
   observation.decompose(aim,goal,size)
   if(!started){
    position.copy(aim);rotation.copy(goal);scale.copy(size)
    started=true
    light=1
   }else if(!following)returning=.46
   if(stamp!==last||!following){
    last=stamp
    base.copy(aim)
    baseRot.copy(goal)
    calibrated=!!device
    if(device)world.multiplyQuaternions(device,goal)
   }
   following=true
  }else{
   if(following){
    lostAt=now
    following=false
    returning=0
   }
   const age=(now-lostAt)/1000
   const p=projection.elements,depth=-base.z
   aim.copy(base)
   const settle=MathUtils.smoothstep(age,.12,.8)
   aim.x=MathUtils.lerp(base.x,MathUtils.clamp(base.x,-.075*depth/p[0],.075*depth/p[0]),settle)
   aim.y=MathUtils.lerp(base.y,MathUtils.clamp(base.y,-.32*depth/p[5],-.04*depth/p[5]),settle)
   if(device&&calibrated){
    goal.copy(device).invert().multiply(world)
    // At table height keep the viewpoint just above the rims.
    normal.set(0,0,1).applyQuaternion(goal)
    if(normal.z<.13){
     limit.set(normal.x,Math.max(.05,normal.y),0).normalize().multiplyScalar(Math.sqrt(1-.13**2))
     limit.z=.13
     goal.premultiply(swing.setFromUnitVectors(normal,limit))
    }
   }else{
    // With no sensors, let a sustained loss open onto the side view.
    normal.set(0,0,1).applyQuaternion(baseRot)
    limit.set(0,Math.cos(.21),Math.sin(.21))
    swing.setFromUnitVectors(normal,limit)
    goal.copy(baseRot).slerp(swing.multiply(baseRot),MathUtils.smootherstep(age,.22,1.05))
   }
  }
  const amount=following?(returning>0?1-Math.exp(-dt*11):1):1-Math.exp(-dt*17)
  position.lerp(aim,amount)
  rotation.slerp(goal,amount)
  scale.lerp(size,amount)
  returning=Math.max(0,returning-dt)
  light=MathUtils.damp(light,following&&returning<.16?1:0,14,dt)
  matrix.compose(position,rotation,scale)
  return true
 }
 return {update,matrix,get started(){return started},get light(){return light}}
}
