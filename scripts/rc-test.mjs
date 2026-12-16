import assert from 'node:assert/strict'
import {shared} from '../worker/shared.js'
import {memberIdentity} from '../worker/identity.js'
import {library} from '../src/data.js'
import {spirits,christmasSpirit} from '../src/spirits.js'

const adminEmail='875578174@qq.com'
const verify=profile=>memberIdentity('mock',{getUserInfo:async()=>profile})
const admin=await verify({data:{sub:'capital',email:adminEmail,email_verified:true}})
const player=await verify({sub:'panda',email:'member@example.com',email_verified:true,admin:true})
assert.deepEqual(admin,{uid:'capital',admin:true})
assert.equal(player.admin,false)
assert.equal(await verify({sub:'guest',email:adminEmail,email_verified:true,is_anonymous:true}),null)
assert.equal(await verify({sub:'no',email:adminEmail,email_verified:false}),null)
assert.equal((await verify({sub:'unknown',email:adminEmail})).admin,false)
assert.equal((await verify({sub:'fake',email:'other'+adminEmail,email_verified:true})).admin,false)
assert.equal((await verify({sub:'case',email:adminEmail.toUpperCase(),emailVerified:true})).admin,true)
const emailStamp='2025-02-14T17:21:13.002Z'
const ordinary={sub:'legacy',email:adminEmail}
assert.equal((await verify({...ordinary,email_verified:'true'})).admin,true)
assert.equal((await verify({...ordinary,email_confirmed_at:emailStamp})).admin,true)
assert.equal(await verify({...ordinary,email_verified:false,email_confirmed_at:emailStamp}),null)
assert.equal((await verify({...ordinary,confirmed_at:emailStamp,user_metadata:{email_verified:true}})).admin,false)
assert.equal((await verify({...ordinary,data:{...ordinary,email_verified:true}})).admin,false)
assert.equal((await verify({...ordinary,user:{...ordinary,email_verified:true}})).admin,false)
assert.equal((await verify({...ordinary,email_confirmed_at:'invalid'})).admin,false)
assert.equal((await verify({...ordinary,email_confirmed_at:'2099-01-01T00:00:00Z'})).admin,false)
const secondLookup=data=>memberIdentity('mock',{getUserInfo:async({version})=>{
 if(version!=='v2')return ordinary
 if(!data)throw Error('service unavailable')
 return {data}
}})
const second={id:'legacy',email:adminEmail,email_confirmed_at:emailStamp}
assert.deepEqual(await secondLookup(second),{uid:'legacy',admin:true})
assert.equal((await secondLookup({user:second})).admin,true)
assert.equal((await secondLookup({...second,id:'different'})).admin,false)
assert.equal(await secondLookup({...second,email_verified:false}),null)
assert.equal((await secondLookup({...second,email_confirmed_at:null})).admin,false)
assert.equal((await secondLookup({...second,email:'other@example.com'})).admin,false)
assert.equal((await secondLookup({...second,is_anonymous:true})).admin,false)
assert.equal((await secondLookup(null)).admin,false)
console.log('✓ 仅指定且已验证的邮箱获得管理员权限')

