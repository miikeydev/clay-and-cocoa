import {paint,starPath,generator,tau} from './helpers.js'

// Original lettering in the wheel's UV strip. No font request, label plane
// or separate draw call. The design emerges with the rest of the glaze.
const letters=[
 'M-97 74 Q-75 72 -73 58 L-65 -61 Q-64 -72 -86 -73 L-85 -80 L-37 -80 L5 32 L53 -80 L93 -80 L93 -73 Q75 -72 76 -60 L84 57 Q85 70 104 72 L104 80 L37 80 L37 73 Q59 71 58 57 L51 -42 L-2 82 L-9 82 L-55 -43 L-60 56 Q-61 71 -40 73 L-40 80 L-97 81Z',
 'M-68 -80 Q-5 -77 58 -81 L61 -40 L54 -39 Q46 -68 21 -67 L-22 -67 L-23 -9 L5 -10 Q25 -11 27 -32 L34 -32 L32 26 L25 26 Q24 3 4 4 L-23 4 L-24 57 Q-24 69 1 68 C44 68 51 59 65 34 L72 37 L61 81 Q5 77 -72 81 L-72 73 Q-51 71 -51 59 L-49 -60 Q-49 -71 -68 -73Z'
]

export function glaze(index){
 const night=index===1,random=generator(512+index)
 const map=paint(1536,704,(c,w,h)=>{
  const ramp=c.createLinearGradient(0,0,0,500)
  const palette=night?['#172048','#263462','#384e86','#567896']:['#fff1c8','#fbe5be','#f5d4a0','#d58863']
  palette.forEach((v,i)=>ramp.addColorStop([0,.27,.68,1][i],v))
  c.fillStyle=ramp;c.fillRect(0,0,w,h)
  const gold='#efb457',ink=night?'#ffe4a3':'#943822'
  function wash(y,deep,col,amp=1){
   c.beginPath()
   for(let j=0;j<2;j++)for(let k=0;k<=384;k++){
    const x=j?w-4*k:4*k,a=tau*x/w
    c.lineTo(x,y+j*deep+amp*(Math.sin(4*a)+.4*Math.sin(13*a+j)+.21*Math.sin(42*a)))
   }
   c.fillStyle=col;c.fill()
  }
  // Exposed foot and pooled pigment, with a single warm line at the lip.
  wash(0,44,'#ffebc5')
  wash(42,17,gold,.65)
  wash(46,5,'#fff0ad',.55)
  wash(60,7,night?'#161c43':'#af4b30')
  wash(387,76,night?'#192b55':'#be5838',7)
  wash(384,6,gold,7)
  wash(446,65,'#a95032',2)
  wash(450,8,'#da8255',2)
  c.fillStyle=night?'#1f325b':'#b95135'
  c.fillRect(0,515,w,h-515)
  for(const x of [266,1248]){
   c.fillStyle=gold;c.fillRect(x,520,26,184)
   c.fillStyle='#ffde94';c.fillRect(x+34,520,7,184)
  }
  const glyph=new Path2D(letters[index])
  for(const x of [0,w/2,w]){
   c.save()
   c.translate(x,222)
   c.transform(1.05,-.027,-.035,1,0,0)
   c.fillStyle=ink
   c.fill(glyph)
   c.fillStyle=night?'#ffc664':'#d58732'
   starPath(c,night?100:129,-57,16)
   starPath(c,night?-98:-125,49,10)
   c.restore()
  }
  c.lineCap='round'
  for(let i=0;i<1750;i++){
   const x=random()*w,y=random()*h
   c.strokeStyle=random()<.52?'#fff3c815':'#481d4110'
   c.lineWidth=.8+3*random()
   c.beginPath();c.moveTo(x,y)
   c.lineTo(x+8+random()*54,y-4+random()*11);c.stroke()
  }
  for(let i=0;i<550;i++){
   c.fillStyle=random()>.36?'#46173555':'#fff4bf88'
   c.beginPath();c.arc(random()*w,random()*h,.45+1.9*random()**3,0,tau);c.fill()
  }
 })
 map.flipY=false
 map.anisotropy=4
 return map
}
