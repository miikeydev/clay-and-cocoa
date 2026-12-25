import * as T from 'three'
import {paint,radial,decal,starPath,tau,sin,cos,ease,smooth,generator} from './helpers.js'

function stationery(){
 return paint(1536,1082,(c,w,h)=>{
  const random=generator()
  const wash=c.createLinearGradient(0,0,w,h)
  wash.addColorStop(0,'#e6a976')
  wash.addColorStop(.4,'#ffe4b2')
  wash.addColorStop(1,'#ca815a')
  c.fillStyle=wash;c.fillRect(0,0,w,h)
  for(let i=0;i<96000;i++){
   c.fillStyle=i%2?'#77322216':'#fff4cd42'
   c.fillRect(random()*w,random()*h,random()*4,random()*3)
  }
  c.lineWidth=3
  for(const pad of [31,45]){
   c.strokeStyle=pad===31?'#9e563f':'#fff1c0'
   c.strokeRect(pad,pad,w-pad*2,h-pad*2)
  }
  c.translate(w/2,h/2)
  // Block-printed twigs curving out from each corner.
  for(const sx of [-1,1])for(const sy of [-1,1]){
   c.save();c.scale(sx,sy);c.translate(-w/2,-h/2)
   c.fillStyle='#ffefd0';starPath(c,80,80,22)
   for(let b=0;b<2;b++){
    c.save()
    c.translate(88,88);if(b)c.transform(0,1,1,0,0,0)
    const length=b?320:480
    c.strokeStyle='#854332';c.lineWidth=4
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(120,93,length*.64,-30,length,16);c.stroke()
    for(let i=1;i<13;i++){
     const t=i/13
     const x=360*t*(1-t)**2+length*(1.92*t*t*(1-t)+t**3)
     const y=279*t*(1-t)**2-90*t*t*(1-t)+16*t**3
     c.save();c.translate(x,y)
     c.rotate(i%2?.65:-.82)
     const size=10+random()*17
     c.fillStyle=i%4===0?'#ab5138':i%3===0?'#fff3c8':'#305261'
     c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(size,-17,size*2,0)
     c.quadraticCurveTo(size,17,0,0);c.fill();c.restore()
    }
    c.restore()
   }
   c.restore()
  }
  c.fillStyle='#9e5035'
  for(const sx of [-1,1]){
   starPath(c,0,440*sx,39)
   for(let j=1;j<4;j++)for(const d of [-1,1])starPath(c,d*(39+j*22),440*sx,10-j)
  }
 })
}
export function makeStage(root,preview){
 if(preview){
  const shadow=radial([[0,'#000911f0'],[.56,'#08071399'],[1,'#02102500']])
  decal(root,shadow,1.58,1.21,-.018,-6).position.z=.054
  decal(root,stationery(),1,148/210,-.005,-5)
 }
 const shade=radial([[0,'#3b0f07dc'],[.36,'#481c13b4'],[.65,'#49100c34'],[1,'#54110500']])
 const shadows=[-1,1].map(()=>decal(root,shade,.35,.30,.001,-1))
 const glow=decal(root,radial([[0,'#fffaeaff'],[.4,'#ffbd719a'],[1,'#f8954d00']]),1,.72,.0001,-4)
 const marks=paint(1024,654,(c,w,h)=>{
  c.translate(w/2,h/2)
  c.strokeStyle='#fff0c3';c.fillStyle='#fff0c3';c.lineWidth=2
  for(let i=0;i<2;i++){
   c.beginPath();c.ellipse(0,0,412+i*11,255+i*10,0,0,tau);c.stroke()
  }
  for(let i=0;i<64;i++){
   let t=i*tau/64
   starPath(c,461*cos(t),297*sin(t),i%8===0?19:i%4===0?10:4)
  }
 })
 const circle=decal(root,marks,.92,.59,.0003,-2)
 const sparkle=paint(96,96,c=>{
  const g=c.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,'#ffe9a7');g.addColorStop(.4,'#ffc46650');g.addColorStop(1,'#ff9b4200')
  c.fillStyle=g;c.fillRect(0,0,96,96)
  c.fillStyle='#fff3c0';starPath(c,48,48,36)
 })
 const random=generator(27)
 const stars=Array.from({length:25},(_,j)=>{
  const sprite=new T.Sprite(new T.SpriteMaterial({map:sparkle,transparent:true,depthWrite:false}))
  sprite.renderOrder=6
  root.add(sprite)
  return {sprite,a:random()*tau,b:random(),r:random(),size:.013+random()**3*.035,high:j<10}
 })
 return (time,sep)=>{
  const appear=ease(time,0,1.28)
  const flare=Math.exp(-((time-6.75)**2)/.67)
  const light=appear*(1-.69*smooth(time,1,3))+.37*flare
  glow.material.opacity=light
  circle.material.opacity=(preview?.72:.93)*appear*(1-.68*smooth(time,1.8,3.8))+.44*flare
  circle.scale.setScalar(.23+.77*appear)
  shadows.forEach((plane,i)=>{
   plane.position.x=(i?1:-1)*sep+.007
   plane.position.z=.006
   plane.scale.setScalar(ease(time,.38,1.58)*(.9+.16*ease(time,3.1,5.3)))
   plane.material.opacity=.52+.43*ease(time,1.6,2.9)
  })
  for(const {sprite,a,b,r,size,high} of stars){
   const phase=(time*.19+b)%1
   const strength=high?ease(time,9.3,12.6):appear*(.68+.25*flare)
   sprite.position.set(cos(a+time*.13)*(.22+.18*r),phase*(high?.54:.27),sin(a+time*.13)*.17)
   sprite.scale.setScalar(size*(.88+.23*sin(time*3+a)))
   sprite.material.opacity=strength*sin(phase*Math.PI)**2
  }
 }
}
