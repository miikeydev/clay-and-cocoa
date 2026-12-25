import * as T from 'three'
import {makeStory,duration} from './story.js'
import {makeFraming} from './framing.js'
import {makeGilt} from './gilt.js'
import {makeTracking} from './tracking.js'
import {makeVertical} from './vertical.js'
import {makeCardRelay} from './card-relay.js'
import {makeContinuity} from './continuity.js'
import {offerTable} from './xr-table.js'
import {makeLetter} from './letter.js'
import './letter.css'
const $=id=>document.getElementById(id)
const stage=$('stage'),intro=$('intro'),again=$('again'),start=$('start'),scan=$('scan')
const orbitButton=$('orbit')
const params=new URLSearchParams(location.search)
const preview=params.get('preview')==='1'
const profile=preview&&params.get('profile')==='1'
let paused=preview&&params.has('t'),azimuth=0,elevation=.46
if(profile){azimuth=.12;elevation=.23}
function elapsedFromURL(){return Math.max(0,Number(params.get('t'))||0)}
let ar,renderer,camera,scene,anchor,elapsed=0,update,tracking=false,started=false
const root=new T.Group(),table=new T.Group(),stable=new T.Group()
const tracker=makeTracking()
const continuity=makeContinuity()
const vertical=makeVertical()
const letter=makeLetter()
let lastMind=-Infinity,lastRelay=-Infinity
let orbit=false,arScale=1
const gallery=new T.Scene(),galleryCamera=new T.PerspectiveCamera(42,1,.01,20)
table.add(root)
function placeCamera(camera){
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
 placeCamera(camera)
}
function enableOrbitControls(){
 let drag
 stage.onpointerdown=e=>{
  if(!(preview||orbit)||drag)return
  drag=[e.clientX,e.clientY,azimuth,elevation,e.pointerId]
  stage.setPointerCapture(e.pointerId)
 }
 stage.onpointermove=e=>{
  if(!drag||drag[4]!==e.pointerId)return
  azimuth=drag[2]-(e.clientX-drag[0])*.009
  elevation=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.005,.09,1.55)
  placeCamera(preview?camera:galleryCamera)
 }
 stage.onlostpointercapture=e=>{if(drag?.[4]===e.pointerId)drag=null}
}
function toggleOrbit(){
 orbit=!orbit
 document.body.classList.toggle('orbit',orbit)
 orbitButton.textContent=orbit?'Retour AR':'Vue 3D'
 if(orbit){
  renderer.domElement.style.opacity='1'
  arScale=root.scale.x
  gallery.add(root)
  root.scale.setScalar(1)
  elevation=.23;azimuth=.12
  placeCamera(galleryCamera)
  scan.hidden=$('home').hidden=true
  tracking=true
 }else{
  table.add(root)
  root.scale.setScalar(arScale)
  tracker.reset()
  tracking=false
  scan.hidden=$('home').hidden=continuity.started
  again.hidden=true
 }
}
async function run(){
 $('tableMode').hidden=true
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
  if(paused)elapsed=elapsedFromURL()
  else if(profile)elapsed=duration+1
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
   if(document.hidden||orbit)return
   if(anchor.group.visible){
    lastMind=now
    tracker.observe(anchor.group.matrix,now,vertical.read(now))
   }else{
    lastMind=-Infinity
    if(now-lastRelay>120)tracker.observe(null,now)
   }
  }
  stable.matrixAutoUpdate=false
  stable.visible=false
  scene.add(stable)
  table.rotation.x=Math.PI/2
  stable.add(table)
  document.addEventListener('visibilitychange',()=>{
   tracker.reset()
   lastMind=lastRelay=-Infinity
  })
  $('note').textContent='Autorise la caméra pour révéler la surprise.'
  await Promise.all([story,ar.start()])
  scan.hidden=tracking
  orbitButton.onclick=toggleOrbit
  orbitButton.hidden=false
  window.addEventListener('resize',()=>{if(orbit)placeCamera(galleryCamera)})
 }
 update=await story
 enableOrbitControls()
 if(import.meta.env.DEV&&preview&&paused){
  window.frameAt=t=>{
   elapsed=t
   letter.update(t)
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
 const relay=portrait&&params.get('outline')!=='0'?makeCardRelay(ar.video,camera,marker[0]):null
 const gilt=portrait?makeGilt(table):null
 const frame=portrait?makeFraming(table,root,stage,()=>tracking&&!orbit):null
 let last=performance.now()
 renderer.setAnimationLoop(()=>{
  const now=performance.now(),dt=Math.min(.09,(now-last)/1000)
  last=now
  const wasTracking=tracking
  if(!preview&&!orbit){
   if(relay&&!document.hidden&&now-lastMind>105){
    const up=vertical.read(now),pose=relay(now,up)
    if(pose){
     lastRelay=now
     tracker.observe(pose,now,up)
    }
   }
   const measured=tracker.visible(now)
   tracking=continuity.update(measured?tracker.matrix:null,tracker.lastSample,
    vertical.orientation(),now,dt)
   const opacity=String(continuity.opacity)
   if(renderer.domElement.style.opacity!==opacity)renderer.domElement.style.opacity=opacity
   stable.visible=tracking
   if(tracking){
    stable.matrix.copy(continuity.matrix)
    stable.matrixWorldNeedsUpdate=true
   }
   if(tracking!==wasTracking){
    scan.hidden=$('home').hidden=continuity.started
    again.hidden=true
   }
  }
  if(tracking&&!document.hidden){
   if(!paused&&wasTracking)elapsed+=dt
   letter.update(elapsed)
   if(!orbit)frame?.(camera,wasTracking?dt:0)
   update(elapsed,orbit?galleryCamera:camera)
   if(!orbit)gilt?.(elapsed,camera,continuity.light)
   const second=Math.floor(elapsed)
   if(stage.dataset.second!==String(second))stage.dataset.second=second
   again.hidden=!preview&&!orbit&&elapsed<duration
  }
  if(!preview)orbitButton.hidden=tracking&&!orbit&&elapsed<duration
  if(orbit)renderer.render(gallery,galleryCamera)
  else renderer.render(scene,camera)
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
again.onclick=()=>{letter.reset();elapsed=0;paused=false}
window.addEventListener('pagehide',stop)
window.addEventListener('pageshow',e=>{if(e.persisted&&started)location.reload()})
if(preview)run().catch(fail)
else{
 offerTable(letter,makeStory)
 if(typeof window.DeviceOrientationEvent?.requestPermission==='function'&&params.get('tilt')!=='0'){
  document.querySelector('main small').textContent='L’accès au mouvement est facultatif. Il aide à garder la scène à plat.'
 }
 start.onclick=()=>run().catch(fail)
}

