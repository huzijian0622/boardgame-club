import {shared} from '../worker/shared.js'
import assert from 'node:assert/strict'
import {library} from '../src/data.js'
let row
const store={async read(){return row},async save(r,next){if((row?.rev||0)!==r)return false;row=next;return true}}
const call=(uid,action)=>shared(store,{uid},{action})
assert.ok((await shared(store,{uid:'a',isAnonymous:true})).error)
const gid='g0'
await call('b',{type:'sub',gid,on:true})
const e=(await call('a',{type:'create',gid,start:Date.now()+3600000,cap:3,duration:60,place:'游戏室',note:''})).events[0]
assert.equal((await call('b')).me.notes.length,1)
assert.deepEqual((await call('a')).me.subs,[])
await call('fourth',{type:'join',id:e.id})
const join={type:'join',id:e.id}
const results=await Promise.all(['b','c'].map(u=>call(u,join)))
assert.deepEqual(results.map(r=>r.events[0].index).sort(),[2,3])
assert.ok((await call('b',join)).error)
assert.ok((await call('b',{...join,type:'cancel',uid:'a'})).error)
await call('b',{...join,type:'leave'})
assert.equal((await call('c')).events[0].index,2)
assert.match((await call('c')).me.notes[0].text,/候补成功/)
await call('c',{type:'profile',name:'南风',av:5})
assert.deepEqual((await call('a')).events[0].players[2],{name:'南风',av:5})
assert.equal((await call('a',{...join,type:'cancel'})).events.length,0)
console.log('Shared roster checks passed')
// A legacy catalog with and without a user-added copy of 狼人杀.
const firstTwelve=library.slice(0,2).concat(Array.from({length:10},(_,i)=>({id:'g'+(i+2),name:'原桌游'+i})))
{
 const custom={...library.find(g=>g.id==='g13'),id:'local-wolf',max:10,art:'/1.webp'}
 const before={
  games:[custom,...firstTwelve],
  members:{host:{name:'社长',av:2,subs:[custom.id],notes:[]}},
  events:[{id:'prior',gid:custom.id,players:['host'],start:Date.now()+3600000,cap:10,duration:45}],
  owner:'host'
 }
 let saved={rev:8,payload:JSON.stringify(before)}
 const db={async read(){return saved},async save(r,v){if(saved.rev!==r)return false;saved=v;return true}}
 const read=revision=>shared(db,{uid:'host'},{revision})
 const [one,two]=await Promise.all([read(8),read(8)])
 assert.equal(saved.rev,9)
 for(const value of [one,two]){
  assert.equal(value.games.length,library.length)
  assert.deepEqual(value.games.filter(g=>g.name==='狼人杀'),[custom])
  assert.equal(value.games.filter(g=>g.name==='猎巫镇').length,1)
 }
 const updated=JSON.parse(saved.payload)
 for(const field of ['members','events','owner'])assert.deepEqual(updated[field],before[field])
 assert.deepEqual(await read(9),{unchanged:true})
 assert.equal(saved.rev,9)
}
{
 // All additions must support subscriptions and bookings, including pending titles.
 let saved={rev:1,payload:JSON.stringify({games:firstTwelve,events:[],owner:null,members:{}})}
 const db={async read(){return saved},async save(r,v){if(saved.rev!==r)return false;saved=v;return true}}
 const run=(uid,action)=>shared(db,{uid},{action})
 for(const [gid,cap] of [['g12',8],['g13',12],['g14',4],['g15',5],['g16',6]]){
  const sub=await run('reader',{type:'sub',gid,on:true})
  assert.ok(sub.me.subs.includes(gid))
  const event=(await run('host',{type:'create',gid,start:Date.now()+cap*3600000,cap,duration:45,place:'测试室',note:''})).events[0]
  const join=await run('reader',{type:'join',id:event.id})
  assert.ok(join.me.notes.some(note=>note.eid===event.id))
  assert.equal(join.events.find(e=>e.id===event.id).index,1)
 }
 assert.equal((await run('reader')).games.length,library.length)
}
await import('./library-test.mjs')
console.log('旧仓库升级、并发去重、订阅通知和预约测试通过')
// The real bundled Node function must reject client-supplied identity, even on a fresh instance.
process.env.TCB_ENV='test'
const {main}=await import('../.function/index.js')
assert.equal((await main({uid:'a',user:{uid:'a'}})).code,'AUTH_MISSING')
assert.equal((await main({},{environment:JSON.stringify({TCB_UUID:'a',TCB_ISANONYMOUS_USER:'true'})})).code,'AUTH_GUEST')
if(!process.env.CLOUDBASE_APIKEY&&!process.env.SCF_NAMESPACE)
 assert.equal((await main({},{environment:JSON.stringify({TCB_UUID:'a'})})).code,'DB_CONFIG')
console.log('Function identity & runtime checks passed')
const {memberIdentity}=await import('../worker/identity.js')
const profile=body=>({getUserInfo:async()=>body})
const expired={getUserInfo:async()=>{throw {error:'unauthenticated'}}}
assert.deepEqual(await memberIdentity('test',profile({sub:'verified',email:'test@example.com'})),{uid:'verified',admin:false})
assert.equal(await memberIdentity('test',profile({sub:'guest'})),null)
assert.equal(await memberIdentity('test',expired),null)
assert.equal(await memberIdentity('test',profile({sub:'guest',email:'test@example.com',email_verified:false})),null)
assert.deepEqual(await memberIdentity('test',profile({data:{sub:'member',email:'test@example.com'}})),{uid:'member',admin:false})
assert.equal(await memberIdentity('test',profile({email:'test@example.com'}),reason=>reason),'AUTH_UID')
assert.equal(await memberIdentity('test',expired,reason=>reason),'AUTH_EXPIRED')
console.log('Identity fallback checks passed')
await import('./rc-test.mjs')
await import('./wechat-test.mjs')
await import('./mini-email-test.mjs')
await import('./wechat-http-test.mjs')
await import('./mini-club-test.mjs')
await import('./review-test.mjs')
process.exit(0)
