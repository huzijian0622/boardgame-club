// End-to-end in process: native page, request wire format, bundled server, isolated store.
// No real identity, outbound network, real email or production data.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from "node:url"
import {catalogVersion,library} from '../src/data.js'
import {shared} from '../worker/shared.js'

const require=createRequire(import.meta.url)
const configured=require('../wechat/settings.js').appId
const {main}=require('../.function/index.js')
const env='insufficient-quail-d2c4637511257'
const original={catalogVersion,games:library,members:{
 a:{av:2,name:'测试社员',subs:['g13'],notes:[],wechatKey:'keep-linked',wallet:{balance:42,redeemed:[],equipped:'star-fox'}},
 b:{av:4,name:'测试社长',subs:[],notes:[]}
},events:[{id:'demo',gid:'g0',start:Date.now()+500000,players:['b'],cap:4,duration:50}],owner:'b'}
let row={rev:{$numberInt:"3"},payload:JSON.stringify(original)},mail='test@example.org'
const old={fetch:globalThis.fetch,wx:globalThis.wx,App:globalThis.App,Page:globalThis.Page,getApp:globalThis.getApp}
const oldKey=process.env.CLOUDBASE_APIKEY
process.env.CLOUDBASE_APIKEY='test-only'
const tokens=['test-access','test-fresh']
let identity='a',verified=true,writes=0
globalThis.fetch=async(url,options)=>{
 const response=value=>({ok:true,json:async()=>value})
 if(new URL(url).pathname==='/auth/v1/user/me'){
  assert.ok(tokens.includes(options.headers.Authorization.slice(7)))
  return response({sub:identity,email:mail,email_verified:verified})
 }
 assert.ok(url.includes('/boardclub_v2/documents'))
 if(options.method==='GET')return response({list:[row]})
 assert.equal(options.method,'PATCH')
 const body=JSON.parse(options.body)
 assert.deepEqual(body.query.rev,row.rev)
 row={...row,...body.data.$set}
 writes++
 return response({updated:1})
}
const mini={channel:'mini-email',memberProof:tokens[0],uid:'b',admin:true}
const context={environment:{TCB_UUID:'b',WX_APPID:configured,WX_OPENID:'other'}}
try{
 assert.equal((await main({...mini,memberProof:''},context)).code,'AUTH_INPUT')
 verified=false
 assert.equal((await main(mini,context)).code,'AUTH_UNVERIFIED')
 verified=true
 identity='not-a-member'
 assert.equal((await main(mini,context)).code,'NO_MEMBER')
 identity='a'
 for(const type of ['grantRC','restoreAvatar','wx.begin','wx.unlink','redeem','add','clear']){
  assert.ok((await main({...mini,action:{type}},context)).error,type)
 }
 const asAdmin=await shared({read:async()=>row},{uid:'a',admin:true,canLink:true,miniEmail:true},{})
 assert.equal(asAdmin.me.admin,false)
 assert.equal(asAdmin.members,undefined)
 assert.equal(asAdmin.me.wechat,undefined)
 assert.deepEqual(asAdmin.me.wallet,{balance:42})
 assert.equal(writes,0)
 if(configured)await native()
}finally{
 Object.assign(globalThis,old)
 if(oldKey===undefined)delete process.env.CLOUDBASE_APIKEY
 else process.env.CLOUDBASE_APIKEY=oldKey
}

