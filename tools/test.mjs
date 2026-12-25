import {inBrowser} from './browser.mjs'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PNG} from 'pngjs'
import jsQR from 'jsqr'
const qr=PNG.sync.read(await readFile('print/Toits/QR.png'))
const decoded=jsQR(qr.data,qr.width,qr.height)
assert.equal(decoded?.data,'https://miikeydev.github.io/clay-and-cocoa/')
console.log('QR OK',decoded.data)
await mkdir('test-output',{recursive:true})
await inBrowser(async(page,base)=>{
 const study=process.argv[2]==='--card'
 const url=study?base:process.argv[2]||base+'docs/'
 if(study){
  for(const file of ['target.png','targets.mind'])await page.route('**/'+file+'*',r=>r.fulfill({path:'print/'+(process.argv[3]||'Toits')+'/'+file}))
 }
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.setDefaultTimeout(60000)
 await page.goto(url+'?preview=1&t=23')
 await page.waitForSelector('#again:visible')
 await page.waitForTimeout(1000)
 await page.screenshot({path:'test-output/preview.png'})
 await page.click('#again')
 await page.waitForFunction(()=>+document.querySelector('#stage').dataset.second<2)
 console.log('preview and replay OK')
 await page.setViewportSize({width:390,height:844})
 await page.goto(url+'?preview=1&t=23')
 await page.waitForSelector('#again:visible')
 await page.screenshot({path:'test-output/portrait.png'})
 await page.setViewportSize({width:960,height:720})
 if(!await page.evaluate(()=>!!navigator.mediaDevices && !!HTMLCanvasElement.prototype.captureStream)){
  await page.goto(url)
  await page.click('#start')
  await page.waitForFunction(()=>document.querySelector('#start').textContent==='Réessayer')
  console.log('Missing camera API fallback OK. Simulated tracking unavailable here.')
  assert.deepEqual(errors,[])
  return
 }
 await page.addInitScript(()=>{
  navigator.mediaDevices.getUserMedia=async()=>{
   const image=new Image()
   image.src='./target.png'
   await image.decode()
   const c=document.createElement('canvas'),p=c.getContext('2d')
   c.width=640;c.height=480
   function paint(){
    p.fillStyle='#777';p.fillRect(0,0,640,480)
    const scale=Math.min(538/image.width,390/image.height)
    const w=scale*image.width,h=scale*image.height
    if(!window.hideCard)p.drawImage(image,(640-w)/2,(480-h)/2,w,h)
   }
   setInterval(paint,50);paint()
   return c.captureStream(20)
  }
 })
 await page.goto(url)
 await page.click('#start')
 if(study){
  await page.waitForTimeout(5400)
  console.log(await page.evaluate(()=>[document.querySelector('#note').textContent,document.querySelector('video')?.readyState,performance.getEntriesByType('resource').map(e=>e.name.split('/').at(-1)).slice(-10)]))
  await page.screenshot({path:'test-output/ar-setup.png'})
 }
 await page.waitForSelector('#intro',{state:'hidden'})
 await page.waitForSelector('#scan',{state:'hidden'})
 await page.waitForFunction(()=>+document.querySelector('#stage').dataset.second>=4)
 await page.screenshot({path:'test-output/tracking.png'})
 console.log('tracked')
 await page.evaluate(()=>window.hideCard=true)
 const read=()=>page.locator('#stage').getAttribute('data-second')
 await page.waitForTimeout(1100)
 const before=Number(await read())
 await page.waitForTimeout(1100)
 assert.equal(Number(await read()),before)
 assert.equal(await page.locator('#scan').isVisible(),false)
 await page.evaluate(()=>window.hideCard=false)
 await page.waitForFunction(t=>Number(document.getElementById('stage').dataset.second)>t,before)
 console.log('playback resumed without scan overlay')
 await page.waitForSelector('#again:visible')
 await page.screenshot({path:'test-output/heart.png'})
 await page.click('#again')
 await page.waitForSelector('#again',{state:'hidden'})
 console.log('AR complete, replay OK')
 await page.addInitScript(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')}})
 await page.goto(url)
 await page.click('#start')
 await page.waitForFunction(()=>document.querySelector('#start').textContent==='Réessayer')
 await page.click('a')
 await page.waitForSelector('#again:visible')
 console.log('camera denial fallback OK')
 assert.deepEqual(errors,[])
})

