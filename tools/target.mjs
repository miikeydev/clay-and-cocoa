import {inBrowser} from './browser.mjs'
import {writeFile,readFile} from 'node:fs/promises'
const input=process.argv[2]||'public/target.png'
const source=(await readFile(input)).toString('base64')
await inBrowser(async(page,url)=>{
 await page.goto(url+'tools/blank.html')
 const {mind,png,width,height,points}=await page.evaluate(async data=>{
  const {Compiler}=await import('/src/mindar/mindar-image.prod.js')
  const im=new Image()
  im.src='data:image/png;base64,'+data
  await im.decode()
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d')
  const width=canvas.width=im.width,height=canvas.height=im.height
  if(Math.abs(width/height-210/148)>.03)throw Error('Image A5 paysage attendue')
  ctx.drawImage(im,0,0)
  const c=new Compiler()
  const [target]=await c.compileImageTargets([canvas],()=>{})
  const bytes=new Uint8Array(c.exportData())
  let binary=''
  for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return {mind:btoa(binary),png:canvas.toDataURL().split(',')[1],width,height,points:target.trackingData?.map(t=>t.points?.length)}
 },source)
 await writeFile('public/target.png',Buffer.from(png,'base64'))
 await writeFile('public/targets.mind',Buffer.from(mind,'base64'))
 console.log({width,height,points,bytes:Buffer.from(mind,'base64').length})
})
