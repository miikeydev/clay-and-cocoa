import {duration} from './timing.js'
import {privateVenue,calendarText} from './appointment.js'

export const revealTime=duration+2.5

export function makeLetter(){
 const get=id=>document.getElementById(id)
 const holder=get('keepsake'),envelope=get('envelope'),card=get('letter')
 const close=get('foldLetter'),details=get('showDetails'),back=get('backLetter')
 const address=privateVenue(location.hash)
 if(address){
  get('venue').textContent=address
  get('venue').hidden=false
  history.replaceState(null,'',location.pathname+location.search)
 }
 const ics=new Blob([calendarText(address)],{type:'text/calendar;charset=utf-8'})
 get('calendar').href=URL.createObjectURL(ics)
 let delivered=false,privateFirst=!!address
 function showPage(practical){
  get('dedication').hidden=practical
  get('practical').hidden=!practical
  card.setAttribute('aria-labelledby',practical?'meetingTitle':'giftTitle')
  card.scrollTop=0
 }
 function open(practical=false){
  envelope.hidden=true
  envelope.setAttribute('aria-expanded','true')
  card.hidden=false
  showPage(practical)
  document.body.classList.add('letter-open')
  close.focus({preventScroll:true})
 }
 function fold(focus=false){
  document.body.classList.remove('letter-open')
  card.hidden=true
  envelope.hidden=false
  envelope.setAttribute('aria-expanded','false')
  if(focus)envelope.focus({preventScroll:true})
 }
 envelope.onclick=()=>open()
 close.onclick=()=>fold(true)
 details.onclick=()=>{showPage(true);close.focus({preventScroll:true})}
 back.onclick=()=>{showPage(false);details.focus({preventScroll:true})}
 holder.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!card.hidden){e.preventDefault();fold(true)}
 })
 holder.addEventListener('beforexrselect',e=>e.preventDefault())
 function reset(){
  fold()
  holder.hidden=true
  delivered=false
 }
 function update(seconds){
  if(delivered||seconds<revealTime)return
  holder.hidden=false
  delivered=true
  if(privateFirst){privateFirst=false;open(true)}
 }
 return {update,reset,mount(parent){parent.append(holder)}}
}
