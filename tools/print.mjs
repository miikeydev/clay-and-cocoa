import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
const dir='print/'+(process.argv[2]||'Toits')
const svg=await readFile(dir+'/Paris.svg','utf8')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const marks='<svg width="73mm" height="98mm" viewBox="0 0 73 98" style="position:absolute;left:-5mm;top:-5mm"><path d="M0 5H4 M5 0V4 M68 0V4 M69 5H73 M0 93H4 M5 94V98 M68 94V98 M69 93H73" stroke="#363651" stroke-width=".14"/></svg>'
 await page.setContent('<!doctype html><meta charset="utf-8"><title>Paris · Essai 63 × 88 mm</title><style>@page{size:A4;margin:0}body{margin:0}main{position:absolute;left:73.5mm;top:56mm;width:63mm;height:88mm}aside{font:10pt Arial;color:#343447;position:absolute;top:157mm;left:0;width:210mm;text-align:center;line-height:1.55}span{display:block;width:50mm;height:2mm;border:solid #343447;border-width:0 .2mm .2mm;margin:7mm auto 1mm}</style><main>'+svg+marks+'</main><aside>Épreuve de composition · 63 × 88 mm<br>Imprimer à 100 % sur A4, sans ajustement.<span></span>50 mm</aside>')
 await page.pdf({path:dir+'/Paris-A4.pdf',preferCSSPageSize:true,printBackground:true})
}finally{await browser.close()}
