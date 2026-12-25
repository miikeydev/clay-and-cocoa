import {inBrowser} from './browser.mjs'
import {spawn} from 'node:child_process'
import {mkdir} from 'node:fs/promises'
import {once} from 'node:events'
await mkdir('test-output',{recursive:true})
await inBrowser(async(page,base)=>{
 await page.setViewportSize({width:1440,height:1080})
 await page.goto(base+'?preview=1&t=0')
 await page.waitForSelector('#again:visible')
 await page.evaluate(()=>{
  const canvas=document.createElement('canvas')
  canvas.width=1440;canvas.height=1080
  const p=canvas.getContext('2d')
  const g=p.createRadialGradient(720,630,0,720,630,960)
  g.addColorStop(0,'#525064');g.addColorStop(.55,'#1c3548');g.addColorStop(1,'#0d1d30')
  window.encode=t=>{
   p.fillStyle=g;p.fillRect(0,0,1440,1080)
   p.drawImage(window.frameAt(t),0,0)
   return canvas.toDataURL('image/jpeg',.97).split(',')[1]
  }
 })
 const proc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','-','-an','-vcodec','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','test-output/Clay-and-Cocoa.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const closed=once(proc,'close')
 try{
  for(let i=0;i<450;i++){
   const jpg=await page.evaluate(t=>window.encode(t),i/30)
   if(!proc.stdin.write(Buffer.from(jpg,'base64')))await once(proc.stdin,'drain')
   if(i%90===0)console.log(i)
  }
 }finally{proc.stdin.end()}
 const [code]=await closed
 if(code)throw Error('ffmpeg '+code)
})
