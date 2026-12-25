import QRCode from 'qrcode'
import {mkdir} from 'node:fs/promises'
await mkdir('print',{recursive:true})
const url = 'https://miikeydev.github.io/clay-and-cocoa/'
for (const ext of ['png','svg']) await QRCode.toFile('print/qr.'+ext,url,{margin:4,scale:32,errorCorrectionLevel:'Q',color:{dark:'#142234',light:'#ffffff'}})
console.log(url)
