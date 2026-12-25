import {chromium,webkit} from 'playwright-core'
import {createServer} from 'vite'
export async function inBrowser(fn) {
 const server=await createServer({server:{host:'127.0.0.1',port:5180},logLevel:'error'})
 await server.listen()
 let browser
 try{
  browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({channel:process.env.BROWSER || 'chrome',args:['--enable-unsafe-swiftshader','--enable-webgl']})
  const page=await browser.newPage({viewport:{width:1080,height:840}})
  page.on('pageerror',e=>console.error('Page:',e.message))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,350))})
  await fn(page,server.resolvedUrls.local[0])
 }finally{await browser?.close();await server.close()}
}
