// Exercise the native form, actual HTTPS client and practice rules with a fake
// WeChat provider. Credentials in the CI test exist only in this process.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {randomBytes,scryptSync} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createVerifier} from '../worker/review.js'
import record from '../worker/review-credential.js'
import {library} from '../src/data.js'
const require=createRequire(import.meta.url)
const {main}=require('../.function/index.js')
const salt=randomBytes(16)
const form={account:'fixture',password:randomBytes(16).toString('hex')}
const verify=createVerifier({account:form.account,salt:salt.toString('hex'),
 digest:scryptSync(form.password,salt,32,{N:32768,maxmem:67108864}).toString('hex')})
const request={channel:'review',client:'club-v3'}
const previous={wx:globalThis.wx,App:globalThis.App,Page:globalThis.Page,getApp:globalThis.getApp,fetch:globalThis.fetch}
let app,page,fetches=0
globalThis.fetch=async()=>{fetches++;throw Error('unexpected shared read')}
try{
 for(const extra of [{},{action:{type:'grantRC'}},{memberProof:'unexpected'},{channel:'review',client:'other'}]){
  const result=await main({...request,account:record.account,password:'invalid-fixture',...extra},{environment:{TCB_UUID:'real-user'}})
  assert.equal(result.code,'REVIEW_DENIED')
  assert.equal(result.me,undefined)
 }
 assert.equal(fetches,0)
 assert.equal((await verify({...request,...form,action:{type:'wx.link'}})).code,'REVIEW_DENIED')
 assert.equal((await verify({...request,...form,memberProof:'invalid'})).code,'REVIEW_DENIED')
 assert.equal((await verify({...request,...form,wechatProof:'invalid'})).code,'REVIEW_DENIED')
 const files=['wechat/practice.js','dist/app.js','dist/cloud.js','dist/offline.html']
 for(const file of files)assert.equal(readFileSync(file,'utf8').includes(record.digest),false)
 const calls=[],storage=new Map([['club.wechat.signedIn',true],['club.email.v1',{access:'old'}],['club.privacy','old']])
 let media=0,calendar=0,allowed=false,confirmation=true,contracts=0,provider=0
 const wire=async r=>{
  const path=new URL(r.url).pathname
  calls.push(path)
  const ok=data=>r.success({statusCode:200,data})
  if(path==='/auth/v1/provider/token')return ok({provider_token:'temporary'})
  if(path==='/auth/v1/signin/with/provider')return ok({access_token:'gateway'})
  if(path==='/auth/v1/revoke')return ok({})
  assert.equal(path,'/v1/functions/boardclubV2')
  assert.equal(r.header.Authorization,'Bearer gateway')
  assert.deepEqual(Object.keys(r.data).sort(),['account','channel','client','password'])
  assert.equal(r.data.channel,'review')
  return ok(await verify(r.data))
 }
 globalThis.wx={
  getAccountInfoSync:()=>({miniProgram:{appId:require('../wechat/settings.js').appId,envVersion:'trial'}}),
  getStorageSync:k=>storage.get(k),removeStorageSync:k=>storage.delete(k),setStorageSync:(k,v)=>storage.set(k,v),
  login:r=>{provider++;r.success({code:'provider-code'})},request:r=>{void wire(r)},
  requirePrivacyAuthorize:r=>allowed?r.success():r.fail(),openPrivacyContract:()=>{contracts++},
  chooseMedia:r=>{assert.deepEqual(r.sourceType,['album']);media++;r.success({tempFiles:[{size:30,tempFilePath:'local.jpg'}]})},
  addPhoneCalendar:()=>{calendar++},showModal:r=>r.success({confirm:confirmation}),showToast(){},pageScrollTo(){},stopPullDownRefresh(){}
 }
 globalThis.App=o=>{app=o}
 globalThis.Page=o=>{page=o}
 globalThis.getApp=()=>app
 for(const path of ['../wechat/app.js','../wechat/pages/club/index.js']){
  delete require.cache[require.resolve(path)]
  require(path)
 }
 page.setData=values=>Object.assign(page.data,values)
 app.onLaunch()
 await page.onLoad({})
 page.enter()
 assert.equal(storage.has('club.email.v1'),false)
 assert.equal(storage.has('club.wechat.signedIn'),false)
 page.go(1)
 assert.equal(page.data.games.length,7)
 page.login()
 assert.equal(page.data.privacyPage,'ask')
 page.readPrivacy()
 page.platformGuide()
 assert.equal(contracts,1)
 page.backPrivacy()
 assert.equal(page.data.privacyPage,'ask')
 page.declinePrivacy()
 page.showEmail()
 await page.sendOtp()
 assert.equal(page.data.privacyPage,'ask')
 page.declinePrivacy()
 assert.equal(await page.sync(),false)
 page.visit()
 page.add()
 page.localCover()
 page.declinePrivacy()
 assert.equal(media,0)
 page.localCover()
 page.acceptPrivacy()
 assert.equal(media,0)
 allowed=true
 page.localCover()
 assert.equal(media,1)
 assert.equal(page.data.draftGame.localArt,'local.jpg')
 page.leaveGuest()
 assert.equal(provider,0)
 assert.equal(calls.length,0)
 page.withdrawPrivacy()
 assert.equal(page.data.privacyAgreed,false)
 assert.equal(storage.has('club.privacy'),false)
 assert.equal(page.localSample,null)
 page.showReview()
 assert.equal(page.data.testLogin,false)
 page.acceptPrivacy()
 assert.equal(storage.get('club.privacy'),'3.1.3')
 assert.equal(page.data.testLogin,true)
 console.log('PASS privacy before login or restore, guest refusal, policy, withdrawal and album consent')
 const submit=value=>page.enterReview({detail:{value}})
 await submit({...form,password:'wrong-test-password'})
 assert.match(page.data.testError,/密码/)
 assert.equal(page.data.self,null)
 await Promise.all([submit(form),submit(form)])
 assert.equal(provider,2)
 assert.equal(calls.filter(p=>p==='/auth/v1/revoke').length,2)
 const total=calls.length
 assert.equal(page.data.testing,true)
 assert.equal(page.data.admin,false)
 assert.equal(page.data.canClear,false)
 assert.equal(page.data.balance,1000)
 assert.equal(page.data.games.length,library.length)
 assert.equal(page.data.events.length,5)
 assert.ok(!JSON.stringify([page.data,[...storage],app]).includes(form.password))
 assert.equal(storage.size,1)
 assert.equal(await page.sync({type:'grantRC',target:'practice',amount:100}),false)
 assert.equal(await page.sync({type:'wx.link'}),false)
 assert.equal(await page.sync({type:'clear'}),false)
 page.openDetail('event','demo0')
 await page.book()
 assert.equal(page.data.mine.length,1)
 page.openDetail('event','demo0')
 page.calendar()
 assert.equal(calendar,0)
 assert.equal(page.onShareAppMessage().path,'/pages/club/index')
 const full=page.data.events.find(e=>!e.free&&e.index<0)
 assert.ok(full)
 page.openDetail('event',full.id)
 await page.book()
 assert.equal(page.data.mine.find(e=>e.id===full.id).badge,'候补第 1 位')
 const independent=require('../wechat/practice.js').practice()()
 assert.ok(independent.events.every(e=>e.index===-1))
 page.openDetail('event',full.id)
 await page.book()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(page.data.mine.length,1)
 const tap=dataset=>({currentTarget:{dataset}})
 await page.subscribe(tap({id:'g15'}))
 assert.ok(page.data.subs.some(g=>g.id==='g15'))
 page.create(tap({id:'g0'}))
 page.field({...tap({field:'place'}),detail:{value:'测试桌'}})
 await page.submit()
 assert.equal(page.data.mine.length,2)
 assert.equal(page.data.selected.index,0)
 assert.equal(page.data.selected.place,'测试桌')
 page.go(5)
 const price=page.data.featured.cost
 const id=page.data.featured.id
 await page.buy(tap({}))
 await page.purchase()
 assert.equal(page.data.balance,1000-price)
 await page.buy(tap({}))
 assert.equal(page.data.self.special,id)
 assert.equal(page.data.mine.find(e=>e.index===0).roster[0].special,id)
 await page.onPullDownRefresh()
 assert.equal(calls.length,total)
 page.logout()
 assert.equal(page.data.balance,0)
 assert.equal(page.simulate,null)
 page.showReview()
 await submit(form)
 assert.equal(page.data.balance,1000)
 assert.equal(page.data.mine.length,0)
 assert.equal(page.data.collection.length,0)
 confirmation=false
 page.withdrawPrivacy()
 assert.equal(page.data.testing,true)
 confirmation=true
 page.withdrawPrivacy()
 assert.equal(page.data.testing,false)
 assert.equal(page.data.self,null)
 assert.equal(storage.size,0)
 assert.equal(fetches,0)
 console.log('PASS review account, no database reads, test booking, waitlist, subscription, rc, avatar, role checks and reset')
}finally{
 page?.onUnload()
 Object.assign(globalThis,previous)
}
if(process.argv[1]?.endsWith('/review-test.mjs'))process.exit(0)
