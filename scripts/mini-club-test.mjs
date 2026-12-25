// Exercise the native page handlers against the same CAS store and club rules as H5.
// No real users, credentials, mail, deployments or rc are involved.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {shared} from '../worker/shared.js'
import {memberIdentity} from '../worker/identity.js'
import {library,prizes} from '../src/data.js'
import {spirits,spiritById} from '../src/spirits.js'
import sharp from 'sharp'
import paths from '../wechat/art.js'
import {bundled,versions} from './club-art.mjs'
const require=createRequire(import.meta.url)
const assets=require('../wechat/catalog.js')
assert.deepEqual(assets.library,library)
assert.deepEqual(assets.prizes,prizes)
assert.deepEqual(assets.spirits,spirits)
const files=readdirSync('wechat',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('project.private'))
const bytes=files.reduce((n,f)=>n+statSync(f.parentPath+'/'+f.name).size,0)
assert.ok(bytes<2097152,'WeChat main package is too large')
assert.deepEqual(assets.media,bundled)
assert.deepEqual({...assets.media,...assets.extra},versions)
// Test the bytes that the WeChat packager can actually deliver. WebP files
// show in the simulator but are skipped by the production package compiler.
assert.ok(!files.some(f=>f.name.endsWith('.webp')))
for(const path of Object.keys(versions)){
 const file=paths.nativePath(path)
 const published=readFileSync('dist'+paths.hostedPath(path))
 if(bundled[path])assert.deepEqual(readFileSync('wechat/assets'+file),published)
 if(path.endsWith('.webp')){
  const src=await sharp('public'+path).metadata()
  const out=await sharp(published).metadata()
  assert.equal(out.format,src.hasAlpha?'png':'jpeg',path)
  assert.equal(out.hasAlpha,src.hasAlpha,path)
  assert.deepEqual([out.width,out.height],[src.width,src.height])
 }
}
for(const f of files.filter(f=>f.name.endsWith('.wxml'))){
 assert.doesNotMatch(readFileSync(f.parentPath+'/'+f.name,'utf8'),/\.webp|\swebp=/)
}
console.log('PASS WeChat-compatible image formats, transparency, dimensions and hosted fallbacks')
for(const file of ['coin','frame0','frame1','frame2','frame3','rank0','rank1','rank2','rank3']){
 assert.match(readFileSync('wechat/assets/'+file+'.svg','utf8'),/^<svg/)
}
console.log('PASS shared catalog, H5 artwork and native package size',bytes)
const me=()=>({av:3,name:'松果',notes:[],subs:[]})
const data={games:library,events:[],members:{player:{...me(),wechatKey:'linkedTest'},operator:{...me(),name:'管理员'},third:me()}}
let row={rev:1,payload:JSON.stringify(data)}
const store={read:async()=>row,async save(old,fresh){if(row.rev!==old)return false;row=fresh;return true}}
const read=(identity,action,opts={})=>shared(store,identity,{action,...opts})
const wxMember={miniKey:'linkedTest',fullMini:true,admin:true}
const mail={uid:'player',admin:false,fullMini:true,miniEmail:true,canLink:true}
const web={uid:'player',canLink:true}
const pinned=createHash('sha256').update('operator').digest('hex')
const verified=await memberIdentity('mock',{getUserInfo:async()=>({sub:'operator',email:'875578174@qq.com',email_verified:true})},undefined,pinned)
const admin={...verified,miniEmail:true,fullMini:true,canLink:true}
assert.equal((await read({...mail,uid:'new'})).code,'NO_MEMBER')
assert.equal((await read({...mail,uid:'new'},undefined,{register:true})).me.wallet.balance,0)
assert.equal((await read({...mail,uid:'new'})).me.admin,false)
for(const id of [mail,wxMember]){
 const view=await read(id)
 assert.equal(view.me.admin,false)
 assert.equal(view.members,undefined)
 assert.equal(view.grants,undefined)
 assert.ok((await read(id,{type:'grantRC',target:'player',amount:500,requestId:'forbidden',admin:true})).error)
 assert.ok((await read(id,{type:'restoreAvatar',target:'player',id:'raven'})).error)
 assert.ok((await read(id,{type:'equip',id:'star-fox'})).error)
 assert.ok((await read(id,{type:'redeem',id:'star-fox',cost:0})).error)
}
assert.ok((await read(wxMember,{type:'wx.unlink'})).error)
assert.ok((await read(wxMember,{type:'clear'})).error)
assert.equal((await read({miniKey:'missing',fullMini:true},{type:'redeem',id:'jelly'})).status,'unbound')
assert.equal((await read(mail)).me.wallet.balance,0)
const app={demo:false,email:{active:()=>true,logout(){}},wechat:{logout(){}},request:async(action,revision)=>{
 const r=await read(who,action,{revision})
 if(r.error)throw Error(r.error)
 return r
}}
let page,who=admin,calendar
const previous={getApp:globalThis.getApp,Page:globalThis.Page,wx:globalThis.wx}
globalThis.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:'trial'}}),showToast(){},removeStorageSync(){},setStorageSync(){},pageScrollTo(){},requirePrivacyAuthorize:o=>o.success(),addPhoneCalendar:o=>{calendar=o}}
globalThis.getApp=()=>app
globalThis.Page=p=>{page=p}
delete require.cache[require.resolve('../wechat/pages/club/index.js')]
require('../wechat/pages/club/index.js')
page.setData=function(patch){Object.assign(this.data,patch)}
const tap=dataset=>({currentTarget:{dataset}})
const field=value=>({detail:{value}})
try{
 page.setData({viaMail:true,privacyAgreed:true})
 await page.sync()
 assert.equal(page.data.admin,true)
 await page.manage()
 page.lookup(field('松果'))
 page.chooseMember(tap({id:'player'}))
 const reward=prizes.find(p=>p.id==='coffee')
 const afterJelly=reward.cost+80,afterHoliday=afterJelly+spiritById('jelly').cost
 const allowance=afterHoliday+spiritById('nailong-christmas').cost
 page.amount(tap({n:allowance}))
 page.reason(field('线下活动'))
 page.reviewGrant()
 const grant=page.data.review
 await Promise.all([page.grant(),page.grant()])
 assert.equal(page.data.received,true)
 await read(admin,grant)
 assert.equal((await read(web)).me.wallet.balance,allowance)
 page.manageTab(tap({index:1}))
 page.chooseMember(tap({id:'player'}))
 page.chooseLegacy(tap({id:'raven'}))
 page.reviewGrant()
 await page.grant()
 assert.equal((await read(web)).me.wallet.redeemed[0].restored,true)
 page.manageTab(tap({index:2}))
 assert.equal(page.data.grants.length,1)
 page.logout()
 assert.equal(page.data.members.length,0)
 assert.equal(page.data.review,null)
 who=wxMember
 await page.sync()
 assert.deepEqual(page.data.tabs.map(t=>t.label),['大厅','仓库','预约','商城','我的'])
 assert.match(page.data.buildLabel,/3\.1\.3 · 体验版/)
 // A published client should consume a future web catalog without a rebuild.
 const stable=page.state,changed=structuredClone(stable)
 const c=changed.catalog
 c.version='abcdef000001'
 c.hero.accent='周末见！'
 c.prizes[0].name='本月特惠'
 c.prizes[0].cost=prizes[0].cost+1
 c.prizes.push({...c.prizes[0],kind:'活动',id:'extra',name:'新活动'})
 c.spirits.push({...c.spirits[0],id:'new',name:'新头像',art:'/new.webp'})
 const hash='0123456789abcdef'
 c.media={'/new.webp':hash,'/1.webp':hash,'/../bad.svg':hash,'/bad.js':hash,'https://bad.invalid/x.webp':hash,'/logo.svg':'not-a-hash'}
 page.render(changed)
 assert.equal(page.data.hero.accent,'周末见！')
 assert.equal(page.data.rewards[0].cost,prizes[0].cost+1)
 assert.equal(page.data.rewards[0].name,'本月特惠')
 assert.ok(page.data.kinds.includes('活动'))
 assert.equal(page.data.gallery.at(-1).face.src,'/assets/new.jpg')
 assert.equal(page.data.festive.id,'nailong-christmas')
 assert.equal(page.data.contentVersion,'abcdef')
 assert.equal(Object.keys(page.data.media).length,2)
 assert.match(page.data.media['/assets/new.jpg'],/^https:\/\/[^/]+\.tcloudbaseapp\.com\/wx-new\.jpg\?v=0123456789abcdef$/)
 page.imageError(tap({asset:'/assets/1.jpg'}))
 page.imageError(tap({asset:'/assets/new.jpg'}))
 assert.equal(page.data.media['/assets/1.jpg'],'/assets/1.jpg')
 assert.equal(page.data.media['/assets/new.jpg'],'/assets/av0.svg')
 await page.buy(tap({id:c.prizes[0].id}))
 assert.equal(page.data.panel,'purchase')
 page.render(stable)
 assert.equal(page.data.panel,'')
 assert.deepEqual(page.data.media,{})
 assert.equal(page.data.festive.face.src,'/assets/nailong-christmas.jpg')
 assert.equal(page.data.gallery[0].face.src,'/assets/night-spirits.jpg')
 assert.equal(page.data.covers[0],'/assets/0.jpg')
 assert.ok(page.data.games.every(g=>g.art.endsWith('.jpg')))
 page.imageError(tap({asset:'/assets/12.jpg'}))
 assert.match(page.data.media['/assets/12.jpg'],/\/wx-12\.jpg\?v=[a-f0-9]{16}$/)
 page.imageError(tap({asset:'/assets/12.jpg'}))
 assert.equal(page.data.media['/assets/12.jpg'],'/assets/0.jpg')
 page.imageError(tap({asset:'/assets/12.jpg'}))
 assert.equal(page.data.media['/assets/12.jpg'],'/assets/0.jpg')
 assert.equal(page.data.rewards[0].cost,prizes[0].cost)
 const stale=await read(wxMember,{type:'redeem',id:prizes[0].id,expectedCost:prizes[0].cost+1})
 assert.match(stale.error,/价格已更新/)
 assert.equal((await read(web)).me.wallet.balance,allowance)
 console.log('PASS hot catalog changes, artwork fallback, price checks and build label')
 assert.equal(page.data.history[0].cost,'管理员补录')
 assert.equal(page.data.balance,allowance)
 page.go(5)
 page.inspect(tap({id:'nailong-christmas'}))
 page.tryOn()
 assert.equal((await read(web)).me.special,undefined)
 await page.buy(tap({}))
 assert.equal(page.data.panel,'purchase')
 assert.equal(page.data.balance,allowance)
 await Promise.all([page.purchase(),page.purchase()])
 assert.equal(page.data.balance,afterHoliday)
 assert.equal(page.data.collection.length,2)
 await page.buy(tap({}))
 assert.equal(page.data.featured.active,true)
 const after=await read(web)
 assert.equal(after.me.wallet.balance,afterHoliday)
 assert.equal(after.me.special,'nailong-christmas')
 assert.equal(after.me.wallet.redeemed.length,2)
 assert.ok((await read(wxMember,{type:'redeem',id:'nailong-christmas'})).error)
 const race=await Promise.all([read(wxMember,{type:'redeem',id:'jelly'}),read(web,{type:'redeem',id:'jelly'})])
 assert.equal(race.filter(r=>r.me).length,1)
 await page.sync()
 assert.equal(page.data.balance,afterJelly)
 await page.buy(tap({id:'coffee'}))
 await page.purchase()
 assert.equal((await read(mail)).me.wallet.balance,80)
 assert.equal(page.data.history[0].name,reward.name)
 page.go(1)
 page.add()
 page.gameField({...tap({key:'name'}),...field('夜局新桌游')})
 page.gameField(tap({key:'art',art:library.findIndex(g=>g.id==='g13')}))
 await page.saveGame()
 assert.equal((await read(web)).games[0].art,'/13.webp')
 assert.equal(page.data.selected.art,'/assets/13.jpg')
 page.create()
 page.field({...tap({field:'place'}),...field('桌游馆')})
 page.field({...tap({field:'duration'}),...field('113')})
 await page.submit()
 assert.equal(page.data.selected.duration,113)
 page.calendar()
 assert.equal(calendar.endTime-calendar.startTime,113*60)
 assert.ok(page.onShareAppMessage().path.includes('?event='))
 const other=await read({uid:'third'})
 assert.deepEqual(other.events[0].players[0],{av:3,name:'松果',special:'nailong-christmas'})
 assert.equal(other.me.wallet.balance,0)
 page.close()
 page.profile()
 page.nickname(field('核桃'))
 page.chooseFace(tap({av:6}))
 await page.saveProfile()
 assert.deepEqual((await read(web)).events[0].players[0],{av:6,name:'核桃'})
 page.profile()
 page.chooseFace(tap({id:'raven'}))
 await page.saveProfile()
 assert.equal((await read({uid:'third'})).events[0].players[0].special,'raven')
 page.go(3)
 assert.equal(page.data.results.length,1)
 page.switchSchedule(tap({index:1}))
 assert.equal(page.data.results.length,1)
 page.switchSchedule(tap({index:2}))
 assert.equal(page.data.results.length,0)
 page.go(1)
 page.showFilters()
 page.draft(tap({key:'level',n:2}))
 page.applyFilters()
 assert.ok(page.data.results.length>0&&page.data.results.every(g=>g.level===1))
 page.sort(field('1'))
 assert.ok(page.data.results[0].minutes<=page.data.results.at(-1).minutes)
 page.reset()
 page.search(field('猎巫镇'))
 assert.equal(page.data.results.length,1)
 await page.subscribe(tap({id:'g12'}))
 page.go(4)
 assert.equal(page.data.results[0].name,'猎巫镇')
 assert.equal((await read(web)).me.subs[0],'g12')
 const paired=await read(mail,{type:'wx.unlink'})
 assert.equal(paired.me.wechatLinked,false)
 await page.sync()
 assert.equal(page.data.status,'unbound')
 assert.equal(page.data.history.length,0)
 assert.equal(page.data.self,null)
 assert.equal(page.data.events.length,0)
 console.log('PASS mini mall, concurrent redemption, role isolation, grant, restoration, profile, directory, calendar, filters and H5 round-trip')
}finally{Object.assign(globalThis,previous)}
