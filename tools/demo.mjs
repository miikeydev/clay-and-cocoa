import {inBrowser} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
await inBrowser(async page=>{
const result=await page.evaluate(()=>{
 const c=document.createElement('canvas'),p=c.getContext('2d')
 c.width=1050;c.height=740
 let seed=43
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 function disk(x,y,a,col){p.beginPath();p.arc(x,y,a,0,7);p.fillStyle=col;p.fill()}
 p.fillStyle='#192e45';p.fillRect(0,0,1050,740)
 for(let i=0;i<230;i++){
  const x=r()*1050,y=r()*420,s=r()**3*9+1
  disk(x,y,s*.45,'#ffdea6')
  if(s>6){p.fillRect(x-1,y-s,2,2*s);p.fillRect(x-s,y-1,2*s,2)}
 }
 disk(724,170,93,'#f9ba76');disk(691,146,84,'#192e45')
 for(const [j,col] of ['#f3d9b2','#c36a49','#834759','#3f5969','#132c3b'].entries()){
  p.beginPath();p.moveTo(0,740)
  for(let x=0;x<=1060;x+=10){
   const y=275+100*j+Math.cos(x/89+j*2)*56+48*Math.sin(x/135+j)+r()*25
   p.lineTo(x,y)
   if(j>1&&r()<.32){
    let h=r()*100+25
    for(let b=0;b<4;b++){
     p.lineTo(x-15+b*3,y-b*h/5)
     p.lineTo(x,y-(b+2)*h/5)
     p.lineTo(x+15-b*3,y-b*h/5)
    }
    p.lineTo(x,y)
   }
  }
  p.lineTo(1050,740);p.fillStyle=col;p.fill()
 }
 p.strokeStyle='#ffdea6';p.lineWidth=3;p.strokeRect(21,21,1008,698)
 p.fillStyle='#fff0cf';p.font='italic 64px Georgia';p.fillText('Clay & Cocoa',80,158)
 return c.toDataURL().split(',')[1]
})
await writeFile('public/target.png',Buffer.from(result,'base64'))
})
