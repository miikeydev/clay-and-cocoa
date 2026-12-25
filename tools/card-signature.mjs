// Compact statistical reference for the printed illustration. Average
// brightness and red/blue contrast. No decoding of the QR is involved.
import {PNG} from 'pngjs'
import {readFileSync,writeFileSync} from 'node:fs'
const {data,width,height}=PNG.sync.read(readFileSync('public/target.png'))
const cols=12,rows=16,light=[],warm=[]
for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
 let sum=0,color=0,count=0
 for(let v=Math.floor(y*height/rows);v<(y+1)*height/rows;v++)
 for(let u=Math.floor(x*width/cols);u<(x+1)*width/cols;u++){
  const i=4*(u+width*v)
  sum+=(data[i]+2*data[i+1]+data[i+2])/4
  color+=data[i]-data[i+2]
  count++
 }
 light.push(Math.round(sum/count))
 warm.push(Math.round(color/count))
}
writeFileSync('src/card-signature.json',JSON.stringify({cols,rows,light,warm})+'\n')