async function native(){
 let registering=false,app,page,expired=false,failRead=false,sends=0,calls=0,refresh=0,revoked=0,illegal=false
 const cache=new Map([['club.privacy','3.1.3']])
 const stored='club.email.v1'
 const origin='https://'+env+'.api.tcloudbasegateway.com'
 const reply=(access)=>({access_token:access,refresh_token:'mock-refresh',expires_in:3600})
 async function wire(req){
  const u=new URL(req.url),d=req.data
  assert.equal(u.origin,origin)
  assert.equal(req.method,'POST')
  if(illegal)return req.fail({errMsg:'request:fail url not in domain list'})
  const ok=data=>req.success({statusCode:200,data})
  if(u.pathname.startsWith('/auth/'))assert.equal(u.searchParams.get('client_id'),env)
  switch(u.pathname){
   case '/auth/v1/verification':
    if(registering){
     assert.deepEqual(d,{email:mail,usage:'email'})
     return ok({verification_id:'ticket-only',is_user:false})
    }
    assert.deepEqual(d,{email:mail,usage:'email',target:'USER'})
    sends++
    return ok({verification_id:'ticket-only',is_user:true})
   case '/auth/v1/verification/verify':
    assert.equal(d.verification_id,'ticket-only')
    if(d.verification_code!=='023456')return req.success({statusCode:400,data:{code:'INVALID_VERIFICATION_CODE',message:'do not echo test-secret'}})
    return ok({verification_token:'proof-only'})
   case '/auth/v1/signup':
    assert.deepEqual(d,{email:mail,verification_token:'proof-only',verification_code:'023456'})
    return ok(reply(tokens[0]))
   case '/auth/v1/signin':
    assert.deepEqual(d,{username:mail,verification_token:'proof-only'})
    return ok(reply(tokens[0]))
   case '/auth/v1/token':
    assert.equal(d.refresh_token,'mock-refresh')
    refresh++
    return ok(reply(tokens[1]))
   case '/auth/v1/revoke':
    assert.ok(tokens.includes(d.token))
    revoked++
    return ok({})
   case '/v1/functions/boardclubV2':
    calls++
    assert.equal(d.channel,'mini-email')
    assert.equal(req.header.Authorization,'Bearer '+d.memberProof)
    assert.ok(tokens.includes(d.memberProof))
    if(failRead){failRead=false;return req.fail({errMsg:'mock network error test-secret'})}
    if(expired){expired=false;return req.success({statusCode:401,data:{code:'ACCESS_TOKEN_EXPIRED'}})}
    return ok(await main(d,context))
   default:assert.fail('Unexpected API request '+u.pathname)
  }
 }
 globalThis.wx={
  getAccountInfoSync:()=>({miniProgram:{appId:configured}}),
  request:r=>{void wire(r)},canIUse:()=>true,getStorageSync:k=>cache.get(k),
  removeStorageSync:k=>cache.delete(k),setStorageSync:(k,v)=>cache.set(k,v),
  setStorage:r=>{assert.equal(r.encrypt,true);cache.set(r.key,r.data);r.success({})},
  getStorage:r=>{assert.equal(r.encrypt,true);r.success({data:cache.get(r.key)})},
  pageScrollTo(){},showToast(){}
 }
 // No wx.cloud object is available. Both OTP login and bookings must still work.
 globalThis.App=a=>{app=a}
 globalThis.getApp=()=>app
 globalThis.Page=p=>{page=p}
 for(const path of ['../wechat/app.js','../wechat/pages/club/index.js']){
  delete require.cache[require.resolve(path)]
  require(path)
 }
 page.setData=patch=>Object.assign(page.data,patch)
 app.onLaunch()
 await page.onLoad({})
 page.showEmail()
 assert.equal(page.data.tab,2)
 page.inputEmail({detail:{value:'bad'}})
 await page.sendOtp()
 assert.equal(sends,0)
 page.inputEmail({detail:{value:' '+mail+' '}})
 illegal=true
 await page.sendOtp()
 assert.match(page.data.error,/合法域名/)
 illegal=false
 await Promise.all([page.sendOtp(),page.sendOtp()])
 await page.sendOtp()
 assert.equal(sends,1)
 assert.equal(page.data.sent,true)
 assert.ok(!JSON.stringify(page.data).includes('ticket-only'))
 page.inputOtp({detail:{value:'100000'}})
 await page.enterEmail()
 assert.match(page.data.error,/验证码无效/)
 assert.ok(!page.data.error.includes('test-secret'))
 assert.equal(page.data.self,null)
 page.inputOtp({detail:{value:'023456'}})
 failRead=true
 await page.enterEmail()
 assert.match(page.data.error,/网络连接失败/)
 assert.equal(page.data.viaMail,true)
 await page.enterEmail()
 assert.equal(page.data.error,'')
 assert.equal(page.data.tab,0)
 assert.equal(page.data.self.name,'测试社员')
 assert.equal(page.data.balance,42)
 assert.equal(page.data.subs[0].id,'g13')
 assert.equal(page.data.otp,'')
 assert.ok(!JSON.stringify(page.data).includes(tokens[0]))
 assert.ok(!JSON.stringify([...cache.values()]).includes('023456'))
 assert.ok(cache.has(stored))
 assert.equal(cache.has('club.wechat.signedIn'),false)
 assert.equal(writes,0)
 page.detail({currentTarget:{dataset:{kind:'event',id:'demo'}}})
 await page.book()
 assert.equal(page.data.mine[0].index,1)
 assert.equal(writes,1)
 const web=await main({memberProof:tokens[0]},context)
 assert.equal(web.events[0].index,1)
 assert.equal(web.me.wechat.status,'linked')
 assert.equal(Object.keys(JSON.parse(row.payload).members).length,2)
 app.onLaunch()
 assert.equal(await app.email.restore(),true)
 expired=true
 await page.sync()
 assert.equal(refresh,1)
 assert.equal(cache.get(stored).access,tokens[1])
 const before=calls
 expired=true
 await page.sync({type:'leave',id:'demo'})
 assert.equal(calls,before+1)
 assert.equal(writes,1)
 assert.equal(page.data.self,null)
 assert.equal(page.data.events.length,0)
 assert.equal(cache.has(stored),false)
 page.inputEmail({detail:{value:mail}})
 await page.sendOtp()
 page.inputOtp({detail:{value:'023456'}})
 await page.enterEmail()
 assert.equal(page.data.balance,42)
 page.logout()
 assert.equal(revoked,1)
 assert.equal(cache.has(stored),false)
 assert.equal(page.data.self,null)
 assert.equal(page.data.mine.length,0)
 assert.equal(JSON.parse(row.payload).members.a.wechatKey,'keep-linked')
 registering=true
 identity='new-user'
 mail='new@example.org'
 page.switchSignup()
 page.inputEmail({detail:{value:mail}})
 await page.sendOtp()
 page.inputOtp({detail:{value:'023456'}})
 await page.enterEmail()
 assert.equal(page.data.self.name,'社员3')
 assert.equal(page.data.admin,false)
 assert.equal((await main({memberProof:tokens[0]},context)).me.name,'社员3')
 page.logout()
 page.onUnload()
 console.log('PASS mini email OTP, retry, no native cloud dependency, same roster & bookings, role boundary, expiry, logout')
}
if(fileURLToPath(import.meta.url)===process.argv[1])process.exit(0)
