import * as T from 'three'
import {makeStory} from './story.js'
const $=id=>document.getElementById(id)
const stage=$('stage'),intro=$('intro'),again=$('again'),start=$('start'),scan=$('scan')
const params=new URLSearchParams(location.search)
const preview=params.get('preview')==='1'
let ar,renderer,camera,scene,anchor,elapsed=0,update,tracking=false,started=false
const root=new T.Group()
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight
 renderer.setSize(w,h)
 camera.aspect=w/h
 const d=Math.max(1.13,1.18/camera.aspect)
 camera.position.set(0,.18+d*.49,d*.87)
 camera.lookAt(0,.18,0)
 camera.updateProjectionMatrix()
}
async function run(){
 start.disabled=true
 $('note').textContent='Préparation de la scène…'
 const story=makeStory(root)
 if(preview){
  document.body.classList.add('preview')
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(42,1,.01,20)
  renderer=new T.WebGLRenderer({antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  stage.append(renderer.domElement)
  scene.add(root)
  resize()
  window.addEventListener('resize',resize)
  tracking=true
 }else{
  const {MindARThree}=await import('./mindar/mindar-image-three.prod.js')
  ar=new MindARThree({container:stage,imageTargetSrc:'./targets.mind',maxTrack:1,
   uiLoading:'no',uiScanning:'no',uiError:'no',warmupTolerance:3,missTolerance:8,filterMinCF:.001,filterBeta:12})
  ;({renderer,camera,scene}=ar)
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
  anchor=ar.addAnchor(0)
  root.rotation.x=Math.PI/2
  anchor.group.add(root)
  anchor.onTargetFound=()=>{tracking=true;scan.hidden=true}
  anchor.onTargetLost=()=>{tracking=false;scan.hidden=false;again.hidden=true}
  $('note').textContent='Autorise la caméra pour révéler la surprise.'
  await Promise.race([ar.start(),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),35000))])
  scan.hidden=tracking
 }
 update=await story
 intro.hidden=true
 started=true
 let last=performance.now()
 renderer.setAnimationLoop(()=>{
  const now=performance.now(),dt=Math.min(.09,(now-last)/1000)
  last=now
  if(tracking&&!document.hidden){
   elapsed+=dt
   update(elapsed,camera)
   again.hidden=!preview&&elapsed<13
  }
  renderer.render(scene,camera)
 })
}
function stop(){
 renderer?.setAnimationLoop(null)
 ar?.video?.srcObject?.getTracks().forEach(track=>track.stop())
 ar?.controller?.stopProcessVideo()
}
function fail(err){
 console.error(err)
 stop()
 intro.hidden=false
 $('note').textContent=preview?'La 3D est indisponible. Essaie un navigateur avec WebGL.':'Vérifie l’accès à la caméra dans Safari ou Chrome, ou découvre la scène sans caméra.'
 start.disabled=false
 start.textContent='Réessayer'
 start.onclick=()=>location.reload()
}
again.onclick=()=>{elapsed=0}
window.addEventListener('pagehide',stop)
window.addEventListener('pageshow',e=>{if(e.persisted&&started)location.reload()})
if(preview)run().catch(fail)
else start.onclick=()=>run().catch(fail)
