import {createHash} from 'node:crypto'
import {library,cats,levels,prizes,hero} from '../src/data.js'
import {spirits,ranks} from '../src/spirits.js'

// Only public content. No accounts, game sessions, bindings or executable code.
const media=typeof __CLUB_ART__==='undefined'?{}:__CLUB_ART__
const covers=library.map(({art,en,name})=>({art,label:en.split(':')[0]||name}))
// 3.1.1 uses a fixed 14-slot decorative wall. Only pad its art palette,
// never the game list. New clients limit the picker to coverCount entries.
const wall=Array.from({length:Math.max(14,covers.length)},(_,i)=>covers[i%covers.length])
const content={schema:1,hero,cats,levels,prizes,spirits,ranks,covers:wall,coverCount:covers.length,media}
const version=createHash('sha256').update(JSON.stringify([content,library])).digest('hex').slice(0,12)
export const catalog={...content,version}
