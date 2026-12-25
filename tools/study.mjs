import {inBrowser} from './browser.mjs'
import {mkdir} from 'node:fs/promises'
await mkdir('test-output',{recursive:true})
await inBrowser(async(page,base)=>{
 page.setDefaultTimeout(12000)
 for(const t of process.argv.slice(2)){
  await page.goto(base+'?preview=1&t='+t)
  await page.waitForSelector('#again:visible')
  await page.waitForTimeout(300)
  await page.screenshot({path:'test-output/study-'+t+'.png'})
  console.log(t)
 }
})
