import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {library} from '../src/data.js'
import {spirits,christmasSpirit} from '../src/spirits.js'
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
const joined=guest({type:'join',id})
assert.ok(joined.events[0].index>=0)
assert.ok(statSync('dist/night-spirits.webp').size>0)
assert.ok(spirits.length>=7)
assert.equal(new Set(spirits.map(s=>s.id)).size,spirits.length)
assert.ok(statSync('dist'+christmasSpirit.art).size>0)
assert.equal(joined.me.wallet.balance,0)
assert.throws(()=>guest({type:'equip',id:spirits[0].id}),/先兑换/)
assert.equal(joined.me.special,undefined)
assert.equal(guest({type:'leave',id}).events[0].index,-1)
console.log('入口、游戏资源、模拟预约和退出检查通过')

await import('./web-session-test.mjs')
