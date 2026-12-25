import {readFileSync,writeFileSync} from 'node:fs'
import {privateVenue} from '../src/appointment.js'
const local=readFileSync('private/Atelier.ics','utf8').replace(/\r?\n /g,'')
const address=local.match(/^LOCATION:(.+)$/m)?.[1].replaceAll('\\,',',').replace(/, France$/,'')
const url=new URL('https://miikeydev.github.io/clay-and-cocoa/?preview=1&profile=1')
url.hash=new URLSearchParams({lieu:address}).toString()
if(!address||privateVenue(url.hash)!==address)throw Error('Adresse manquante ou non reconnue')
writeFileSync('private/Lien-prive.txt',url.href+'\n')
console.log('Lien local prêt dans private/Lien-prive.txt')
