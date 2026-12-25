import * as T from 'three'
import {paint,tau,sin,cos,generator,mix,smooth,ease} from './helpers.js'

function coffee(){
 return paint(512,512,c=>{
  const random=generator(73)
  c.translate(256,256)
  const g=c.createRadialGradient(0,0,0,0,0,256)
  ;['#291515','#32170e','#552412','#9f4f1d','#db9350','#682d11'].forEach((col,i)=>g.addColorStop([0,.66,.82,.914,.98,1][i],col))
  c.fillStyle=g;c.fillRect(-256,-256,512,512)
  c.lineCap='round'
  for(let i=0;i<76;i++){
   const a=random()*tau
   c.beginPath();c.arc(-6,-3,195+random()*51,a,a+.06+random()*.72)
   c.lineWidth=2+random()*8
   c.strokeStyle=random()<.6?'#ffd18d5c':'#5f220a52';c.stroke()
  }
  for(let i=0;i<160;i++){
   const a=random()*tau,r=212+random()*34
   c.fillStyle=random()<.53?'#4c220baf':'#ffdc9ab8'
   c.beginPath();c.arc(cos(a)*r,sin(a)*r,.8+random()**3*5,0,tau);c.fill()
  }
  c.strokeStyle='#ffddb98c';c.lineWidth=6
  c.beginPath();c.arc(0,0,186,3.8,4.52);c.stroke()
 })
}

function chocolate(seed){
 return paint(512,512,c=>{
  const random=generator(seed)
  c.translate(256,256)
  const g=c.createRadialGradient(-32,-7,4,0,0,255)
  ;['#ac5b37','#94472a','#843a21','#612311','#e39352','#63301e'].forEach((col,i)=>g.addColorStop([0,.52,.79,.92,.975,1][i],col))
  c.fillStyle=g;c.fillRect(-256,-256,512,512)
  for(let i=0;i<120;i++){
   const a=random()*tau
   const r=random()*240
   c.beginPath();c.arc(0,0,r,a,a+.18+random()*1.8)
   c.lineWidth=1+random()*7
   c.strokeStyle=random()<.5?'#fcc47918':'#270d0c20';c.stroke()
  }
  for(let i=0;i<370;i++){
   const a=random()*tau,r=212+random()*37
   const size=1+random()**3*6
   const x=cos(a)*r,y=sin(a)*r
   c.beginPath();c.arc(x,y,size,0,tau)
   c.fillStyle='#ffcb7a88';c.fill()
   c.beginPath();c.arc(x+1,y+1,size*.8,0,tau)
   c.fillStyle='#69311eca';c.fill()
  }
  c.lineCap='round'
  for(let i=0;i<7;i++){
   c.beginPath();c.arc(0,0,170+random()*45,3.2+i*.19,3.27+i*.19+random()*.55)
   c.lineWidth=2+random()*5;c.strokeStyle='#ffdfa8a0';c.stroke()
  }
 })
}

export function makeDrink(group,i){
 const profile=i?[[.03,.069],[.055,.079],[.095,.087],[.145,.091],[.195,.095]] :
                 [[.03,.077],[.055,.091],[.095,.099],[.145,.098],[.175,.096]]
 const liquid=new T.Mesh(new T.CircleGeometry(1,56),new T.MeshStandardMaterial({
  map:i?chocolate(92):coffee(),roughness:i?.44:.26,metalness:0
 }))
 liquid.rotation.x=-Math.PI/2
 group.add(liquid)
 const dollops=[]
 const cream=i?new T.MeshStandardMaterial({color:0xffe6be,roughness:.75}):null
 for(let j=0;j<3*i;j++){
  const puff=new T.Mesh(new T.DodecahedronGeometry(1,1),cream)
  puff.scale.set(.014,.013,.008)
  liquid.add(puff);dollops.push(puff)
 }
 return time=>{
  const fill=ease(time,7.35+.32*i,9.55+.25*i)
  if(!(liquid.visible=fill>0))return
  const height=mix(.03,profile.at(-1)[0]-.003,fill)+.0008*sin(time*3+i)
  let k=1
  while(k<profile.length-1&&profile[k][0]<height)k++
  const [a,r]=profile[k-1],[b,s]=profile[k]
  const radius=mix(r,s,(height-a)/(b-a))+.002
  liquid.position.y=height
  liquid.scale.setScalar(radius)
  liquid.rotation.z=(.018+.12*(1-fill))*sin(time*1.35+i)
  dollops.forEach((puff,j)=>{
   const a=i*3+j*.45+.17*sin(time*.8)
   puff.position.set(cos(a)*(.6-.19*(j%2)),sin(a)*.59,.015+.013*sin(j+time*2))
   puff.scale.setScalar(smooth(time,8.85+j*.18+i*.2,9.65+j*.18+i*.2)*(.091-.013*j))
   puff.scale.z*=.53
  })
 }
}
