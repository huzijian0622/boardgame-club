import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {shared} from '../worker/shared.js'
import {wechatKey} from '../worker/wechat.js'
import {catalogVersion,library} from '../src/data.js'
const require=createRequire(import.meta.url)
const appId='wx0123456789abcdef'
const keys=[1,2].map(n=>wechatKey({WX_OPENID:'user'+n,WX_APPID:appId},appId))
assert.ok(keys[0]&&keys[0]!==keys[1])
assert.equal(wechatKey({WX_OPENID:'user1',WX_APPID:'wx9876543210abcdef'},appId),null)
assert.equal(wechatKey({WX_OPENID:'user1'},''),null)
assert.equal(wechatKey({WX_APPID:appId},appId),null)
const original={catalogVersion,games:library,members:{
 a:{av:2,name:'社员A',subs:['g13'],notes:[],wallet:{balance:60,redeemed:[],equipped:'star-fox'}},
 b:{av:5,name:'社员B',subs:[],notes:[]}
},events:[{id:'test',gid:'g0',start:Date.now()+1000000,players:['b'],cap:4,duration:120}]}
let row={rev:1,payload:JSON.stringify(original)}
let conflict
const store={async read(){return row},async save(rev,value){
 if(conflict){const step=conflict;conflict=null;await step()}
 if(row.rev!==rev)return false
 row=value;return true
}}
const web=(type,checkCode,uid='a')=>shared(store,{uid,canLink:true,admin:uid==='a'},{action:type?{type,checkCode}:undefined})
const wxCall=(action,i=0)=>shared(store,{miniKey:keys[i],admin:true},{action,admin:true,uid:'a'})
const claim=(code,i=0)=>wxCall({type:'wx.claim',code},i)
assert.equal((await wxCall()).status,'unbound')
assert.ok((await shared(store,{uid:'a'},{action:{type:'wx.begin'}})).error)
assert.ok((await claim('0000000000000000')).error)
const expired=await web('wx.begin')
const before=JSON.parse(row.payload)
before.members.a.wechatTicket.expires=Date.now()-1
row.payload=JSON.stringify(before)
assert.ok((await claim(expired.pairCode)).error)
const first=await web('wx.begin')
const start=await web('wx.begin')
assert.ok((await claim(first.pairCode)).error)
assert.ok(!row.payload.includes(start.pairCode))
assert.ok(!(await web()).pairCode)
assert.ok(!JSON.stringify(await web(null,null,'b')).includes(start.pairCode))
const both=await Promise.all([claim(start.pairCode),claim(start.pairCode,1)])
assert.equal(both.filter(x=>x.status==='pending').length,1)
const winner=both.findIndex(x=>x.status==='pending'),loser=1-winner
const pending=both[winner]
assert.equal((await wxCall(null,winner)).me,undefined)
assert.equal((await wxCall(null,loser)).status,'unbound')
assert.ok((await web('wx.confirm','wrong')).error)
assert.ok((await web('wx.confirm',pending.checkCode,'b')).error)
assert.equal((await web()).me.wechat.checkCode,pending.checkCode)
assert.equal((await web('wx.confirm',pending.checkCode)).me.wechat.status,'linked')
assert.ok((await web('wx.confirm',pending.checkCode)).error)
const mini=await wxCall(null,winner)
assert.equal(mini.me.wallet.balance,60)
assert.equal(mini.me.special,'star-fox')
assert.deepEqual(mini.me.subs,['g13'])
assert.equal(mini.me.admin,false)
assert.equal(mini.me.wechat,undefined)
assert.equal(mini.members,undefined)
assert.ok(!JSON.stringify(mini).includes(keys[winner]))
assert.ok((await wxCall({type:'grantRC',amount:40,target:'b',requestId:'x'},winner)).error)
assert.ok((await wxCall({type:'wx.unlink'},winner)).error)
assert.equal((await wxCall({type:'join',id:'test'},winner)).events[0].index,1)
assert.equal((await web()).events[0].index,1)
conflict=()=>web('wx.unlink')
assert.equal((await wxCall({type:'leave',id:'test'},winner)).status,'unbound')
assert.equal((await web()).events[0].index,1)
assert.equal((await web()).me.wallet.balance,60)
assert.deepEqual(Object.keys(JSON.parse(row.payload).members),['a','b'])
assert.ok((await claim(start.pairCode)).error)
assert.equal((await web()).me.wechat.status,'idle')
const {main}=require('../.function/index.js')
assert.equal((await main({channel:'wechat',WX_OPENID:'x',WX_APPID:appId,uid:'a',admin:true},{})).code,'WX_ORIGIN')
console.log('PASS binding expiry, replay, race, wrong identity, admin separation, cross-platform reservation, concurrent revocation')
assert.deepEqual(require('../wechat/catalog.js').library,library)
let page,app
globalThis.App=a=>{app=a}
globalThis.Page=p=>{page=p}
globalThis.getApp=()=>app
globalThis.wx={getAccountInfoSync:()=>({miniProgram:{appId:'test'}}),showToast(){},pageScrollTo(){},showModal(params){params.success({confirm:true})}}
require('../wechat/app.js')
const configured=require('../wechat/settings.js').appId
assert.equal(require('../wechat/project.config.json').appid,configured||'touristappid')
if(configured){
 app.onLaunch()
 assert.equal(app.mismatch,true)
 await assert.rejects(app.request(),/AppID/)
 // Simulate the exact AppID in the compiled function. No network or real data.
 let called=0
 const originalFetch=globalThis.fetch
 const previousKey=process.env.CLOUDBASE_APIKEY
 process.env.CLOUDBASE_APIKEY='test-only'
 globalThis.fetch=async(url,opts)=>{
  assert.ok(url.includes('/collections/boardclub_v2/documents?'))
  assert.equal(opts.method,'GET')
  called++
  return {ok:true,json:async()=>({list:[]})}
 }
 const login={channel:'wechat',action:{type:'wx.login'}}
 const runtime=id=>({environment:JSON.stringify({WX_APPID:id,WX_OPENID:'test-openid'})})
 assert.equal((await main(login,runtime('not-our-app'))).code,'WX_ORIGIN')
 assert.equal((await main({...login,memberProof:'denied'},runtime(configured))).code,'WX_ORIGIN')
 assert.equal(called,0)
 globalThis.wx.getAccountInfoSync=()=>({miniProgram:{appId:configured}})
 globalThis.wx.cloud={
  init(opts){assert.equal(opts.env,'insufficient-quail-d2c4637511257')},
  callFunction:async({data,name,config})=>{
   assert.equal(config.env,'insufficient-quail-d2c4637511257')
   assert.equal(name,'boardclubV2')
   assert.deepEqual(data,{...login,client:'club-v3'})
   return {result:await main(data,runtime(configured))}
  }
 }
 app.onLaunch()
 assert.equal((await app.request()).status,'unbound')
 assert.equal(called,1)
 const call=wx.cloud.callFunction
 wx.cloud.callFunction=async()=>{throw {errCode:-1,errMsg:'cloud.callFunction:fail Error: errCode: -123456 | permission denied private-value'}}
 await assert.rejects(app.request(),e=>e.message.includes('调用被拒绝')&&e.message.includes('-123456')&&!e.message.includes('private-value'))
 wx.cloud.callFunction=async()=>{throw {errCode:-1,errMsg:'timeout'}}
 await assert.rejects(app.request(),/超时/)
 wx.cloud.callFunction=async()=>({result:'{"status":"unbound"}'})
 assert.equal((await app.request()).status,'unbound')
 wx.cloud.callFunction=call
 const identity={WX_APPID:configured,WX_OPENID:'test-openid'}
 for(const context of [
  {environment:identity},{environ:identity},{environ:JSON.stringify(identity)},
  {environ:'WX_APPID='+configured+';WX_OPENID=test-openid'}
 ]){
  assert.deepEqual(await main(login,context),{status:'unbound'})
 }
 assert.equal(called,5)
 for(const context of [{environment:'invalid'},{environment:'{bad json'},{environment:{WX_APPID:configured}},{environment:[]}]){
  assert.equal((await main({...login,...identity,context:{environment:identity}},context)).code,'WX_ORIGIN')
 }
 assert.equal(called,5)
 // H5 must verify its bearer proof even if the platform context is malformed.
 const row={rev:1,payload:JSON.stringify(original)}
 let authReads=0
 globalThis.fetch=async(url,opts)=>{
  if(new URL(url).pathname.startsWith('/auth/')){
   authReads++
   assert.equal(opts.headers.Authorization,'Bearer mock-web-proof')
   return {ok:true,json:async()=>({sub:'a',email:'member@example.org'})}
  }
  assert.equal(opts.method,'GET')
  return {ok:true,json:async()=>({list:[row]})}
 }
 for(const ctx of [{environment:identity},{environment:'bad'},{environ:{}},undefined]){
  const webView=await main({memberProof:'mock-web-proof',admin:true,uid:'b'},ctx)
  assert.equal(webView.me?.name,'社员A')
  assert.equal(webView.me.admin,false)
  assert.equal(webView.me.wechat.status,'idle')
 }
 assert.equal(authReads,4)
 globalThis.fetch=originalFetch
 if(previousKey===undefined)delete process.env.CLOUDBASE_APIKEY
 else process.env.CLOUDBASE_APIKEY=previousKey
 console.log('PASS configured AppID, native client to bundled function, unrelated application denied, no database writes')
}else{
 app.onLaunch()
 assert.equal(app.demo,true)
 await assert.rejects(app.request(),/体验模式/)
}
app.demo=true
require('../wechat/pages/club/index.js')
page.setData=function(changes){
 for(const [key,value] of Object.entries(changes)){
  if(key.startsWith('form.'))this.data.form[key.slice(5)]=value
  else this.data[key]=value
 }
}
page.onLoad({})
assert.equal(page.data.games.length,library.length)
page.search({detail:{value:'狼人杀'}})
assert.equal(page.data.results.length,1)
const detail=(kind,id)=>page.detail({currentTarget:{dataset:{kind,id}}})
detail('event','demo1')
await page.book()
assert.equal(page.data.mine[0].badge,'候补第 1 位')
detail('game','g12')
await page.subscribe()
assert.ok(page.data.subs.some(g=>g.id==='g12'))
page.create()
page.field({currentTarget:{dataset:{field:'place'}},detail:{value:'桌游馆'}})
await page.submit()
assert.equal(page.data.mine.length,2)
assert.ok(page.data.mine.some(e=>e.place==='桌游馆'&&e.index===0))
console.log('PASS native preview, search, waitlist, subscription and create')
if(fileURLToPath(import.meta.url)===process.argv[1])process.exit(0)
