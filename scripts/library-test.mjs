import assert from 'node:assert/strict'
import {shared} from '../worker/shared.js'
import {syncLibrary} from '../worker/library.js'
import {library,prizes,catalogVersion} from '../src/data.js'
import model from '../wechat/pages/club/model.js'

const names=['卡坦岛','阿瓦隆','猎巫镇','狼人杀','箱庭喵喵','富饶之城','我是大老板']
assert.deepEqual(library.map(g=>g.name),names)
assert.deepEqual(library.map(g=>g.id),['g0','g1','g12','g13','g14','g15','g16'])
assert.ok(prizes.every(p=>!p.gid||library.some(g=>g.id===p.gid)))
assert.deepEqual(library.filter(g=>g.pending).map(g=>g.name),['箱庭喵喵','富饶之城'])
const now=Date.now()
const member=name=>({name,av:0,notes:[],subs:[]})
const event=(id,gid,start)=>({id,gid,start,duration:60,cap:2,place:'桌游馆',players:['host','second','waitlist']})
const old={
 owner:'host',
 games:[...library.slice(0,4),...Array.from({length:10},(_,i)=>({id:'g'+(2+i),name:'下架'+i})),
  {id:'other',name:'临时录入'},{id:'city',name:'荣耀之城'}],
 members:{host:{...member('甲'),subs:['g0','g2','g13','g12','g1','city','g15'],wechatKey:'keep',
   wallet:{balance:20,redeemed:[{id:'g2',cost:120,at:now}],equipped:null}},
  second:member('乙'),waitlist:member('丙'),absent:member('丁')},
 events:[event('started','g2',now-1000),event('next','g2',now+100000),
  event('custom','other',now+200000),event('kept','g12',now+400000),event('alias','city',now+800000)]
}
const snapshot=structuredClone(old)
snapshot.events.push(event('boundary','g4',now))
assert.ok(syncLibrary(snapshot,now))
assert.equal(syncLibrary(snapshot,now),false)
assert.equal(snapshot.events.at(-1).archivedGame.name,'下架2')
let row={rev:9,payload:JSON.stringify(old)}
const db={read:async()=>row,async save(rev,value){
 if(row.rev!==rev)return false
 row=value
 return true
}}
const run=(uid,action)=>shared(db,{uid},{action})
const results=await Promise.all(['host','second','waitlist','absent'].map(uid=>run(uid)))
assert.equal(row.rev,10)
for(const [i,value] of results.entries()){
 assert.deepEqual(value.games.map(g=>g.name),names)
 assert.deepEqual(value.events.map(e=>e.id),['kept','alias'])
 assert.equal(value.events[1].gid,'g15')
 assert.equal(value.me.notes.filter(n=>n.text.includes('已取消')).length,i===3?0:2)
 if(i===3)assert.equal(value.history,undefined)
 else{
  assert.equal(value.history.length,1)
  assert.equal(value.history[0].archivedGame.name,'下架0')
  assert.equal(value.history[0].index,i)
 }
}
const state=JSON.parse(row.payload)
assert.equal(state.catalogVersion,catalogVersion)
assert.equal(state.members.host.wechatKey,'keep')
assert.deepEqual(results[0].me.subs,['g0','g13','g12','g1','g15'])
assert.equal(results[0].me.wallet.balance,20)
assert.equal(results[0].me.wallet.redeemed[0].name,'《下架0》奖品')
const mini=model.model(results[0])
assert.equal(mini.past[0].game.name,'下架0')
assert.equal(mini.events.length,2)
for(const search of ['荣耀之城','Citadels','富饶之城']){
 assert.deepEqual(model.filtered({...mini,tab:1,search,filters:model.defaults()}).results.map(g=>g.id),['g15'])
}
for(const action of [{type:'sub',gid:'g2',on:true},{type:'join',id:'next'},{type:'redeem',id:'g2'},
 {type:'create',gid:'g2',cap:3,start:now+8000000,place:'测试',duration:60},{type:'add',name:'荣耀之城'}]){
 assert.ok((await run('host',action)).error)
}
assert.equal(row.rev,10)
await run('host',{type:'add',name:'下次新增',category:1,min:2,max:4,minutes:60,level:0,desc:'',art:0})
assert.equal((await run('host')).games[0].name,'下次新增')
assert.equal(row.rev,11)
console.log('PASS catalog migration, seven titles, cancellations, history, alias and concurrent sync')
