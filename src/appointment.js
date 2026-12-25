// Only the city is in the public build. A personal link can carry the
// street in its fragment. Never persist it in storage or add it to a query.
export function privateVenue(hash){
 const value=new URLSearchParams(hash.replace(/^#/,'')).get('lieu')||''
 return /^\d{1,4} [\p{L} .’'-]{2,64}, 750\d\d Paris$/u.test(value)?value:''
}

function fold(line){
 const encoder=new TextEncoder()
 let part='',text=''
 for(const ch of line){
  if(encoder.encode(part+ch).length>75){
   text+=part+'\r\n'
   part=' '
  }
  part+=ch
 }
 return text+part
}

export function calendarText(venue=''){
 const where=(venue||'Paris').replaceAll(',','\\,')
 // In January, Paris is one hour ahead of UTC. Both versions use the
 // same event UID so a calendar can recognise the full invitation.
 return [
  'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Un samedi a deux//FR',
  'CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:atelier-20270116-1300@miikeydev.github.io',
  'DTSTAMP:20261225T120000Z','DTSTART:20270116T130000Z','DTEND:20270116T153000Z',
  'SUMMARY:Atelier de céramique à deux','LOCATION:'+where,
  'DESCRIPTION:Modelage de notre service de petit-déjeuner.\\nTenue confortable pour modeler et nettoyer. Ongles courts et cheveux attachés. Apporter un tablier si possible.',
  'CLASS:PRIVATE','END:VEVENT','END:VCALENDAR'
 ].map(fold).join('\r\n')+'\r\n'
}
