import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {library} from '../src/data.js'
const files=new Set([
 ...library.map(g=>g.art), ...['die','ace','meeple','pawn','coin','chip'].map(k=>'/intro-'+k+'.webp'),
 '/tumble.webp','/logo.svg'
])
export const versions=Object.fromEntries([...files].map(path=>{
 if(!/^\/[A-Za-z0-9_-]+\.(webp|svg)$/.test(path))throw Error('不支持的美术资源路径 '+path)
 return [path,createHash('sha256').update(readFileSync('public'+path)).digest('hex').slice(0,16)]
}))
