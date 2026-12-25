import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeClay,finish} from './clay.js'
import {makeSteam} from './steam.js'
import {makeCocoa} from './cocoa.js'
import {makeStage} from './stage.js'
import {makeHandle} from './handle.js'
import {storyTime} from './timing.js'
export {duration} from './timing.js'
import {ease,smooth,sin,PI} from './helpers.js'

function lighting(root){
 root.add(new T.AmbientLight(0xfff5ec,1.52))
 for(const [color,power,x,y,z] of [[0xffe6ce,2.2,-4,6,3],[0xffcb89,1.65,2,3,-4],[0xc1dbff,.83,4,2,4]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z)
  root.add(light,light.target)
 }
}
function vessel(root,model,letter,i){
 const side=i*2-1
 const group=new T.Group()
 root.add(group)
 const cup=model.getObjectByName('Cup'+letter),handle=model.getObjectByName('Handle'+letter)
 group.add(cup,handle)
 const map=cup.material.map
 map.anisotropy=4
 const mat=finish(map)
 cup.material=handle.material=mat
 const {Ball,Bowl}=cup.morphTargetDictionary
 const liquid=makeCocoa(group,i)
 const pull=makeHandle(handle)
 return (time,sep)=>{
  if(!(group.visible=time>=2.98))return
  const t=time-i*.22
  group.position.x=sep*side
  const open=ease(t,3.22,4.52),lift=ease(t,4.17,5.68)
  cup.morphTargetInfluences[Ball]=1-open
  cup.morphTargetInfluences[Bowl]=open*(1-lift)
  group.scale.y=1+.09*sin(PI*lift)-.08*sin(PI*open)
  group.rotation.y=side*(1.55*(1-ease(t,3.05,6.6))-.065)
  pull(smooth(t,5.38,6.76))
  mat.userData.fired.value=smooth(t,5.98,7.8)
  liquid(time)
 }
}

export async function makeStory(root,preview){
 const {scene}=await new GLTFLoader().loadAsync('./cups.glb')
 lighting(root)
 const stage=makeStage(root,preview)
 const clay=makeClay(root,finish())
 const cups=['L','R'].map((l,i)=>vessel(root,scene,l,i))
 const steam=makeSteam(root)
 return (seconds,camera)=>{
  const time=storyTime(seconds)
  const sep=.14*ease(time,1.5,3.55)
  stage(time,sep)
  clay(time,sep)
  cups.forEach(f=>f(time,sep))
  steam(time,camera,seconds)
 }
}
