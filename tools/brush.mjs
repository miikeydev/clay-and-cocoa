// Periodic atlas. Bake the nearest stroke once, rather than evaluating
// every neighbouring cell for every fragment on a phone.
import {PNG} from 'pngjs'
import {writeFile} from 'node:fs/promises'
import {generator} from '../src/helpers.js'
const random=generator(511)
const size=256,n=24
const png=new PNG({width:size,height:size})
const cells=Array.from({length:n*n},()=>[random(),random(),random(),random(),random()])
for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 let x=i*n/size,y=j*n/size
 const a=Math.sin(6*Math.PI*y/n)*.18
 x+=a+.04*Math.sin(20*Math.PI*y/n)
 y+=.15*Math.sin(10*Math.PI*x/n)
 let min=10,winner
 for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
  const u=Math.floor(x)+a,v=Math.floor(y)+b
  const p=cells[(v+n)%n*n+(u+n)%n]
  const d=(x-u-p[0])**2+(y-v-p[1])**2
  if(d<min){min=d;winner=p}
 }
 const k=4*(i+size*j)
 for(let c=0;c<3;c++)png.data[k+c]=Math.round(255*winner[c+2])
 png.data[k+3]=255
}
await writeFile('src/strokes.png',PNG.sync.write(png))
