// Exercise the native page handlers against the same CAS store and club rules as H5.
// No real users, credentials, mail, deployments or rc are involved.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {shared} from '../worker/shared.js'
import {memberIdentity} from '../worker/identity.js'
import {library,prizes} from '../src/data.js'
import {spirits} from '../src/spirits.js'
const require=createRequire(import.meta.url)
const assets=require('../wechat/catalog.js')
assert.deepEqual(assets.library,library)
assert.deepEqual(assets.prizes,prizes)
assert.deepEqual(assets.spirits,spirits)
const files=readdirSync('wechat',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('project.private'))
const bytes=files.reduce((n,f)=>n+statSync(f.parentPath+'/'+f.name).size,0)
assert.ok(bytes<2097152,'WeChat main package is too large')
for(const file of readdirSync('public').filter(f=>/\.(webp|svg)$/.test(f))){
 assert.deepEqual(readFileSync('wechat/assets/'+file),readFileSync('public/'+file))
}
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
globalThis.wx={showToast(){},removeStorageSync(){},setStorageSync(){},pageScrollTo(){},addPhoneCalendar:o=>{calendar=o}}
globalThis.getApp=()=>app
globalThis.Page=p=>{page=p}
delete require.cache[require.resolve('../wechat/pages/club/index.js')]
require('../wechat/pages/club/index.js')
page.setData=function(patch){Object.assign(this.data,patch)}
const tap=dataset=>({currentTarget:{dataset}})
const field=value=>({detail:{value}})
try{
 page.setData({viaMail:true})
 await page.sync()
 assert.equal(page.data.admin,true)
 await page.manage()
 page.lookup(field('松果'))
 page.chooseMember(tap({id:'player'}))
 page.amount(tap({n:300}))
 page.reason(field('线下活动'))
 page.reviewGrant()
 const grant=page.data.review
 await Promise.all([page.grant(),page.grant()])
 assert.equal(page.data.received,true)
 await read(admin,grant)
 assert.equal((await read(web)).me.wallet.balance,300)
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
 assert.equal(page.data.history[0].cost,'管理员补录')
 assert.equal(page.data.balance,300)
 page.go(5)
 page.inspect(tap({id:'nailong-christmas'}))
 page.tryOn()
 assert.equal((await read(web)).me.special,undefined)
 await page.buy(tap({}))
 assert.equal(page.data.panel,'purchase')
 assert.equal(page.data.balance,300)
 await Promise.all([page.purchase(),page.purchase()])
 assert.equal(page.data.balance,140)
 assert.equal(page.data.collection.length,2)
 await page.buy(tap({}))
 assert.equal(page.data.featured.active,true)
 const after=await read(web)
 assert.equal(after.me.wallet.balance,140)
 assert.equal(after.me.special,'nailong-christmas')
 assert.equal(after.me.wallet.redeemed.length,2)
 assert.ok((await read(wxMember,{type:'redeem',id:'nailong-christmas'})).error)
 const race=await Promise.all([read(wxMember,{type:'redeem',id:'jelly'}),read(web,{type:'redeem',id:'jelly'})])
 assert.equal(race.filter(r=>r.me).length,1)
 await page.sync()
 assert.equal(page.data.balance,100)
 await page.buy(tap({id:'coffee'}))
 await page.purchase()
 assert.equal((await read(mail)).me.wallet.balance,80)
 assert.equal(page.data.history[0].name,prizes[0].name)
 page.go(1)
 page.add()
 page.gameField({...tap({key:'name'}),...field('夜局新桌游')})
 page.gameField(tap({key:'art',art:13}))
 await page.saveGame()
 assert.equal((await read(web)).games[0].art,'/13.webp')
 assert.equal(page.data.selected.art,'/assets/13.webp')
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
 page.draft(tap({key:'level',n:3}))
 page.applyFilters()
 assert.ok(page.data.results.length>0&&page.data.results.every(g=>g.level===2))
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
