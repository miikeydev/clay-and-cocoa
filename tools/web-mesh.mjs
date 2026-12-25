// Keep the full Blender export for editing. The web edition uses procedural
// lettering, so it only needs the original geometry, UVs and shape keys.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const original=readFileSync('public/cups.glb')
const end=20+original.readUInt32LE(12)
const doc=JSON.parse(original.toString('utf8',20,end))
const bin=original.subarray(end+8)
const imageViews=new Set(doc.images.map(i=>i.bufferView))
delete doc.images
delete doc.textures
delete doc.samplers
delete doc.materials
for(const mesh of doc.meshes)for(const p of mesh.primitives)delete p.material
const views=[],index=[],chunks=[]
let offset=0
for(const [id,v] of doc.bufferViews.entries()){
 if(imageViews.has(id))continue
 index[id]=views.length
 views.push({...v,byteOffset:offset})
 const start=v.byteOffset||0,pad=(4-v.byteLength%4)%4
 chunks.push(bin.subarray(start,start+v.byteLength),Buffer.alloc(pad))
 offset+=v.byteLength+pad
}
for(const a of doc.accessors){
 const old=doc.bufferViews[a.bufferView]
 const start=old.byteOffset||0
 assert.ok(bin.subarray(start,start+old.byteLength).equals(chunks[2*index[a.bufferView]]))
 a.bufferView=index[a.bufferView]
}
doc.bufferViews=views
doc.buffers[0].byteLength=offset
const json=Buffer.from(JSON.stringify(doc))
const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
const header=Buffer.from(original.subarray(0,20))
header.writeUInt32LE(28+padded.length+offset,8)
header.writeUInt32LE(padded.length,12)
const binary=Buffer.from(original.subarray(end,end+8))
binary.writeUInt32LE(offset,0)
const out=Buffer.concat([header,padded,binary,...chunks])
const {scene}=await new GLTFLoader().parseAsync(out.buffer.slice(out.byteOffset,out.byteOffset+out.length),'')
for(const suffix of ['L','R']){
 const cup=scene.getObjectByName('Cup'+suffix)
 assert.deepEqual(cup.morphTargetDictionary,{Ball:0,Bowl:1})
 assert.ok(scene.getObjectByName('Handle'+suffix).geometry.attributes.uv)
}
writeFileSync('public/wheel.glb',out)
console.log('Verified all Blender accessors. Bytes:',original.length,'->',out.length)
