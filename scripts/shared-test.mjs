import {shared} from '../worker/shared.js'
import assert from 'node:assert/strict'
import {library} from '../src/data.js'
let row
const store={async read(){return row},async save(r,next){if((row?.rev||0)!==r)return false;row=next;return true}}
const call=(uid,action)=>shared(store,{uid},{action})
assert.ok((await shared(store,{uid:'a',isAnonymous:true})).error)
const gid=library.find(g=>g.min<=2&&g.max>=2).id
await call('b',{type:'sub',gid,on:true})
const e=(await call('a',{type:'create',gid,start:Date.now()+3600000,cap:2,duration:60,place:'游戏室',note:''})).events[0]
assert.equal((await call('b')).me.notes.length,1)
assert.deepEqual((await call('a')).me.subs,[])
const join={type:'join',id:e.id}
const results=await Promise.all(['b','c'].map(u=>call(u,join)))
assert.deepEqual(results.map(r=>r.events[0].index).sort(),[1,2])
assert.ok((await call('b',join)).error)
assert.ok((await call('b',{...join,type:'cancel',uid:'a'})).error)
await call('b',{...join,type:'leave'})
assert.equal((await call('c')).events[0].index,1)
assert.match((await call('c')).me.notes[0].text,/候补成功/)
await call('c',{type:'profile',name:'南风',av:5})
assert.deepEqual((await call('a')).events[0].players[1],{name:'南风',av:5})
assert.equal((await call('a',{...join,type:'cancel'})).events.length,0)
console.log('Shared roster checks passed')
// The real bundled Node function must reject client-supplied identity, even on a fresh instance.
process.env.TCB_ENV='test'
const {main}=await import('../.function/index.js')
assert.equal((await main({uid:'a',user:{uid:'a'}})).code,'AUTH_MISSING')
assert.equal((await main({},{environment:JSON.stringify({TCB_UUID:'a',TCB_ISANONYMOUS_USER:'true'})})).code,'AUTH_GUEST')
if(!process.env.CLOUDBASE_APIKEY&&!process.env.SCF_NAMESPACE)
 assert.equal((await main({},{environment:JSON.stringify({TCB_UUID:'a'})})).code,'DB_CONFIG')
console.log('Function identity & runtime checks passed')
const {memberId}=await import('../worker/identity.js')
const profile=body=>async()=>Response.json(body)
assert.equal(await memberId('test','test',profile({sub:'verified',email:'test@example.com'})),'verified')
assert.equal(await memberId('test','test',profile({sub:'guest'})),null)
assert.equal(await memberId('test','test',async()=>new Response(null,{status:401})),null)
assert.equal(await memberId('test','test',profile({sub:'guest',email:'test@example.com',email_verified:false})),null)
assert.equal(await memberId('test','test',profile({data:{sub:'member',email:'test@example.com'}})),'member')
assert.equal(await memberId('test','test',profile({email:'test@example.com'}),reason=>reason),'AUTH_UID')
assert.equal(await memberId('test','test',async()=>new Response(null,{status:401}),reason=>reason),'AUTH_EXPIRED')
console.log('Identity fallback checks passed')
process.exit(0)
