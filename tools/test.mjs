import {inBrowser} from './browser.mjs'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('test-output',{recursive:true})
await inBrowser(async(page,base)=>{
 const url=process.argv[2]||base+'docs/'
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.setDefaultTimeout(60000)
 await page.goto(url+'?preview=1')
 await page.waitForSelector('#again:visible')
 await page.waitForTimeout(1000)
 await page.screenshot({path:'test-output/preview.png'})
 await page.click('#again')
 console.log('preview and replay OK')
 await page.addInitScript(()=>{
  navigator.mediaDevices.getUserMedia=async()=>{
   const image=new Image()
   image.src='./target.png'
   await image.decode()
   const c=document.createElement('canvas'),p=c.getContext('2d')
   c.width=640;c.height=480
   function paint(){
    p.fillStyle='#777';p.fillRect(0,0,640,480)
    if(!window.hideCard)p.drawImage(image,51,50,538,379)
   }
   setInterval(paint,50);paint()
   return c.captureStream(20)
  }
 })
 await page.goto(url)
 await page.click('#start')
 await page.waitForSelector('#intro',{state:'hidden'})
 await page.waitForSelector('#scan',{state:'hidden'})
 await page.waitForTimeout(1800)
 await page.screenshot({path:'test-output/tracking.png'})
 console.log('tracked')
 await page.evaluate(()=>window.hideCard=true)
 await page.waitForSelector('#scan:visible')
 await page.evaluate(()=>window.hideCard=false)
 await page.waitForSelector('#scan',{state:'hidden'})
 console.log('lost and reacquired')
 assert.deepEqual(errors,[])
})

