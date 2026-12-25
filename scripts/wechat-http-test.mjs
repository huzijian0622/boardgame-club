import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {catalogVersion,library,hero} from '../src/data.js'
import {spiritById} from '../src/spirits.js'
import {versions} from './club-art.mjs'
import {shared} from '../worker/shared.js'
import {wechatKey,providerKey} from '../worker/wechat.js'

const require=createRequire(import.meta.url)
const {main}=require('../.function/index.js')
const appId=require('../wechat/settings.js').appId
const openid='mock-verified-openid'
const profile={sub:'wx-auth-id',providers:[{id:appId,provider_user_id:openid}]}
const initialBalance=spiritById('ice-die').cost+8
const member={name:'原社员',av:2,subs:['g12'],notes:[],wallet:{balance:initialBalance,redeemed:[],equipped:'star-fox'}}
const club={catalogVersion,games:library,events:[],members:{one:member,two:{name:'另一位社员',av:1,subs:[],notes:[]}}}
const link={type:'wx.link'}
const nativeContext={environment:{WX_APPID:appId,WX_OPENID:openid}}
const saved={fetch:globalThis.fetch,App:globalThis.App,Page:globalThis.Page,wx:globalThis.wx,getApp:globalThis.getApp}
const previous=process.env.CLOUDBASE_APIKEY
if(appId)try{
 process.env.CLOUDBASE_APIKEY='mock'
 await check()
}finally{
 Object.assign(globalThis,saved)
 if(previous===undefined)delete process.env.CLOUDBASE_APIKEY
 else process.env.CLOUDBASE_APIKEY=previous
}
async function check(){
 const key=wechatKey(nativeContext.environment,appId)
 assert.equal(providerKey(profile,appId),key)
 assert.equal(providerKey({providers:[{id:appId}],open_id:openid},appId),key)
 for(const p of [
  {sub:'wx-auth-id',open_id:openid},{providers:[{id:'other',provider_user_id:openid}]},
  {providers:[{id:appId,provider_user_id:'hidden***'}]},{providers:[{id:appId,bind:false}],open_id:openid}
 ])assert.equal(providerKey(p,appId),null)
 // Two different verified members cannot claim the same WeChat account concurrently.
 let cas={rev:1,payload:JSON.stringify(club)}
 const store={read:async()=>cas,save:async(rev,next)=>{if(cas.rev!==rev)return false;cas=next;return true}}
 const pair=await Promise.all(['one','two'].map(uid=>shared(store,{uid,miniEmail:true,linkKey:key},{action:link})))
 assert.equal(pair.filter(x=>x.me?.wechatLinked).length,1)
 assert.equal(pair.filter(x=>x.error).length,1)
 let row={rev:{$numberInt:'1'},payload:JSON.stringify(club)},writes=0
 const email={channel:'mini-email',memberProof:'mail-proof'}
 const mini={channel:'wechat-http',wechatProof:'wx-proof',action:{type:'wx.login'}}
 globalThis.fetch=async(url,options)=>{
  const result=data=>({ok:true,json:async()=>data})
  const path=new URL(url).pathname
  if(path==='/auth/v1/user/me'){
   switch(options.headers.Authorization){
    case 'Bearer mail-proof':return result({sub:'one',email:'first@example.org',email_verified:true})
    case 'Bearer other-mail':return result({sub:'two',email:'second@example.org'})
    case 'Bearer wrong':return result({sub:'one',email:'first@example.org',providers:[{id:'other',provider_user_id:openid}]})
    case 'Bearer wx-proof':return result(profile)
    case 'Bearer alternate':return result({sub:'wx-auth-id',open_id:openid})
    case 'Bearer different':return result({sub:'different-id',providers:[{id:appId,provider_user_id:'different-openid'}]})
    default:return result({error:'token_expired'})
   }
  }
  if(path==='/auth/v1/user/provider'){
   assert.equal(options.headers.Authorization,'Bearer alternate')
   return result({data:[{id:appId,bind:true}]})
  }
  assert.ok(path.endsWith('/boardclub_v2/documents'))
  if(options.method==='GET')return result({list:[row]})
  assert.equal(options.method,'PATCH')
  const b=JSON.parse(options.body)
  assert.deepEqual(b.query.rev,row.rev)
  row=b.data.$set
  writes++
  return result({updated:1})
 }
 const call=event=>main(event,{environment:{TCB_UUID:'two'}})
 assert.equal((await call({...mini,wechatProof:'',WX_OPENID:openid,WX_APPID:appId})).code,'WX_PROOF')
 assert.equal((await call({...mini,wechatProof:'bad'})).code,'WX_EXPIRED')
 assert.equal((await call({...mini,wechatProof:'wrong'})).code,'WX_PROVIDER')
 assert.equal((await call({...mini,memberProof:'mail-proof'})).code,'WX_PROOF')
 assert.equal((await call({...email,action:link,linkKey:key,WX_OPENID:openid})).code,'WX_PROOF')
 assert.equal((await call({...email,action:link,wechatProof:'mail-proof'})).code,'WX_PROVIDER')
 assert.equal((await call({...email,memberProof:'',action:link,wechatProof:'wx-proof'})).code,'AUTH_INPUT')
 assert.equal(writes,0)
 let app,page,loginCodes=0,nativeCalls=0,confirm,notConfigured=true,failWrite=false,bookAttempts=0
 const cache=new Map([['club.privacy','3.1.3']]),issued=new Set(),problems=[]
 const domain='https://insufficient-quail-d2c4637511257.api.tcloudbasegateway.com'
 async function wire({url,header,data,success,fail}){
  const {origin,pathname,searchParams}=new URL(url)
  assert.equal(origin,domain)
  if(pathname.startsWith('/auth/'))assert.equal(searchParams.get('client_id'),'insufficient-quail-d2c4637511257')
  const ok=data=>success({data,statusCode:200})
  switch(pathname){
   case '/auth/v1/provider/token':
    assert.ok(issued.delete(data.provider_code))
    assert.equal(data.provider_id,appId)
    assert.deepEqual(data.provider_params,{provider_code_type:'open_id',appid:appId})
    if(notConfigured)return success({statusCode:404,data:{code:'NOT_FOUND',message:'private-detail'}})
    return ok({provider_token:'grant-ticket'})
   case '/auth/v1/signin/with/provider':
    assert.deepEqual(data,{provider_token:'grant-ticket'})
    return ok({access_token:'wx-proof',expires_in:7200})
   case '/auth/v1/verification':return ok({verification_id:'email-ticket'})
   case '/auth/v1/verification/verify':return ok({verification_token:'email-code'})
   case '/auth/v1/signin':return ok({access_token:'mail-proof',expires_in:3600})
   case '/auth/v1/revoke':return ok({})
   case '/v1/functions/boardclubV2':
    assert.equal(header.Authorization,'Bearer '+(data.channel==='mini-email'?data.memberProof:data.wechatProof))
    if(data.action?.type==='wx.link')assert.equal(data.wechatProof,'wx-proof')
    if(data.action?.type==='sub'){
     bookAttempts++
     if(failWrite)return success({statusCode:401,data:{code:'TOKEN_EXPIRED'}})
    }
    return ok(await call(data))
   default:assert.fail('unexpected request')
  }
 }
 globalThis.wx={
  getAccountInfoSync:()=>({miniProgram:{appId}}),
  cloud:{init(){},callFunction:async()=>{nativeCalls++;throw {errCode:-501000,errMsg:'Environment not found'}}},
  login({success}){const code='local-code-'+ ++loginCodes;issued.add(code);success({code})},
  request:r=>wire(r).catch(e=>{problems.push(e);r.fail({})}),
  getStorageSync:k=>cache.get(k),removeStorageSync:k=>cache.delete(k),setStorageSync:(k,v)=>cache.set(k,v),
  showToast(){},pageScrollTo(){},showModal:o=>{confirm=o.success}
 }
 globalThis.App=def=>app=def
 globalThis.Page=def=>page=def
 globalThis.getApp=()=>app
 for(const file of ['../wechat/app.js','../wechat/pages/club/index.js']){
  delete require.cache[require.resolve(file)]
  require(file)
 }
 page.setData=d=>Object.assign(page.data,d)
 app.onLaunch()
 await page.onLoad({})
 await page.login()
 assert.match(page.data.error,/WX_SETUP/)
 assert.ok(!page.data.error.includes('private-detail'))
 assert.equal(nativeCalls,1)
 notConfigured=false
 await page.login()
 assert.equal(page.data.status,'unbound')
 assert.equal(page.data.self,null)
 assert.equal(writes,0)
 page.showEmail()
 page.inputEmail({detail:{value:'first@example.org'}})
 await page.sendOtp()
 page.inputOtp({detail:{value:'001122'}})
 await page.enterEmail()
 assert.equal(page.data.linked,false)
 assert.equal(page.data.self.name,'原社员')
 page.bindWechat()
 await confirm({confirm:false})
 assert.equal(writes,0)
 page.bindWechat()
 await confirm({confirm:true})
 assert.equal(page.data.linked,true)
 assert.equal(page.data.balance,initialBalance)
 assert.equal(writes,1)
 assert.equal(JSON.parse(row.payload).members.one.wechatKey,key)
 assert.ok(!row.payload.includes(openid))
 assert.equal((await main({channel:'wechat',action:{type:'wx.login'}},nativeContext)).me.name,'原社员')
 assert.equal((await call({...mini,wechatProof:'alternate'})).me.name,'原社员')
 assert.ok((await call({...email,action:link,wechatProof:'different'})).error)
 assert.ok((await call({...email,memberProof:'other-mail',action:link,wechatProof:'wx-proof'})).error)
 assert.ok((await call({...mini,admin:true,action:{type:'grantRC'}})).error)
 assert.equal(writes,1)
 page.logout()
 await page.login()
 assert.equal(page.data.self.name,'原社员')
 assert.equal(page.data.balance,initialBalance)
 assert.equal(page.data.viaMail,false)
 assert.equal(page.state.me.admin,false)
 assert.equal(page.state.members,undefined)
 assert.deepEqual(page.state.catalog.media,versions)
 assert.deepEqual(page.data.hero,hero)
 assert.match(page.data.contentVersion,/^[a-f0-9]{6}$/)
 assert.equal((await call(mini)).catalog,undefined)
 const last={rev:page.state.rev,viewer:page.state.viewer}
 assert.deepEqual(await call({...mini,client:'club-v3',action:undefined,revision:last}),{unchanged:true})
 const fresh=await call({...mini,client:'club-v3',action:undefined,revision:{...last,viewer:'old-catalog'}})
 assert.deepEqual(fresh.catalog,page.state.catalog)
 assert.equal(fresh.rev,last.rev)
 assert.ok(!/wx-proof|local-code-|grant-ticket|mock-verified-openid/.test(JSON.stringify([page.data,[...cache]])))
 await page.sync({type:'sub',gid:'g13',on:true})
 const web=()=>call({memberProof:'mail-proof'})
 assert.ok((await web()).me.subs.includes('g13'))
 assert.equal((await web()).me.wechat.status,'linked')
 // New client exercises the deployed bundle with the same proof as one-tap login.
 assert.equal((await call({...mini,client:'club-v3',admin:true})).me.admin,false)
 assert.ok((await call({...mini,client:'club-v3',admin:true,action:{type:'grantRC',target:'two',amount:88,requestId:'x'}})).error)
 assert.equal((await web()).me.wallet.balance,initialBalance)
 page.go(5)
 page.inspect({currentTarget:{dataset:{id:'ice-die'}}})
 await page.buy({currentTarget:{dataset:{}}})
 await page.purchase()
 await page.buy({currentTarget:{dataset:{}}})
 assert.equal(page.data.featured.active,true)
 assert.equal((await web()).me.special,'ice-die')
 assert.equal((await web()).me.wallet.balance,8)
 assert.equal((await call({...email,client:'club-v3'})).me.wallet.redeemed[0].id,'ice-die')
 assert.equal((await call(email)).me.wallet.redeemed,undefined)
 failWrite=true
 await page.sync({type:'sub',gid:'g13',on:false})
 assert.equal(bookAttempts,2)
 assert.equal(page.data.self,null)
 await page.login()
 assert.equal(page.data.self.name,'原社员')
 await call({memberProof:'mail-proof',action:{type:'wx.unlink'}})
 await page.sync()
 assert.equal(page.data.status,'unbound')
 assert.equal(page.data.self,null)
 assert.equal(nativeCalls,1)
 assert.equal(Object.keys(JSON.parse(row.payload).members).length,2)
 assert.equal(issued.size,0)
 page.onUnload()
 assert.deepEqual(problems,[])
 console.log('PASS HTTPS wx.login, verified dual-proof link, same member, race, native compatibility, role isolation, no replay, live unlink')
}
if(fileURLToPath(import.meta.url)===process.argv[1])process.exit(0)
