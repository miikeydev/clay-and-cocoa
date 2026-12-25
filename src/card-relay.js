import {makeOutlineDetector,outlinePose} from './card-outline.js'

// MindAR has priority. On a miss, use the border and the illustration
// at low resolution, in the same camera coordinates as the video cover.
export function makeCardRelay(video,camera,unit){
 const buffer=document.createElement('canvas')
 const ctx=buffer.getContext('2d',{willReadFrequently:true,alpha:false})
 let detector,previous=-Infinity,previousFrame=-1,disabled=!ctx,good=-Infinity
 return (now,up)=>{
  if(disabled||video.readyState<2||video.currentTime===previousFrame||now-previous<55)return
  previous=now
  previousFrame=video.currentTime
  const aspect=camera.aspect
  const w=Math.round(512*Math.min(1,aspect)),h=Math.round(512*Math.min(1,1/aspect))
  const vw=video.videoWidth,vh=video.videoHeight
  if(w<32||h<32||!vw||!vh)return
  if(!detector||buffer.width!==w||buffer.height!==h){
   buffer.width=w;buffer.height=h
   detector=makeOutlineDetector(w,h)
  }
  const fit=Math.max(w/vw,h/vh)
  try{
   ctx.drawImage(video,(w-vw*fit)/2,(h-vh*fit)/2,vw*fit,vh*fit)
   const hit=detector(ctx.getImageData(0,0,w,h).data)
   if(!hit||hit.confidence<(now-good<180?.52:.62))return
   const pose=outlinePose(hit.quad,w,h,camera.projectionMatrix,up,unit)
   if(pose)good=now
   return pose
  }catch{
   // A blocked camera readback must never break the main AR session.
   disabled=true
  }
 }
}
