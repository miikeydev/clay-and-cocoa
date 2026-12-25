import * as T from 'three'
import {makePlacement} from './table-placement.js'
import {duration} from './timing.js'
import {naturalScale} from './framing.js'

const el=id=>document.getElementById(id)
function guide(){
 const points=[]
 for(const x of [-1,1])for(const z of [-1,1]){
  for(const [dx,dz] of [[.016,0],[0,.016]]){
   points.push(x*.0315,.001,z*.044,x*(.0315-dx),.001,z*(.044-dz))
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const target=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xffe6aa}))
 const dot=new T.Mesh(new T.RingGeometry(.003,.0045,24),new T.MeshBasicMaterial({color:0xffce77}))
 dot.rotation.x=-Math.PI/2
 dot.position.y=.001
 target.add(dot)
 return target
}

export async function offerTable(letter,makeStory){
 const button=el('tableMode'),start=el('start'),note=el('note'),overlay=el('xrOverlay')
 const direct=new URLSearchParams(location.search).get('table')==='1'
 let available=false
 try{available=await navigator.xr?.isSessionSupported('immersive-ar')}catch{}
 if(start.disabled)return
 if(!available){
  if(direct)note.textContent='Le mode table est indisponible ici. Ouvre la caméra pour suivre la carte.'
  return
 }
 button.hidden=false
 start.lastChild.nodeValue='Suivre la carte'
 note.textContent='Pose la carte à plat. Aligne le cadre doré sur la carte, puis touche « Poser ici ».'
 button.onclick=async()=>{
  start.disabled=button.disabled=true
  letter.mount(overlay)
  let session
  try{
   session=await navigator.xr.requestSession('immersive-ar',{
    requiredFeatures:['hit-test','dom-overlay'],optionalFeatures:['anchors'],domOverlay:{root:overlay}
   })
   await beginTable(session,overlay,letter,makeStory)
  }catch(error){
   console.warn('AR table',error)
   if(session)await session.end().catch(()=>{})
   overlay.hidden=true
   letter.mount(document.body)
   el('intro').hidden=false
   start.disabled=button.disabled=false
   note.textContent='Le mode table n’a pas démarré. Tu peux réessayer ou choisir « Suivre la carte ».'
  }
 }
}

async function beginTable(session,overlay,letter,makeStory){
 const help=el('xrHelp'),place=el('xrPlace'),move=el('xrMove'),replay=el('xrReplay')
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.xr.enabled=true
 renderer.xr.setReferenceSpaceType('local')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.015,25)
 const viewer=new T.Object3D(),root=new T.Group(),target=guide(),base=new T.Group()
 const placement=makePlacement(),hit=new T.Matrix4(),eye=new T.Matrix4()
 let source,anchor,ended=false,ready=false,elapsed=0,last=0,revision=0,pending=false
 root.scale.setScalar(.063*naturalScale)
 viewer.matrixAutoUpdate=base.matrixAutoUpdate=target.matrixAutoUpdate=false
 base.visible=target.visible=false
 base.add(root)
 scene.add(target,base)
 function release(){
  revision++
  anchor?.delete()
  anchor=null
 }
 function reposition(){
  release()
  letter.reset()
  placement.reset()
  pending=false
  move.hidden=replay.hidden=true
  base.visible=false
  place.disabled=true
  place.hidden=help.hidden=false
  help.textContent='Balaye doucement la table avec le téléphone.'
 }
 overlay.hidden=false
 help.textContent='Préparation de la scène…'
 place.disabled=true
 el('xrExit').onclick=()=>session.end()
 session.addEventListener('end',()=>{
  ended=true
  renderer.setAnimationLoop(null)
  release()
  try{source?.cancel()}catch{/* Already ended. */}
  overlay.hidden=true
  letter.reset()
  letter.mount(document.body)
  renderer.dispose()
  if(ready)location.reload()
  else el('start').disabled=el('tableMode').disabled=false
 },{once:true})
 await renderer.xr.setSession(session)
 if(ended)return
 const space=renderer.xr.getReferenceSpace()
 const view=await session.requestReferenceSpace('viewer')
 source=await session.requestHitTestSource({space:view})
 const update=await makeStory(root,false)
 if(ended)return
 ready=true
 el('intro').hidden=true
 reposition()
 space.addEventListener('reset',reposition)
 move.onclick=reposition
 replay.onclick=()=>{letter.reset();elapsed=0;replay.hidden=true}
 place.onclick=()=>{
  if(!placement.place())return
  base.matrix.copy(placement.matrix)
  base.matrixWorldNeedsUpdate=true
  target.visible=false
  place.hidden=help.hidden=true
  move.hidden=false
  pending=true
 }
 // Use a native anchor where possible. If anchors are unsupported, keep
 // the transform in the same local reference space as the tracked viewer.
 function pin(frame){
  pending=false
  if(!frame.createAnchor||!window.XRRigidTransform)return
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3()
  placement.matrix.decompose(p,q,s)
  const id=revision
  try{
   const origin=new XRRigidTransform({x:p.x,y:p.y,z:p.z},{x:q.x,y:q.y,z:q.z,w:q.w})
   frame.createAnchor(origin,space).then(value=>{
    if(id===revision&&!ended)anchor=value
    else value.delete()
   }).catch(()=>{})
  }catch{/* The session may not support anchors. */}
 }
 renderer.xr.setAnimationLoop((now,frame)=>{
  if(!frame||ended)return
  const dt=last?Math.min(.09,(now-last)/1000):0
  last=now
  const pose=frame.getViewerPose(space)
  if(!pose||pose.emulatedPosition){
   base.visible=target.visible=false
   place.disabled=true
   renderer.clear()
   return
  }
  eye.fromArray(pose.transform.matrix)
  if(!placement.placed){
   const result=frame.getHitTestResults(source)[0]?.getPose(space)
   const valid=placement.aim(result?hit.fromArray(result.transform.matrix):null,eye)
   if(target.visible!==valid){
    help.textContent=valid?'Aligne le cadre doré sur la carte.':'Balaye doucement la table avec le téléphone.'
   }
   place.disabled=!valid
   target.visible=valid
   target.matrix.copy(placement.matrix)
   target.matrixWorldNeedsUpdate=true
  }else{
   if(pending)pin(frame)
   const current=anchor?frame.getPose(anchor.anchorSpace,space):null
   base.visible=!anchor||!!current
   if(current){
    base.matrix.fromArray(current.transform.matrix)
    base.matrixWorldNeedsUpdate=true
   }
   if(base.visible){
    viewer.matrix.copy(eye)
    viewer.matrixWorldNeedsUpdate=true
    elapsed+=dt
    update(elapsed,viewer)
    letter.update(elapsed)
    replay.hidden=elapsed<duration
   }
  }
  renderer.render(scene,camera)
 })
}
