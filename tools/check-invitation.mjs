import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {calendarText,privateVenue} from '../src/appointment.js'
import {makeLetter,revealTime} from '../src/letter.js'
import {duration} from '../src/timing.js'
import {offerTable} from '../src/xr-table.js'

const page=readFileSync('index.html','utf8')
assert.ok(page.indexOf('id="tableMode"')<page.indexOf('id="start"'))
const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
assert.equal(ids.length,new Set(ids).size)
assert.equal(revealTime-duration,2.5)
const paris=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'})
const sample='1 rue Exemple, 75001 Paris'
assert.equal(privateVenue('#lieu=invalid'),'')
assert.equal(privateVenue('#lieu=1+Rue+Test%0D%0A,++75001+Paris'),'')
for(const where of ['',sample]){
 const cal=calendarText(where)
 assert.ok(cal.split('\r\n').every(s=>Buffer.byteLength(s)<=75))
 assert.ok(cal.includes(where?'LOCATION:1 rue Exemple\\, 75001 Paris':'LOCATION:Paris\r\n'))
 for(const [key,hour] of [['DTSTART','14:00'],['DTEND','16:30']]){
  const raw=cal.match(new RegExp(key+':(\\d{8})T(\\d{2})(\\d{2})00Z'))
  assert.equal(raw[1],'20270116')
  assert.equal(paris.format(new Date('2027-01-16T'+raw[2]+':'+raw[3]+':00Z')),hour)
 }
}
// Minimal non-rendering event harness. No camera, browser or GPU.
for(const supported of [false,true])for(const personal of [false,true]){
 const nodes=new Map(ids.map(id=>[id,{
  hidden:true,disabled:false,lastChild:{},focus(){},addEventListener(){},
  append(child){child.parent=this},setAttribute(name,value){this[name]=value}
 }]))
 const get=id=>nodes.get(id)
 globalThis.document={getElementById:get,body:{classList:{add(){},remove(){}}}}
 globalThis.location={search:'',pathname:'/',hash:personal?'#lieu='+encodeURIComponent(sample):''}
 globalThis.history={replaceState(_s,_t,path){assert.equal(path,'/')}}
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{xr:{isSessionSupported:async()=>supported}}})
 const letter=makeLetter()
 await offerTable(letter)
 assert.equal(get('tableMode').hidden,!supported)
 if(supported){
  letter.mount(get('xrOverlay'))
  assert.equal(get('keepsake').parent,get('xrOverlay'))
 }
 letter.update(duration)
 assert.ok(get('keepsake').hidden)
 letter.update(24)
 assert.ok(!get('keepsake').hidden)
 assert.equal(get('letter').hidden,!personal)
 if(!personal)get('envelope').onclick()
 assert.ok(!get('letter').hidden)
 get('showDetails').onclick()
 assert.equal(get('venue').hidden,!personal)
 assert.ok(!get('practical').hidden)
 get('backLetter').onclick()
 assert.ok(!get('dedication').hidden)
 get('foldLetter').onclick()
 assert.ok(get('letter').hidden&&!get('envelope').hidden)
 letter.reset()
 assert.ok(get('keepsake').hidden)
 letter.update(25)
 assert.ok(!get('keepsake').hidden&&!get('envelope').hidden)
 URL.revokeObjectURL(get('calendar').href)
}
console.log('Table priority, reveal, open, practical details, close, replay and Paris calendar OK')
