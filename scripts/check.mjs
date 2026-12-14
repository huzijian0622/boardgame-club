import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {library} from '../src/data.js'
import {guest} from '../src/guest.js'
const html=readFileSync('dist/index.html','utf8')
assert.match(html,/桌游社/)
for(const path of [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(m=>m[1]).concat(library.map(g=>g.art))){
 assert.ok(statSync('dist'+path.split('?')[0]).size>0,path)
}
for(const piece of ['ace','chip','coin','meeple','pawn']){
 assert.ok(statSync('dist/intro-'+piece+'.webp').size>0,piece)
}
const id=guest().events[0].id
assert.ok(guest({type:'join',id}).events[0].index>=0)
assert.equal(guest({type:'leave',id}).events[0].index,-1)
console.log('入口、游戏资源、模拟预约和退出检查通过')
