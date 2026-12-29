import assert from 'node:assert/strict'
import {handle} from '../worker/rooms.js'
import {draft,makeInvite,scanURL,isRoom,entryKey,displayName,validName} from '../src/invite.js'
import {getCode} from '../worker/wxacode.js'
let db={rev:0,rooms:[]},now=Date.now()
const store={
 async read(){return structuredClone(db)},
 async save(rev,rooms){if(db.rev!==rev)return false;db={rev:rev+1,rooms};return true}
}
const invoke=input=>handle(store,input,async()=>({image:'test'}),()=>now)
const card=makeInvite(draft(undefined,now),now)
const ticket=async()=>(await invoke({op:'ticket'})).secret
const [owner,a,b,c,d]=await Promise.all(Array.from({length:5},ticket))
const create={op:'create',secret:owner,name:'发起者',token:card.token}
const {key}=await invoke(create)
assert(isRoom(key))
assert.equal((await invoke(create)).key,key)
assert.equal((await invoke({...create,secret:d,name:'55555555'})).code,'NAME')
const request=(op,secret,name)=>invoke({op,key,secret,name})
assert.equal((await request('join',a,'小满')).seats.length,2)
assert.equal((await request('join',a,'新名字')).seats.length,2)
assert.equal((await request('join',b,'小满')).code,'DUPLICATE')
assert.equal((await request('join',b,'阿白')).seats.length,3)
assert.equal((await request('rename',d,'坏')).code,'NOT_JOINED')
assert.equal((await request('rename',a,'阿白')).code,'DUPLICATE')
assert.equal((await request('rename',a,'小胡')).seats[1].name,'小胡')
assert.equal((await request('rename',b,'1234567890')).code,'NAME')
assert.equal((await request('rename',a,'<img>')).code,'NAME')
const race=await Promise.all([request('join',c,'大橙'),request('join',d,'小橙')])
assert.deepEqual(race.map(x=>x.code||'OK').sort(),['FULL','OK'])
const open=await request('read')
assert.equal(open.seats.length,4)
assert(!JSON.stringify(open).includes(a)&&!JSON.stringify(open).includes('proof'))
assert(open.seats.every(s=>!s.mine))
assert.equal((await request('cancel',c)).code,'HOST')
assert.equal((await request('leave',owner)).code,'HOST')
await request('leave',a)
assert.equal((await request('read')).seats.length,3)
assert(!JSON.stringify(db).includes('小胡'))
assert.equal((await request('join',a,'小胡')).seats.length,4)
assert.equal((await request('cancel',owner)).seats.length,0)
assert.equal((await request('join',c,'小胡')).code,'CLOSED')
const second=await invoke({...create,secret:d,name:'过期名字'})
assert.notEqual(second.key,key)
now=card.start
assert.equal((await invoke({op:'read',key:second.key})).closed,true)
assert(!JSON.stringify(db).includes('过期名字'))
now=card.end
assert.equal((await request('read')).code,'MISSING')
assert.equal(db.rooms.length,0)
assert(validName(displayName()))
for(const q of [{i:key},{q:scanURL(key)},{q:encodeURIComponent(scanURL(key))},{scene:encodeURIComponent(key)}])assert.equal(entryKey(q),key)
for(const q of [{q:'%zz'},{q:'https://example.org/?i='+key},{scene:key,i:key},{q:scanURL(key)+'&foo=bar'}])assert(!isRoom(entryKey(q)))
const orig=globalThis.fetch
process.env.WECHAT_APP_SECRET='mock'
let issued=0
globalThis.fetch=async(url,opts)=>{
 const body=JSON.parse(opts.body)
 if(url.includes('stable_token'))return Response.json({access_token:'mock',expires_in:7200})
 assert.equal(body.scene,key)
 assert.equal(body.page,'pages/club/index')
 assert.equal(body.env_version,issued++?'release':'trial')
 assert.equal(body.check_path,issued===2)
 return new Response(Buffer.from([255,216,255,224]))
}
try{
 for(const mode of ['trial','release']){
  process.env.WECHAT_CODE_VERSION=mode
  assert.equal((await getCode(key)).version,mode)
  assert.match((await getCode(key)).image,/^data:image\/jpeg/)
 }
 assert.equal(issued,2)
}finally{globalThis.fetch=orig;delete process.env.WECHAT_APP_SECRET}
console.log('PASS concurrency, duplicate taps, nickname privacy, ownership, expiry, code modes, QR entry')
