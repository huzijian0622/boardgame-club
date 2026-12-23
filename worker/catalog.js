import {createHash} from 'node:crypto'
import {library,cats,levels,prizes,hero} from '../src/data.js'
import {spirits,ranks} from '../src/spirits.js'

// Only public content. No accounts, game sessions, bindings or executable code.
const media=typeof __CLUB_ART__==='undefined'?{}:__CLUB_ART__
const covers=library.map(({art,en})=>({art,label:en.split(':')[0]}))
const content={schema:1,hero,cats,levels,prizes,spirits,ranks,covers,media}
const version=createHash('sha256').update(JSON.stringify([content,library])).digest('hex').slice(0,12)
export const catalog={...content,version}
