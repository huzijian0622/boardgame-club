// Single list for the native fallback bundle and the CloudBase catalog.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {library} from '../src/data.js'
import {spirits} from '../src/spirits.js'

const basic=[
 ...library.slice(0,14).map(g=>g.art), ...Array.from({length:12},(_,i)=>'/av'+i+'.svg'),
 ...['die','ace','meeple','pawn','coin','chip'].map(k=>'/intro-'+k+'.webp'),
 '/tumble.webp','/logo.svg','/night-spirits.webp','/nailong-christmas.webp'
]
// Future additions are delivered over HTTPS, keeping the main package small.
const files=new Set([...basic,...library.map(g=>g.art),...spirits.map(s=>s.art).filter(Boolean)])
export const versions=Object.fromEntries([...files].map(path=>{
 if(!/^\/[A-Za-z0-9_-]+\.(webp|svg)$/.test(path))throw Error('不支持的美术资源路径 '+path)
 return [path,createHash('sha256').update(readFileSync('public'+path)).digest('hex').slice(0,16)]
}))
export const bundled=Object.fromEntries(basic.map(path=>[path,versions[path]]))