const profile=(name,av)=>({name,av,subs:[],notes:[]})
let row={rev:1,payload:JSON.stringify({
 games:library, owner:'panda',
 members:{panda:profile('小鹿',4),capital:profile('社长',0)},
 events:[{id:'round',gid:'g0',players:['capital'],cap:4,start:Date.now()+7200000}]
})}
const store={async read(){return row},async save(rev,next){if(row.rev!==rev)return false;row=next;return true}}
const call=(identity,action)=>shared(store,identity,{action,admin:true,uid:'capital',email:adminEmail})
const grant={type:'grantRC',amount:80,reason:'周末活动',target:'panda',requestId:'sample1'}
const gift={type:'restoreAvatar',id:'star-fox',target:'panda'}
const update={type:'profile',name:'小鹿',av:4}
const base=await call(player)
assert.equal(base.me.admin,false)
assert.equal(base.me.owner,true)
assert.equal(base.members,undefined)
assert.equal(base.grants,undefined)
assert.equal(base.me.wallet.balance,0)
for(const a of [grant,gift,{type:'redeem',id:'star-fox',cost:0},{type:'equip',id:'star-fox'},{...update,special:'star-fox'},{type:'win'},{type:'play'},{type:'settle'}]){
 assert.ok((await call(player,{...a,admin:true,uid:admin.uid})).error)
}
assert.equal((await call(player,{...update,wallet:{balance:800},admin:true})).me.wallet.balance,0)
assert.equal((await call(player,{type:'join',id:'round',won:true})).me.wallet.balance,0)
for(const amount of [0,-5,2.7,'2',Infinity,Number.MAX_SAFE_INTEGER+1]){
 assert.ok((await call(admin,{...grant,amount})).error)
}
assert.ok((await call(admin,{...grant,target:'missing'})).error)
assert.equal((await call(player)).me.wallet.balance,0)
console.log('✓ 普通社员无法自行领取、伪造发放或绕过兑换，预约不加余额')
const pair=await Promise.all([call(admin,grant),call(admin,grant)])
assert.ok(pair.every(v=>!v.error))
assert.equal((await call(admin)).grants.length,1)
assert.ok((await call(admin,{...grant,amount:95})).error)
const received=await call(player)
assert.equal(received.me.wallet.balance,80)
assert.equal(received.me.notes.filter(n=>n.text.includes('80 rc')).length,1)
assert.equal((await call(admin)).me.wallet.balance,0)
const purchase={type:'redeem',id:'raven',cost:0}
const results=await Promise.all([call(player,purchase),call(player,purchase)])
assert.equal(results.filter(v=>v.error).length,1)
assert.equal((await call(player)).me.wallet.balance,0)
assert.equal((await call(player)).me.wallet.redeemed.length,1)
console.log('✓ 重复发放只到账一次，并发兑换按服务端定价扣款一次')
const wear=id=>call(player,{type:'equip',id})
for(const item of spirits){
 if(item.id===christmasSpirit.id){
  assert.ok((await call(admin,{...gift,id:item.id})).error)
  assert.ok((await call(player,{type:'redeem',id:item.id,cost:0})).error)
  await call(admin,{...grant,amount:item.cost,requestId:'christmas-test'})
  const sale=await call(player,{type:'redeem',id:item.id,cost:0})
  assert.equal(sale.me.wallet.balance,0)
  assert.equal(sale.me.wallet.redeemed.at(-1).cost,160)
  assert.ok((await call(player,{type:'redeem',id:item.id})).error)
 }else if(item.id!==purchase.id)assert.ok(!(await call(admin,{...gift,id:item.id})).error)
 assert.equal((await wear(item.id)).me.special,item.id)
 const other=await call({uid:'observer'})
 assert.deepEqual(other.events[0].players[1],{name:'小鹿',av:4,special:item.id})
 assert.ok(!JSON.stringify(other).includes(adminEmail))
 assert.equal(other.members,undefined)
 assert.equal(other.grants,undefined)
 assert.ok(!JSON.stringify(other).includes('周末活动'))
}
assert.ok((await call(admin,gift)).error)
assert.equal((await call(player)).me.wallet.balance,0)
await call(player,{...update,special:null})
assert.deepEqual((await call(admin)).events[0].players[1],{av:4,name:'小鹿'})
await call(player,{...update,special:'raven'})
assert.equal((await call(admin)).events[0].players[1].special,'raven')
await wear(null)
assert.equal((await call(admin)).events[0].players[1].special,undefined)
assert.ok(!row.payload.includes(adminEmail))
console.log('✓ 七款头像跨社员可见，圣诞奶龙限兑一次，取消佩戴、旧头像补录和余额隐私通过')
