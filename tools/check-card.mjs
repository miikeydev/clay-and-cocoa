import {PNG} from 'pngjs'
import jsQR from 'jsqr'
import {readFile} from 'node:fs/promises'
import {QRCodeReader,BinaryBitmap,HybridBinarizer,RGBLuminanceSource} from '@zxing/library'
const url='https://miikeydev.github.io/clay-and-cocoa/'
for(const path of process.argv.slice(2)){
 const {data,width,height}=PNG.sync.read(await readFile(path))
 const luma=new Uint8ClampedArray(width*height)
 for(let i=0;i<luma.length;i++)luma[i]=(data[i*4]+data[i*4+1]*2+data[i*4+2])/4
 const bitmap=new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(luma,width,height)))
 let zxing
 try{zxing=new QRCodeReader().decode(bitmap).getText()}catch(e){console.log(e.message)}
 const other=jsQR(data,width,height)?.data
 console.log(path,width,height,'ZXing',zxing===url,'jsQR',other===url)
 if(![zxing,other].includes(url)) process.exitCode=1
}
