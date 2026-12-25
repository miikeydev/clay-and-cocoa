import * as T from 'three'
import {makeStory,duration} from './story.js'
import {makeFraming} from './framing.js'
import {makeGilt} from './gilt.js'
import {makeTracking} from './tracking.js'
import {makeVertical} from './vertical.js'
const $=id=>document.getElementById(id)
const stage=$('stage'),intro=$('intro'),again=$('again'),start=$('start'),scan=$('scan')
const params=new URLSearchParams(location.search)
const preview=params.get('preview')==='1'
let paused=preview&&params.has('t'),azimuth=0,elevation=.46
function elapsedFromURL(){return Math.max(0,Number(params.get('t'))||0)}
let ar,renderer,camera,scene,anchor,elapsed=0,update,tracking=false,started=false
const root=new T.Group(),table=new T.Group(),stable=new T.Group()
const tracker=makeTracking()
const vertical=makeVertical()
table.add(root)
function placeCamera(){
 const w=stage.clientWidth,h=stage.clientHeight
 camera.aspect=w/h
 const d=Math.max(1.18,1.05/camera.aspect)
 const radius=d*Math.cos(elevation)
 camera.position.set(radius*Math.sin(azimuth),.18+d*Math.sin(elevation),radius*Math.cos(azimuth))
 camera.lookAt(0,.18,0)
 camera.updateProjectionMatrix()
}
function resize(){
 renderer.setSize(stage.clientWidth,stage.clientHeight)
 placeCamera()
}
async function run(){
 start.disabled=true
 if(!preview&&params.get('tilt')!=='0')await vertical.start()
 $('note').textContent='Préparation de la scène…'
 const story=makeStory(root,preview)
 story.catch(()=>{}) // Both branches await it, including while the camera prompt is open.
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
  let drag
  stage.onpointerdown=e=>{
   drag=[e.clientX,e.clientY,azimuth,elevation]
   stage.setPointerCapture(e.pointerId)
  }
  stage.onpointermove=e=>{
   if(!drag)return
   azimuth=drag[2]-(e.clientX-drag[0])*.008
   elevation=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.005,.12,1.55)
   placeCamera()
  }
  stage.onlostpointercapture=()=>{drag=null}
  if(paused)elapsed=elapsedFromURL()
  tracking=true
 }else{
  const {MindARThree}=await import('./mindar/mindar-image-three.prod.js')
  ar=new MindARThree({container:stage,imageTargetSrc:'./targets.mind?v=toits',maxTrack:1,
   uiLoading:'no',uiScanning:'no',uiError:'no',warmupTolerance:0,missTolerance:0,filterMinCF:1,filterBeta:0})
  ;({renderer,camera,scene}=ar)
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
  anchor=ar.addAnchor(0)
  anchor.onTargetUpdate=()=>{
   const now=performance.now()
   if(!document.hidden)tracker.observe(anchor.group.visible?anchor.group.matrix:null,now,vertical.read(now))
  }
  stable.matrixAutoUpdate=false
  stable.visible=false
  scene.add(stable)
  table.rotation.x=Math.PI/2
  stable.add(table)
  document.addEventListener('visibilitychange',()=>{
   tracker.reset()
   tracking=false
   stable.visible=false
   scan.hidden=false
   $('home').hidden=false
   again.hidden=true
  })
  $('note').textContent='Autorise la caméra pour révéler la surprise.'
  await Promise.all([story,ar.start()])
  scan.hidden=tracking
 }
 update=await story
 if(import.meta.env.DEV&&preview&&paused){
  window.frameAt=t=>{
   elapsed=t
   update(t,camera)
   renderer.render(scene,camera)
   return renderer.domElement
  }
 }
 intro.hidden=true
 $('home').hidden=!preview&&tracking
 started=true
 const marker=ar?.postMatrixs?.[0]?.elements
 const portrait=marker&&Math.abs(2*marker[13]/marker[0]-88/63)<.01
 const gilt=portrait?makeGilt(table):null
 const frame=portrait?makeFraming(table,root,stage):null
 let last=performance.now()
 renderer.setAnimationLoop(()=>{
  const now=performance.now(),dt=Math.min(.09,(now-last)/1000)
  last=now
  const wasTracking=tracking
  if(!preview){
   tracking=tracker.visible(now)
   stable.visible=tracking
   if(tracking){
    stable.matrix.copy(tracker.matrix)
    stable.matrixWorldNeedsUpdate=true
   }
   if(tracking!==wasTracking){
    scan.hidden=tracking
    $('home').hidden=tracking
    again.hidden=true
   }
  }
  if(tracking&&!document.hidden){
   if(!paused&&wasTracking)elapsed+=dt
   frame?.(camera,wasTracking?dt:0)
   update(elapsed,camera)
   gilt?.(elapsed,camera)
   const second=Math.floor(elapsed)
   if(stage.dataset.second!==String(second))stage.dataset.second=second
   again.hidden=!preview&&elapsed<duration
  }
  renderer.render(scene,camera)
 })
}
function stop(){
 vertical.stop()
 renderer?.setAnimationLoop(null)
 ar?.video?.srcObject?.getTracks().forEach(track=>track.stop())
 ar?.controller?.stopProcessVideo()
}
function fail(err){
 console.error(err)
 stop()
 intro.hidden=false
 scan.hidden=true
 $('home').hidden=true
 if(preview){
  document.querySelector('.skip').href='./'
  document.querySelector('.skip').textContent='Retour à l’accueil'
 }
 $('note').textContent=preview?'La 3D est indisponible. Essaie un navigateur avec WebGL.':'Vérifie l’accès à la caméra dans Safari ou Chrome, ou découvre la scène sans caméra.'
 start.disabled=false
 start.textContent='Réessayer'
 start.onclick=()=>location.reload()
}
again.onclick=()=>{elapsed=0;paused=false}
window.addEventListener('pagehide',stop)
window.addEventListener('pageshow',e=>{if(e.persisted&&started)location.reload()})
if(preview)run().catch(fail)
else{
 if(typeof window.DeviceOrientationEvent?.requestPermission==='function'&&params.get('tilt')!=='0'){
  document.querySelector('main small').textContent='L’accès au mouvement est facultatif. Il aide à garder la scène à plat.'
 }
 start.onclick=()=>run().catch(fail)
}

